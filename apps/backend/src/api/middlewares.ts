import { authenticate, defineMiddlewares, validateAndTransformBody } from "@medusajs/framework/http"
import { z } from "@medusajs/framework/zod"

const requiredText = z.string().trim().min(1)

const enterRaffleBody = z.object({
  variant_id: requiredText,
  shipping_address: z.object({
    first_name: requiredText,
    last_name: requiredText,
    phone: requiredText,
    address_1: requiredText,
    city: requiredText,
    postal_code: requiredText,
    country_code: z.string().trim().regex(/^[a-z]{2}$/i).toLowerCase(),
  }),
})

const reminderBody = z.object({
  product_id: requiredText,
  email: z.string().trim().email().optional(),
})

const drawRaffleBody = z.object({
  force: z.boolean().optional(),
})

export type EnterRaffleBody = z.infer<typeof enterRaffleBody>
export type ReminderBody = z.infer<typeof reminderBody>

const optionalCustomer = authenticate("customer", ["bearer", "session"], {
  allowUnauthenticated: true,
})
const requireCustomer = authenticate("customer", ["bearer", "session"])
const requireUser = authenticate("user", ["bearer", "session"])

export default defineMiddlewares({
  routes: [
    { matcher: "/store/raffles/active", methods: ["GET"], middlewares: [optionalCustomer] },
    { matcher: "/store/raffles/calendar", methods: ["GET"], middlewares: [optionalCustomer] },
    {
      matcher: "/store/raffles/reminders",
      methods: ["POST"],
      middlewares: [optionalCustomer, validateAndTransformBody(reminderBody)],
    },
    {
      matcher: "/store/raffles/:campaignId/entries",
      methods: ["POST"],
      middlewares: [requireCustomer, validateAndTransformBody(enterRaffleBody)],
    },
    { matcher: "/store/raffles/entries/me", methods: ["GET"], middlewares: [requireCustomer] },
    {
      matcher: "/store/raffles/entries/:entryId/checkout",
      methods: ["POST"],
      middlewares: [requireCustomer],
    },
    {
      matcher: "/store/raffles/entries/:entryId/complete",
      methods: ["POST"],
      middlewares: [requireCustomer],
    },
    { matcher: "/admin/raffles", middlewares: [requireUser] },
    {
      matcher: "/admin/raffles/:campaignId/draw",
      methods: ["POST"],
      middlewares: [validateAndTransformBody(drawRaffleBody)],
    },
  ],
})
