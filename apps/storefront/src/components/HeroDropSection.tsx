import { useEffect, useMemo, useState } from "react"
import { COLORWAY_META, EU_TO_US_SIZE, formatMyr } from "../lib/colorways"
import type {
  ActiveRaffleResponse,
  ColorwayKey,
  RaffleVariant,
} from "../types/raffle"
import { SneakerStage } from "./SneakerStage"

interface HeroDropSectionProps {
  data: ActiveRaffleResponse | null
  loading: boolean
  error: string | null
  colorway: ColorwayKey
  selectedVariantId: string | null
  onColorwayChange: (cw: ColorwayKey) => void
  onSelectVariant: (variant: RaffleVariant) => void
  onPrimaryAction: () => void
  isAuthenticated: boolean
}

function formatEndsAt(iso?: string): string {
  if (!iso) return "--"
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return "--"
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())} (GMT+8)`
}

function useCountdown(endsAt?: string) {
  const [remainingMs, setRemainingMs] = useState<number>(() => {
    if (!endsAt) return 0
    return Math.max(0, new Date(endsAt).getTime() - Date.now())
  })

  useEffect(() => {
    if (!endsAt) {
      setRemainingMs(0)
      return
    }
    const update = () => {
      setRemainingMs(Math.max(0, new Date(endsAt).getTime() - Date.now()))
    }
    update()
    const timer = window.setInterval(update, 1000)
    return () => window.clearInterval(timer)
  }, [endsAt])

  const totalSeconds = Math.floor(remainingMs / 1000)
  const days = Math.floor(totalSeconds / 86400)
  const hours = Math.floor((totalSeconds % 86400) / 3600)
  const mins = Math.floor((totalSeconds % 3600) / 60)
  const secs = totalSeconds % 60
  return {
    days: String(days).padStart(2, "0"),
    hours: String(hours).padStart(2, "0"),
    mins: String(mins).padStart(2, "0"),
    secs: String(secs).padStart(2, "0"),
    expired: remainingMs <= 0,
  }
}

export function HeroDropSection({
  data,
  loading,
  error,
  colorway,
  selectedVariantId,
  onColorwayChange,
  onSelectVariant,
  onPrimaryAction,
  isAuthenticated,
}: HeroDropSectionProps) {
  const cwMeta = COLORWAY_META[colorway]
  const campaign = data?.campaign
  const myEntry = data?.my_entry ?? null
  const countdown = useCountdown(campaign?.ends_at)

  const colorwayVariants = useMemo(() => {
    if (!data?.variants) return []
    return data.variants
      .filter((v) => (v.colorway ?? "").toUpperCase() === cwMeta.code)
      .sort((a, b) => Number(a.size ?? 0) - Number(b.size ?? 0))
  }, [data?.variants, cwMeta.code])

  const selectedVariant = useMemo(() => {
    return (
      colorwayVariants.find((v) => v.id === selectedVariantId) ??
      colorwayVariants.find((v) => !v.sold_out) ??
      colorwayVariants[0] ??
      null
    )
  }, [colorwayVariants, selectedVariantId])

  const priceMyr = selectedVariant?.price_myr ?? 3280
  const isOpen = campaign?.status === "OPEN" && !countdown.expired
  const totalAvailableForColorway = colorwayVariants.reduce(
    (sum, item) => sum + item.available_quantity,
    0,
  )

  let ctaLabel = "立即参与抽签 (ENTER ALLOCATION DRAW)"
  let ctaDisabled = false
  if (myEntry) {
    ctaLabel = `查看我的抽签凭据 (#${myEntry.entry_code})`
  } else if (!isOpen) {
    ctaLabel = "本期抽签已结束"
    ctaDisabled = true
  } else if (!selectedVariant || selectedVariant.sold_out) {
    ctaLabel = "当前所选尺码已售罄"
    ctaDisabled = true
  } else if (!isAuthenticated) {
    ctaLabel = "登录后参与抽签 (SIGN IN TO ENTER)"
  }

  return (
    <section
      className="w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-12 py-8 lg:py-14"
      id="current-drop"
    >
      {/* 顶部真实状态面包屑 */}
      <div className="flex flex-wrap items-center justify-between pb-6 mb-8 border-b border-hairline gap-4 font-mono text-[11px] tracking-widest text-ash uppercase">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-bone">
            {campaign?.drop_no ?? "DROP NO. 042"} · LIVE ALLOCATION
          </span>
          <span className="text-hairline">/</span>
          <span className="text-cyan-400">COLORWAY: {cwMeta.code}</span>
          <span className="text-hairline">/</span>
          <span>QUOTA: {campaign?.total_quota ?? 500} PAIRS</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="hidden sm:inline">PROVENANCE: TOKYO DESIGN LAB · ARCHIVE SPEC</span>
          <span className="px-2 py-0.5 bg-surface text-bone rounded border border-hairline">
            IN-STOCK ({cwMeta.code}): {totalAvailableForColorway} PAIRS
          </span>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-surface border border-vermilion/60 rounded font-mono text-xs text-rose-300">
          无法加载发售数据：{error}
        </div>
      )}

      {/* 12 列非对称主布局 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        {/* 左栏 5 列 */}
        <div className="lg:col-span-5 flex flex-col space-y-6">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <div
              className={
                isOpen
                  ? "inline-flex items-center gap-2 px-3 py-1 bg-surface border border-cyan-500/30 rounded"
                  : "inline-flex items-center gap-2 px-3 py-1 bg-surface border border-hairline rounded"
              }
            >
              <span
                className={
                  isOpen
                    ? "w-2 h-2 rounded-full bg-cyan-400 animate-pulse"
                    : "w-2 h-2 rounded-full bg-ash"
                }
              />
              <span
                className={
                  isOpen
                    ? "font-mono text-[11px] font-medium tracking-wider text-cyan-300 uppercase"
                    : "font-mono text-[11px] font-medium tracking-wider text-ash uppercase"
                }
              >
                {isOpen ? "STATUS: LIVE RAFFLE / 抽签进行中" : `STATUS: ${campaign?.status ?? "CLOSED"}`}
              </span>
            </div>
            <span className="font-mono text-xs text-ash tracking-widest uppercase">
              {campaign?.drop_no ?? "DROP NO. 042"} — 全球限量 {campaign?.total_quota ?? 500} 双
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="font-mono text-xs text-ash tracking-[0.2em] uppercase">
              {cwMeta.subhead}
            </div>
            <h1
              className={`font-display font-bold text-4xl sm:text-5xl lg:text-[3.25rem] tracking-[-0.03em] leading-[1.05] bg-gradient-to-r ${cwMeta.titleGradient} bg-clip-text text-transparent transition-all duration-500`}
            >
              {cwMeta.displayName}
            </h1>
            <div
              className={`font-mono text-[11px] ${cwMeta.accentTextClass} tracking-widest transition-colors duration-300`}
            >
              {cwMeta.seriesCode}
            </div>
          </div>

          <p className="text-ash font-body text-xs sm:text-[13px] leading-[1.6] max-w-[62ch]">
            由 KŌBŌ 工坊与高分子光学复合材料实验室历时 22 个月联合研发。解构几何雕塑轮廓，采用液态电镀变色微涂层、多色偏光虹彩织物与全透光渐变聚氨酯缓冲中底，重新定义先锋运动鞋履的美学张力与结构性能。
          </p>

          {/* 实时倒计时（由 campaign.ends_at 驱动） */}
          <div className="bg-surface p-4 rounded border border-hairline space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs font-mono">
              <span className="text-ash uppercase tracking-wider">
                抽签截止倒计时 · {formatEndsAt(campaign?.ends_at)}
              </span>
              <span className={isOpen ? "text-cyan-400 font-bold" : "text-ash font-bold"}>
                {isOpen ? "LIVE TELEMETRY" : "ENDED"}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2 text-center font-mono">
              {[
                { label: "DAYS", value: countdown.days, accent: "text-bone" },
                { label: "HOURS", value: countdown.hours, accent: "text-bone" },
                { label: "MINS", value: countdown.mins, accent: "text-bone" },
                { label: "SECS", value: countdown.secs, accent: "text-rose-400" },
              ].map((cell) => (
                <div
                  key={cell.label}
                  className="bg-surface-elevated py-2.5 rounded border border-hairline/80"
                >
                  <span className={`block font-display text-xl sm:text-2xl font-bold ${cell.accent}`}>
                    {cell.value}
                  </span>
                  <span className="text-[9px] uppercase tracking-widest text-ash">
                    {cell.label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* 价格展示 */}
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-hairline pb-4">
            <div>
              <div className="font-mono text-[10px] tracking-widest text-ash uppercase">
                OFFICIAL ALLOCATION PRICE
              </div>
              <div className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-bone">
                {formatMyr(priceMyr)}{" "}
                <span className="font-mono text-sm font-normal text-ash">MYR</span>
              </div>
            </div>
            <div className="text-right">
              <span className="inline-block font-mono text-[10px] text-ash bg-surface-elevated px-2 py-1 rounded border border-hairline">
                含定制铝合金展示箱 · 保价免邮
              </span>
            </div>
          </div>

          {/* 动态尺码矩阵（由 Medusa 实时库存驱动） */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-bone uppercase tracking-wider">
                选择抽签鞋码 // SPECIFY SIZE ({cwMeta.code})
              </span>
              <span className="text-[11px] text-ash">EU / US STANDARD</span>
            </div>

            {loading ? (
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-14 bg-surface-elevated rounded border border-hairline animate-pulse"
                  />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2" data-testid="size-selector-grid">
                {colorwayVariants.map((variant) => {
                  const sizeLabel = variant.size ?? "-"
                  const usLabel = EU_TO_US_SIZE[sizeLabel] ?? ""
                  const isSelected = selectedVariant?.id === variant.id && !variant.sold_out

                  if (variant.sold_out) {
                    return (
                      <button
                        key={variant.id}
                        className="size-sold-out flex flex-col items-center justify-center py-2.5 px-1 min-h-[54px] bg-surface/60 border border-hairline/50 rounded text-center opacity-45 cursor-not-allowed"
                        disabled
                        title={`EU ${sizeLabel} 已售罄`}
                        type="button"
                      >
                        <span className="font-mono text-xs font-bold text-ash line-through">
                          {sizeLabel}
                        </span>
                        <span className="font-mono text-[9px] text-rose-400/90 uppercase">
                          SOLD OUT
                        </span>
                      </button>
                    )
                  }

                  return (
                    <button
                      key={variant.id}
                      className={
                        isSelected
                          ? "flex flex-col items-center justify-center py-2.5 px-1 min-h-[54px] bg-surface-elevated border-2 border-cyan-400 rounded transition-all text-center relative overflow-hidden"
                          : "flex flex-col items-center justify-center py-2.5 px-1 min-h-[54px] bg-surface-elevated hover:bg-surface border border-hairline hover:border-ash/50 rounded transition-all text-center"
                      }
                      onClick={() => onSelectVariant(variant)}
                      type="button"
                    >
                      {isSelected && (
                        <span className="absolute top-0 right-0 w-2 h-2 bg-cyan-400 rounded-bl-sm" />
                      )}
                      <span
                        className={
                          isSelected
                            ? "font-mono text-xs font-bold text-cyan-300"
                            : "font-mono text-xs font-bold text-bone"
                        }
                      >
                        {sizeLabel}
                      </span>
                      <span
                        className={
                          isSelected
                            ? "font-mono text-[9px] text-cyan-400"
                            : "font-mono text-[9px] text-ash"
                        }
                      >
                        {usLabel || `余 ${variant.available_quantity}`}
                      </span>
                    </button>
                  )
                })}
              </div>
            )}

            <div className="flex flex-wrap justify-between items-center gap-1 text-[10px] font-mono text-ash pt-0.5">
              <span>● 标准专业包裹鞋楦 (ARCH TIGHT FIT)</span>
              <span className="text-cyan-400/90">
                {selectedVariant
                  ? `当前已选：${cwMeta.code} / EU ${selectedVariant.size} · 实时配额 ${selectedVariant.available_quantity} 双`
                  : "请选择可用尺码"}
              </span>
            </div>
          </div>

          {/* 主 CTA 按钮 + 3 条真实抽签规则 */}
          <div className="space-y-3 pt-2">
            <button
              className={
                ctaDisabled
                  ? "w-full bg-surface-elevated text-ash border border-hairline font-display font-bold text-sm tracking-wider uppercase py-4 px-6 min-h-[52px] rounded flex items-center justify-center gap-2.5 cursor-not-allowed"
                  : myEntry
                    ? "w-full bg-surface-elevated hover:bg-surface text-cyan-300 border border-cyan-400/60 font-display font-bold text-sm tracking-wider uppercase py-4 px-6 min-h-[52px] rounded transition-transform active:translate-y-[1px] flex items-center justify-center gap-2.5"
                    : "w-full bg-vermilion hover:bg-[#d8573c] text-bone font-display font-bold text-sm tracking-wider uppercase py-4 px-6 min-h-[52px] rounded transition-transform active:translate-y-[1px] flex items-center justify-center gap-2.5"
              }
              disabled={ctaDisabled}
              onClick={onPrimaryAction}
              type="button"
            >
              <span>{ctaLabel}</span>
              <span className="material-symbols-outlined text-base">
                {myEntry ? "confirmation_number" : "arrow_forward"}
              </span>
            </button>

            <div className="grid grid-cols-3 gap-2 pt-1 font-mono text-[10px] text-ash tracking-wide text-center">
              <div className="p-2 bg-surface rounded border border-hairline/60">
                <span className="text-cyan-400 block mb-0.5 font-bold">● 账号限抽 1 签</span>
                <span>DB 唯一校验</span>
              </div>
              <div className="p-2 bg-surface rounded border border-hairline/60">
                <span className="text-purple-400 block mb-0.5 font-bold">● 中签后结算</span>
                <span>Stripe 安全支付</span>
              </div>
              <div className="p-2 bg-surface rounded border border-hairline/60">
                <span className="text-rose-400 block mb-0.5 font-bold">● 服务端随机抽选</span>
                <span>按尺码库存分配</span>
              </div>
            </div>
          </div>
        </div>

        {/* 右栏 7 列：3D/2D 展台 */}
        <div className="lg:col-span-7">
          <SneakerStage colorway={colorway} onColorwayChange={onColorwayChange} />
        </div>
      </div>
    </section>
  )
}
