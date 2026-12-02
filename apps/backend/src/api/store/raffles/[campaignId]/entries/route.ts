import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError, Modules } from "@medusajs/framework/utils"
import type { EnterRaffleBody } from "../../../../middlewares"
import { enterRaffleWorkflow } from "../../../../../workflows/enter-raffle"

export async function POST(req: AuthenticatedMedusaRequest<EnterRaffleBody>, res: MedusaResponse) {
  const customerId = req.auth_context.actor_id
  const customer = await req.scope.resolve(Modules.CUSTOMER).retrieveCustomer(customerId)
  if (!customer.email) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "Customer email is required")
  }

  try {
    const { result } = await enterRaffleWorkflow(req.scope).run({
      input: {
        campaign_id: req.params.campaignId,
        customer_id: customerId,
        ...req.validatedBody,
      },
    })
    res.status(201).json({ entry: result.entry })
  } catch (error) {
    if (MedusaError.isMedusaError(error) && error.type === MedusaError.Types.CONFLICT) {
      res.status(409).json({ type: error.type, message: error.message })
      return
    }
    throw error
  }
}
