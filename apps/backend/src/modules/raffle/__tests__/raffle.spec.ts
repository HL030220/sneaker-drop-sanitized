import { Client } from "pg"
import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, getVariantAvailability, MedusaError, Modules } from "@medusajs/framework/utils"
import { POST as enterRoute } from "../../../api/store/raffles/[campaignId]/entries/route"
import { drawRaffleWinnersWorkflow } from "../../../workflows/draw-raffle-winners"
import { enterRaffleWorkflow } from "../../../workflows/enter-raffle"
import { RAFFLE_MODULE } from ".."
import RaffleModuleService, { type RaffleCampaignWindow } from "../service"

jest.mock("pg", () => ({ Client: jest.fn() }))
jest.mock("@medusajs/framework/utils", () => ({
  ...jest.requireActual("@medusajs/framework/utils"),
  getVariantAvailability: jest.fn(),
}))
jest.mock("@medusajs/framework/workflows-sdk", () => {
  const { AsyncLocalStorage } = jest.requireActual<typeof import("node:async_hooks")>("node:async_hooks")
  const context = new AsyncLocalStorage<{ container: MedusaContainer }>()

  // 用内存适配器执行真实步骤，保留容器注入与异常传播。
  return {
    StepResponse: class { constructor(public result: unknown) {} },
    WorkflowResponse: class { constructor(public result: unknown) {} },
    createStep: (_name: string, invoke: (input: unknown, context: unknown) => Promise<{ result: unknown }>) =>
      async (input: unknown) => (await invoke(input, context.getStore())).result,
    createWorkflow: (_name: string, compose: (input: unknown) => { result: unknown }) =>
      (container: MedusaContainer) => ({
        run: ({ input }: { input: unknown }) => context.run({ container }, async () => {
          const result = await compose(input).result
          return result && typeof result === "object" && "entry" in result
            ? { result: { entry: await result.entry } }
            : { result }
        }),
      }),
  }
})

const startsAt = new Date("2026-12-01T00:00:00Z")
const endsAt = new Date("2026-12-03T00:00:00Z")
const campaign = { id: "campaign_1", product_id: "prod_1", status: "OPEN", starts_at: startsAt, ends_at: endsAt } as const
const variant = {
  id: "variant_42",
  options: [{ option: { title: "Size" }, value: "42.0" }, { option: { title: "Colorway" }, value: "PRISMA" }],
}
const input = {
  campaign_id: campaign.id,
  customer_id: "cus_1",
  variant_id: variant.id,
  shipping_address: {
    first_name: "Test", last_name: "Customer", phone: "+60123456789",
    address_1: "1 Test Street", city: "Kuala Lumpur", postal_code: "50000", country_code: "my",
  },
}

describe("RaffleModuleService.isCampaignOpen", () => {
  const service = RaffleModuleService.prototype

  it.each([
    ["before start", new Date(+startsAt - 1), false],
    ["exactly at start", startsAt, true],
    ["inside the window", new Date("2026-12-02T00:00:00Z"), true],
    ["exactly at end", endsAt, true],
    ["after end", new Date(+endsAt + 1), false],
  ] as const)("returns the expected result %s", (_label, now, expected) => {
    expect(service.isCampaignOpen(campaign, now)).toBe(expected)
  })

  it.each<RaffleCampaignWindow["status"]>(["UPCOMING", "DRAWING", "COMPLETED"])("rejects status %s inside the window", (status) => {
    expect(service.isCampaignOpen({ ...campaign, status }, startsAt)).toBe(false)
  })

  it("uses the current time for a single-instant window", () => {
    jest.useFakeTimers().setSystemTime(startsAt)
    try {
      expect(service.isCampaignOpen({ ...campaign, ends_at: startsAt })).toBe(true)
      jest.advanceTimersByTime(1)
      expect(service.isCampaignOpen({ ...campaign, ends_at: startsAt })).toBe(false)
    } finally {
      jest.useRealTimers()
    }
  })
})

function fixture() {
  const raffle = {
    retrieveRaffleCampaign: jest.fn().mockResolvedValue(campaign),
    isCampaignOpen: jest.fn().mockReturnValue(true),
    createRaffleEntries: jest.fn().mockImplementation(async (entry) => ({ ...entry, id: "entry_1" })),
  }
  const listProductVariants = jest.fn().mockResolvedValue([variant])
  const retrieveCustomer = jest.fn().mockResolvedValue({ email: "qa@example.test" })
  const query = jest.fn().mockResolvedValue({ rows: [], rowCount: 0 })
  const client = { connect: jest.fn().mockResolvedValue(undefined), query, end: jest.fn().mockResolvedValue(undefined) }
  jest.mocked(Client).mockImplementation(() => client as unknown as Client)
  const availability = jest.mocked(getVariantAvailability)
  availability.mockResolvedValue({ [variant.id]: { availability: 3, sales_channel_id: "sc_1" } })
  const services = new Map<string, unknown>([
    [RAFFLE_MODULE, raffle],
    [Modules.PRODUCT, { listProductVariants }],
    [Modules.CUSTOMER, { retrieveCustomer }],
    [Modules.SALES_CHANNEL, { listSalesChannels: jest.fn().mockResolvedValue([{ id: "sc_1" }]) }],
    [ContainerRegistrationKeys.QUERY, {}],
    [ContainerRegistrationKeys.CONFIG_MODULE, { projectConfig: {} }],
  ])
  const container = { resolve: (key: string) => services.get(key) } as unknown as MedusaContainer
  return { raffle, listProductVariants, retrieveCustomer, query, client, availability, container }
}

describe("enterRaffleWorkflow", () => {
  it("creates a pending entry with the authenticated customer's email", async () => {
    const { container, listProductVariants, query, raffle, client } = fixture()
    await expect(enterRaffleWorkflow(container).run({ input })).resolves.toMatchObject({
      result: { entry: { ...input, id: "entry_1", status: "PENDING", colorway: "PRISMA", size: "42.0",
        customer_email: "qa@example.test", entry_code: expect.stringMatching(/^KOBO-[A-F0-9]{20}$/) } },
    })
    expect(listProductVariants).toHaveBeenCalledWith({ id: variant.id, product_id: campaign.product_id }, expect.anything())
    expect(query).toHaveBeenNthCalledWith(1, expect.stringContaining("pg_advisory_lock"), [1263485519, 2])
    expect(query.mock.invocationCallOrder[0]).toBeLessThan(raffle.createRaffleEntries.mock.invocationCallOrder[0])
    expect(client.end).toHaveBeenCalledTimes(1)
  })

  it.each([0, -1, undefined])("rejects unavailable inventory (%s) without writing", async (quantity) => {
    const { container, availability, raffle, client } = fixture()
    availability.mockResolvedValue(quantity === undefined ? {} : { [variant.id]: { availability: quantity, sales_channel_id: "sc_1" } })
    await expect(enterRaffleWorkflow(container).run({ input })).rejects.toMatchObject({
      type: MedusaError.Types.NOT_ALLOWED, message: "Variant is out of stock",
    })
    expect(raffle.createRaffleEntries).not.toHaveBeenCalled()
    expect(client.end).toHaveBeenCalledTimes(1)
  })

  it.each([false, true])("rejects a closed window (closes during validation: %s)", async (closesDuringValidation) => {
    const { container, raffle } = fixture()
    raffle.isCampaignOpen.mockReturnValue(false).mockReturnValueOnce(closesDuringValidation)
    await expect(enterRaffleWorkflow(container).run({ input })).rejects.toMatchObject({ message: "Raffle is not open" })
    expect(raffle.createRaffleEntries).not.toHaveBeenCalled()
  })

  it.each([
    [[], { email: "qa@example.test" }, "Variant does not belong to this raffle"],
    [[{ id: variant.id, options: [] }], { email: "qa@example.test" }, "Variant is missing its colorway or size"],
    [[variant], { email: null }, "Customer email is required"],
  ] as const)("rejects invalid variants or customers (%#)", async (variants, customer, message) => {
    const { container, raffle, listProductVariants, retrieveCustomer } = fixture()
    listProductVariants.mockResolvedValue(variants)
    retrieveCustomer.mockResolvedValue(customer)
    await expect(enterRaffleWorkflow(container).run({ input })).rejects.toMatchObject({
      type: MedusaError.Types.INVALID_DATA, message,
    })
    expect(raffle.createRaffleEntries).not.toHaveBeenCalled()
  })

  it.each([
    { code: "23505" },
    { cause: { code: "23505" } },
    new Error("duplicate key value violates unique constraint"),
    new Error("Raffle entry with campaign and customer, already exists."),
  ])("maps duplicate writes to HTTP 409 (%#)", async (failure) => {
    const { container, raffle, client } = fixture()
    raffle.createRaffleEntries.mockRejectedValue(failure)
    const req = { scope: container, auth_context: { actor_id: input.customer_id }, params: { campaignId: campaign.id },
      validatedBody: { variant_id: input.variant_id, shipping_address: input.shipping_address } }
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() }
    await enterRoute(req as unknown as Parameters<typeof enterRoute>[0], res as unknown as Parameters<typeof enterRoute>[1])
    expect(res.status).toHaveBeenCalledWith(409)
    expect(res.json).toHaveBeenCalledWith({ type: MedusaError.Types.CONFLICT, message: "You have already entered this raffle" })
    expect(client.end).toHaveBeenCalledTimes(1)
  })

  it("propagates unrelated database errors", async () => {
    const { container, raffle } = fixture()
    const failure = Object.assign(new Error("Database write failed"), { code: "08006" })
    raffle.createRaffleEntries.mockRejectedValue(failure)
    await expect(enterRaffleWorkflow(container).run({ input })).rejects.toBe(failure)
  })
})

describe("drawRaffleWinnersWorkflow", () => {
  it("partitions every entry once and caps winners by variant inventory", async () => {
    const { container, query, availability } = fixture()
    const groups = { variant_42: ["a", "b", "c"], variant_43: ["d"], variant_44: ["e"], missing_stock: ["f"] }
    const rows = Object.entries(groups).flatMap(([variant_id, ids]) => ids.map((id) => ({ id, variant_id })))
    availability.mockResolvedValue({
      variant_42: { availability: 2.9, sales_channel_id: "sc_1" },
      variant_43: { availability: 3, sales_channel_id: "sc_1" },
      variant_44: { availability: -1, sales_channel_id: "sc_1" },
    })
    query.mockImplementation(async (sql: string) => {
      if (sql.includes("SET status = 'DRAWING'")) return { rowCount: 1 }
      if (sql.includes("FOR UPDATE")) return { rows }
      return { rowCount: 0 }
    })

    await expect(drawRaffleWinnersWorkflow(container).run({ input: { campaign_id: campaign.id, force: true } })).resolves.toEqual({
      result: { total_entries: 6, won_count: 3, lost_count: 3, breakdown_by_variant: [
        { variant_id: "variant_42", available_quantity: 2, won_count: 2, lost_count: 1 },
        { variant_id: "variant_43", available_quantity: 3, won_count: 1, lost_count: 0 },
        { variant_id: "variant_44", available_quantity: 0, won_count: 0, lost_count: 1 },
        { variant_id: "missing_stock", available_quantity: 0, won_count: 0, lost_count: 1 },
      ] },
    })
    const [, [winners]] = query.mock.calls.find(([sql]) => sql.includes("SET status = 'WON'"))!
    const [, [losers]] = query.mock.calls.find(([sql]) => sql.includes("SET status = 'LOST'"))!
    expect(winners).toContain("d")
    expect(losers).toEqual(expect.arrayContaining(["e", "f"]))
    expect([...winners, ...losers].sort()).toEqual(rows.map(({ id }) => id).sort())
    expect(query.mock.calls.map(([sql]) => sql)).toEqual([
      expect.stringContaining("pg_advisory_lock"), "BEGIN", expect.stringContaining("SET status = 'DRAWING'"),
      expect.stringContaining("FOR UPDATE"), expect.stringContaining("SET status = 'WON'"),
      expect.stringContaining("SET status = 'LOST'"), expect.stringContaining("SET status = 'COMPLETED'"), "COMMIT",
    ])
  })

  it.each([
    ["OPEN", false], ["UPCOMING", true], ["DRAWING", true], ["COMPLETED", true],
  ] as const)("rolls back when the state transition is rejected (%s, force=%s)", async (status, force) => {
    const { container, raffle, query, client, availability } = fixture()
    availability.mockClear()
    raffle.retrieveRaffleCampaign.mockResolvedValue({ ...campaign, status })
    await expect(drawRaffleWinnersWorkflow(container).run({ input: { campaign_id: campaign.id, ...(force && { force }) } }))
      .rejects.toMatchObject({ type: MedusaError.Types.CONFLICT, message: "Raffle is not open or its entry window has not ended" })
    expect(query).toHaveBeenNthCalledWith(3, expect.stringMatching(/status = 'OPEN'\s+AND \(\$2::boolean OR ends_at < clock_timestamp\(\)\)/), [campaign.id, force])
    expect(query.mock.calls.map(([sql]) => sql)).toEqual([
      expect.stringContaining("pg_advisory_lock"), "BEGIN", expect.stringContaining("SET status = 'DRAWING'"), "ROLLBACK",
    ])
    expect(availability).not.toHaveBeenCalled()
    expect(client.end).toHaveBeenCalledTimes(1)
  })

  it("serializes concurrent draws and only commits the first one under the mocked lock", async () => {
    const { container } = fixture()
    let releaseFirst: () => void = () => undefined
    const firstSessionEnded = new Promise<void>((resolve) => { releaseFirst = resolve })
    let status: RaffleCampaignWindow["status"] = "OPEN"
    const clientFor = (turn: number) => ({
      connect: jest.fn().mockResolvedValue(undefined),
      end: jest.fn(async () => { if (turn === 1) releaseFirst() }),
      query: jest.fn(async (sql: string) => {
        if (sql.includes("pg_advisory_lock") && turn === 2) await firstSessionEnded
        if (sql.includes("SET status = 'DRAWING'")) {
          if (status !== "OPEN") return { rowCount: 0 }
          status = "DRAWING"
          return { rowCount: 1 }
        }
        if (sql === "COMMIT") status = "COMPLETED"
        return { rows: [] }
      }),
    })

    // 第二个会话等待第一个会话关闭并释放咨询锁。
    const first = clientFor(1)
    const second = clientFor(2)
    jest.mocked(Client).mockImplementationOnce(() => first as unknown as Client)
      .mockImplementationOnce(() => second as unknown as Client)
    const run = () => drawRaffleWinnersWorkflow(container).run({ input: { campaign_id: campaign.id, force: true } })
    const [winner, retry] = await Promise.allSettled([run(), run()])
    expect(winner).toMatchObject({ status: "fulfilled", value: { result: { total_entries: 0, won_count: 0, lost_count: 0 } } })
    expect(retry).toMatchObject({ status: "rejected", reason: { type: MedusaError.Types.CONFLICT } })
    expect(first.query).toHaveBeenLastCalledWith("COMMIT")
    expect(second.query).toHaveBeenLastCalledWith("ROLLBACK")
    expect(first.end).toHaveBeenCalledTimes(1)
    expect(second.end).toHaveBeenCalledTimes(1)
  })

  it("rolls back if writing the draw result fails", async () => {
    const { container, query, client } = fixture()
    const failure = new Error("Failed to write winners")
    query.mockResolvedValueOnce({}).mockResolvedValueOnce({}).mockResolvedValueOnce({ rowCount: 1 })
      .mockResolvedValueOnce({ rows: [] }).mockRejectedValueOnce(failure)
    await expect(drawRaffleWinnersWorkflow(container).run({ input: { campaign_id: campaign.id } })).rejects.toBe(failure)
    expect(query).toHaveBeenLastCalledWith("ROLLBACK")
    expect(query).not.toHaveBeenCalledWith("COMMIT")
    expect(client.end).toHaveBeenCalledTimes(1)
  })
})
