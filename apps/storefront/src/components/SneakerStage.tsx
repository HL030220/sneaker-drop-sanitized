import { useEffect, useRef } from "react"
import { mountSneakerStage, type SneakerStageHandle } from "../lib/stage-engine"
import type { ColorwayKey } from "../types/raffle"

interface SneakerStageProps {
  colorway: ColorwayKey
  onColorwayChange: (cw: ColorwayKey) => void
}

export function SneakerStage({ colorway, onColorwayChange }: SneakerStageProps) {
  const rootRef = useRef<HTMLDivElement | null>(null)
  const handleRef = useRef<SneakerStageHandle | null>(null)
  const onChangeRef = useRef(onColorwayChange)
  onChangeRef.current = onColorwayChange

  useEffect(() => {
    const el = rootRef.current
    if (!el) return

    const handle = mountSneakerStage(el, {
      initialColorway: colorway,
      onColorwayChange: (next) => onChangeRef.current(next),
    })
    handleRef.current = handle

    return () => {
      handle.destroy()
      handleRef.current = null
    }
    // 仅挂载一次，配色变化通过句柄平滑同步，避免重建 WebGL 上下文
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    handleRef.current?.setColorway(colorway)
  }, [colorway])

  return (
    <div ref={rootRef} className="flex flex-col space-y-3">
      {/* 顶部控制栏：2D/3D 模式切换 + 方框/放大镜开关 + 三配色切换 */}
      <div className="flex flex-col gap-2 p-2.5 bg-surface border border-hairline rounded text-xs font-mono">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 bg-surface-elevated p-1 rounded border border-hairline">
            <button
              className="px-2.5 py-1 text-[11px] font-medium tracking-wider text-ash hover:text-bone rounded transition-colors uppercase"
              data-stage="view-2d-btn"
              type="button"
            >
              2D 细节透视
            </button>
            <button
              className="px-2.5 py-1 text-[11px] font-medium tracking-wider bg-bone text-obsidian rounded transition-colors uppercase flex items-center gap-1"
              data-stage="view-3d-btn"
              type="button"
            >
              <span className="material-symbols-outlined text-[13px]">360</span>
              <span>3D 展台交互</span>
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              className="px-2 py-1 text-[10px] text-cyan-400 font-mono tracking-wider flex items-center gap-1 transition-colors rounded border border-cyan-500/30 bg-cyan-950/20"
              data-stage="toggle-reticles"
              type="button"
            >
              <span className="material-symbols-outlined text-xs">adjust</span>
              <span>方框标定: ON</span>
            </button>
            <button
              className="px-2 py-1 text-[10px] text-ash hover:text-cyan-400 font-mono tracking-wider flex items-center gap-1 transition-colors rounded border border-hairline"
              data-stage="toggle-loupe"
              type="button"
            >
              <span className="material-symbols-outlined text-xs">zoom_in</span>
              <span>放大镜: OFF</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-hairline/70">
          <span className="text-[9px] text-ash tracking-widest uppercase mr-1">COLORWAY:</span>
          <button
            className="colorway-btn inline-flex items-center gap-1.5 px-2 py-1 text-[10px] tracking-wider rounded border border-cyan-400 bg-cyan-950/40 text-cyan-300 font-mono transition-all"
            data-colorway="prisma"
            type="button"
          >
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/25"
              style={{
                background: "linear-gradient(135deg,#2563EB 0%,#A855F7 52%,#FF4D2D 100%)",
              }}
            />
            <span>棱镜虹彩 PRISMA</span>
          </button>
          <button
            className="colorway-btn inline-flex items-center gap-1.5 px-2 py-1 text-[10px] tracking-wider rounded border border-hairline text-ash hover:text-bone font-mono transition-all"
            data-colorway="solar"
            type="button"
          >
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/25"
              style={{
                background: "linear-gradient(135deg,#DC2626 0%,#F97316 55%,#FACC15 100%)",
              }}
            />
            <span>熔岩珊瑚 SOLAR</span>
          </button>
          <button
            className="colorway-btn inline-flex items-center gap-1.5 px-2 py-1 text-[10px] tracking-wider rounded border border-hairline text-ash hover:text-bone font-mono transition-all"
            data-colorway="glacier"
            type="button"
          >
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/25"
              style={{
                background: "linear-gradient(135deg,#F1F5F9 0%,#CBD5E1 52%,#38BDF8 100%)",
              }}
            />
            <span>冰川铂银 GLACIER</span>
          </button>
        </div>
      </div>

      {/* 主展台容器 */}
      <div
        className="relative w-full aspect-[4/3] sm:aspect-[16/9] bg-[#0B0B0D] rounded border border-hairline overflow-hidden flex items-center justify-center group select-none shadow-2xl"
        data-stage="sneaker-stage"
      >
        <div
          className="absolute w-[85%] h-[85%] rounded-full bg-gradient-to-tr from-blue-600/20 via-purple-600/20 to-rose-500/20 blur-3xl pointer-events-none transition-all duration-700"
          data-stage="stage-glow"
        />

        <div className="absolute top-2.5 inset-x-3 sm:inset-x-3.5 z-30 flex items-center justify-between gap-2 font-mono text-[9px] text-ash/75 tracking-wider sm:tracking-widest uppercase pointer-events-none">
          <div className="min-w-0 truncate">
            <span className="hidden sm:inline">STAGE_CAD // KOBO-SPEC-042 · </span>
            <span className="text-cyan-300" data-stage="stage-mode-readout">
              GLB PBR 3D 自由轨道
            </span>
          </div>
          <div className="shrink-0 max-w-[46%] sm:max-w-none truncate text-right">
            <span className="hidden sm:inline">LIGHT: </span>
            <span className="text-cyan-300" data-stage="stage-lighting-label">
              PRISMA IRIDESCENT
            </span>
          </div>
        </div>

        {/* 2D 视图层 */}
        <div
          className="relative z-10 w-full h-full flex items-center justify-center"
          data-stage="viewport-2d-layer"
        >
          <img
            alt="AERO-01 Polychromatic Sneaker"
            className="relative z-10 w-full h-full object-cover transition-all duration-500"
            data-stage="hero-sneaker-img"
            src="/assets/prisma-hero.jpg"
          />

          <svg
            className="hidden sm:block absolute inset-0 w-full h-full z-20 pointer-events-none transition-opacity duration-300"
            data-stage="callout-leader-svg"
            preserveAspectRatio="none"
            viewBox="0 0 1000 562"
          >
            <polyline
              data-stage="callout-leader-line"
              fill="none"
              points="345,326 245,210 175,210"
              stroke="#06B6D4"
              strokeDasharray="4,3"
              strokeWidth="1.6"
            />
            <circle cx="345" cy="326" data-stage="callout-leader-dot" fill="#06B6D4" r="4" />
          </svg>

          <div
            className="hidden sm:block absolute top-9 left-3.5 z-30 w-32 sm:w-36 bg-obsidian/92 backdrop-blur-md rounded-sm border border-cyan-400/75 shadow-2xl overflow-hidden transition-all duration-300 pointer-events-none"
            data-stage="stage-inline-loupe"
          >
            <div className="px-2 py-1 bg-surface/95 border-b border-hairline flex items-center justify-between font-mono text-[8px]">
              <span className="text-cyan-300 font-bold tracking-wider" data-stage="inline-loupe-tag">
                01 虹彩鞋面
              </span>
              <span
                className="text-bone bg-cyan-500/20 px-1 rounded"
                data-stage="inline-loupe-zoom"
              >
                3.5X
              </span>
            </div>
            <div className="relative w-full aspect-square bg-obsidian overflow-hidden">
              <div
                className="w-full h-full bg-no-repeat transition-[background-position,background-size] duration-200"
                data-stage="inline-loupe-crop"
                style={{
                  backgroundImage: "url('/assets/prisma-hero.jpg')",
                  backgroundSize: "350% 350%",
                  backgroundPosition: "34% 58%",
                }}
              />
              <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                <div className="w-6 h-6 border border-cyan-400/70" />
                <div className="absolute inset-x-0 h-[1px] bg-cyan-400/20" />
                <div className="absolute inset-y-0 w-[1px] bg-cyan-400/20" />
              </div>
            </div>
          </div>

          <div
            className="loupe-lens hidden absolute z-40 w-44 h-44 rounded-sm border-2 border-cyan-400 bg-obsidian overflow-hidden"
            data-stage="square-loupe"
          >
            <div className="absolute inset-0 pointer-events-none border border-white/15" />
            <div className="absolute top-1 left-1.5 font-mono text-[8px] text-cyan-300 bg-obsidian/90 px-1.5 py-0.5 rounded">
              3.0X 实时光学放大
            </div>
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-5 h-5 border border-cyan-400/80" />
            </div>
          </div>

          <div
            className="absolute inset-0 z-20 pointer-events-none transition-opacity duration-300"
            data-stage="reticle-layer"
          />
        </div>

        {/* 3D 视图层 */}
        <div
          className="viewport-3d-layer hidden absolute inset-0 z-20 w-full h-full overflow-hidden bg-[#08080B]"
          data-stage="viewport-3d-layer"
        >
          <canvas
            className="absolute inset-0 w-full h-full block z-10"
            data-stage="sneaker-3d-canvas"
          />

          <div
            className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-[#08080B]/90 backdrop-blur-md transition-opacity duration-500"
            data-stage="glb-loading-overlay"
          >
            <div className="w-10 h-10 rounded-full border-2 border-cyan-400/25 border-t-cyan-400 animate-spin" />
            <div
              className="font-mono text-[11px] tracking-widest uppercase text-cyan-300"
              data-stage="glb-loading-text"
            >
              LOADING 3D GLB MESH... 0%
            </div>
            <div className="w-48 h-1 bg-surface-elevated rounded-full overflow-hidden border border-hairline">
              <div
                className="h-full bg-gradient-to-r from-blue-500 via-cyan-400 to-purple-400 transition-all duration-150"
                data-stage="glb-loading-bar"
                style={{ width: "8%" }}
              />
            </div>
          </div>

          <div className="hidden sm:flex absolute top-9 left-3.5 z-20 pointer-events-none items-center gap-2">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-obsidian/80 backdrop-blur-md border border-cyan-500/40 rounded font-mono text-[9px] text-cyan-300">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />
              <span>GLB PBR 3D // FREE-ORBIT 360°</span>
            </div>
          </div>
        </div>
      </div>

      {/* 3D 交互控制栏 */}
      <div
        className="bg-surface/90 px-3 py-2 rounded border border-hairline flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]"
        data-stage="controls-3d-bar"
      >
        <div className="flex items-center gap-1.5 text-ash">
          <span className="material-symbols-outlined text-xs text-cyan-400 shrink-0">360</span>
          <span className="sm:hidden">单指拖拽 360° 旋转 · 双指/按钮缩放</span>
          <span className="hidden sm:inline">
            按住拖拽 360° 任意球面视角（可翻转至底面/顶面）· 滚轮缩放
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-[10px]">
          <button
            className="px-2.5 py-1 bg-obsidian/85 hover:bg-surface-elevated border border-purple-400/50 text-purple-300 rounded transition-colors flex items-center gap-1"
            data-stage="btn-explode-3d"
            type="button"
          >
            <span className="material-symbols-outlined text-xs">layers</span>
            <span>剖面透视: OFF</span>
          </button>
          <button
            className="px-2.5 py-1 bg-obsidian/85 hover:bg-surface-elevated border border-hairline hover:border-cyan-400/60 text-ash hover:text-cyan-300 rounded transition-colors flex items-center gap-1"
            data-stage="btn-wireframe-3d"
            type="button"
          >
            <span className="material-symbols-outlined text-xs">grid_4x4</span>
            <span>线框透视: OFF</span>
          </button>
        </div>
      </div>

      {/* 2D 六视角切换条（第 6 视角已更新为“鞋底碳板”） */}
      <div
        className="bg-surface/90 p-2.5 rounded border border-hairline space-y-2 transition-all duration-300"
        data-stage="view2d-angle-strip"
      >
        <div className="flex items-center justify-between font-mono text-[10px]">
          <span className="text-cyan-400 tracking-wider uppercase flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
            <span>2D 全方位六视角实拍切换 // 6 PERSPECTIVES</span>
          </span>
          <span className="text-ash hidden sm:inline" data-stage="view2d-active-angle-label">
            当前视角：01 外侧全貌
          </span>
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          {[
            { angle: "outer", label: "外侧", src: "/assets/prisma-hero.jpg" },
            { angle: "front45", label: "前侧 45°", src: "/assets/prisma-front45.jpg" },
            { angle: "front", label: "正前侧", src: "/assets/prisma-front.jpg" },
            { angle: "medial", label: "内侧", src: "/assets/prisma-medial.jpg" },
            { angle: "heel", label: "电镀后跟", src: "/assets/prisma-rear45.jpg" },
            { angle: "outsole", label: "鞋底碳板", src: "/assets/prisma-outsole.jpg" },
          ].map((item, idx) => (
            <button
              key={item.angle}
              className={
                idx === 0
                  ? "angle-card p-1.5 bg-surface-elevated rounded border border-cyan-400 cursor-pointer transition-all flex flex-col items-center gap-1 text-center"
                  : "angle-card p-1.5 bg-surface hover:bg-surface-elevated rounded border border-hairline hover:border-ash/50 cursor-pointer transition-all flex flex-col items-center gap-1 text-center"
              }
              data-angle={item.angle}
              type="button"
            >
              <div className="w-full aspect-[16/10] rounded-sm bg-obsidian overflow-hidden border border-hairline">
                <img alt={item.label} className="w-full h-full object-cover" src={item.src} />
              </div>
              <span
                className={
                  idx === 0
                    ? "font-mono text-[10px] text-cyan-300 font-bold leading-tight"
                    : "font-mono text-[10px] text-ash leading-tight"
                }
              >
                {item.label}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* 下方双图对照放大详情面板 */}
      <div
        className="w-full bg-surface/95 backdrop-blur-xl p-3.5 rounded border border-cyan-400/60 shadow-lg transition-all duration-300"
        data-stage="magnified-detail-card"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3 pb-2 border-b border-hairline">
          <span
            className="font-mono text-[10px] font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5"
            data-stage="detail-card-badge"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
            <span>FOCUS 01 // 3.5X SQUARE OPTICAL MAGNIFIER</span>
          </span>
          <div className="flex flex-wrap items-center gap-1" data-stage="detail-tab-bar" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-center">
          <div className="sm:col-span-3 flex flex-col gap-1">
            <div className="w-full aspect-square max-w-[128px] rounded-sm overflow-hidden border border-cyan-400/60 bg-obsidian relative corner-bracket">
              <div
                className="w-full h-full bg-no-repeat transition-[background-position,background-size] duration-200"
                data-stage="detail-card-crop"
                style={{
                  backgroundImage: "url('/assets/prisma-hero.jpg')",
                  backgroundSize: "350% 350%",
                  backgroundPosition: "34% 58%",
                }}
              />
              <span
                className="absolute bottom-1 right-1 bg-obsidian/90 font-mono text-[8px] text-cyan-300 px-1 py-0.5 rounded-sm border border-cyan-500/40"
                data-stage="detail-card-zoom"
              >
                3.5X 框选放大
              </span>
            </div>
          </div>
          <div className="sm:col-span-4 flex flex-col gap-1">
            <div className="w-full aspect-[4/3] rounded-sm overflow-hidden border border-hairline bg-obsidian relative">
              <img
                alt="Dedicated macro angle preview"
                className="w-full h-full object-cover transition-all duration-500"
                data-stage="detail-card-img"
                src="/assets/prisma-upper.jpg"
              />
              <span
                className="absolute bottom-1 left-1 bg-obsidian/85 font-mono text-[8px] text-bone px-1.5 py-0.5 rounded-sm border border-hairline"
                data-stage="detail-card-macro-tag"
              >
                LAB MACRO // 专属微距
              </span>
            </div>
          </div>
          <div className="sm:col-span-5 space-y-1.5 min-w-0">
            <div
              className="font-display text-sm font-bold text-bone leading-snug"
              data-stage="detail-card-title"
            >
              虹彩微棱镜编织鞋面
            </div>
            <p className="font-body text-xs text-ash leading-relaxed" data-stage="detail-card-desc">
              前掌与鞋身采用 16 次梯度浸染高密度偏光编织网布，结合热熔压合立体骨架，在光线折射下呈现丰富细腻的层次跃迁。
            </p>
            <div
              className="font-mono text-[10px] text-cyan-300/90 pt-1 border-t border-hairline/70"
              data-stage="detail-card-spec"
            >
              SPECTRAL: 420–680nm · 8 针/英寸 纳米疏水涂层
            </div>
          </div>
        </div>
      </div>

      {/* 底部 HUD 坐标遥测条 */}
      <div className="bg-surface p-3 rounded border border-hairline flex flex-col md:flex-row items-center justify-between gap-3 text-xs font-mono">
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 text-ash text-[11px]">
          <span className="flex items-center gap-1.5 text-cyan-400" data-stage="hud-orbit-status">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
            3D GLB FREE-ORBIT
          </span>
          <span className="text-hairline hidden sm:inline">|</span>
          <span>
            YAW:{" "}
            <strong className="text-bone" data-stage="hud-yaw">
              0.0°
            </strong>
          </span>
          <span>
            PITCH:{" "}
            <strong className="text-bone" data-stage="hud-pitch">
              0.0°
            </strong>
          </span>
          <span>
            ZOOM:{" "}
            <strong className="text-bone" data-stage="hud-zoom">
              1.0X
            </strong>
          </span>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            className="px-2 py-1 bg-surface-elevated hover:bg-surface border border-hairline hover:border-ash/50 rounded text-[10px] text-bone transition-colors uppercase"
            data-stage="btn-zoom-in"
            type="button"
          >
            [+] ZOOM IN
          </button>
          <button
            className="px-2 py-1 bg-surface-elevated hover:bg-surface border border-hairline hover:border-ash/50 rounded text-[10px] text-bone transition-colors uppercase"
            data-stage="btn-reset-view"
            type="button"
          >
            [-] RESET VIEW
          </button>
          <button
            className="px-2 py-1 bg-surface-elevated hover:bg-surface border border-cyan-400/60 rounded text-[10px] text-cyan-400 transition-colors uppercase"
            data-stage="btn-auto-orbit"
            type="button"
          >
            [↻] AUTO-ORBIT (ON)
          </button>
        </div>
      </div>
    </div>
  )
}
