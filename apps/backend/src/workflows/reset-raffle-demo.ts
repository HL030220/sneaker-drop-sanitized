import { ContainerRegistrationKeys, MedusaError, Modules } from "@medusajs/framework/utils"
import { createStep, createWorkflow, StepResponse, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { updateInventoryLevelsWorkflow } from "@medusajs/medusa/core-flows"
import { getRaffleService, withRaffleLock } from "./enter-raffle"

type ResetInput = { campaign_id: string }
const HOUR = 60 * 60 * 1000

const resetRaffleDemoStep = createStep(
  "reset-kobo-raffle-demo",
  async (input: ResetInput, { container }) => withRaffleLock(container, async (client) => {
    const raffle = getRaffleService(container)
    const campaign = await raffle.retrieveRaffleCampaign(input.campaign_id)
    const products = container.resolve(Modules.PRODUCT)
    const [product] = await products.listProducts({ handle: "aero-01" })
    if (!product) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, "AERO-01 product not found")
    }
    const [location] = await container.resolve(Modules.STOCK_LOCATION)
      .listStockLocations({ name: "KOBO Tokyo/MY Vault" })
    if (!location) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, "Raffle stock location not found")
    }

    const variants = await products.listProductVariants(
      { product_id: product.id },
      { take: null, relations: ["options", "options.option"] },
    )
    const stockBySku = new Map<string, number>()
    for (const variant of variants) {
      const size = variant.options?.find((value) => value.option?.title === "Size")?.value
      if (!size || !variant.sku) {
        throw new MedusaError(MedusaError.Types.INVALID_DATA, "AERO-01 variant is missing its size or SKU")
      }
      stockBySku.set(variant.sku, size === "44.0" ? 0 : 3)
    }
    if (!stockBySku.size) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "No AERO-01 stock to reset")
    }
    const inventory = container.resolve(Modules.INVENTORY)
    const items = await inventory.listInventoryItems({ sku: [...stockBySku.keys()] }, { take: null })
    const levels = await inventory.listInventoryLevels({
      location_id: location.id,
      inventory_item_id: items.map(({ id }) => id),
    }, { take: null })
    if (items.length !== stockBySku.size || levels.length !== items.length) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "AERO-01 inventory levels are incomplete")
    }
    const stockByItemId = new Map(items.map((item) => [item.id, stockBySku.get(item.sku ?? "")]))
    const updates = levels.map((level) => ({
      id: level.id,
      inventory_item_id: level.inventory_item_id,
      location_id: level.location_id,
      stocked_quantity: stockByItemId.get(level.inventory_item_id)!,
    }))
    if (campaign.product_id !== product.id) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "Campaign does not belong to AERO-01")
    }

    const { rows: entries } = await client.query<{ cart_id: string | null; order_id: string | null }>(
      "SELECT cart_id, order_id FROM raffle_entry WHERE campaign_id = $1 AND deleted_at IS NULL",
      [campaign.id],
    )
    const cartIds = entries.flatMap(({ cart_id }) => cart_id ? [cart_id] : [])
    const orderIds = new Set(entries.flatMap(({ order_id }) => order_id ? [order_id] : []))
    if (cartIds.length) {
      // 包含已完成结账但尚未回写条目的订单。
      const { data: links } = await container.resolve(ContainerRegistrationKeys.QUERY).graph({
        entity: "order_cart",
        fields: ["order_id"],
        filters: { cart_id: cartIds },
      })
      for (const { order_id } of links) {
        if (order_id) orderIds.add(order_id)
      }
    }
    if (orderIds.size) {
      const orders = await container.resolve(Modules.ORDER).listOrders(
        { id: [...orderIds] },
        { take: null, relations: ["items"] },
      )
      const lineIds = orders.flatMap((order) => (order.items ?? []).map(({ id }) => id))
      if (lineIds.length) {
        const reservations = await inventory.listReservationItems({
          line_item_id: lineIds,
          inventory_item_id: items.map(({ id }) => id),
          location_id: location.id,
        }, { take: null })
        if (reservations.length) {
          await inventory.deleteReservationItems(reservations.map(({ id }) => id))
        }
      }
    }

    // 库存操作可重试，成功后再原子更新活动和条目。
    await updateInventoryLevelsWorkflow(container).run({ input: { updates } })

    const now = new Date()
    const startsAt = new Date(Math.min(new Date(campaign.starts_at).getTime(), now.getTime()))
    const endsAt = new Date(now.getTime() + 72 * HOUR)
    await client.query("BEGIN")
    try {
      const reset = await client.query(
        `UPDATE raffle_campaign SET status = 'OPEN', starts_at = $2, ends_at = $3,
           drawn_at = NULL, updated_at = now() WHERE id = $1 AND deleted_at IS NULL`,
        [campaign.id, startsAt, endsAt],
      )
      if (!reset.rowCount) {
        throw new MedusaError(MedusaError.Types.NOT_FOUND, "Raffle campaign not found")
      }
      await client.query(
        "UPDATE raffle_entry SET deleted_at = now(), updated_at = now() WHERE campaign_id = $1 AND deleted_at IS NULL",
        [campaign.id],
      )
      await client.query("COMMIT")
    } catch (error) {
      await client.query("ROLLBACK")
      throw error
    }

    return new StepResponse({
      reset: true,
      campaign: await raffle.retrieveRaffleCampaign(campaign.id),
    })
  }),
)

// 调用方负责在管理端路由校验管理员身份。
export const resetRaffleDemoWorkflow = createWorkflow("kobo-reset-raffle-demo", (input: ResetInput) => {
  return new WorkflowResponse(resetRaffleDemoStep(input))
})

