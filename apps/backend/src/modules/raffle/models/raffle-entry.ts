import { model } from "@medusajs/framework/utils"
import RaffleCampaign from "./raffle-campaign"

export type RaffleShippingAddress = {
  first_name: string
  last_name: string
  phone: string
  address_1: string
  city: string
  postal_code: string
  country_code: string
}

export default model.define("raffle_entry", {
  id: model.id().primaryKey(),
  entry_code: model.text().unique(),
  campaign: model.belongsTo(() => RaffleCampaign, { mappedBy: "entries" }),
  customer_id: model.text(),
  customer_email: model.text(),
  variant_id: model.text(),
  colorway: model.text(),
  size: model.text(),
  shipping_address: model.json<RaffleShippingAddress>(),
  status: model.enum(["PENDING", "WON", "LOST", "ORDERED"]).default("PENDING"),
  cart_id: model.text().nullable(),
  order_id: model.text().nullable(),
}).indexes([
  { on: ["campaign_id", "customer_id"], unique: true },
  { on: ["customer_id"] },
])
