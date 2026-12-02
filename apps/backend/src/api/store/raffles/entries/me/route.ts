import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { Modules } from "@medusajs/framework/utils"
import { getRaffleService } from "../../../../../workflows/enter-raffle"

export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const customerId = req.auth_context.actor_id
  const raffle = getRaffleService(req.scope)
  const entries = await raffle.listRaffleEntries(
    { customer_id: customerId },
    { take: null, order: { created_at: "DESC" } },
  )
  if (!entries.length) {
    res.json({ entries: [] })
    return
  }

  const campaignIds = [...new Set(entries.map(({ campaign_id }) => campaign_id))]
  const orderIds = [...new Set(entries.flatMap(({ status, order_id }) =>
    status === "ORDERED" && order_id ? [order_id] : [],
  ))]
  const [campaigns, orders] = await Promise.all([
    raffle.listRaffleCampaigns(
      { id: campaignIds },
      { take: null, select: ["id", "drop_no", "title", "status"] },
    ),
    orderIds.length
      ? req.scope.resolve(Modules.ORDER).listOrders(
        { id: orderIds, customer_id: customerId },
        { take: null, select: ["id", "display_id", "total", "currency_code"] },
      )
      : [],
  ])
  const campaignsById = new Map(campaigns.map(({ id, drop_no, title, status }) =>
    [id, { drop_no, title, status }] as const,
  ))
  const ordersById = new Map(orders.map((order) => [order.id, order] as const))

  res.json({
    entries: entries.map((entry) => {
      const order = entry.status === "ORDERED" && entry.order_id
        ? ordersById.get(entry.order_id)
        : undefined
      return {
        ...entry,
        campaign: campaignsById.get(entry.campaign_id) ?? null,
        ...(order && {
          order_display_id: order.display_id,
          order_total: order.total,
          currency_code: order.currency_code,
        }),
      }
    }),
  })
}
