import { randomInt } from "node:crypto"
import { MedusaError } from "@medusajs/framework/utils"
import { createStep, createWorkflow, StepResponse, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { getRaffleService, raffleAvailability, withRaffleLock } from "./enter-raffle"

type DrawInput = { campaign_id: string; force?: boolean }

const drawRaffleStep = createStep(
  "draw-kobo-raffle-entries",
  async (input: DrawInput, { container }) => withRaffleLock(container, async (client) => {
    // 状态变更和结果在同一个事务提交，进程异常时数据库会回滚。
    await client.query("BEGIN")
    try {
      const locked = await client.query(
        `UPDATE raffle_campaign SET status = 'DRAWING', updated_at = now()
         WHERE id = $1 AND deleted_at IS NULL AND status = 'OPEN'
           AND ($2::boolean OR ends_at < clock_timestamp()) RETURNING id`,
        [input.campaign_id, input.force ?? false],
      )
      if (!locked.rowCount) {
        await getRaffleService(container).retrieveRaffleCampaign(input.campaign_id)
        throw new MedusaError(MedusaError.Types.CONFLICT, "Raffle is not open or its entry window has not ended")
      }

      const { rows } = await client.query<{ id: string; variant_id: string }>(
        `SELECT id, variant_id FROM raffle_entry
         WHERE campaign_id = $1 AND status = 'PENDING' AND deleted_at IS NULL FOR UPDATE`,
        [input.campaign_id],
      )
      const groups = new Map<string, string[]>()
      for (const { id, variant_id } of rows) {
        const group = groups.get(variant_id) ?? []
        group.push(id)
        groups.set(variant_id, group)
      }

      const availability = groups.size ? await raffleAvailability(container, [...groups.keys()]) : {}
      const winners: string[] = []
      const losers: string[] = []
      const breakdown: {
        variant_id: string
        available_quantity: number
        won_count: number
        lost_count: number
      }[] = []
      for (const [variantId, group] of groups) {
        for (let i = group.length - 1; i > 0; i--) {
          const j = randomInt(i + 1)
          const selected = group[j]
          group[j] = group[i]
          group[i] = selected
        }
        const available = Math.max(0, Math.floor(Number(availability[variantId]?.availability ?? 0)))
        const count = Math.min(group.length, available)
        winners.push(...group.slice(0, count))
        losers.push(...group.slice(count))
        breakdown.push({ variant_id: variantId, available_quantity: available, won_count: count, lost_count: group.length - count })
      }

      await client.query(
        "UPDATE raffle_entry SET status = 'WON', updated_at = now() WHERE id = ANY($1::text[])",
        [winners],
      )
      await client.query(
        "UPDATE raffle_entry SET status = 'LOST', updated_at = now() WHERE id = ANY($1::text[])",
        [losers],
      )
      const drawnAt = new Date().toISOString()
      await client.query(
        "UPDATE raffle_campaign SET status = 'COMPLETED', drawn_at = $2, updated_at = now() WHERE id = $1",
        [input.campaign_id, drawnAt],
      )
      await client.query("COMMIT")

      return new StepResponse({
        total_entries: rows.length,
        won_count: winners.length,
        lost_count: losers.length,
        breakdown_by_variant: breakdown,
      }, { campaignId: input.campaign_id, drawnAt })
    } catch (error) {
      await client.query("ROLLBACK")
      throw error
    }
  }),
  async (draw, { container }) => {
    if (!draw) return
    await withRaffleLock(container, async (client) => {
      // 仅撤销本次开奖，并保留已经进入结算的结果。
      await client.query(
        `WITH restored AS (
           UPDATE raffle_campaign SET status = 'OPEN', drawn_at = NULL, updated_at = now()
           WHERE id = $1 AND drawn_at = $2 AND status = 'COMPLETED' AND deleted_at IS NULL
             AND NOT EXISTS (
               SELECT 1 FROM raffle_entry WHERE campaign_id = $1 AND deleted_at IS NULL
                 AND (cart_id IS NOT NULL OR status = 'ORDERED')
             )
           RETURNING id
         )
         UPDATE raffle_entry SET status = 'PENDING', updated_at = now()
         WHERE campaign_id IN (SELECT id FROM restored) AND status IN ('WON', 'LOST') AND deleted_at IS NULL`,
        [draw.campaignId, draw.drawnAt],
      )
    })
  },
)

export const drawRaffleWinnersWorkflow = createWorkflow("kobo-draw-raffle-winners", (input: DrawInput) => {
  return new WorkflowResponse(drawRaffleStep(input))
})
