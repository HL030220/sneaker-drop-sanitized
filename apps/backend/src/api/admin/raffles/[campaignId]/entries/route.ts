import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { getRaffleService } from "../../../../../workflows/enter-raffle"

export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const entries = await getRaffleService(req.scope).listRaffleEntries(
    { campaign_id: req.params.campaignId },
    { take: null, order: { created_at: "DESC" } },
  )
  res.json({ entries })
}
