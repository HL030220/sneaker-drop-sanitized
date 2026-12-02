import { randomBytes } from "node:crypto"
import { Client } from "pg"
import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, getVariantAvailability, MedusaError, Modules } from "@medusajs/framework/utils"
import { createStep, createWorkflow, StepResponse, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { RAFFLE_MODULE } from "../modules/raffle"
import type { RaffleShippingAddress } from "../modules/raffle/models/raffle-entry"
import type RaffleModuleService from "../modules/raffle/service"

export function getRaffleService(container: MedusaContainer) {
  return container.resolve<RaffleModuleService>(RAFFLE_MODULE)
}

// 同一数据库的抽签写操作串行执行，数据库会在会话断开时释放锁。
export async function withRaffleLock<T>(
  container: MedusaContainer,
  operation: (client: Client) => Promise<T>,
): Promise<T> {
  const { projectConfig } = container.resolve(ContainerRegistrationKeys.CONFIG_MODULE)
  const client = new Client({ connectionString: projectConfig.databaseUrl })
  try {
    await client.connect()
    await client.query("SELECT pg_advisory_lock($1, $2)", [1263485519, 2])
    return await operation(client)
  } finally {
    await client.end()
  }
}

export async function raffleSalesChannelId(container: MedusaContainer) {
  const [channel] = await container.resolve(Modules.SALES_CHANNEL)
    .listSalesChannels({ name: "KOBO Default Channel" })
  if (!channel) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, "Raffle sales channel not found")
  }
  return channel.id
}

export async function raffleAvailability(container: MedusaContainer, variantIds: string[]) {
  const salesChannelId = await raffleSalesChannelId(container)
  return getVariantAvailability(container.resolve(ContainerRegistrationKeys.QUERY), {
    variant_ids: variantIds,
    sales_channel_id: salesChannelId,
  })
}

type EnterRaffleInput = {
  campaign_id: string
  customer_id: string
  variant_id: string
  shipping_address: RaffleShippingAddress
}

function isUniqueViolation(error: unknown): boolean {
  const failure = error as { code?: string; message?: string; cause?: unknown } | null
  return !!failure && (
    failure.code === "23505"
    || /unique constraint|duplicate key|^raffle entry with .+, already exists\.?$/i.test(failure.message ?? "")
    || (!!failure.cause && failure.cause !== error && isUniqueViolation(failure.cause))
  )
}

const createRaffleEntryStep = createStep(
  "create-kobo-raffle-entry",
  async (input: EnterRaffleInput, { container }) => withRaffleLock(container, async () => {
    const raffle = getRaffleService(container)
    const campaign = await raffle.retrieveRaffleCampaign(input.campaign_id)
    if (!raffle.isCampaignOpen(campaign)) {
      throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "Raffle is not open")
    }

    const [variant] = await container.resolve(Modules.PRODUCT).listProductVariants({
      id: input.variant_id,
      product_id: campaign.product_id,
    }, { relations: ["options", "options.option"] })
    if (!variant) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "Variant does not belong to this raffle")
    }
    const colorway = variant.options?.find((value) => value.option?.title === "Colorway")?.value
    const size = variant.options?.find((value) => value.option?.title === "Size")?.value
    if (!colorway || !size) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "Variant is missing its colorway or size")
    }

    const availability = await raffleAvailability(container, [variant.id])
    if (Number(availability[variant.id]?.availability ?? 0) <= 0) {
      throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "Variant is out of stock")
    }

    const customer = await container.resolve(Modules.CUSTOMER).retrieveCustomer(input.customer_id)
    if (!customer.email) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "Customer email is required")
    }
    if (!raffle.isCampaignOpen(campaign)) {
      throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "Raffle is not open")
    }

    try {
      const entry = await raffle.createRaffleEntries({
        ...input,
        customer_email: customer.email,
        entry_code: "KOBO-" + randomBytes(10).toString("hex").toUpperCase(),
        colorway,
        size,
        status: "PENDING",
      })
      return new StepResponse(entry, entry.id)
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new MedusaError(MedusaError.Types.CONFLICT, "You have already entered this raffle")
      }
      throw error
    }
  }),
  async (entryId, { container }) => {
    if (entryId) {
      await withRaffleLock(container, async (client) => {
        // 仅补偿仍未开奖的新条目。
        await client.query(
          "UPDATE raffle_entry SET deleted_at = now(), updated_at = now() WHERE id = $1 AND status = 'PENDING' AND deleted_at IS NULL",
          [entryId],
        )
      })
    }
  },
)

export const enterRaffleWorkflow = createWorkflow("kobo-enter-raffle", (input: EnterRaffleInput) => {
  return new WorkflowResponse({ entry: createRaffleEntryStep(input) })
})
