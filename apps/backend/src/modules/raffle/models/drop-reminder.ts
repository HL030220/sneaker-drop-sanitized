import { model } from "@medusajs/framework/utils"

export default model.define("drop_reminder", {
  id: model.id().primaryKey(),
  product_id: model.text(),
  customer_id: model.text().nullable(),
  customer_email: model.text(),
}).indexes([
  { on: ["product_id", "customer_email"], unique: true },
])
