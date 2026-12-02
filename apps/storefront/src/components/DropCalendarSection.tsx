import { useState } from "react"
import { useAuth } from "../contexts/AuthContext"
import { storeApiFetch } from "../lib/medusa"
import type { CalendarDropItem } from "../types/raffle"

interface DropCalendarSectionProps {
  drops: CalendarDropItem[]
  loading: boolean
  onReminderSuccess: (productId: string) => void
}

export function DropCalendarSection({
  drops,
  loading,
  onReminderSuccess,
}: DropCalendarSectionProps) {
  const { customer } = useAuth()
  const [submittingId, setSubmittingId] = useState<string | null>(null)
  const [guestPromptId, setGuestPromptId] = useState<string | null>(null)
  const [guestEmail, setGuestEmail] = useState("")
  const [feedback, setFeedback] = useState<{ id: string; text: string; isError?: boolean } | null>(
    null,
  )

  const submitReminder = async (productId: string, email?: string) => {
    setSubmittingId(productId)
    setFeedback(null)
    try {
      await storeApiFetch<{ reminded: boolean }>("/store/raffles/reminders", {
        method: "POST",
        body: JSON.stringify(email ? { product_id: productId, email } : { product_id: productId }),
      })
      setGuestPromptId(null)
      setGuestEmail("")
      onReminderSuccess(productId)
      setFeedback({ id: productId, text: "已设置发售提醒" })
    } catch (err) {
      setFeedback({
        id: productId,
        text: err instanceof Error ? err.message : "设置提醒失败，请稍后重试",
        isError: true,
      })
    } finally {
      setSubmittingId(null)
    }
  }

  const handleRemindClick = (drop: CalendarDropItem) => {
    if (drop.reminded) return
    if (customer) {
      void submitReminder(drop.product_id)
    } else {
      setGuestPromptId((prev) => (prev === drop.product_id ? null : drop.product_id))
      setFeedback(null)
    }
  }

  return (
    <section
      className="w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-12 py-16 border-t border-hairline"
      id="drop-calendar"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between pb-8 border-b border-hairline gap-4">
        <div>
          <span className="font-mono text-xs text-ash tracking-widest uppercase">
            SCHEDULED REPOSITORIES
          </span>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-bone uppercase mt-1">
            近期发售日程与限量档案 // DROP CALENDAR
          </h2>
        </div>
        <div className="flex items-center gap-2 font-mono text-xs text-ash">
          <span>TIMEZONE: GMT+8</span>
          <span className="text-hairline">|</span>
          <span className="text-cyan-400">LIVE BACKEND SCHEDULE</span>
        </div>
      </div>

      <div className="overflow-x-auto mt-6">
        <table className="w-full text-left font-mono text-xs border-collapse min-w-[680px]">
          <thead>
            <tr className="border-b border-hairline text-ash uppercase text-[11px]">
              <th className="py-4 px-4 font-normal">DROP NO. / 序号</th>
              <th className="py-4 px-4 font-normal">MODEL SPECIFICATION / 鞋型名称</th>
              <th className="py-4 px-4 font-normal">ALLOTMENT / 发行量</th>
              <th className="py-4 px-4 font-normal">RELEASE DATE / 发售时间</th>
              <th className="py-4 px-4 font-normal text-right">ACTION / 操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline">
            {loading ? (
              <tr>
                <td className="py-8 px-4 text-ash text-center" colSpan={5}>
                  正在加载发售日历...
                </td>
              </tr>
            ) : drops.length === 0 ? (
              <tr>
                <td className="py-8 px-4 text-ash text-center" colSpan={5}>
                  暂无排期记录
                </td>
              </tr>
            ) : (
              drops.map((drop) => {
                const isSoldOut = drop.status === "SOLD_OUT"
                const isSubmitting = submittingId === drop.product_id
                const showGuestInput = guestPromptId === drop.product_id

                return (
                  <tr
                    key={drop.product_id}
                    className={
                      isSoldOut
                        ? "opacity-50 hover:opacity-75 transition-opacity"
                        : "hover:bg-surface/60 transition-colors"
                    }
                  >
                    <td
                      className={
                        isSoldOut
                          ? "py-4 px-4 font-bold text-ash whitespace-nowrap"
                          : "py-4 px-4 font-bold text-bone whitespace-nowrap"
                      }
                    >
                      {drop.drop_no}
                    </td>
                    <td className="py-4 px-4">
                      <span
                        className={
                          isSoldOut
                            ? "font-display font-medium text-ash block text-sm"
                            : "font-display font-semibold text-bone block text-sm"
                        }
                      >
                        {drop.title}
                      </span>
                      {drop.subtitle && (
                        <span className="text-ash text-[10px]">{drop.subtitle}</span>
                      )}
                    </td>
                    <td className="py-4 px-4 text-ash whitespace-nowrap">
                      {drop.allotment ?? "--"}
                    </td>
                    <td
                      className={
                        isSoldOut
                          ? "py-4 px-4 text-ash whitespace-nowrap"
                          : "py-4 px-4 text-bone font-medium whitespace-nowrap"
                      }
                    >
                      {drop.release_at ?? "--"}
                    </td>
                    <td className="py-4 px-4 text-right">
                      {isSoldOut ? (
                        <span className="inline-block px-3 py-1.5 bg-obsidian text-ash rounded border border-hairline text-[11px] uppercase tracking-wider">
                          已售罄 (SOLD OUT)
                        </span>
                      ) : drop.reminded ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-cyan-950/30 text-cyan-300 rounded border border-cyan-400/50 text-[11px] uppercase tracking-wider">
                          <span className="material-symbols-outlined text-sm">check_circle</span>
                          <span>已设置提醒</span>
                        </span>
                      ) : (
                        <div className="inline-flex flex-col items-end gap-2">
                          <button
                            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] bg-surface-elevated hover:bg-bone hover:text-obsidian text-bone rounded border border-hairline transition-colors text-[11px] uppercase tracking-wider disabled:opacity-50"
                            disabled={isSubmitting}
                            onClick={() => handleRemindClick(drop)}
                            type="button"
                          >
                            <span className="material-symbols-outlined text-sm">notifications</span>
                            <span>{isSubmitting ? "提交中..." : "预约提醒 (REMIND)"}</span>
                          </button>

                          {showGuestInput && (
                            <form
                              className="flex items-center gap-1.5"
                              onSubmit={(e) => {
                                e.preventDefault()
                                if (guestEmail.trim()) {
                                  void submitReminder(drop.product_id, guestEmail.trim())
                                }
                              }}
                            >
                              <input
                                className="bg-obsidian text-xs font-mono text-bone px-2.5 py-1.5 rounded border border-hairline focus:border-cyan-400 focus:ring-0 w-48"
                                onChange={(e) => setGuestEmail(e.target.value)}
                                placeholder="输入邮箱接收提醒"
                                required
                                type="email"
                                value={guestEmail}
                              />
                              <button
                                className="px-2.5 py-1.5 bg-vermilion text-bone rounded text-[11px] uppercase tracking-wider hover:bg-[#d8573c]"
                                disabled={isSubmitting}
                                type="submit"
                              >
                                确认
                              </button>
                            </form>
                          )}

                          {feedback && feedback.id === drop.product_id && (
                            <span
                              className={
                                feedback.isError
                                  ? "text-[10px] text-rose-400"
                                  : "text-[10px] text-cyan-300"
                              }
                            >
                              {feedback.text}
                            </span>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}
