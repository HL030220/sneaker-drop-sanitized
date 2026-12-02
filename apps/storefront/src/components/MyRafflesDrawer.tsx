import { useCallback, useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { COLORWAY_META, formatMyr, normalizeColorwayKey } from "../lib/colorways"
import { storeApiFetch } from "../lib/medusa"
import type { RaffleEntry } from "../types/raffle"

interface MyRafflesDrawerProps {
  open: boolean
  onClose: () => void
  onEntriesUpdated?: () => void
}

function formatDateTime(iso?: string): string {
  if (!iso) return "--"
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return "--"
  return d.toLocaleString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  })
}

export function MyRafflesDrawer({
  open,
  onClose,
  onEntriesUpdated,
}: MyRafflesDrawerProps) {
  const navigate = useNavigate()
  const [entries, setEntries] = useState<RaffleEntry[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const loadEntries = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await storeApiFetch<{ entries: RaffleEntry[] }>("/store/raffles/entries/me")
      setEntries(res.entries ?? [])
    } catch (err) {
      setError(err instanceof Error ? err.message : "加载抽签记录失败")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (open) {
      void loadEntries()
    }
  }, [open, loadEntries])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true">
      <div
        className="fixed inset-0 bg-obsidian/75 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside className="relative z-10 w-full max-w-md h-full bg-surface border-l border-hairline flex flex-col shadow-2xl overflow-hidden">
        <div className="px-6 py-5 border-b border-hairline flex items-center justify-between gap-3">
          <div>
            <div className="font-mono text-[10px] text-cyan-400 tracking-widest uppercase">
              ALLOCATION LEDGER // MY ENTRIES
            </div>
            <h2 className="font-display text-lg font-bold text-bone mt-0.5">我的抽签记录</h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              className="px-2.5 py-1.5 bg-surface-elevated hover:bg-obsidian border border-hairline rounded font-mono text-[10px] text-bone uppercase flex items-center gap-1"
              disabled={loading}
              onClick={() => {
                void loadEntries()
                onEntriesUpdated?.()
              }}
              type="button"
            >
              <span className={`material-symbols-outlined text-xs ${loading ? "animate-spin" : ""}`}>
                refresh
              </span>
              <span>刷新状态</span>
            </button>
            <button
              className="text-ash hover:text-bone p-1 min-w-[36px] min-h-[36px] flex items-center justify-center rounded border border-transparent hover:border-hairline"
              onClick={onClose}
              type="button"
              aria-label="关闭我的抽签"
            >
              <span className="material-symbols-outlined text-lg">close</span>
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {error && (
            <div className="p-3 bg-rose-950/30 border border-rose-500/50 rounded font-mono text-xs text-rose-300">
              {error}
            </div>
          )}

          {loading && entries.length === 0 ? (
            <div className="py-12 text-center font-mono text-xs text-ash">
              正在同步抽签状态...
            </div>
          ) : entries.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <div className="font-mono text-xs text-ash">您尚未参与任何抽签活动</div>
              <button
                className="px-4 py-2 bg-surface-elevated hover:bg-obsidian border border-hairline rounded font-mono text-xs text-bone uppercase"
                onClick={onClose}
                type="button"
              >
                返回挑选尺码
              </button>
            </div>
          ) : (
            entries.map((entry) => {
              const cwKey = normalizeColorwayKey(entry.colorway)
              const cwMeta = COLORWAY_META[cwKey]
              const isExpanded = expandedId === entry.id

              return (
                <div
                  key={entry.id}
                  className={
                    entry.status === "WON"
                      ? "p-4 bg-obsidian rounded border border-cyan-400/75 space-y-3.5"
                      : "p-4 bg-obsidian rounded border border-hairline space-y-3.5"
                  }
                >
                  <div className="flex items-start gap-3.5">
                    <img
                      alt={cwMeta.displayName}
                      className="w-20 h-16 object-cover rounded-sm border border-hairline bg-surface shrink-0"
                      src={cwMeta.assets.outer}
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] text-ash uppercase truncate">
                          {entry.campaign?.drop_no ?? "DROP NO. 042"}
                        </span>
                        <span className="font-mono text-[11px] font-bold text-bone">
                          {entry.entry_code}
                        </span>
                      </div>
                      <div className="font-display font-bold text-sm text-bone truncate">
                        {entry.campaign?.title ?? cwMeta.displayName}
                      </div>
                      <div className="font-mono text-[11px] text-ash">
                        {entry.colorway} · EU {entry.size}
                      </div>
                    </div>
                  </div>

                  {/* 状态徽章与操作区 */}
                  <div className="pt-3 border-t border-hairline/70 space-y-3">
                    <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                      <span className="text-ash">提交时间：{formatDateTime(entry.created_at)}</span>

                      {entry.status === "PENDING" && (
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-cyan-950/40 text-cyan-300 border border-cyan-500/40 uppercase">
                          <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
                          WAITING FOR DRAW
                        </span>
                      )}

                      {entry.status === "LOST" && (
                        <span className="px-2 py-0.5 rounded bg-surface-elevated text-ash border border-hairline uppercase">
                          NOT SELECTED
                        </span>
                      )}

                      {entry.status === "WON" && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-400 uppercase font-bold">
                          SELECTED · 已中签
                        </span>
                      )}

                      {entry.status === "ORDERED" && (
                        <span className="px-2 py-0.5 rounded bg-emerald-950/50 text-emerald-300 border border-emerald-500/50 uppercase font-bold">
                          ORDER CONFIRMED
                          {entry.order_display_id ? ` · #${entry.order_display_id}` : ""}
                        </span>
                      )}
                    </div>

                    {entry.status === "WON" && (
                      <button
                        className="w-full py-3 min-h-[44px] bg-vermilion hover:bg-[#d8573c] text-bone font-display font-bold text-xs uppercase tracking-wider rounded transition-transform active:translate-y-[1px] flex items-center justify-center gap-2"
                        onClick={() => {
                          onClose()
                          navigate(`/checkout/${entry.id}`)
                        }}
                        type="button"
                      >
                        <span>前往 Stripe 付款 (PROCEED TO CHECKOUT)</span>
                        <span className="material-symbols-outlined text-sm">arrow_forward</span>
                      </button>
                    )}

                    {entry.status === "ORDERED" && (
                      <div className="space-y-2">
                        <button
                          className="w-full py-2 px-3 bg-surface-elevated hover:bg-surface border border-hairline rounded font-mono text-[11px] text-bone flex items-center justify-between"
                          onClick={() => setExpandedId(isExpanded ? null : entry.id)}
                          type="button"
                        >
                          <span>
                            订单号 #{entry.order_display_id ?? "--"} ·{" "}
                            {formatMyr(entry.order_total ?? 3280)} MYR
                          </span>
                          <span className="material-symbols-outlined text-sm text-ash">
                            {isExpanded ? "expand_less" : "expand_more"}
                          </span>
                        </button>

                        {isExpanded && entry.shipping_address && (
                          <div className="p-3 bg-surface rounded border border-hairline font-mono text-[11px] text-ash space-y-1">
                            <div className="text-bone">
                              收件人：{entry.shipping_address.first_name}{" "}
                              {entry.shipping_address.last_name} ({entry.shipping_address.phone})
                            </div>
                            <div>
                              地址：{entry.shipping_address.address_1}, {entry.shipping_address.city}{" "}
                              {entry.shipping_address.postal_code},{" "}
                              {entry.shipping_address.country_code.toUpperCase()}
                            </div>
                            <button
                              className="pt-1 text-cyan-400 hover:underline uppercase text-[10px]"
                              onClick={() => {
                                onClose()
                                navigate(`/checkout/${entry.id}`)
                              }}
                              type="button"
                            >
                              查看完整订单回执 →
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )
            })
          )}
        </div>
      </aside>
    </div>
  )
}
