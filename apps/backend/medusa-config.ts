import { defineConfig, loadEnv } from "@medusajs/framework/utils"

loadEnv(process.env.NODE_ENV ?? "development", process.cwd())

const stripeApiKey = process.env.STRIPE_API_KEY?.trim()
const stripeEnabled = !!stripeApiKey
  && /^sk_(test|live)_[a-z0-9]+$/i.test(stripeApiKey)
  && !/placeholder|changeme|replace/i.test(stripeApiKey)

module.exports = defineConfig({
  projectConfig: {
    databaseUrl: process.env.DATABASE_URL
      ?? "postgres://postgres:postgres@localhost:5432/kobo_medusa",
    http: {
      storeCors: process.env.STORE_CORS ?? "http://localhost:5173",
      adminCors: process.env.ADMIN_CORS ?? "http://localhost:5173,http://localhost:9000",
      authCors: process.env.AUTH_CORS ?? "http://localhost:5173,http://localhost:9000",
      jwtSecret: process.env.JWT_SECRET ?? "local-dev-jwt-secret-change-in-prod",
      cookieSecret: process.env.COOKIE_SECRET ?? "local-dev-cookie-secret-change-in-prod",
    },
  },
  admin: {
    backendUrl: process.env.MEDUSA_BACKEND_URL ?? "http://localhost:9000",
  },
  modules: [
    {
      resolve: "@medusajs/medusa/payment",
      options: {
        // 本地未配置有效密钥时，支付模块仍提供系统支付。
        providers: stripeEnabled ? [{
          resolve: "@medusajs/medusa/payment-stripe",
          id: "stripe",
          options: {
            apiKey: stripeApiKey,
            webhookSecret: process.env.STRIPE_WEBHOOK_SECRET || "whsec_local_placeholder",
            automaticPaymentMethods: true,
            capture: true,
          },
        }] : [],
      },
    },
    { resolve: "./src/modules/raffle" },
  ],
})
