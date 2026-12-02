import { defineLink } from "@medusajs/framework/utils"
import ProductModule from "@medusajs/medusa/product"
import RaffleModule from "../modules/raffle"

export default defineLink(
  RaffleModule.linkable.raffleCampaign,
  ProductModule.linkable.product,
)
