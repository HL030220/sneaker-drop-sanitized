import { loadStripe, type Stripe } from "@stripe/stripe-js"

const publishableKey = (import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || "").trim()

let stripePromise: Promise<Stripe | null> | null = null

export function isStripeConfigured(): boolean {
  return publishableKey.startsWith("pk_") && !publishableKey.includes("replace")
}

export function getStripePromise(): Promise<Stripe | null> | null {
  if (!isStripeConfigured()) {
    return null
  }
  if (!stripePromise) {
    stripePromise = loadStripe(publishableKey)
  }
  return stripePromise
}
