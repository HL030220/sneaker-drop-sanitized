import { useState } from "react"
import { useAuth } from "../contexts/AuthContext"
import type { RaffleCampaignStatus } from "../types/raffle"

interface HeaderProps {
  campaignStatus?: RaffleCampaignStatus
  onOpenMyRaffles: () => void
  onOpenAuth: () => void
}

export function Header({ campaignStatus, onOpenMyRaffles, onOpenAuth }: HeaderProps) {
  const { customer, logout } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)

  const isOpen = campaignStatus === "OPEN"
  const statusLabel =
    campaignStatus === "COMPLETED"
      ? "DRAW CLOSED"
      : campaignStatus === "DRAWING"
        ? "DRAWING"
        : "DRAW OPEN"

  const displayInitials = customer
    ? (customer.first_name?.trim()?.[0] || customer.email[0] || "U").toUpperCase()
    : ""

  const handleMyRafflesClick = () => {
    setMenuOpen(false)
    if (!customer) {
      onOpenAuth()
      return
    }
    onOpenMyRaffles()
  }

  return (
    <header className="fixed top-0 w-full z-50 bg-obsidian/85 backdrop-blur-xl border-b border-hairline">
      <div className="h-16 w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-12 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <a className="flex items-center gap-2.5 group" href="#current-drop">
            <span className="font-display font-bold tracking-tight text-bone text-base uppercase">
              KOBO ARCHIVE
            </span>
            <span className="font-mono text-[10px] tracking-widest text-ash uppercase px-1.5 py-0.5 border border-hairline rounded">
              SYS.01
            </span>
          </a>
        </div>

        <nav className="hidden md:flex items-center gap-8" aria-label="主导航">
          <a
            className="text-xs font-mono tracking-widest uppercase text-bone hover:text-cyan-300 transition-colors py-1"
            href="#current-drop"
          >
            本期发售
          </a>
          <a
            className="text-xs font-mono tracking-widest uppercase text-ash hover:text-bone transition-colors py-1"
            href="#drop-calendar"
          >
            发售日历
          </a>
          <button
            className="text-xs font-mono tracking-widest uppercase text-ash hover:text-bone transition-colors py-1"
            onClick={handleMyRafflesClick}
            type="button"
          >
            我的抽签
          </button>
        </nav>

        <div className="flex items-center gap-3 sm:gap-4">
          <div className="hidden sm:flex items-center gap-2 px-2.5 py-1 bg-surface border border-hairline rounded">
            <span
              className={
                isOpen
                  ? "w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse"
                  : "w-1.5 h-1.5 rounded-full bg-ash"
              }
            />
            <span className="font-mono text-[10px] tracking-widest uppercase text-bone">
              {statusLabel}
            </span>
          </div>

          <button
            className="md:hidden text-[11px] font-mono tracking-wider uppercase text-ash hover:text-bone px-2 py-2 min-h-[44px]"
            onClick={handleMyRafflesClick}
            type="button"
          >
            我的抽签
          </button>

          {customer ? (
            <div className="relative pl-2 border-l border-hairline">
              <button
                className="flex items-center gap-2 py-1.5 px-2.5 rounded bg-surface border border-hairline hover:border-ash/50 transition-colors min-h-[40px]"
                onClick={() => setMenuOpen((prev) => !prev)}
                type="button"
              >
                <span className="w-6 h-6 rounded-full bg-surface-elevated border border-cyan-400/50 flex items-center justify-center font-mono text-[11px] font-bold text-cyan-300">
                  {displayInitials}
                </span>
                <span className="hidden sm:inline font-mono text-[11px] text-bone max-w-[140px] truncate">
                  {customer.email}
                </span>
                <span className="material-symbols-outlined text-sm text-ash">expand_more</span>
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-surface border border-hairline rounded shadow-2xl py-1.5 z-50">
                  <div className="px-3.5 py-2 border-b border-hairline">
                    <div className="font-mono text-[10px] text-ash uppercase tracking-wider">
                      SIGNED IN
                    </div>
                    <div className="font-mono text-xs text-bone truncate mt-0.5">
                      {customer.email}
                    </div>
                  </div>
                  <button
                    className="w-full text-left px-3.5 py-2.5 text-xs font-mono text-bone hover:bg-surface-elevated flex items-center gap-2 transition-colors"
                    onClick={handleMyRafflesClick}
                    type="button"
                  >
                    <span className="material-symbols-outlined text-sm text-cyan-400">
                      confirmation_number
                    </span>
                    <span>我的抽签记录</span>
                  </button>
                  <button
                    className="w-full text-left px-3.5 py-2.5 text-xs font-mono text-rose-300 hover:bg-surface-elevated flex items-center gap-2 transition-colors"
                    onClick={async () => {
                      setMenuOpen(false)
                      await logout()
                    }}
                    type="button"
                  >
                    <span className="material-symbols-outlined text-sm">logout</span>
                    <span>退出登录</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              className="px-3.5 py-2 min-h-[40px] bg-surface hover:bg-surface-elevated border border-hairline hover:border-bone/40 rounded font-mono text-[11px] tracking-wider uppercase text-bone transition-colors"
              onClick={onOpenAuth}
              type="button"
            >
              登录 / 注册
            </button>
          )}
        </div>
      </div>
    </header>
  )
}
