export type ColorwayKey = "prisma" | "solar" | "glacier"
export type ColorwayCode = "PRISMA" | "SOLAR" | "GLACIER"

export type RaffleCampaignStatus = "UPCOMING" | "OPEN" | "DRAWING" | "COMPLETED"
export type RaffleEntryStatus = "PENDING" | "WON" | "LOST" | "ORDERED"

export interface ShippingAddressInput {
  first_name: string
  last_name: string
  phone: string
  address_1: string
  city: string
  postal_code: string
  country_code: string
}

export interface RaffleCampaign {
  id: string
  product_id: string
  drop_no: string
  title: string
  total_quota: number
  starts_at: string
  ends_at: string
  status: RaffleCampaignStatus
  drawn_at: string | null
}

export interface RaffleVariant {
  id: string
  title: string
  colorway: string | null
  size: string | null
  price_myr: number | null
  available_quantity: number
  sold_out: boolean
}

export interface RaffleEntry {
  id: string
  entry_code: string
  campaign_id: string
  customer_id: string
  customer_email: string
  variant_id: string
  colorway: string
  size: string
  shipping_address: ShippingAddressInput | null
  status: RaffleEntryStatus
  cart_id: string | null
  order_id: string | null
  created_at?: string
  campaign?: {
    drop_no: string
    title: string
    status: RaffleCampaignStatus
  } | null
  order_display_id?: number
  order_total?: number
  currency_code?: string
}

export interface ActiveRaffleResponse {
  campaign: RaffleCampaign
  product: {
    id: string
    title: string
    handle: string
    description?: string | null
  }
  variants: RaffleVariant[]
  my_entry: RaffleEntry | null
}

export interface CalendarDropItem {
  product_id: string
  drop_no: string
  title: string
  subtitle: string | null
  allotment: string | null
  release_at: string | null
  status: string | null
  reminded: boolean
}

export interface CheckoutPrepareResponse {
  entry: RaffleEntry
  cart: {
    id: string
    email?: string
    shipping_address?: ShippingAddressInput | null
  }
  client_secret: string | null
  payment_collection_id: string
  provider_id: string
  amount_myr: number
  currency_code: string
}

export interface CompleteOrderResponse {
  entry: RaffleEntry
  order: {
    id: string
    display_id: number
    total?: number
    currency_code: string
    created_at: string
    shipping_address?: ShippingAddressInput | null
    summary?: {
      current_order_total?: number
    } | null
  }
}
