import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js"
import { useCallback, useEffect, useState, type FormEvent } from "react"
import { Link, useParams, useSearchParams } from "react-router-dom"
import { AuthModal } from "../components/AuthModal"
import { useAuth } from "../contexts/AuthContext"
import { COLORWAY_META, formatMyr, normalizeColorwayKey } from "../lib/colorways"
import { ApiError, storeApiFetch } from "../lib/medusa"
import { getStripePromise } from "../lib/stripe"
import type {
  CheckoutPrepareResponse,
  CompleteOrderResponse,
  RaffleEntry,
} from "../types/raffle"

interface StripePaymentFormProps {
  entryId: string
  amountMyr: number
  onCompleted: (result: CompleteOrderResponse) => void
}

function StripePaymentForm({ entryId, amountMyr, onCompleted }: StripePaymentFormProps) {
  const stripe = useStripe()
  const elements = useElements()
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!stripe || !elements) return

    setSubmitting(true)
    setError(null)
    try {
      const { error: stripeError, paymentIntent } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: `${window.location.origin}/checkout/${entryId}`,
        },
        redirect: "if_required",
      })

      if (stripeError) {
        setError(stripeError.message || "Stripe 支付未能完成，请检查卡信息")
        return
      }

      if (
        paymentIntent &&
        (paymentIntent.status === "succeeded" || paymentIntent.status === "requires_capture")
      ) {
        const result = await storeApiFetch<CompleteOrderResponse>(
          `/store/raffles/entries/${entryId}/complete`,
          { method: "POST" },
        )
        onCompleted(result)
      } else {
        setError(`支付状态尚未完成：${paymentIntent?.status ?? "unknown"}`)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "成单请求失败，请稍后重试")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className="space-y-5" onSubmit={handleSubmit}>
      <div className="p-4 bg-obsidian border border-hairline rounded">
        <PaymentElement />
      </div>

      {error && (
        <div className="p-3 bg-rose-950/30 border border-rose-500/50 rounded font-mono text-xs text-rose-300">
          {error}
        </div>
      )}

      <button
        className="w-full py-4 min-h-[52px] bg-vermilion hover:bg-[#d8573c] text-bone font-display font-bold text-sm uppercase tracking-wider rounded transition-transform active:translate-y-[1px] disabled:opacity-50"
        disabled={!stripe || submitting}
        type="submit"
      >
        {submitting ? "正在确认支付并生成订单..." : `确认支付 ${formatMyr(amountMyr)} MYR`}
      </button>
    </form>
  )
}

export function CheckoutPage() {
  const { entryId } = useParams<{ entryId: string }>()
  const [searchParams, setSearchParams] = useSearchParams()
  const { customer, loading: authLoading } = useAuth()

  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [checkoutData, setCheckoutData] = useState<CheckoutPrepareResponse | null>(null)
  const [completed, setCompleted] = useState<CompleteOrderResponse | null>(null)
  const [completingFallback, setCompletingFallback] = useState(false)
  const [copiedCard, setCopiedCard] = useState(false)

  const completeOrder = useCallback(async (id: string) => {
    const res = await storeApiFetch<CompleteOrderResponse>(`/store/raffles/entries/${id}/complete`, {
      method: "POST",
    })
    setCompleted(res)
    return res
  }, [])

  const initCheckout = useCallback(async () => {
    if (!entryId || !customer) {
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)

    try {
      // 重定向兜底：Stripe 3DS / redirect 返回后自动完成订单
      const redirectSecret = searchParams.get("payment_intent_client_secret")
      const redirectStatus = searchParams.get("redirect_status")
      if (redirectSecret && redirectStatus === "succeeded") {
        await completeOrder(entryId)
        setSearchParams({}, { replace: true })
        return
      }

      const prepared = await storeApiFetch<CheckoutPrepareResponse>(
        `/store/raffles/entries/${entryId}/checkout`,
        { method: "POST" },
      )
      setCheckoutData(prepared)
    } catch (err) {
      // 幂等处理：若该中签记录已完成下单或购物车已完成，直接读取订单回执
      if (err instanceof ApiError && err.status === 409) {
        try {
          await completeOrder(entryId)
          return
        } catch {
          const { entries } = await storeApiFetch<{ entries: RaffleEntry[] }>(
            "/store/raffles/entries/me",
          )
          const found = entries.find((item) => item.id === entryId && item.status === "ORDERED")
          if (found) {
            setCompleted({
              entry: found,
              order: {
                id: found.order_id ?? found.id,
                display_id: found.order_display_id ?? 0,
                total: found.order_total ?? 3280,
                currency_code: found.currency_code ?? "myr",
                created_at: found.created_at ?? new Date().toISOString(),
                shipping_address: found.shipping_address,
              },
            })
            return
          }
        }
      }
      setError(err instanceof Error ? err.message : "无法初始化结算信息")
    } finally {
      setLoading(false)
    }
  }, [entryId, customer, searchParams, setSearchParams, completeOrder])

  useEffect(() => {
    if (authLoading) return
    void initCheckout()
  }, [authLoading, initCheckout])

  const entry = completed?.entry ?? checkoutData?.entry ?? null
  const cwMeta = COLORWAY_META[normalizeColorwayKey(entry?.colorway)]
  const amountMyr =
    completed?.order.summary?.current_order_total ??
    completed?.order.total ??
    checkoutData?.amount_myr ??
    3280
  const stripePromise = getStripePromise()
  const canRenderStripeElements =
    checkoutData?.provider_id === "pp_stripe_stripe" &&
    Boolean(checkoutData.client_secret) &&
    Boolean(stripePromise)

  const handleCopyCard = async () => {
    try {
      await navigator.clipboard.writeText("4242424242424242")
      setCopiedCard(true)
      window.setTimeout(() => setCopiedCard(false), 1800)
    } catch {
      // 忽略剪贴板权限受限
    }
  }

  return (
    <div className="min-h-screen bg-obsidian text-bone flex flex-col">
      {/* 精简顶部导航 */}
      <header className="h-16 border-b border-hairline bg-obsidian/90 backdrop-blur-xl">
        <div className="h-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-12 flex items-center justify-between">
          <Link className="flex items-center gap-2.5" to="/">
            <span className="font-display font-bold tracking-tight text-bone text-base uppercase">
              KOBO ARCHIVE
            </span>
            <span className="font-mono text-[10px] tracking-widest text-ash uppercase px-1.5 py-0.5 border border-hairline rounded">
              CHECKOUT
            </span>
          </Link>
          <Link
            className="font-mono text-xs text-ash hover:text-bone uppercase tracking-wider flex items-center gap-1.5"
            to="/"
          >
            <span className="material-symbols-outlined text-sm">arrow_back</span>
            <span>返回首页</span>
          </Link>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-12 py-10 lg:py-14">
        {authLoading || loading ? (
          <div className="py-24 text-center font-mono text-xs text-ash">
            正在校验中签资格并准备安全支付会话...
          </div>
        ) : !customer ? (
          <div className="max-w-md mx-auto p-8 bg-surface border border-hairline rounded text-center space-y-5">
            <div className="font-mono text-xs text-cyan-400 uppercase tracking-widest">
              AUTHENTICATION REQUIRED
            </div>
            <h1 className="font-display text-xl font-bold text-bone">请先登录中签账号</h1>
            <p className="text-xs text-ash leading-relaxed">
              该结算链接仅限中签本人访问。登录后系统将自动载入您的中签鞋款与专属支付通道。
            </p>
            <button
              className="w-full py-3 bg-vermilion hover:bg-[#d8573c] text-bone font-display font-bold text-sm uppercase tracking-wider rounded"
              onClick={() => setAuthModalOpen(true)}
              type="button"
            >
              登录账号 (SIGN IN)
            </button>
          </div>
        ) : error ? (
          <div className="max-w-lg mx-auto p-8 bg-surface border border-rose-500/40 rounded space-y-4">
            <div className="font-mono text-xs text-rose-400 uppercase tracking-widest">
              CHECKOUT UNAVAILABLE
            </div>
            <h1 className="font-display text-xl font-bold text-bone">无法进入结算流程</h1>
            <p className="font-mono text-xs text-ash leading-relaxed">{error}</p>
            <Link
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-surface-elevated hover:bg-obsidian border border-hairline rounded font-mono text-xs text-bone uppercase"
              to="/"
            >
              返回首页
            </Link>
          </div>
        ) : completed ? (
          /* 订单确认回执视图 */
          <div className="max-w-2xl mx-auto bg-surface border border-emerald-500/50 rounded p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-hairline">
              <div>
                <div className="font-mono text-[10px] text-emerald-400 tracking-widest uppercase">
                  ORDER CONFIRMED // ALLOCATION FULFILLED
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-bone mt-1">
                  支付成功，订单已生成
                </h1>
              </div>
              <span className="px-3 py-1 bg-emerald-950/50 text-emerald-300 border border-emerald-500/50 rounded font-mono text-xs font-bold">
                ORDER #{completed.order.display_id}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center p-4 bg-obsidian rounded border border-hairline">
              <img
                alt={cwMeta.displayName}
                className="sm:col-span-4 w-full aspect-[16/10] object-cover rounded-sm border border-hairline"
                src={cwMeta.assets.outer}
              />
              <div className="sm:col-span-8 space-y-2 font-mono text-xs">
                <div className="font-display text-base font-bold text-bone">
                  {cwMeta.displayName}
                </div>
                <div className="text-ash">
                  配色：{completed.entry.colorway} · 尺码：EU {completed.entry.size}
                </div>
                <div className="text-ash">抽签凭据：{completed.entry.entry_code}</div>
                <div className="text-cyan-300 font-bold">
                  实付总额：{formatMyr(amountMyr)} MYR（含保价免邮）
                </div>
              </div>
            </div>

            {(completed.order.shipping_address || completed.entry.shipping_address) && (
              <div className="p-4 bg-obsidian rounded border border-hairline font-mono text-xs space-y-1.5">
                <div className="text-[10px] text-ash uppercase tracking-wider">
                  SHIPPING DESTINATION // 收货地址
                </div>
                {(() => {
                  const addr = completed.order.shipping_address ?? completed.entry.shipping_address
                  if (!addr) return null
                  return (
                    <>
                      <div className="text-bone">
                        {addr.first_name} {addr.last_name} · {addr.phone}
                      </div>
                      <div className="text-ash">
                        {addr.address_1}, {addr.city} {addr.postal_code},{" "}
                        {addr.country_code.toUpperCase()}
                      </div>
                    </>
                  )
                })()}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                className="px-6 py-3 bg-vermilion hover:bg-[#d8573c] text-bone font-display font-bold text-sm uppercase tracking-wider rounded"
                to="/"
              >
                返回首页
              </Link>
              <Link
                className="px-5 py-3 bg-surface-elevated hover:bg-obsidian border border-hairline text-bone font-mono text-xs uppercase tracking-wider rounded"
                to="/?panel=my-raffles"
              >
                查看我的抽签
              </Link>
            </div>
          </div>
        ) : (
          /* 左右两栏暗黑建筑风结算布局 */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* 左栏 5 列：订单摘要 */}
            <div className="lg:col-span-5 bg-surface border border-hairline rounded p-6 space-y-5">
              <div className="border-b border-hairline pb-4">
                <div className="font-mono text-[10px] text-cyan-400 tracking-widest uppercase">
                  WINNING ALLOCATION SUMMARY
                </div>
                <h1 className="font-display text-xl font-bold text-bone mt-1">中签订单摘要</h1>
              </div>

              <div className="space-y-3">
                <div className="rounded overflow-hidden border border-hairline bg-obsidian aspect-[16/10]">
                  <img
                    alt={cwMeta.displayName}
                    className="w-full h-full object-cover"
                    src={cwMeta.assets.outer}
                  />
                </div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-display font-bold text-lg text-bone">
                      {cwMeta.displayName}
                    </div>
                    <div className="font-mono text-xs text-ash mt-0.5">
                      配色：{entry?.colorway} · 尺码：EU {entry?.size}
                    </div>
                  </div>
                  <span className="font-mono text-[11px] px-2 py-0.5 bg-obsidian border border-hairline rounded text-cyan-300">
                    {entry?.entry_code}
                  </span>
                </div>
              </div>

              {entry?.shipping_address && (
                <div className="p-3.5 bg-obsidian rounded border border-hairline font-mono text-xs space-y-1">
                  <div className="text-[10px] text-ash uppercase tracking-wider">收货地址确认</div>
                  <div className="text-bone">
                    {entry.shipping_address.first_name} {entry.shipping_address.last_name} ·{" "}
                    {entry.shipping_address.phone}
                  </div>
                  <div className="text-ash">
                    {entry.shipping_address.address_1}, {entry.shipping_address.city}{" "}
                    {entry.shipping_address.postal_code},{" "}
                    {entry.shipping_address.country_code.toUpperCase()}
                  </div>
                </div>
              )}

              <div className="space-y-2 pt-3 border-t border-hairline font-mono text-xs">
                <div className="flex justify-between text-ash">
                  <span>发售定价</span>
                  <span className="text-bone">{formatMyr(amountMyr)} MYR</span>
                </div>
                <div className="flex justify-between text-ash">
                  <span>Standard Insured Express (保价免邮)</span>
                  <span className="text-cyan-300">RM 0</span>
                </div>
                <div className="flex justify-between items-baseline pt-3 border-t border-hairline text-sm">
                  <span className="text-bone font-bold uppercase">应付总额</span>
                  <span className="font-display text-xl font-bold text-bone">
                    {formatMyr(amountMyr)}{" "}
                    <span className="font-mono text-xs font-normal text-ash">MYR</span>
                  </span>
                </div>
              </div>
            </div>

            {/* 右栏 7 列：Stripe Demo 支付区 */}
            <div className="lg:col-span-7 bg-surface border border-hairline rounded p-6 space-y-5">
              <div className="border-b border-hairline pb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-mono text-[10px] text-cyan-400 tracking-widest uppercase">
                    PAYMENT GATEWAY // DEMO CHECKOUT
                  </div>
                  <h2 className="font-display text-xl font-bold text-bone mt-1">
                    Stripe 测试模式结算
                  </h2>
                </div>
                <span className="font-mono text-[10px] px-2.5 py-1 rounded bg-obsidian border border-hairline text-ash uppercase">
                  PROVIDER: {checkoutData?.provider_id ?? "UNKNOWN"}
                </span>
              </div>

              {canRenderStripeElements && checkoutData?.client_secret && stripePromise ? (
                <>
                  {/* Stripe Test Card 快捷提示框 */}
                  <div className="p-4 bg-obsidian border border-cyan-500/35 rounded space-y-2 font-mono text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-cyan-400 font-bold tracking-wider uppercase">
                        STRIPE TEST MODE // DEMO CARD
                      </span>
                      <button
                        className="px-2.5 py-1 bg-surface-elevated hover:bg-surface border border-hairline rounded text-[10px] text-bone uppercase"
                        onClick={() => void handleCopyCard()}
                        type="button"
                      >
                        {copiedCard ? "已复制卡号" : "复制测试卡号"}
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] text-ash pt-1">
                      <div>
                        卡号：<span className="text-bone">4242 4242 4242 4242</span>
                      </div>
                      <div>
                        有效期：<span className="text-bone">12 / 28</span>
                      </div>
                      <div>
                        CVC：<span className="text-bone">424</span>
                      </div>
                    </div>
                  </div>

                  <Elements
                    options={{
                      clientSecret: checkoutData.client_secret,
                      appearance: {
                        theme: "night",
                        variables: {
                          colorPrimary: "#06B6D4",
                          colorBackground: "#16161A",
                          colorText: "#F4F3EF",
                          borderRadius: "4px",
                        },
                      },
                    }}
                    stripe={stripePromise}
                  >
                    <StripePaymentForm
                      amountMyr={amountMyr}
                      entryId={entryId!}
                      onCompleted={setCompleted}
                    />
                  </Elements>
                </>
              ) : (
                /* 未配置真实 Stripe Test Key 时的本地回退结算体验 */
                <div className="space-y-5">
                  <div className="p-4 bg-obsidian border border-amber-400/40 rounded space-y-2 font-mono text-xs">
                    <div className="text-amber-300 font-bold uppercase tracking-wider">
                      LOCAL DEMO PAYMENT FALLBACK // 未配置 Stripe 测试密钥
                    </div>
                    <p className="text-ash font-body leading-relaxed">
                      当前本地环境尚未配置有效的 Stripe `sk_test_...` / `pk_test_...`
                      密钥，后端已自动回退至 Medusa 系统默认支付通道（`{checkoutData?.provider_id}`）。您可直接点击下方按钮完成演示支付、真实扣减库存并生成正式订单。
                    </p>
                  </div>

                  <button
                    className="w-full py-4 min-h-[52px] bg-vermilion hover:bg-[#d8573c] text-bone font-display font-bold text-sm uppercase tracking-wider rounded transition-transform active:translate-y-[1px] disabled:opacity-50"
                    disabled={completingFallback}
                    onClick={async () => {
                      if (!entryId) return
                      setCompletingFallback(true)
                      setError(null)
                      try {
                        await completeOrder(entryId)
                      } catch (err) {
                        setError(err instanceof Error ? err.message : "完成订单失败")
                      } finally {
                        setCompletingFallback(false)
                      }
                    }}
                    type="button"
                  >
                    {completingFallback
                      ? "正在扣减库存并生成订单..."
                      : `确认完成演示支付 ${formatMyr(amountMyr)} MYR`}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      <AuthModal
        hint="请登录中签账号以继续结算"
        onClose={() => setAuthModalOpen(false)}
        onSuccess={() => {
          void initCheckout()
        }}
        open={authModalOpen}
      />
    </div>
  )
}
