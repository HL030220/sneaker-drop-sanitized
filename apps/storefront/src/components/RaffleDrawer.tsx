import { useEffect, useMemo, useState, type FormEvent } from "react"
import { useAuth } from "../contexts/AuthContext"
import { COLORWAY_META, formatMyr } from "../lib/colorways"
import { ApiError, storeApiFetch } from "../lib/medusa"
import type {
  ColorwayKey,
  RaffleCampaign,
  RaffleEntry,
  RaffleVariant,
  ShippingAddressInput,
} from "../types/raffle"

const SAVED_ADDRESS_KEY = "kobo_last_shipping_address"

interface RaffleDrawerProps {
  open: boolean
  onClose: () => void
  campaign: RaffleCampaign | null
  colorway: ColorwayKey
  variants: RaffleVariant[]
  selectedVariantId: string | null
  onSelectVariant: (variant: RaffleVariant) => void
  onSubmitted: (entry: RaffleEntry) => void
  onOpenMyRaffles: () => void
}

function loadSavedAddress(): Partial<ShippingAddressInput> {
  try {
    const raw = window.localStorage.getItem(SAVED_ADDRESS_KEY)
    if (!raw) return {}
    return JSON.parse(raw) as Partial<ShippingAddressInput>
  } catch {
    return {}
  }
}

export function RaffleDrawer({
  open,
  onClose,
  campaign,
  colorway,
  variants,
  selectedVariantId,
  onSelectVariant,
  onSubmitted,
  onOpenMyRaffles,
}: RaffleDrawerProps) {
  const { customer } = useAuth()
  const cwMeta = COLORWAY_META[colorway]

  const availableSameColorVariants = useMemo(
    () =>
      variants
        .filter((v) => (v.colorway ?? "").toUpperCase() === cwMeta.code && !v.sold_out)
        .sort((a, b) => Number(a.size ?? 0) - Number(b.size ?? 0)),
    [variants, cwMeta.code],
  )

  const currentVariant = useMemo(
    () =>
      availableSameColorVariants.find((v) => v.id === selectedVariantId) ??
      availableSameColorVariants[0] ??
      null,
    [availableSameColorVariants, selectedVariantId],
  )

  const [form, setForm] = useState<ShippingAddressInput>({
    first_name: "",
    last_name: "",
    phone: "",
    address_1: "",
    city: "",
    postal_code: "",
    country_code: "my",
  })
  const [rulesOpen, setRulesOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [receipt, setReceipt] = useState<RaffleEntry | null>(null)

  useEffect(() => {
    if (!open) return
    setError(null)
    setReceipt(null)
    const saved = loadSavedAddress()
    setForm((prev) => ({
      first_name: saved.first_name || customer?.first_name || prev.first_name || "",
      last_name: saved.last_name || customer?.last_name || prev.last_name || "",
      phone: saved.phone || prev.phone || "",
      address_1: saved.address_1 || prev.address_1 || "",
      city: saved.city || prev.city || "",
      postal_code: saved.postal_code || prev.postal_code || "",
      country_code: saved.country_code || "my",
    }))
  }, [open, customer])

  if (!open) return null

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!campaign || !currentVariant) {
      setError("请选择有效尺码后再提交")
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      const payload = {
        variant_id: currentVariant.id,
        shipping_address: {
          ...form,
          country_code: form.country_code.trim().toLowerCase() || "my",
        },
      }
      const res = await storeApiFetch<{ entry: RaffleEntry }>(
        `/store/raffles/${campaign.id}/entries`,
        {
          method: "POST",
          body: JSON.stringify(payload),
        },
      )
      try {
        window.localStorage.setItem(SAVED_ADDRESS_KEY, JSON.stringify(payload.shipping_address))
      } catch {
        // 忽略本地存储写入失败
      }
      setReceipt(res.entry)
      onSubmitted(res.entry)
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setError("当前账号已参与本期抽签（每账号限抽 1 签），请前往「我的抽签」查看凭据。")
      } else {
        setError(err instanceof Error ? err.message : "提交抽签失败，请检查表单后重试")
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true">
      <div
        className="fixed inset-0 bg-obsidian/75 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside className="relative z-10 w-full max-w-md h-full bg-surface border-l border-hairline flex flex-col shadow-2xl overflow-hidden">
        <div className="px-6 py-5 border-b border-hairline flex items-center justify-between">
          <div>
            <div className="font-mono text-[10px] text-cyan-400 tracking-widest uppercase">
              {campaign?.drop_no ?? "DROP NO. 042"} // RAFFLE ENTRY
            </div>
            <h2 className="font-display text-lg font-bold text-bone mt-0.5">
              {receipt ? "抽签登记成功" : "登记参与限量抽签"}
            </h2>
          </div>
          <button
            className="text-ash hover:text-bone p-1 min-w-[36px] min-h-[36px] flex items-center justify-center rounded border border-transparent hover:border-hairline"
            onClick={onClose}
            type="button"
            aria-label="关闭抽签抽屉"
          >
            <span className="material-symbols-outlined text-lg">close</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {receipt ? (
            <div className="space-y-5">
              <div className="p-5 bg-obsidian border border-cyan-400/60 rounded space-y-4">
                <div className="flex items-center justify-between font-mono text-[10px] uppercase">
                  <span className="text-cyan-400 tracking-widest">ENTRY CONFIRMED</span>
                  <span className="px-2 py-0.5 rounded bg-cyan-950/50 text-cyan-300 border border-cyan-500/40">
                    PENDING DRAW
                  </span>
                </div>
                <div>
                  <div className="font-mono text-[10px] text-ash uppercase">抽签凭据编号</div>
                  <div className="font-mono text-2xl font-bold text-bone tracking-wider mt-1">
                    {receipt.entry_code}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 pt-3 border-t border-hairline font-mono text-xs">
                  <div>
                    <span className="block text-[10px] text-ash uppercase">配色</span>
                    <span className="text-bone font-bold">{receipt.colorway}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-ash uppercase">尺码</span>
                    <span className="text-bone font-bold">EU {receipt.size}</span>
                  </div>
                </div>
              </div>

              <p className="text-xs text-ash leading-relaxed font-body">
                您的登记已落库生效，当前不产生任何扣款。待后台开奖后，可在「我的抽签」实时查看中签状态并完成 Stripe 结算。
              </p>

              <div className="flex flex-col gap-2.5">
                <button
                  className="w-full py-3.5 min-h-[46px] bg-vermilion hover:bg-[#d8573c] text-bone font-display font-bold text-sm uppercase tracking-wider rounded transition-transform active:translate-y-[1px]"
                  onClick={() => {
                    onClose()
                    onOpenMyRaffles()
                  }}
                  type="button"
                >
                  前往我的抽签 (MY RAFFLES)
                </button>
                <button
                  className="w-full py-3 min-h-[44px] bg-surface-elevated hover:bg-obsidian text-bone border border-hairline font-mono text-xs uppercase tracking-wider rounded"
                  onClick={onClose}
                  type="button"
                >
                  返回展台
                </button>
              </div>
            </div>
          ) : (
            <form className="space-y-5" id="raffle-entry-form" onSubmit={handleSubmit}>
              {/* 模块 1：已选规格卡片 + 同配色快速切码 */}
              <div className="p-4 bg-obsidian border border-hairline rounded space-y-3.5">
                <div className="flex items-center gap-3.5">
                  <img
                    alt={cwMeta.displayName}
                    className="w-20 h-16 object-cover rounded-sm border border-hairline bg-surface shrink-0"
                    src={cwMeta.assets.outer}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="font-mono text-[10px] text-cyan-400 uppercase tracking-wider">
                      {cwMeta.code} · {cwMeta.nameZh}
                    </div>
                    <div className="font-display font-bold text-bone text-base truncate">
                      {cwMeta.displayName}
                    </div>
                    <div className="font-mono text-xs text-ash mt-0.5">
                      {formatMyr(currentVariant?.price_myr ?? 3280)} MYR · 保价免邮
                    </div>
                  </div>
                </div>

                <div className="pt-2.5 border-t border-hairline/70 space-y-2">
                  <div className="flex items-center justify-between font-mono text-[10px] text-ash uppercase">
                    <span>确认尺码 / SIZE</span>
                    <span className="text-cyan-300">
                      {currentVariant ? `EU ${currentVariant.size}` : "无可用尺码"}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {availableSameColorVariants.map((variant) => {
                      const active = variant.id === currentVariant?.id
                      return (
                        <button
                          key={variant.id}
                          className={
                            active
                              ? "px-2.5 py-1.5 rounded border border-cyan-400 bg-cyan-950/40 text-cyan-300 font-mono text-xs font-bold"
                              : "px-2.5 py-1.5 rounded border border-hairline bg-surface-elevated text-bone hover:border-ash/50 font-mono text-xs"
                          }
                          onClick={() => onSelectVariant(variant)}
                          type="button"
                        >
                          EU {variant.size}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>

              {/* 模块 2：标准收货地址表单 */}
              <div className="space-y-3">
                <div className="font-mono text-[11px] text-bone uppercase tracking-wider">
                  收货信息 // SHIPPING ADDRESS
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block space-y-1">
                    <span className="font-mono text-[10px] text-ash uppercase">名 / First Name</span>
                    <input
                      className="w-full bg-obsidian border border-hairline rounded px-3 py-2 text-sm text-bone focus:border-cyan-400 focus:ring-0"
                      onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                      placeholder="Wei"
                      required
                      type="text"
                      value={form.first_name}
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="font-mono text-[10px] text-ash uppercase">姓 / Last Name</span>
                    <input
                      className="w-full bg-obsidian border border-hairline rounded px-3 py-2 text-sm text-bone focus:border-cyan-400 focus:ring-0"
                      onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                      placeholder="Lin"
                      required
                      type="text"
                      value={form.last_name}
                    />
                  </label>
                </div>

                <label className="block space-y-1">
                  <span className="font-mono text-[10px] text-ash uppercase">联系电话 / Phone</span>
                  <input
                    className="w-full bg-obsidian border border-hairline rounded px-3 py-2 text-sm text-bone focus:border-cyan-400 focus:ring-0"
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+60 12 345 6789"
                    required
                    type="tel"
                    value={form.phone}
                  />
                </label>

                <label className="block space-y-1">
                  <span className="font-mono text-[10px] text-ash uppercase">
                    详细地址 / Street Address
                  </span>
                  <input
                    className="w-full bg-obsidian border border-hairline rounded px-3 py-2 text-sm text-bone focus:border-cyan-400 focus:ring-0"
                    onChange={(e) => setForm({ ...form, address_1: e.target.value })}
                    placeholder="88 Jalan Bukit Bintang, Pavilion Residences"
                    required
                    type="text"
                    value={form.address_1}
                  />
                </label>

                <div className="grid grid-cols-3 gap-3">
                  <label className="block space-y-1 col-span-1">
                    <span className="font-mono text-[10px] text-ash uppercase">城市 / City</span>
                    <input
                      className="w-full bg-obsidian border border-hairline rounded px-3 py-2 text-sm text-bone focus:border-cyan-400 focus:ring-0"
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                      placeholder="Kuala Lumpur"
                      required
                      type="text"
                      value={form.city}
                    />
                  </label>
                  <label className="block space-y-1 col-span-1">
                    <span className="font-mono text-[10px] text-ash uppercase">邮编 / Postal</span>
                    <input
                      className="w-full bg-obsidian border border-hairline rounded px-3 py-2 text-sm text-bone focus:border-cyan-400 focus:ring-0"
                      onChange={(e) => setForm({ ...form, postal_code: e.target.value })}
                      placeholder="55100"
                      required
                      type="text"
                      value={form.postal_code}
                    />
                  </label>
                  <label className="block space-y-1 col-span-1">
                    <span className="font-mono text-[10px] text-ash uppercase">国家 / Country</span>
                    <select
                      className="w-full bg-obsidian border border-hairline rounded px-2.5 py-2 text-sm text-bone focus:border-cyan-400 focus:ring-0"
                      onChange={(e) => setForm({ ...form, country_code: e.target.value })}
                      value={form.country_code}
                    >
                      <option value="my">Malaysia (MY)</option>
                      <option value="sg">Singapore (SG)</option>
                    </select>
                  </label>
                </div>
              </div>

              {/* 模块 3：精简规则折叠条 */}
              <div className="border border-hairline rounded bg-obsidian/70">
                <button
                  className="w-full px-3.5 py-2.5 flex items-center justify-between font-mono text-[11px] text-ash hover:text-bone"
                  onClick={() => setRulesOpen((prev) => !prev)}
                  type="button"
                >
                  <span>抽签规则说明 // RAFFLE RULES</span>
                  <span className="material-symbols-outlined text-sm">
                    {rulesOpen ? "expand_less" : "expand_more"}
                  </span>
                </button>
                {rulesOpen && (
                  <div className="px-3.5 pb-3 pt-1 text-xs text-ash leading-relaxed border-t border-hairline/70">
                    每账号限抽 1 签（由数据库唯一索引保障），登记时不预扣款；中签后请在「我的抽签」中通过 Stripe Demo 完成结算。
                  </div>
                )}
              </div>

              {error && (
                <div className="p-3 bg-rose-950/30 border border-rose-500/50 rounded font-mono text-xs text-rose-300">
                  {error}
                </div>
              )}
            </form>
          )}
        </div>

        {!receipt && (
          <div className="px-6 py-4 border-t border-hairline bg-surface">
            <button
              className="w-full py-3.5 min-h-[48px] bg-vermilion hover:bg-[#d8573c] text-bone font-display font-bold text-sm uppercase tracking-wider rounded transition-transform active:translate-y-[1px] disabled:opacity-50"
              disabled={submitting || !currentVariant}
              form="raffle-entry-form"
              type="submit"
            >
              {submitting ? "正在提交登记..." : "确认提交抽签登记 (SUBMIT ENTRY)"}
            </button>
          </div>
        )}
      </aside>
    </div>
  )
}
