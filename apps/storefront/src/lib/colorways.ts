import type { ColorwayCode, ColorwayKey } from "../types/raffle"

export interface ColorwayMeta {
  key: ColorwayKey
  code: ColorwayCode
  nameZh: string
  displayName: string
  subhead: string
  seriesCode: string
  titleGradient: string
  accentTextClass: string
  activeBtnClass: string
  swatchGradient: string
  lightingLabel: string
  glowClass: string
  assets: {
    outer: string
    front45: string
    front: string
    medial: string
    heel: string
    outsole: string
    macroUpper: string
    macroChassis: string
  }
}

export const COLORWAY_META: Record<ColorwayKey, ColorwayMeta> = {
  prisma: {
    key: "prisma",
    code: "PRISMA",
    nameZh: "棱镜虹彩",
    displayName: "AERO-01 PRISMA",
    subhead: "极光棱镜限定版 // POLYCHROMATIC AVANT-GARDE ARCHITECTURE",
    seriesCode: "SPECTRUM SERIES / ULTRA-CHROMATIC FINISH · 01 PRISMA",
    titleGradient: "from-blue-500 via-purple-400 to-rose-500",
    accentTextClass: "text-cyan-400/90",
    activeBtnClass:
      "border-cyan-400 bg-cyan-950/40 text-cyan-300 shadow-[0_0_12px_rgba(6,182,212,0.28)]",
    swatchGradient: "linear-gradient(135deg,#2563EB 0%,#A855F7 52%,#FF4D2D 100%)",
    lightingLabel: "PRISMA IRIDESCENT",
    glowClass: "from-blue-600/25 via-purple-600/25 to-rose-500/25",
    assets: {
      outer: "/assets/prisma-hero.jpg",
      front45: "/assets/prisma-front45.jpg",
      front: "/assets/prisma-front.jpg",
      medial: "/assets/prisma-medial.jpg",
      heel: "/assets/prisma-rear45.jpg",
      outsole: "/assets/prisma-outsole.jpg",
      macroUpper: "/assets/prisma-upper.jpg",
      macroChassis: "/assets/prisma-chassis.jpg",
    },
  },
  solar: {
    key: "solar",
    code: "SOLAR",
    nameZh: "熔岩珊瑚",
    displayName: "AERO-01 SOLAR",
    subhead: "熔岩珊瑚限定版 // INCANDESCENT MAGMA & MOLTEN GOLD",
    seriesCode: "SOLAR FLARE EDITION / THERMAL CHROMATIC FINISH · 02 SOLAR",
    titleGradient: "from-red-500 via-orange-400 to-amber-300",
    accentTextClass: "text-amber-400/90",
    activeBtnClass:
      "border-orange-400 bg-orange-950/40 text-orange-300 shadow-[0_0_12px_rgba(249,115,22,0.32)]",
    swatchGradient: "linear-gradient(135deg,#DC2626 0%,#F97316 55%,#FACC15 100%)",
    lightingLabel: "SOLAR CORAL FLARE",
    glowClass: "from-red-600/30 via-orange-500/25 to-amber-400/20",
    assets: {
      outer: "/assets/solar-hero.jpg",
      front45: "/assets/solar-front45.jpg",
      front: "/assets/solar-front.jpg",
      medial: "/assets/solar-medial.jpg",
      heel: "/assets/solar-rear45.jpg",
      outsole: "/assets/solar-outsole.jpg",
      macroUpper: "/assets/solar-upper.jpg",
      macroChassis: "/assets/solar-chassis.jpg",
    },
  },
  glacier: {
    key: "glacier",
    code: "GLACIER",
    nameZh: "冰川铂银",
    displayName: "AERO-01 GLACIER",
    subhead: "冰川铂银限定版 // CERAMIC FROST & ARCTIC SAPPHIRE",
    seriesCode: "GLACIER PLATINUM EDITION / CERAMIC WHITE & ICE · 03 GLACIER",
    titleGradient: "from-slate-100 via-sky-200 to-blue-400",
    accentTextClass: "text-sky-300/90",
    activeBtnClass:
      "border-sky-300 bg-sky-950/45 text-sky-200 shadow-[0_0_12px_rgba(125,211,252,0.30)]",
    swatchGradient: "linear-gradient(135deg,#F1F5F9 0%,#CBD5E1 52%,#38BDF8 100%)",
    lightingLabel: "GLACIER PLATINUM ICE",
    glowClass: "from-slate-200/20 via-sky-400/25 to-blue-500/20",
    assets: {
      outer: "/assets/glacier-hero.jpg",
      front45: "/assets/glacier-front45.jpg",
      front: "/assets/glacier-front.jpg",
      medial: "/assets/glacier-medial.jpg",
      heel: "/assets/glacier-rear45.jpg",
      outsole: "/assets/glacier-outsole.jpg",
      macroUpper: "/assets/glacier-upper.jpg",
      macroChassis: "/assets/glacier-chassis.jpg",
    },
  },
}

export const EU_TO_US_SIZE: Record<string, string> = {
  "40.5": "US 7.5",
  "41.0": "US 8.0",
  "42.0": "US 8.5",
  "42.5": "US 9.0",
  "43.0": "US 9.5",
  "44.0": "US 10.5",
}

export function normalizeColorwayKey(value?: string | null): ColorwayKey {
  const lower = (value ?? "").trim().toLowerCase()
  if (lower === "solar" || lower === "glacier") {
    return lower
  }
  return "prisma"
}

export function formatMyr(amount: number): string {
  return `RM ${Number(amount).toLocaleString("en-MY")}`
}
