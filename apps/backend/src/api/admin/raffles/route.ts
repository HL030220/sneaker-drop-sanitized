import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { getRaffleService } from "../../../workflows/enter-raffle"

export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const raffle = getRaffleService(req.scope)
  const campaigns = await raffle.listRaffleCampaigns({}, { take: null })
  const campaignsWithStats = campaigns.map((campaign) => ({
    ...campaign,
    stats: { total: 0, pending: 0, won: 0, lost: 0, ordered: 0 },
  }))

  if (campaignsWithStats.length) {
    const statsByCampaign = new Map(campaignsWithStats.map(({ id, stats }) => [id, stats] as const))
    const entries = await raffle.listRaffleEntries(
      { campaign_id: campaigns.map(({ id }) => id) },
      { take: null, select: ["campaign_id", "status"] },
    )
    for (const entry of entries) {
      const stats = statsByCampaign.get(entry.campaign_id)
      if (!stats) continue

      stats.total++
      const status = entry.status.toLowerCase() as "pending" | "won" | "lost" | "ordered"
      stats[status]++
    }
  }

  res.json({ campaigns: campaignsWithStats })
}
