import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { completeRaffleOrderWorkflow } from "../../../../../../workflows/complete-raffle-order"

export async function POST(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const { result } = await completeRaffleOrderWorkflow(req.scope).run({
    input: {
      entry_id: req.params.entryId,
      customer_id: req.auth_context.actor_id,
    },
  })
  res.json(result)
}
