import type { MedusaResponse, MedusaStoreRequest } from "@medusajs/framework/http"
import { Modules, ProductStatus } from "@medusajs/framework/utils"
import { getRaffleService } from "../../../../workflows/enter-raffle"

export async function GET(req: MedusaStoreRequest, res: MedusaResponse) {
  const products = await req.scope.resolve(Modules.PRODUCT).listProducts(
    { status: ProductStatus.PUBLISHED },
    { select: ["id", "title", "metadata"], take: null },
  )
  const drops = products.flatMap(({ id, title, metadata }) => {
    if (typeof metadata?.drop_no !== "string" || !metadata.drop_no) {
      return []
    }

    return [{
      product_id: id,
      drop_no: metadata.drop_no,
      title,
      subtitle: metadata.subtitle ?? null,
      allotment: metadata.allotment ?? null,
      release_at: metadata.release_at ?? null,
      status: metadata.drop_status ?? null,
    }]
  })

  const customerId = req.auth_context?.actor_id
  const remindedProducts = new Set<string>()
  if (customerId && drops.length) {
    const customer = await req.scope.resolve(Modules.CUSTOMER).retrieveCustomer(customerId)
    const email = customer.email?.trim().toLowerCase()
    if (email) {
      const reminders = await getRaffleService(req.scope).listDropReminders({
        product_id: drops.map(({ product_id }) => product_id),
        customer_email: email,
      }, { take: null })
      for (const reminder of reminders) {
        remindedProducts.add(reminder.product_id)
      }
    }
  }

  res.json({
    drops: drops.map((drop) => ({
      ...drop,
      reminded: remindedProducts.has(drop.product_id),
    })),
  })
}
