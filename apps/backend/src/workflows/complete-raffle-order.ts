import { ContainerRegistrationKeys, MedusaError, Modules } from "@medusajs/framework/utils"
import { createStep, createWorkflow, StepResponse, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { completeCartWorkflow } from "@medusajs/medusa/core-flows"
import { getRaffleService, withRaffleLock } from "./enter-raffle"
import { assertRaffleCart, getOwnedRaffleEntry, type RaffleCheckoutInput } from "./prepare-raffle-checkout"

const completeRaffleOrderStep = createStep(
  "complete-kobo-raffle-order",
  async (input: RaffleCheckoutInput, { container }) => withRaffleLock(container, async () => {
    const raffle = getRaffleService(container)
    let entry = await getOwnedRaffleEntry(container, input)
    const orderService = container.resolve(Modules.ORDER)
    const orderConfig = { relations: ["shipping_address", "summary"] }
    if (entry.status === "ORDERED" && entry.order_id) {
      const order = await orderService.retrieveOrder(entry.order_id, orderConfig)
      return new StepResponse({ entry, order })
    }
    if (!entry.cart_id || (entry.status !== "WON" && entry.status !== "ORDERED")) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "Raffle entry is not ready to complete checkout")
    }

    const cart = await container.resolve(Modules.CART).retrieveCart(entry.cart_id, { relations: ["items"] })
    assertRaffleCart(cart, entry)

    // 已完成的购物车可能只差报名记录回写，此时直接读取关联订单。
    let orderId: string | undefined
    if (cart.completed_at) {
      const { data: [orderCart] } = await container.resolve(ContainerRegistrationKeys.QUERY).graph({
        entity: "order_cart",
        fields: ["order_id"],
        filters: { cart_id: cart.id },
      })
      orderId = orderCart?.order_id
    }
    if (!orderId) {
      orderId = (await completeCartWorkflow(container).run({ input: { id: cart.id } })).result.id
    }
    const order = await orderService.retrieveOrder(orderId, orderConfig)
    entry = await raffle.updateRaffleEntries({ id: entry.id, status: "ORDERED", order_id: order.id })
    return new StepResponse({ entry, order })
  }),
)

export const completeRaffleOrderWorkflow = createWorkflow(
  "kobo-complete-raffle-order",
  (input: RaffleCheckoutInput) => new WorkflowResponse(completeRaffleOrderStep(input)),
)

