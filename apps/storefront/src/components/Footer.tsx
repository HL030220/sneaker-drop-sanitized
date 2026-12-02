interface FooterProps {
  onOpenMyRaffles: () => void
}

export function Footer({ onOpenMyRaffles }: FooterProps) {
  return (
    <footer className="w-full bg-surface border-t border-hairline py-12">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-12">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-8 border-b border-hairline">
          <div className="space-y-2">
            <div className="font-display text-base font-bold tracking-tight uppercase text-bone">
              KOBO ARCHIVE / 限量球鞋发售档案库
            </div>
            <p className="text-ash text-xs font-mono max-w-md leading-relaxed">
              LIMITED FOOTWEAR ALLOCATION PLATFORM · POWERED BY MEDUSA V2 &amp; STRIPE TEST MODE.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 font-mono text-xs text-ash uppercase tracking-wider">
            <a className="hover:text-bone transition-colors" href="#current-drop">
              本期发售
            </a>
            <a className="hover:text-bone transition-colors" href="#drop-calendar">
              发售日历
            </a>
            <button
              className="hover:text-bone transition-colors uppercase"
              onClick={onOpenMyRaffles}
              type="button"
            >
              我的抽签
            </button>
          </div>
        </div>
        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 font-mono text-[11px] text-ash tracking-widest uppercase">
          <div>© 2026 KOBO ARCHIVE STUDIO. ALL RIGHTS RESERVED.</div>
          <div>HEADLESS COMMERCE MVP · LOCAL &amp; DEMO EDITION</div>
        </div>
      </div>
    </footer>
  )
}
