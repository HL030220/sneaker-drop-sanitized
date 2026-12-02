import { model } from "@medusajs/framework/utils"
import RaffleEntry from "./raffle-entry"

export default model.define("raffle_campaign", {
  id: model.id().primaryKey(),
  product_id: model.text(),
  drop_no: model.text(),
  title: model.text(),
  total_quota: model.number().default(500),
  starts_at: model.dateTime(),
  ends_at: model.dateTime(),
  status: model.enum(["UPCOMING", "OPEN", "DRAWING", "COMPLETED"]).default("OPEN"),
  drawn_at: model.dateTime().nullable(),
  entries: model.hasMany(() => RaffleEntry, { mappedBy: "campaign" }),
})
