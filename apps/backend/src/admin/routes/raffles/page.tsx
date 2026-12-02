import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Sparkles } from "@medusajs/icons"
import { Badge, Button, Container, Heading, Table, Text } from "@medusajs/ui"
import { useEffect, useRef, useState } from "react"

const statLabels = {
  total: "总报名数",
  pending: "待开奖",
  won: "已中签",
  lost: "未中签",
  ordered: "已成单",
} as const

const statusColors = {
  UPCOMING: "grey",
  OPEN: "green",
  DRAWING: "orange",
  COMPLETED: "blue",
  PENDING: "orange",
  WON: "green",
  LOST: "grey",
  ORDERED: "blue",
} as const

type Campaign = {
  id: string
  drop_no: string
  title: string
  status: "UPCOMING" | "OPEN" | "DRAWING" | "COMPLETED"
  stats: Record<keyof typeof statLabels, number>
}

type Entry = {
  id: string
  entry_code: string
  customer_email: string
  colorway: string
  size: string
  status: "PENDING" | "WON" | "LOST" | "ORDERED"
  order_id: string | null
}

type DrawResponse = {
  summary: { total_entries: number; won_count: number; lost_count: number }
}

type Action = "draw" | "reset"

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, { ...options, credentials: "include" })

  if (!response.ok) {
    const body = await response.json().catch(() => null)
    throw new Error(body?.message || `Request failed (HTTP ${response.status})`)
  }

  return response.json()
}

export default function RafflesPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [selectedId, setSelectedId] = useState("")
  const [entryData, setEntryData] = useState<{ campaignId: string; entries: Entry[] }>()
  const [loading, setLoading] = useState(true)
  const [refreshVersion, setRefreshVersion] = useState(0)
  const [action, setAction] = useState<Action | null>(null)
  const [loadError, setLoadError] = useState("")
  const [actionError, setActionError] = useState("")
  const [notice, setNotice] = useState("")
  const actionInProgress = useRef(false)
  const campaign = campaigns.find(({ id }) => id === selectedId) ?? campaigns[0]
  const entries = entryData?.campaignId === campaign?.id ? entryData?.entries ?? [] : []
  const busy = loading || action !== null

  useEffect(() => {
    const controller = new AbortController()

    async function load() {
      try {
        const options = { signal: controller.signal }
        const { campaigns: nextCampaigns } = await request<{ campaigns: Campaign[] }>(
          "/admin/raffles",
          options,
        )
        if (controller.signal.aborted) return

        const current = nextCampaigns.find(({ id }) => id === selectedId) ?? nextCampaigns[0]
        setCampaigns(nextCampaigns)
        setEntryData(undefined)

        if (current) {
          const { entries: nextEntries } = await request<{ entries: Entry[] }>(
            `/admin/raffles/${encodeURIComponent(current.id)}/entries`,
            options,
          )
          if (controller.signal.aborted) return
          setEntryData({ campaignId: current.id, entries: nextEntries })
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setLoadError(error instanceof Error ? error.message : "Failed to load raffle data")
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    void load()
    return () => controller.abort()
  }, [refreshVersion, selectedId])

  function refresh() {
    setLoadError("")
    setLoading(true)
    setRefreshVersion((version) => version + 1)
  }

  async function runAction(nextAction: Action) {
    if (!campaign || busy || actionInProgress.current) return

    const drawing = nextAction === "draw"
    const label = drawing ? "强制开奖" : "重置演示数据"
    if (!window.confirm(`要对 ${campaign.drop_no} 执行「${label}」吗？`)) return
    if (!window.confirm(`请再次确认对 ${campaign.drop_no} 执行「${label}」。`)) return

    actionInProgress.current = true
    setAction(nextAction)
    setActionError("")
    setNotice("")

    try {
      const url = `/admin/raffles/${encodeURIComponent(campaign.id)}/${nextAction}`
      if (drawing) {
        const { summary } = await request<DrawResponse>(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ force: true }),
        })
        setNotice(
          `${campaign.drop_no} 开奖完成。共 ${summary.total_entries} 条报名，${summary.won_count} 条中签，${summary.lost_count} 条未中签。`,
        )
      } else {
        await request<unknown>(url, { method: "POST" })
        setNotice(`${campaign.drop_no} 的演示数据已重置。`)
      }
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Raffle action failed")
    } finally {
      refresh()
      actionInProgress.current = false
      setAction(null)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <Container className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Heading>Raffles</Heading>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" disabled={busy} onClick={refresh}>
              Refresh
            </Button>
            <Button disabled={busy || !campaign} onClick={() => void runAction("draw")}>
              Execute Draw (Force)
            </Button>
            <Button
              variant="danger"
              disabled={busy || !campaign}
              onClick={() => void runAction("reset")}
            >
              Reset Demo
            </Button>
          </div>
        </div>

        {actionError && (
          <div role="alert" className="rounded-md bg-ui-bg-subtle p-3 text-ui-fg-error">
            操作失败。{actionError}
          </div>
        )}
        {loadError && (
          <div role="alert" className="rounded-md bg-ui-bg-subtle p-3 text-ui-fg-error">
            加载失败。{loadError}
          </div>
        )}
        {notice && <div role="status" className="rounded-md bg-ui-bg-subtle p-3">{notice}</div>}
        {busy && (
          <Text role="status">
            {action === "draw" ? "正在开奖…" : action === "reset" ? "正在重置…" : "正在加载…"}
          </Text>
        )}

        {campaign && (
          <>
            <div className="flex flex-wrap items-center gap-3">
              <label htmlFor="raffle-campaign">活动</label>
              <select
                id="raffle-campaign"
                className="rounded-md border border-ui-border-base bg-ui-bg-field px-3 py-2"
                disabled={busy}
                value={campaign.id}
                onChange={(event) => {
                  setLoadError("")
                  setActionError("")
                  setNotice("")
                  setLoading(true)
                  setSelectedId(event.target.value)
                }}
              >
                {campaigns.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.drop_no} · {item.title}
                  </option>
                ))}
              </select>
              <Badge color={statusColors[campaign.status]}>{campaign.status}</Badge>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {(Object.keys(statLabels) as Array<keyof typeof statLabels>).map((key) => (
                <div key={key} className="rounded-md border border-ui-border-base p-3">
                  <Text size="small" className="text-ui-fg-subtle">{statLabels[key]}</Text>
                  <Heading level="h3">{campaign.stats[key]}</Heading>
                </div>
              ))}
            </div>
          </>
        )}

        {!busy && !loadError && !campaign && <Text>暂无抽签活动。</Text>}
      </Container>

      {campaign && (
        <Container className="flex flex-col gap-3">
          <Heading level="h2">报名记录</Heading>
          {!loading && entryData?.campaignId === campaign.id && (
            entries.length === 0 ? <Text>暂无报名记录。</Text> : (
              <div className="overflow-x-auto">
                <Table>
                  <Table.Header>
                    <Table.Row>
                      <Table.HeaderCell>报名编号</Table.HeaderCell>
                      <Table.HeaderCell>邮箱</Table.HeaderCell>
                      <Table.HeaderCell>配色 / 尺码</Table.HeaderCell>
                      <Table.HeaderCell>状态</Table.HeaderCell>
                      <Table.HeaderCell>订单号</Table.HeaderCell>
                    </Table.Row>
                  </Table.Header>
                  <Table.Body>
                    {entries.map((entry) => (
                      <Table.Row key={entry.id}>
                        <Table.Cell>{entry.entry_code}</Table.Cell>
                        <Table.Cell>{entry.customer_email}</Table.Cell>
                        <Table.Cell>{entry.colorway} / {entry.size}</Table.Cell>
                        <Table.Cell>
                          <Badge color={statusColors[entry.status]}>{entry.status}</Badge>
                        </Table.Cell>
                        <Table.Cell>
                          {entry.order_id ? (
                            <a className="text-ui-fg-interactive underline" href={`/app/orders/${entry.order_id}`}>
                              {entry.order_id}
                            </a>
                          ) : "—"}
                        </Table.Cell>
                      </Table.Row>
                    ))}
                  </Table.Body>
                </Table>
              </div>
            )
          )}
        </Container>
      )}
    </div>
  )
}

export const config = defineRouteConfig({
  label: "Raffles",
  icon: Sparkles,
})
