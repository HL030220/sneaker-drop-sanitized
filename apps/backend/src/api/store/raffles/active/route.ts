import type { MedusaResponse, MedusaStoreRequest } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, MedusaError, Modules, ProductStatus } from "@medusajs/framework/utils"
import { getRaffleService, raffleAvailability } from "../../../../workflows/enter-raffle"

type VariantPrice = { currency_code: string; amount: number; price_list_id: string | null }

export async function GET(req: MedusaStoreRequest, res: MedusaResponse) {
  const raffle = getRaffleService(req.scope)
  const config = { take: 1, order: { created_at: "DESC" as const } }
  const [openCampaign] = await raffle.listRaffleCampaigns({ status: "OPEN" }, config)
  const [campaign] = openCampaign ? [openCampaign] : await raffle.listRaffleCampaigns({}, config)
  if (!campaign) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, "Raffle campaign not found")
  }

  const products = req.scope.resolve(Modules.PRODUCT)
  const [product] = await products.listProducts({
    id: campaign.product_id,
    status: ProductStatus.PUBLISHED,
  }, { relations: ["images"], take: 1 })
  if (!product) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, "Raffle product not found")
  }

  const customerId = req.auth_context?.actor_id
  const [variants, [myEntry]] = await Promise.all([
    products.listProductVariants({ product_id: product.id }, {
      relations: ["options", "options.option"],
      take: null,
    }),
    customerId
      ? raffle.listRaffleEntries({ campaign_id: campaign.id, customer_id: customerId }, { take: 1 })
      : [],
  ])
  const variantIds = variants.map(({ id }) => id)
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const [availability, { data: pricedVariants }] = await Promise.all([
    variantIds.length ? raffleAvailability(req.scope, variantIds) : undefined,
    variantIds.length ? query.graph({
      entity: "product_variant",
      fields: ["id", "prices.currency_code", "prices.amount", "prices.price_list_id"],
      filters: { id: variantIds },
    }) : { data: [] },
  ])
  const pricesByVariant = new Map<string, VariantPrice[]>(
    pricedVariants.map((variant): [string, VariantPrice[]] => [variant.id, variant.prices ?? []]),
  )

  res.json({
    campaign,
    product,
    variants: variants.map((variant) => {
      const availableQuantity = Math.max(0, Number(availability?.[variant.id]?.availability ?? 0))
      const price = pricesByVariant.get(variant.id)?.find(
        (item) => item.currency_code === "myr" && !item.price_list_id,
      )
      return {
        id: variant.id,
        title: variant.title,
        colorway: variant.options?.find((value) => value.option?.title === "Colorway")?.value ?? null,
        size: variant.options?.find((value) => value.option?.title === "Size")?.value ?? null,
        price_myr: price ? Number(price.amount) : null,
        available_quantity: availableQuantity,
        sold_out: availableQuantity === 0,
      }
    }),
    my_entry: myEntry ?? null,
  })
}
