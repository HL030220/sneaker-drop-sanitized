import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { drawRaffleWinnersWorkflow } from "../../../../../workflows/draw-raffle-winners"

export async function POST(req: AuthenticatedMedusaRequest<{ force?: boolean }>, res: MedusaResponse) {
  const { result: summary } = await drawRaffleWinnersWorkflow(req.scope).run({
    input: {
      campaign_id: req.params.campaignId,
      force: Boolean(req.validatedBody?.force),
    },
  })
  res.json({ summary })
}
