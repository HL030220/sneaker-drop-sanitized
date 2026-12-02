import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { prepareRaffleCheckoutWorkflow } from "../../../../../../workflows/prepare-raffle-checkout"

export async function POST(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const { result } = await prepareRaffleCheckoutWorkflow(req.scope).run({
    input: {
      entry_id: req.params.entryId,
      customer_id: req.auth_context.actor_id,
    },
  })
  res.json({ ...result, amount_myr: 3280, currency_code: "myr" })
}
