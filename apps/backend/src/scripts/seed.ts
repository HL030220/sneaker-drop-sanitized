import { Client } from "pg"
import type { CreateInventoryLevelInput, ExecArgs, LinkDefinition } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules, ProductStatus } from "@medusajs/framework/utils"
import {
  createApiKeysWorkflow,
  createInventoryLevelsWorkflow,
  createProductsWorkflow,
  createProductVariantsWorkflow,
  createRegionsWorkflow,
  createSalesChannelsWorkflow,
  createShippingOptionsWorkflow,
  createShippingProfilesWorkflow,
  createStockLocationsWorkflow,
  createTaxRegionsWorkflow,
  linkSalesChannelsToStockLocationWorkflow,
  updateRegionsWorkflow,
  updateStoresWorkflow,
} from "@medusajs/medusa/core-flows"
import { RAFFLE_MODULE } from "../modules/raffle"
import type RaffleModuleService from "../modules/raffle/service"

const CURRENCY = "myr"
const COUNTRY = "my"
const MANUAL_PROVIDER = "manual_manual"
const STRIPE_PROVIDER = "pp_stripe_stripe"
const SYSTEM_PROVIDER = "pp_system_default"
const HOUR = 60 * 60 * 1000
const COLORWAYS = ["PRISMA", "SOLAR", "GLACIER"]
const SIZES = ["40.5", "41.0", "42.0", "42.5", "43.0", "44.0"]
const VARIANTS = COLORWAYS.flatMap((colorway) =>
  SIZES.map((size) => ({
    title: `${colorway} / EU ${size}`,
    sku: `AERO-01-${colorway}-${size}`,
    options: { Colorway: colorway, Size: size },
    manage_inventory: true,
    allow_backorder: false,
    prices: [{ currency_code: CURRENCY, amount: 3280 }],
  })),
)

const CALENDAR = [
  {
    handle: "drop-043",
    title: "VORTEX-09 RAW TITANIUM",
    drop_no: "DROP 043",
    subtitle: "原色钛金灰 / 仿生轻量外骨骼",
    allotment: 300,
    offsetDays: 7,
    drop_status: "UPCOMING",
  },
  {
    handle: "drop-044",
    title: "SOLIS LOW ARCHIVE EDITION",
    drop_no: "DROP 044",
    subtitle: "太阳赤红 / 高密度防撕裂涂层帆布",
    allotment: 200,
    offsetDays: 21,
    drop_status: "UPCOMING",
  },
  {
    handle: "drop-041",
    title: "OBSIDIAN-DUSK-00",
    drop_no: "DROP 041",
    subtitle: "黑曜石限定版 / 消光碳纤",
    allotment: 400,
    offsetDays: -30,
    drop_status: "SOLD_OUT",
  },
]

async function seed({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const link = container.resolve(ContainerRegistrationKeys.LINK)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const storeService = container.resolve(Modules.STORE)
  const salesChannelService = container.resolve(Modules.SALES_CHANNEL)
  const regionService = container.resolve(Modules.REGION)
  const paymentService = container.resolve(Modules.PAYMENT)
  const taxService = container.resolve(Modules.TAX)
  const locationService = container.resolve(Modules.STOCK_LOCATION)
  const fulfillment = container.resolve(Modules.FULFILLMENT)
  const apiKeyService = container.resolve(Modules.API_KEY)
  const productService = container.resolve(Modules.PRODUCT)
  const inventory = container.resolve(Modules.INVENTORY)
  const raffle = container.resolve<RaffleModuleService>(RAFFLE_MODULE)
  const now = Date.now()

  async function ensureLink(definition: LinkDefinition) {
    if (!(await link.list(definition)).length) {
      await link.create(definition)
    }
  }

  logger.info("Seeding store, sales channel, and Malaysia region.")
  const [store] = await storeService.listStores({}, { relations: ["supported_currencies"] })
  if (!store) {
    throw new Error("No default store found. Run Medusa database migrations before seeding.")
  }

  const channelName = "KOBO Default Channel"
  let [channel] = await salesChannelService.listSalesChannels({ name: channelName })
  if (!channel) {
    const { result } = await createSalesChannelsWorkflow(container).run({
      input: { salesChannelsData: [{ name: channelName }] },
    })
    channel = result[0]
  }

  const enabledProviders = await paymentService.listPaymentProviders({
    id: [STRIPE_PROVIDER, SYSTEM_PROVIDER],
    is_enabled: true,
  })
  const providerIds = [STRIPE_PROVIDER, SYSTEM_PROVIDER].filter((id) =>
    enabledProviders.some((provider) => provider.id === id),
  )
  if (!providerIds.includes(SYSTEM_PROVIDER)) {
    throw new Error("The system payment provider is not enabled.")
  }

  const regionInput = {
    name: "Malaysia",
    currency_code: CURRENCY,
    countries: [COUNTRY],
    payment_providers: providerIds,
  }
  let [region] = await regionService.listRegions({ name: regionInput.name }, {
    relations: ["countries"],
  })
  if (!region) {
    const { result } = await createRegionsWorkflow(container).run({
      input: { regions: [regionInput] },
    })
    region = result[0]
  } else {
    const { data: [regionWithProviders] } = await query.graph({
      entity: "region",
      fields: ["payment_providers.id"],
      filters: { id: region.id },
    })
    const providers = regionWithProviders?.payment_providers ?? []
    if (region.currency_code !== CURRENCY
      || region.countries?.length !== 1
      || region.countries[0]?.iso_2 !== COUNTRY
      || providers.length !== providerIds.length
      || providerIds.some((id) => !providers.some((provider) => provider?.id === id))) {
      await updateRegionsWorkflow(container).run({
        input: {
          selector: { id: region.id },
          update: regionInput,
        },
      })
    }
  }
  logger.info(`Malaysia payment providers: ${providerIds.join(", ")}`)

  const taxRegions = await taxService.listTaxRegions({ country_code: COUNTRY })
  const taxRegion = taxRegions.find((candidate) => candidate.province_code === null)
  if (!taxRegion) {
    await createTaxRegionsWorkflow(container).run({
      input: [{ country_code: COUNTRY, provider_id: "tp_system" }],
    })
  }

  logger.info("Seeding stock location and fulfillment.")
  const locationName = "KOBO Tokyo/MY Vault"
  let [location] = await locationService.listStockLocations({ name: locationName })
  if (!location) {
    const { result } = await createStockLocationsWorkflow(container).run({
      input: {
        locations: [{
          name: locationName,
          address: { country_code: COUNTRY, city: "Kuala Lumpur", address_1: "" },
        }],
      },
    })
    location = result[0]
  }

  const defaultCurrency = store.supported_currencies?.find((currency) => currency.is_default)
  if (defaultCurrency?.currency_code !== CURRENCY
    || store.default_sales_channel_id !== channel.id
    || store.default_location_id !== location.id) {
    const supportedCurrencies = [
      { currency_code: CURRENCY, is_default: true },
      ...(store.supported_currencies ?? [])
        .filter((currency) => currency.currency_code !== CURRENCY)
        .map(({ currency_code }) => ({ currency_code, is_default: false })),
    ]
    await updateStoresWorkflow(container).run({
      input: {
        selector: { id: store.id },
        update: {
          default_sales_channel_id: channel.id,
          default_location_id: location.id,
          supported_currencies: supportedCurrencies,
        },
      },
    })
  }

  const { data: [channelWithLocations] } = await query.graph({
    entity: "sales_channel",
    fields: ["stock_locations.id"],
    filters: { id: channel.id },
  })
  if (!channelWithLocations?.stock_locations?.some((loc) => loc?.id === location.id)) {
    await linkSalesChannelsToStockLocationWorkflow(container).run({
      input: { id: location.id, add: [channel.id] },
    })
  }
  await ensureLink({
    [Modules.STOCK_LOCATION]: { stock_location_id: location.id },
    [Modules.FULFILLMENT]: { fulfillment_provider_id: MANUAL_PROVIDER },
  })

  let [profile] = await fulfillment.listShippingProfiles({ type: "default" })
  if (!profile) {
    const { result } = await createShippingProfilesWorkflow(container).run({
      input: { data: [{ name: "Default Shipping Profile", type: "default" }] },
    })
    profile = result[0]
  }

  const setName = "KOBO Vault Shipping"
  let [fulfillmentSet] = await fulfillment.listFulfillmentSets({ name: setName, type: "shipping" })
  if (!fulfillmentSet) {
    fulfillmentSet = await fulfillment.createFulfillmentSets({ name: setName, type: "shipping" })
  }
  await ensureLink({
    [Modules.STOCK_LOCATION]: { stock_location_id: location.id },
    [Modules.FULFILLMENT]: { fulfillment_set_id: fulfillmentSet.id },
  })

  const zoneName = "Malaysia"
  let [zone] = await fulfillment.listServiceZones({
    name: zoneName,
    fulfillment_set: { id: fulfillmentSet.id },
  })
  if (!zone) {
    zone = await fulfillment.createServiceZones({
      name: zoneName,
      fulfillment_set_id: fulfillmentSet.id,
      geo_zones: [{ country_code: COUNTRY, type: "country" }],
    })
  }

  const shippingName = "Standard Insured Express"
  const shippingOptions = await fulfillment.listShippingOptions({
    name: shippingName,
    service_zone: { id: zone.id },
    shipping_profile_id: profile.id,
  })
  const shipping = shippingOptions.find((option) => option.provider_id === MANUAL_PROVIDER)
  if (!shipping) {
    await createShippingOptionsWorkflow(container).run({
      input: [{
        name: shippingName,
        price_type: "flat",
        provider_id: MANUAL_PROVIDER,
        service_zone_id: zone.id,
        shipping_profile_id: profile.id,
        type: {
          label: shippingName,
          description: "马来西亚境内保价快递",
          code: "standard-insured-express",
        },
        prices: [{ currency_code: CURRENCY, amount: 0 }],
        rules: [
          { attribute: "enabled_in_store", value: "true", operator: "eq" },
          { attribute: "is_return", value: "false", operator: "eq" },
        ],
      }],
    })
  }

  const keyInput = { title: "KOBO Storefront", type: "publishable" as const }
  const keys = await apiKeyService.listApiKeys(keyInput)
  let key = keys.find((candidate) => !candidate.revoked_at)
  if (!key) {
    const { result } = await createApiKeysWorkflow(container).run({
      input: { api_keys: [{ ...keyInput, created_by: "" }] },
    })
    key = result[0]
  }
  await ensureLink({
    [Modules.API_KEY]: { publishable_key_id: key.id },
    [Modules.SALES_CHANNEL]: { sales_channel_id: channel.id },
  })

  logger.info("Seeding AERO-01, inventory, and calendar products.")
  let [product] = await productService.listProducts({ handle: "aero-01" })
  if (!product) {
    const { result } = await createProductsWorkflow(container).run({
      input: {
        products: [{
          title: "AERO-01",
          handle: "aero-01",
          status: ProductStatus.PUBLISHED,
          shipping_profile_id: profile.id,
          sales_channels: [{ id: channel.id }],
          options: [
            { title: "Colorway", values: COLORWAYS },
            { title: "Size", values: SIZES },
          ],
          variants: VARIANTS,
        }],
      },
    })
    product = result[0]
  } else {
    const existingVariants = await productService.listProductVariants({
      product_id: product.id,
      sku: VARIANTS.map(({ sku }) => sku),
    }, { take: VARIANTS.length })
    const existingSkus = new Set(existingVariants.map(({ sku }) => sku))
    const missing = VARIANTS.filter(({ sku }) => !existingSkus.has(sku))
    if (missing.length) {
      await createProductVariantsWorkflow(container).run({
        input: { product_variants: missing.map((variant) => ({ ...variant, product_id: product.id })) },
      })
    }
  }

  await ensureLink({
    [Modules.PRODUCT]: { product_id: product.id },
    [Modules.SALES_CHANNEL]: { sales_channel_id: channel.id },
  })
  await ensureLink({
    [Modules.PRODUCT]: { product_id: product.id },
    [Modules.FULFILLMENT]: { shipping_profile_id: profile.id },
  })

  const inventoryItems = await inventory.listInventoryItems({
    sku: VARIANTS.map(({ sku }) => sku),
  }, { take: VARIANTS.length })
  const itemBySku = new Map(inventoryItems.map((item) => [item.sku, item]))
  const levels = await inventory.listInventoryLevels({
    location_id: location.id,
    inventory_item_id: inventoryItems.map(({ id }) => id),
  }, { take: VARIANTS.length })
  const stockedItems = new Set(levels.map((level) => level.inventory_item_id))
  const inventoryLevels: CreateInventoryLevelInput[] = []
  for (const variant of VARIANTS) {
    const item = itemBySku.get(variant.sku)
    if (!item) {
      throw new Error(`Inventory item missing for SKU ${variant.sku}.`)
    }
    // 仅初始化缺失的库存记录，保留订单造成的实际库存变化。
    if (!stockedItems.has(item.id)) {
      inventoryLevels.push({
        inventory_item_id: item.id,
        location_id: location.id,
        stocked_quantity: variant.options.Size === "44.0" ? 0 : 3,
      })
    }
  }
  if (inventoryLevels.length) {
    await createInventoryLevelsWorkflow(container).run({
      input: { inventory_levels: inventoryLevels },
    })
  }

  for (const { handle, title, offsetDays, ...metadata } of CALENDAR) {
    let [calendarProduct] = await productService.listProducts({ handle })
    if (!calendarProduct) {
      // 日历商品只提供展示数据，省略可购买的 SKU。
      calendarProduct = await productService.createProducts({
        handle,
        title,
        status: ProductStatus.PUBLISHED,
        metadata: {
          ...metadata,
          release_at: new Date(now + offsetDays * 24 * HOUR).toISOString(),
        },
      })
    }
    await ensureLink({
      [Modules.PRODUCT]: { product_id: calendarProduct.id },
      [Modules.SALES_CHANNEL]: { sales_channel_id: channel.id },
    })
  }

  logger.info("Seeding the default raffle campaign.")
  const campaignFilter = { product_id: product.id, drop_no: "DROP NO. 042" }
  let [campaign] = await raffle.listRaffleCampaigns(campaignFilter)
  if (!campaign) {
    campaign = await raffle.createRaffleCampaigns({
      ...campaignFilter,
      title: "AERO-01",
      total_quota: 500,
      status: "OPEN",
      starts_at: new Date(now - HOUR),
      ends_at: new Date(now + 72 * HOUR),
    })
  }
  await ensureLink({
    [RAFFLE_MODULE]: { raffle_campaign_id: campaign.id },
    [Modules.PRODUCT]: { product_id: product.id },
  })
  console.log(`KOBO Publishable API Key: ${key.token}`)
  logger.info("KOBO seed completed.")
}

export default async function seedKobo(args: ExecArgs) {
  // 使用独立会话串行化同一数据库的 Seed。关闭会话时 PostgreSQL 自动释放锁。
  const { projectConfig } = args.container.resolve(ContainerRegistrationKeys.CONFIG_MODULE)
  const client = new Client({ connectionString: projectConfig.databaseUrl })
  try {
    await client.connect()
    await client.query("SELECT pg_advisory_lock($1, $2)", [1263485519, 1])
    await seed(args)
  } finally {
    await client.end()
  }
}
