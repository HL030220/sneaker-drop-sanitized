import { useCallback, useEffect, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { AuthModal } from "../components/AuthModal"
import { CraftsmanshipSection } from "../components/CraftsmanshipSection"
import { DropCalendarSection } from "../components/DropCalendarSection"
import { Footer } from "../components/Footer"
import { Header } from "../components/Header"
import { HeroDropSection } from "../components/HeroDropSection"
import { MyRafflesDrawer } from "../components/MyRafflesDrawer"
import { RaffleDrawer } from "../components/RaffleDrawer"
import { useAuth } from "../contexts/AuthContext"
import { COLORWAY_META } from "../lib/colorways"
import { storeApiFetch } from "../lib/medusa"
import type {
  ActiveRaffleResponse,
  CalendarDropItem,
  ColorwayKey,
  RaffleVariant,
} from "../types/raffle"

export function HomePage() {
  const { customer, loading: authLoading } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()

  const [activeData, setActiveData] = useState<ActiveRaffleResponse | null>(null)
  const [activeLoading, setActiveLoading] = useState(true)
  const [activeError, setActiveError] = useState<string | null>(null)

  const [calendarDrops, setCalendarDrops] = useState<CalendarDropItem[]>([])
  const [calendarLoading, setCalendarLoading] = useState(true)

  const [colorway, setColorway] = useState<ColorwayKey>("prisma")
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null)

  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [authHint, setAuthHint] = useState<string | undefined>(undefined)
  const [pendingAction, setPendingAction] = useState<"raffle" | "my-raffles" | null>(null)
  const [raffleDrawerOpen, setRaffleDrawerOpen] = useState(false)
  const [myRafflesOpen, setMyRafflesOpen] = useState(false)

  const fetchActive = useCallback(async () => {
    setActiveError(null)
    try {
      const res = await storeApiFetch<ActiveRaffleResponse>("/store/raffles/active")
      setActiveData(res)
    } catch (err) {
      setActiveError(err instanceof Error ? err.message : "Failed to load active raffle")
    } finally {
      setActiveLoading(false)
    }
  }, [])

  const fetchCalendar = useCallback(async () => {
    try {
      const res = await storeApiFetch<{ drops: CalendarDropItem[] }>("/store/raffles/calendar")
      setCalendarDrops(res.drops ?? [])
    } catch {
      // 日历加载失败不阻断主发售区
    } finally {
      setCalendarLoading(false)
    }
  }, [])

  useEffect(() => {
    if (authLoading) return
    void fetchActive()
    void fetchCalendar()
  }, [authLoading, customer?.id, fetchActive, fetchCalendar])

  // 配色变化或数据加载后，自动选中该配色下默认可用尺码（优先 42.0）
  useEffect(() => {
    if (!activeData?.variants) return
    const code = COLORWAY_META[colorway].code
    const list = activeData.variants.filter(
      (v) => (v.colorway ?? "").toUpperCase() === code && !v.sold_out,
    )
    if (!list.length) {
      setSelectedVariantId(null)
      return
    }
    setSelectedVariantId((prev) => {
      if (prev && list.some((v) => v.id === prev)) return prev
      return list.find((v) => v.size === "42.0")?.id ?? list[0].id
    })
  }, [activeData?.variants, colorway])

  // 支持 /?panel=raffle 或 /?panel=my-raffles 直达
  useEffect(() => {
    if (authLoading) return
    const panel = searchParams.get("panel")
    if (panel === "raffle") {
      if (customer) {
        setRaffleDrawerOpen(true)
      } else {
        setPendingAction("raffle")
        setAuthHint("登录后将自动打开抽签登记面板")
        setAuthModalOpen(true)
      }
      setSearchParams({}, { replace: true })
    } else if (panel === "my-raffles") {
      if (customer) {
        setMyRafflesOpen(true)
      } else {
        setPendingAction("my-raffles")
        setAuthHint("登录后查看您的抽签记录")
        setAuthModalOpen(true)
      }
      setSearchParams({}, { replace: true })
    }
  }, [authLoading, customer, searchParams, setSearchParams])

  const handlePrimaryAction = () => {
    if (activeData?.my_entry) {
      setMyRafflesOpen(true)
      return
    }
    if (!customer) {
      setPendingAction("raffle")
      setAuthHint("请先登录或注册账号，完成后自动进入抽签登记")
      setAuthModalOpen(true)
      return
    }
    setRaffleDrawerOpen(true)
  }

  const handleOpenMyRaffles = () => {
    if (!customer) {
      setPendingAction("my-raffles")
      setAuthHint("请先登录以查看您的抽签凭据与中签状态")
      setAuthModalOpen(true)
      return
    }
    setMyRafflesOpen(true)
  }

  const handleSelectVariant = (variant: RaffleVariant) => {
    setSelectedVariantId(variant.id)
  }

  return (
    <div className="min-h-screen bg-obsidian text-bone flex flex-col">
      <Header
        campaignStatus={activeData?.campaign.status}
        onOpenAuth={() => {
          setPendingAction(null)
          setAuthHint(undefined)
          setAuthModalOpen(true)
        }}
        onOpenMyRaffles={handleOpenMyRaffles}
      />

      <main className="flex-1 w-full pt-16">
        <HeroDropSection
          colorway={colorway}
          data={activeData}
          error={activeError}
          isAuthenticated={Boolean(customer)}
          loading={activeLoading}
          onColorwayChange={setColorway}
          onPrimaryAction={handlePrimaryAction}
          onSelectVariant={handleSelectVariant}
          selectedVariantId={selectedVariantId}
        />

        <CraftsmanshipSection colorway={colorway} />

        <DropCalendarSection
          drops={calendarDrops}
          loading={calendarLoading}
          onReminderSuccess={(productId) => {
            setCalendarDrops((prev) =>
              prev.map((item) =>
                item.product_id === productId ? { ...item, reminded: true } : item,
              ),
            )
          }}
        />
      </main>

      <Footer onOpenMyRaffles={handleOpenMyRaffles} />

      <AuthModal
        hint={authHint}
        onClose={() => {
          setAuthModalOpen(false)
          setAuthHint(undefined)
        }}
        onSuccess={() => {
          const next = pendingAction
          setPendingAction(null)
          void fetchActive()
          void fetchCalendar()
          if (next === "raffle") {
            setRaffleDrawerOpen(true)
          } else if (next === "my-raffles") {
            setMyRafflesOpen(true)
          }
        }}
        open={authModalOpen}
      />

      <RaffleDrawer
        campaign={activeData?.campaign ?? null}
        colorway={colorway}
        onClose={() => setRaffleDrawerOpen(false)}
        onOpenMyRaffles={() => setMyRafflesOpen(true)}
        onSelectVariant={handleSelectVariant}
        onSubmitted={() => {
          void fetchActive()
        }}
        open={raffleDrawerOpen}
        selectedVariantId={selectedVariantId}
        variants={activeData?.variants ?? []}
      />

      <MyRafflesDrawer
        onClose={() => setMyRafflesOpen(false)}
        onEntriesUpdated={() => {
          void fetchActive()
        }}
        open={myRafflesOpen}
      />
    </div>
  )
}
