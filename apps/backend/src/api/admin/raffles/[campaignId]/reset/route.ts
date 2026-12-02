import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { resetRaffleDemoWorkflow } from "../../../../../workflows/reset-raffle-demo"

export async function POST(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const { result } = await resetRaffleDemoWorkflow(req.scope).run({
    input: { campaign_id: req.params.campaignId },
  })
  res.json(result)
}
