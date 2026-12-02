import type { MedusaResponse, MedusaStoreRequest } from "@medusajs/framework/http"
import { MedusaError, Modules, ProductStatus } from "@medusajs/framework/utils"
import type { ReminderBody } from "../../../middlewares"
import { getRaffleService } from "../../../../workflows/enter-raffle"

export async function POST(req: MedusaStoreRequest<ReminderBody>, res: MedusaResponse) {
  const { product_id, email } = req.validatedBody
  const customerId = req.auth_context?.actor_id
  const customer = customerId
    ? await req.scope.resolve(Modules.CUSTOMER).retrieveCustomer(customerId)
    : null
  const reminderEmail = (customerId ? customer?.email : email)?.trim().toLowerCase()
  if (!reminderEmail) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "Email is required to set a drop reminder")
  }

  const [product] = await req.scope.resolve(Modules.PRODUCT).listProducts(
    { id: product_id, status: ProductStatus.PUBLISHED },
    { select: ["id", "metadata"], take: 1 },
  )
  if (typeof product?.metadata?.drop_no !== "string" || !product.metadata.drop_no) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, "Calendar drop not found")
  }

  const raffle = getRaffleService(req.scope)
  const filter = { product_id, customer_email: reminderEmail }
  const [existing] = await raffle.listDropReminders(filter, { take: 1 })
  if (!existing) {
    try {
      await raffle.createDropReminders({ ...filter, customer_id: customerId ?? null })
    } catch (error) {
      // 并发请求由数据库唯一索引裁决，确认提醒已经写入后返回成功。
      const [concurrentReminder] = await raffle.listDropReminders(filter, { take: 1 })
      if (!concurrentReminder) {
        throw error
      }
    }
  }

  res.json({ reminded: true })
}
