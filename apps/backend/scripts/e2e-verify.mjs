import assert from "node:assert/strict"
import { randomBytes } from "node:crypto"

const backendUrl = (process.env.BACKEND_URL ?? "http://localhost:9000").replace(/\/+$/, "")
const publishableKey = process.env.PUBLISHABLE_KEY ?? ""
const adminEmail = process.env.ADMIN_EMAIL ?? ""
const adminPassword = process.env.ADMIN_PASSWORD ?? ""
if (!publishableKey || !adminEmail || !adminPassword) throw new Error("PUBLISHABLE_KEY, ADMIN_EMAIL and ADMIN_PASSWORD are required")
const password = `Qa!9-${randomBytes(16).toString("hex")}`
const runId = randomBytes(8).toString("hex")
const shippingAddress = {
  first_name: "Raffle", last_name: "Tester", phone: "+60123456789",
  address_1: "1 Jalan Ampang", city: "Kuala Lumpur", postal_code: "50450", country_code: "my",
}

const results = []
async function test(name, expected, run) {
  const number = results.length + 1
  const blockedBy = results.find(({ outcome }) => outcome === "FAIL")
  if (blockedBy) {
    const actual = `Blocked by test ${blockedBy.number}`
    results.push({ number, name, expected, outcome: "BLOCKED", actual })
    console.error(`[FAIL] ${number}. ${name} — ${actual}`)
    return
  }
  try {
    const actual = await run()
    results.push({ number, name, expected, outcome: "PASS", actual })
    console.log(`[PASS] ${number}. ${name} — ${actual}`)
  } catch (error) {
    const actual = error instanceof Error ? error.message : String(error)
    results.push({ number, name, expected, outcome: "FAIL", actual })
    console.error(`[FAIL] ${number}. ${name} — ${actual}`)
  }
}

async function request(path, { method = "GET", body, token, status = 200, expectJson = true } = {}) {
  const headers = new Headers()
  if (path.startsWith("/store/")) headers.set("x-publishable-api-key", publishableKey)
  if (token) headers.set("Authorization", `Bearer ${token}`)
  if (body !== undefined) headers.set("Content-Type", "application/json")
  let response
  try {
    response = await fetch(`${backendUrl}${path}`, {
      method, headers, body: body === undefined ? undefined : JSON.stringify(body),
      redirect: "manual", signal: AbortSignal.timeout(15_000),
    })
  } catch (error) {
    throw new Error(`${method} ${path}: ${error.message}`, { cause: error })
  }
  const allowed = [].concat(status)
  if (!allowed.includes(response.status)) {
    await response.body?.cancel()
    throw new Error(`${method} ${path}: expected HTTP ${allowed.join(" or ")}, received ${response.status}`)
  }
  if (!expectJson) {
    await response.body?.cancel()
    return response.status
  }
  try {
    return await response.json()
  } catch (error) {
    throw new Error(`${method} ${path}: expected a valid JSON response`, { cause: error })
  }
}

function requireId(value, label) {
  assert.ok(typeof value === "string" && value.trim().length > 0, `${label} must be a non-empty string`)
  return value
}

async function createCustomer(label) {
  const email = `raffle-qa-${runId}-${label}@example.com`
  const credentials = { email, password }
  const registration = await request("/auth/customer/emailpass/register", { method: "POST", body: credentials })
  const profile = await request("/store/customers", {
    method: "POST", token: requireId(registration?.token, "Registration token"),
    body: { email, first_name: "Raffle", last_name: `QA ${label}` },
  })
  assert.equal(profile.customer?.email, email, "Customer email must match the registration")
  const id = requireId(profile.customer?.id, "Customer ID")
  const login = await request("/auth/customer/emailpass", { method: "POST", body: credentials })
  return { id, token: requireId(login?.token, "Customer login token") }
}

const activePath = "/store/raffles/active"
const calendarPath = "/store/raffles/calendar"
const myEntriesPath = "/store/raffles/entries/me"
const adminRafflesPath = "/admin/raffles"
let campaignId, entryPath, adminCampaignPath, zeroStockId, targetVariantId, reminderProductId
let customerA, customerB, adminToken, entryA, entryB
const entryBody = (variantId) => ({ variant_id: variantId, shipping_address: shippingAddress })
const entryAction = (id, action) => `/store/raffles/entries/${encodeURIComponent(id)}/${action}`

// 各步骤依赖同一份演示数据。首个失败后跳过后续写操作，避免基于无效状态继续结算或重置。
await test("GET /health + GET /app", "HTTP 200 for both endpoints", async () => {
  const health = await request("/health", { expectJson: false })
  const app = await request("/app", { expectJson: false })
  return `HTTP ${health}/${app}`
})

await test(`GET ${activePath}`, "DROP NO. 042 / OPEN; 18 variants at MYR 3280; stock 3 or 0 by size", async () => {
  const { campaign, variants } = await request(activePath)
  assert.equal(campaign?.drop_no, "DROP NO. 042", "Unexpected active drop")
  assert.equal(campaign.status, "OPEN", "Active campaign must be open")
  assert.ok(Array.isArray(variants), "Expected a variants array")
  assert.equal(variants.length, 18, "Expected 18 variants")
  const variantIds = variants.map(({ id }) => requireId(id, "Variant ID"))
  assert.equal(new Set(variantIds).size, 18, "Expected 18 distinct variants")
  const soldOut = variants.filter(({ size }) => size === "44.0")
  assert.equal(soldOut.length, 3, "Expected exactly three size 44.0 variants")
  for (const { id, size, price_myr, available_quantity, sold_out } of variants) {
    assert.equal(price_myr, 3280, `Unexpected price for variant ${id}`)
    assert.equal(available_quantity, size === "44.0" ? 0 : 3, `Unexpected stock for variant ${id}`)
    assert.equal(sold_out, size === "44.0", `Unexpected sold-out flag for variant ${id}`)
  }
  const targets = variants.filter(({ colorway, size }) => colorway === "PRISMA" && size === "42.0")
  assert.equal(targets.length, 1, "Expected exactly one PRISMA / 42.0 variant")
  targetVariantId = targets[0].id
  zeroStockId = soldOut[0].id
  campaignId = requireId(campaign.id, "Campaign ID")
  entryPath = `/store/raffles/${encodeURIComponent(campaignId)}/entries`
  adminCampaignPath = `${adminRafflesPath}/${encodeURIComponent(campaignId)}`
  return "HTTP 200; DROP NO. 042 / OPEN; 18 variants, 3 sold out"
})

await test(`GET ${calendarPath}`, "Includes DROP 043, DROP 044 and DROP 041", async () => {
  const { drops } = await request(calendarPath)
  assert.ok(Array.isArray(drops), "Expected a drops array")
  for (const dropNo of ["DROP 043", "DROP 044", "DROP 041"]) {
    assert.ok(drops.some(({ drop_no }) => drop_no === dropNo), `Calendar must include ${dropNo}`)
  }
  reminderProductId = requireId(drops.find(({ drop_no }) => drop_no === "DROP 043").product_id, "Calendar product ID")
  return "HTTP 200; DROP 043, DROP 044 and DROP 041"
})

await test("Anonymous POST entry + GET own entries + GET admin raffles", "HTTP 401 for all three endpoints", async () => {
  const statuses = [
    await request(entryPath, { method: "POST", body: entryBody(targetVariantId), status: 401, expectJson: false }),
    await request(myEntriesPath, { status: 401, expectJson: false }),
    await request(adminRafflesPath, { status: 401, expectJson: false }),
  ]
  return `HTTP ${statuses.join("/")}`
})

await test("Register and sign in customers A/B; sign in admin", "Two distinct customer profiles and three distinct Bearer tokens", async () => {
  customerA = await createCustomer("a")
  customerB = await createCustomer("b")
  const admin = await request("/auth/user/emailpass", { method: "POST", body: { email: adminEmail, password: adminPassword } })
  adminToken = requireId(admin?.token, "Admin login token")
  assert.notEqual(customerA.id, customerB.id, "Customers A and B must have different IDs")
  assert.equal(new Set([customerA.token, customerB.token, adminToken]).size, 3, "Expected distinct Bearer tokens")
  return "Two distinct customer profiles and three distinct Bearer tokens"
})

await test("POST entry with zero inventory or an empty address", "HTTP 400 for zero stock and invalid address", async () => {
  const options = { method: "POST", token: customerA.token, status: 400, expectJson: false }
  await request(entryPath, { ...options, body: entryBody(zeroStockId) })
  await request(entryPath, { ...options, body: { ...entryBody(targetVariantId), shipping_address: {} } })
  return "HTTP 400/400; zero-stock and shipping-address validation errors"
})

await test("POST entries for A/B on PRISMA / 42.0; repeat A", "HTTP 201/201/409; unique IDs and KOBO entry codes", async () => {
  const options = { method: "POST", body: entryBody(targetVariantId) }
  const a = await request(entryPath, { ...options, token: customerA.token, status: 201 })
  const b = await request(entryPath, { ...options, token: customerB.token, status: 201 })
  for (const [entry, customer] of [[a.entry, customerA], [b.entry, customerB]]) {
    requireId(entry?.id, "Entry ID")
    assert.match(entry.entry_code ?? "", /^KOBO-/, "Invalid entry code")
    assert.equal(entry.customer_id, customer.id, "Entry must belong to the signed-in customer")
    assert.equal(entry.variant_id, targetVariantId, "Unexpected entry variant")
    assert.equal(entry.status, "PENDING", "New entry must be pending")
  }
  entryA = a.entry
  entryB = b.entry
  assert.notEqual(entryA.id, entryB.id, "Expected different entry IDs")
  assert.notEqual(entryA.entry_code, entryB.entry_code, "Expected different entry codes")
  await request(entryPath, { ...options, token: customerA.token, status: 409, expectJson: false })
  return "HTTP 201/201/409; two pending entries with unique KOBO codes"
})

await test("Submit concurrent DROP 043 reminders; repeat; GET calendar as A", "Four HTTP 200 responses; DROP 043 reminded=true", async () => {
  const options = { method: "POST", token: customerA.token, body: { product_id: reminderProductId } }
  const reminderPath = "/store/raffles/reminders"
  // 同时发送两次首次预约，待两次请求都结束后，再验证顺序重试。
  const concurrent = await Promise.allSettled([
    request(reminderPath, options),
    request(reminderPath, options),
  ])
  for (const result of concurrent) {
    if (result.status === "rejected") throw result.reason
    assert.equal(result.value.reminded, true, "Concurrent reminder request must succeed")
  }
  const repeated = await request(reminderPath, options)
  assert.equal(repeated.reminded, true, "Reminder retry must succeed")
  const { drops } = await request(calendarPath, { token: customerA.token })
  assert.equal(drops.find(({ product_id }) => product_id === reminderProductId)?.reminded, true, "Expected DROP 043 to be marked as reminded")
  return "Four HTTP 200 responses; DROP 043 reminded=true"
})

await test("Customer B calls checkout and complete for customer A's entry", "Both requests are denied with HTTP 403/404/400", async () => {
  const statuses = []
  for (const action of ["checkout", "complete"]) {
    const path = entryAction(entryA.id, action)
    const status = await request(path, { method: "POST", token: customerB.token, status: [403, 404, 400], expectJson: false })
    statuses.push(status)
  }
  // 使用同一条仍为 PENDING 的记录对比有权限的读取结果，防止 400 掩盖越权写入。
  const { entries: aEntries } = await request(myEntriesPath, { token: customerA.token })
  const { entries: bEntries } = await request(myEntriesPath, { token: customerB.token })
  const owned = aEntries.find(({ id }) => id === entryA.id)
  assert.equal(owned?.status, "PENDING", "Customer A's entry must remain pending")
  assert.ok(!owned.cart_id && !owned.order_id, "Unauthorized requests must not create a cart or order")
  assert.ok(!bEntries.some(({ id }) => id === entryA.id), "Customer B must not see customer A's entry")
  return `HTTP ${statuses.join("/")}; entry remains pending and visible only to its owner`
})

await test("GET admin statistics and entries; force draw twice", "At least two pending entries; A/B included; two winners; repeat HTTP 400/409", async () => {
  const options = { token: adminToken }
  const { campaigns } = await request(adminRafflesPath, options)
  const stats = campaigns.find(({ id }) => id === campaignId)?.stats
  assert.ok(Number.isInteger(stats?.pending) && stats.pending >= 2, "Expected at least two pending entries")
  const { entries } = await request(`${adminCampaignPath}/entries`, options)
  for (const [entry, customer] of [[entryA, customerA], [entryB, customerB]]) {
    assert.ok(entries.some(({ id, customer_id }) => id === entry.id && customer_id === customer.id), "Admin entries must include both test customers")
  }
  const draw = { ...options, method: "POST", body: { force: true } }
  const { summary } = await request(`${adminCampaignPath}/draw`, draw)
  assert.equal(summary?.won_count, 2, "Expected exactly two winners")
  const repeat = await request(`${adminCampaignPath}/draw`, { ...draw, status: [400, 409], expectJson: false })
  return `${stats.pending} pending; ${summary.won_count} winners; repeat HTTP ${repeat}`
})

await test("Winner A checks out, completes twice and rechecks stock", "WON → ORDERED; MYR 3280; same order on retry; checkout HTTP 409; stock 3 → 2", async () => {
  const { entries } = await request(myEntriesPath, { token: customerA.token })
  assert.equal(entries.find(({ id }) => id === entryA.id)?.status, "WON", "Customer A must have won")
  const checkoutPath = entryAction(entryA.id, "checkout")
  const completePath = entryAction(entryA.id, "complete")
  const options = { method: "POST", token: customerA.token }
  const checkout = await request(checkoutPath, options)
  requireId(checkout.cart?.id, "Cart ID")
  requireId(checkout.payment_collection_id, "Payment collection ID")
  requireId(checkout.provider_id, "Payment provider ID")
  assert.equal(checkout.amount_myr, 3280, "Unexpected checkout amount")
  const completed = await request(completePath, options)
  const orderId = requireId(completed.order?.id, "Order ID")
  assert.equal(completed.entry?.id, entryA.id, "Completion returned the wrong entry")
  assert.equal(completed.entry?.status, "ORDERED", "Entry must be ORDERED after completion")
  assert.equal(completed.entry?.order_id, orderId, "Entry must reference the created order")
  const repeated = await request(completePath, options)
  assert.equal(repeated.order?.id, orderId, "Completion retry must return the same order")
  assert.equal(repeated.entry?.status, "ORDERED", "Repeated completion must preserve ORDERED status")
  await request(checkoutPath, { ...options, status: 409, expectJson: false })
  const { campaign, variants } = await request(activePath)
  assert.equal(campaign?.id, campaignId, "Inventory must be checked for the same campaign")
  const quantity = variants.find(({ id }) => id === targetVariantId)?.available_quantity
  assert.equal(quantity, 2, "PRISMA / 42.0 stock must decrease by exactly one")
  return `WON → ORDERED; same order on retry; checkout HTTP 409; stock 3 → ${quantity}`
})

await test("POST admin reset; GET active raffle and admin entries", "reset=true; OPEN; PRISMA / 42.0 stock=3; all size 44.0 stock=0; no entries", async () => {
  const reset = await request(`${adminCampaignPath}/reset`, { method: "POST", token: adminToken })
  assert.equal(reset.reset, true, "Admin reset did not report success")
  const { campaign, variants } = await request(activePath)
  assert.equal(campaign?.id, campaignId, "Reset must restore the same campaign")
  assert.equal(campaign.status, "OPEN", "Reset campaign must be OPEN")
  assert.equal(variants.find(({ id }) => id === targetVariantId)?.available_quantity, 3, "Reset must restore PRISMA / 42.0 stock to three")
  const soldOut = variants.filter(({ size }) => size === "44.0")
  assert.equal(soldOut.length, 3, "Expected all three size 44.0 variants after reset")
  for (const variant of soldOut) {
    assert.equal(variant.available_quantity, 0, `Reset changed zero stock for variant ${variant.id}`)
    assert.equal(variant.sold_out, true, `Variant ${variant.id} must remain sold out`)
  }
  const { entries } = await request(`${adminCampaignPath}/entries`, { token: adminToken })
  assert.deepEqual(entries, [], "No entries should remain after reset")
  return "reset=true; OPEN; PRISMA / 42.0 stock=3; size 44.0 stock=0; entries=0"
})

const counts = Object.fromEntries(["PASS", "FAIL", "BLOCKED"].map((outcome) => [
  outcome.toLowerCase(), results.filter((result) => result.outcome === outcome).length,
]))
console.log(JSON.stringify({ total: results.length, ...counts, results }, null, 2))
if (counts.fail || counts.blocked) {
  // 等待汇总写入标准输出，避免重定向输出时被提前截断。
  await new Promise((resolve) => process.stdout.write("", resolve))
  process.exit(1)
}
