import type { CartDTO, MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, MedusaError, Modules } from "@medusajs/framework/utils"
import { createStep, createWorkflow, StepResponse, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import {
  addShippingMethodToCartWorkflow,
  createCartWorkflow,
  createPaymentCollectionForCartWorkflow,
  createPaymentSessionsWorkflow,
  listShippingOptionsForCartWithPricingWorkflow,
} from "@medusajs/medusa/core-flows"
import { getRaffleService, raffleSalesChannelId, withRaffleLock } from "./enter-raffle"

const STRIPE_PROVIDER = "pp_stripe_stripe"
const SYSTEM_PROVIDER = "pp_system_default"
const SHIPPING_NAME = "Standard Insured Express"

export type RaffleCheckoutInput = { entry_id: string; customer_id: string }

export async function getOwnedRaffleEntry(container: MedusaContainer, input: RaffleCheckoutInput) {
  const entry = await getRaffleService(container).retrieveRaffleEntry(input.entry_id)
  if (!input.customer_id || entry.customer_id !== input.customer_id) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, "Raffle entry not found")
  }
  return entry
}

export function assertRaffleCart(
  cart: Pick<CartDTO, "customer_id" | "items">,
  entry: { customer_id: string; variant_id: string },
) {
  if (cart.customer_id !== entry.customer_id || cart.items?.length !== 1
    || cart.items[0].variant_id !== entry.variant_id || Number(cart.items[0].quantity) !== 1) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "Cart does not match the raffle entry")
  }
}

const prepareRaffleCheckoutStep = createStep(
  "prepare-kobo-raffle-checkout",
  async (input: RaffleCheckoutInput, { container }) => withRaffleLock(container, async () => {
    const raffle = getRaffleService(container)
    let entry = await getOwnedRaffleEntry(container, input)
    if (entry.status === "ORDERED") {
      throw new MedusaError(MedusaError.Types.CONFLICT, "An order already exists for this raffle entry")
    }
    if (entry.status !== "WON") {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "Only winning raffle entries can check out")
    }

    const query = container.resolve(ContainerRegistrationKeys.QUERY)
    const { data: [region] } = await query.graph({
      entity: "region",
      fields: ["id", "currency_code", "payment_providers.id", "payment_providers.is_enabled"],
      filters: { name: "Malaysia" },
    })
    if (!region || region.currency_code !== "myr") {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, "Malaysia MYR region not found")
    }
    const providerId = [STRIPE_PROVIDER, SYSTEM_PROVIDER]
      .find((id) => region.payment_providers?.some((provider) =>
        provider?.id === id && provider.is_enabled,
      ))
    if (!providerId) {
      throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "No enabled payment provider for the raffle region")
    }

    const cartService = container.resolve(Modules.CART)
    const [existingCart] = entry.cart_id
      ? await cartService.listCarts({ id: entry.cart_id }, { relations: ["items"] })
      : []
    if (existingCart?.completed_at) {
      throw new MedusaError(MedusaError.Types.CONFLICT, "Cart is already complete; retrieve the raffle order")
    }

    let cartId: string
    if (!existingCart) {
      if (!entry.shipping_address) {
        throw new MedusaError(MedusaError.Types.INVALID_DATA, "Raffle shipping address is required")
      }
      const { result } = await createCartWorkflow(container).run({
        input: {
          region_id: region.id,
          sales_channel_id: await raffleSalesChannelId(container),
          customer_id: input.customer_id,
          email: entry.customer_email,
          shipping_address: entry.shipping_address,
          billing_address: entry.shipping_address,
          items: [{ variant_id: entry.variant_id, quantity: 1 }],
        },
      })
      cartId = result.id
      // 先保存购物车关联，物流或支付初始化失败时可继续使用该购物车。
      entry = await raffle.updateRaffleEntries({ id: entry.id, cart_id: cartId })
    } else {
      cartId = existingCart.id
      assertRaffleCart(existingCart, entry)
    }

    const { result: options } = await listShippingOptionsForCartWithPricingWorkflow(container).run({
      input: { cart_id: cartId },
    })
    const shipping = options.find((option) => option.name === SHIPPING_NAME
      && option.provider_id === "manual_manual" && option.amount != null && Number(option.amount) === 0)
    if (!shipping) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, "Free raffle shipping option is unavailable")
    }

    const cartRelations = { relations: ["items", "shipping_methods", "shipping_address", "billing_address"] }
    let cart = await cartService.retrieveCart(cartId, cartRelations)
    if (cart.shipping_methods?.length !== 1
      || cart.shipping_methods[0].shipping_option_id !== shipping.id
      || Number(cart.shipping_methods[0].amount) !== 0) {
      await addShippingMethodToCartWorkflow(container).run({
        input: { cart_id: cartId, options: [{ id: shipping.id }] },
      })
      cart = await cartService.retrieveCart(cartId, cartRelations)
    }

    const { data: [cartPayment] } = await query.graph({
      entity: "cart",
      fields: ["payment_collection.id"],
      filters: { id: cartId },
    })
    const collectionId = cartPayment?.payment_collection?.id
      ?? (await createPaymentCollectionForCartWorkflow(container).run({ input: { cart_id: cartId } })).result.id
    const collection = await container.resolve(Modules.PAYMENT)
      .retrievePaymentCollection(collectionId, { relations: ["payment_sessions"] })
    const session = collection.payment_sessions?.find((candidate) =>
      candidate.provider_id === providerId
      && ["pending", "requires_more", "authorized"].includes(candidate.status)
      && Number(candidate.amount) === Number(collection.amount)
      && (providerId !== STRIPE_PROVIDER || typeof candidate.data?.client_secret === "string"),
    ) ?? (await createPaymentSessionsWorkflow(container).run({
      input: { payment_collection_id: collectionId, provider_id: providerId, customer_id: input.customer_id },
    })).result

    return new StepResponse({
      entry,
      cart,
      client_secret: typeof session.data?.client_secret === "string" ? session.data.client_secret : null,
      payment_collection_id: collectionId,
      provider_id: providerId,
    })
  }),
)

export const prepareRaffleCheckoutWorkflow = createWorkflow(
  "kobo-prepare-raffle-checkout",
  (input: RaffleCheckoutInput) => new WorkflowResponse(prepareRaffleCheckoutStep(input)),
)
