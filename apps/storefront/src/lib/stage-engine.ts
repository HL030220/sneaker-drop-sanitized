import * as THREE from "three"
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"
import type { ColorwayKey } from "../types/raffle"
import { COLORWAY_META } from "./colorways"

export interface SneakerStageOptions {
  initialColorway: ColorwayKey
  onColorwayChange?: (cw: ColorwayKey) => void
}

export interface SneakerStageHandle {
  setColorway: (cw: ColorwayKey) => void
  destroy: () => void
}

type AssetKey = keyof (typeof COLORWAY_META)["prisma"]["assets"]
type AngleKey = "outer" | "front45" | "front" | "medial" | "heel" | "outsole"

interface HotspotConfig {
  id: string
  tag: string
  badge: string
  color: string
  borderClass: string
  bgClass: string
  textClass: string
  dotBg: string
  rect: { top: string; left: string; w: string; h: string; labelPos: string }
  cropPos: string
  cropSize: string
  zoom: string
  macroKey: AssetKey
  macroTag: string
  title: string
  desc: string
  spec: string
  loupeSide: "left" | "right"
  leaderPoints: string
  leaderDot: [number, number]
}

interface View2DConfig {
  name: string
  imgKey: AssetKey
  hotspots: HotspotConfig[]
}

interface ColorwayShaderConfig {
  enable: number
  coolTargetHue: number
  coolHueBlend: number
  coolSatScale: number
  coolLightScale: number
  coolLightBias: number
  warmTargetHue: number
  warmSatScale: number
  warmLightScale: number
  warmLightBias: number
  neutralTint: [number, number, number]
  neutralLightBias: number
}

interface Colorway3DConfig {
  shader: ColorwayShaderConfig
  material: {
    envMapIntensity: number
    roughnessScale: number
    exposure: number
  }
  lights: {
    rim1: number
    rim2: number
    rim3: number
    ring1: number
  }
}

const COLORWAY_3D: Record<ColorwayKey, Colorway3DConfig> = {
  prisma: {
    shader: {
      enable: 0.0,
      coolTargetHue: 0.65,
      coolHueBlend: 0.0,
      coolSatScale: 1.0,
      coolLightScale: 1.0,
      coolLightBias: 0.0,
      warmTargetHue: 0.035,
      warmSatScale: 1.0,
      warmLightScale: 1.0,
      warmLightBias: 0.0,
      neutralTint: [1.0, 1.0, 1.0],
      neutralLightBias: 0.0,
    },
    material: { envMapIntensity: 1.45, roughnessScale: 0.94, exposure: 1.08 },
    lights: { rim1: 0x2563eb, rim2: 0xff451a, rim3: 0x7c3aed, ring1: 0x06b6d4 },
  },
  solar: {
    shader: {
      enable: 1.0,
      coolTargetHue: 0.008,
      coolHueBlend: 0.72,
      coolSatScale: 1.22,
      coolLightScale: 0.68,
      coolLightBias: -0.02,
      warmTargetHue: 0.105,
      warmSatScale: 1.35,
      warmLightScale: 0.78,
      warmLightBias: -0.02,
      neutralTint: [0.98, 0.86, 0.78],
      neutralLightBias: -0.02,
    },
    material: { envMapIntensity: 1.48, roughnessScale: 0.92, exposure: 1.08 },
    lights: { rim1: 0xdc2626, rim2: 0xf59e0b, rim3: 0xea580c, ring1: 0xf97316 },
  },
  glacier: {
    shader: {
      enable: 1.0,
      coolTargetHue: 0.58,
      coolHueBlend: 0.78,
      coolSatScale: 0.12,
      coolLightScale: 0.72,
      coolLightBias: 0.24,
      warmTargetHue: 0.565,
      warmSatScale: 1.35,
      warmLightScale: 0.72,
      warmLightBias: -0.02,
      neutralTint: [0.98, 1.02, 1.08],
      neutralLightBias: 0.04,
    },
    material: { envMapIntensity: 1.55, roughnessScale: 0.88, exposure: 1.06 },
    lights: { rim1: 0xcbd5e1, rim2: 0x0ea5e9, rim3: 0x3b82f6, ring1: 0x7dd3fc },
  },
}

const VIEW_2D_CONFIG: Record<AngleKey, View2DConfig> = {
  outer: {
    name: "01 外侧全貌",
    imgKey: "outer",
    hotspots: [
      {
        id: "outer-upper",
        tag: "01 虹彩鞋面",
        badge: "OUTER 01 // 3.5X IRIDESCENT MESH",
        color: "#06B6D4",
        borderClass: "border-cyan-400/80",
        bgClass: "bg-cyan-500/15",
        textClass: "text-cyan-300",
        dotBg: "bg-cyan-400 text-obsidian font-bold",
        rect: { top: "51%", left: "28.5%", w: "11%", h: "15%", labelPos: "-bottom-5 left-0" },
        cropPos: "34% 58%",
        cropSize: "360% 360%",
        zoom: "3.5X",
        macroKey: "macroUpper",
        macroTag: "LAB MACRO // 偏光微织物特写",
        title: "虹彩微棱镜编织鞋面",
        desc: "前掌与鞋身采用 16 次梯度浸染高密度偏光编织网布，结合热熔压合立体骨架，在光线折射下呈现丰富细腻的层次跃迁。",
        spec: "SPECTRAL: 420–680nm · 8 针/英寸 纳米疏水涂层",
        loupeSide: "left",
        leaderPoints: "340,328 245,175 188,175",
        leaderDot: [340, 328],
      },
      {
        id: "outer-wing",
        tag: "02 侧翼支撑",
        badge: "OUTER 02 // 3.2X KINETIC MIDFOOT WING",
        color: "#F59E0B",
        borderClass: "border-amber-400/80",
        bgClass: "bg-amber-500/12",
        textClass: "text-amber-300",
        dotBg: "bg-amber-400 text-obsidian font-bold",
        rect: { top: "43%", left: "44.5%", w: "11.5%", h: "14.5%", labelPos: "-top-5 right-0" },
        cropPos: "50% 50%",
        cropSize: "340% 340%",
        zoom: "3.2X",
        macroKey: "front45",
        macroTag: "FRONT 45° // 飞翼锁定与动态鞋带",
        title: "高弹力学飞翼 & 双色动态鞋带",
        desc: "中腰嵌入高弹热压 TPU 飞翼支撑片，与反光圆鞋带形成高对比色彩碰撞，切向变向时稳固锁紧足背。",
        spec: "SUPPORT: 3D TPU WING · 抗拉强度 185 N",
        loupeSide: "left",
        leaderPoints: "502,282 320,175 188,175",
        leaderDot: [502, 282],
      },
      {
        id: "outer-chassis",
        tag: "03 气垫碳板",
        badge: "OUTER 03 // 3.5X HOLLOW CHASSIS",
        color: "#FB7185",
        borderClass: "border-rose-400/80",
        bgClass: "bg-rose-500/12",
        textClass: "text-rose-300",
        dotBg: "bg-rose-400 text-obsidian font-bold",
        rect: { top: "60%", left: "49%", w: "13%", h: "12.5%", labelPos: "-bottom-5 left-0" },
        cropPos: "56% 67%",
        cropSize: "360% 360%",
        zoom: "3.5X",
        macroKey: "outsole",
        macroTag: "OUTSOLE VIEW // 全掌 3K 碳板与中底",
        title: "全透渐变镂空气垫 & 3K 碳纤维底盘",
        desc: "全透光渐变聚氨酯镂空缓震总成，中桥暴露航天级 Toray T-700 3K 碳纤维抗扭板，兼具轻量化与高刚性抗扭支撑。",
        spec: "RIGIDITY: 42.5 N·m · Toray T-700 3K 碳纤中桥",
        loupeSide: "right",
        leaderPoints: "555,372 720,175 812,175",
        leaderDot: [555, 372],
      },
      {
        id: "outer-heel",
        tag: "04 电镀后跟",
        badge: "OUTER 04 // 3.4X LIQUID CHROME HEEL",
        color: "#C084FC",
        borderClass: "border-purple-400/80",
        bgClass: "bg-purple-500/12",
        textClass: "text-purple-300",
        dotBg: "bg-purple-400 text-obsidian font-bold",
        rect: { top: "47%", left: "62.5%", w: "11%", h: "16%", labelPos: "-top-5 left-0" },
        cropPos: "68% 55%",
        cropSize: "350% 350%",
        zoom: "3.4X",
        macroKey: "heel",
        macroTag: "REAR 45° // 液态镜面电镀支架",
        title: "镜面液态电镀后跟稳固骨架",
        desc: "真空 PVD 离子镜面电镀外骨骼包裹后跟，向上延伸出锋利空气动力学扰流尾翼，与下方镂空缓震仓形成未来雕塑感。",
        spec: "COATING: PVD MIRROR CHROME · 22g 轻量锁踝",
        loupeSide: "right",
        leaderPoints: "680,310 745,175 812,175",
        leaderDot: [680, 310],
      },
    ],
  },
  front45: {
    name: "02 前侧 45°",
    imgKey: "front45",
    hotspots: [
      {
        id: "f45-toe",
        tag: "01 偏光鞋头",
        badge: "FRONT 45° // 3.5X AERODYNAMIC TOEBOX",
        color: "#06B6D4",
        borderClass: "border-cyan-400/80",
        bgClass: "bg-cyan-500/15",
        textClass: "text-cyan-300",
        dotBg: "bg-cyan-400 text-obsidian font-bold",
        rect: { top: "53%", left: "27%", w: "14%", h: "16%", labelPos: "-bottom-5 left-0" },
        cropPos: "34% 61%",
        cropSize: "350% 350%",
        zoom: "3.5X",
        macroKey: "macroUpper",
        macroTag: "LAB MACRO // 偏光透气网面结构",
        title: "低风阻偏光包头 & 透气网布",
        desc: "前掌采用一体压合反光防撞包头，搭配高透微孔编织网面，兼具极速视觉张力与前掌动态散热效率。",
        spec: "BREATHABILITY: 94% AIRFLOW · 热熔无缝护趾",
        loupeSide: "left",
        leaderPoints: "340,342 250,175 188,175",
        leaderDot: [340, 342],
      },
      {
        id: "f45-laces",
        tag: "02 撞色鞋带",
        badge: "FRONT 45° // 3.4X DUAL-TONE LACING",
        color: "#F59E0B",
        borderClass: "border-amber-400/80",
        bgClass: "bg-amber-500/12",
        textClass: "text-amber-300",
        dotBg: "bg-amber-400 text-obsidian font-bold",
        rect: { top: "26%", left: "43%", w: "15%", h: "18%", labelPos: "-top-5 left-0" },
        cropPos: "50% 35%",
        cropSize: "340% 340%",
        zoom: "3.4X",
        macroKey: "front",
        macroTag: "FRONT VIEW // 对称鞋舌与动态系带",
        title: "双股反光圆鞋带 & 立体蜂窝鞋舌",
        desc: "高强反光编织鞋带穿行于电镀扣眼，底层衬以高对比色立体蜂窝透氧鞋舌，兼顾包裹锁紧与色彩层次爆发力。",
        spec: "LACE CORE: KEVLAR FIBER · 3M 暗光反射丝",
        loupeSide: "right",
        leaderPoints: "505,196 710,175 812,175",
        leaderDot: [505, 196],
      },
      {
        id: "f45-sole",
        tag: "03 渐变镂空中底",
        badge: "FRONT 45° // 3.5X TRANSLUCENT MIDSOLE",
        color: "#FB7185",
        borderClass: "border-rose-400/80",
        bgClass: "bg-rose-500/12",
        textClass: "text-rose-300",
        dotBg: "bg-rose-400 text-obsidian font-bold",
        rect: { top: "53%", left: "61%", w: "14%", h: "16%", labelPos: "-bottom-5 right-0" },
        cropPos: "68% 61%",
        cropSize: "350% 350%",
        zoom: "3.5X",
        macroKey: "outsole",
        macroTag: "OUTSOLE VIEW // 碳纤抗扭总成",
        title: "后掌镂空导流缓震仓",
        desc: "从前斜 45° 清晰透视中后掌双腔镂空结构，渐变半透明聚氨酯材质在落地瞬间吸收 78% 垂直冲击力。",
        spec: "RETURN RATE: 82.4% · 双密度渐变 PU 气室",
        loupeSide: "right",
        leaderPoints: "680,342 750,175 812,175",
        leaderDot: [680, 342],
      },
    ],
  },
  front: {
    name: "03 正前侧",
    imgKey: "front",
    hotspots: [
      {
        id: "front-tongue",
        tag: "01 压印鞋舌",
        badge: "FRONT VIEW // 3.5X PRISMATIC TONGUE",
        color: "#06B6D4",
        borderClass: "border-cyan-400/80",
        bgClass: "bg-cyan-500/15",
        textClass: "text-cyan-300",
        dotBg: "bg-cyan-400 text-obsidian font-bold",
        rect: { top: "21%", left: "47%", w: "13%", h: "16%", labelPos: "-top-5 left-0" },
        cropPos: "53% 29%",
        cropSize: "350% 350%",
        zoom: "3.5X",
        macroKey: "front45",
        macroTag: "FRONT 45° // 偏光鞋舌高光特写",
        title: "液态偏光压印鞋舌与领口内靴",
        desc: "鞋舌顶部覆盖镜面偏光覆膜，搭配加厚记忆海绵护踝领口，贴合足踝曲线并在正视角度呈现锐利高光层次。",
        spec: "COLLAR: 3D MEMORY FOAM · 偏光压印铭章",
        loupeSide: "left",
        leaderPoints: "535,162 280,175 188,175",
        leaderDot: [535, 162],
      },
      {
        id: "front-nose",
        tag: "02 流线鞋头",
        badge: "FRONT VIEW // 3.6X SCULPTED TOE GUARD",
        color: "#C084FC",
        borderClass: "border-purple-400/80",
        bgClass: "bg-purple-500/12",
        textClass: "text-purple-300",
        dotBg: "bg-purple-400 text-obsidian font-bold",
        rect: { top: "54%", left: "31%", w: "14%", h: "16%", labelPos: "-bottom-5 left-0" },
        cropPos: "38% 62%",
        cropSize: "360% 360%",
        zoom: "3.6X",
        macroKey: "macroUpper",
        macroTag: "LAB MACRO // 前掌热熔结构纹路",
        title: "半透明上翻外底包头",
        desc: "半透明耐磨橡胶从外底自然向上包覆鞋尖，保护前掌易磨损区域，同时强化鞋头雕塑般的未来流线张力。",
        spec: "TOE SPRING: 14.5° · 高透抗黄变橡胶配方",
        loupeSide: "right",
        leaderPoints: "380,348 700,175 812,175",
        leaderDot: [380, 348],
      },
    ],
  },
  medial: {
    name: "04 内侧架构",
    imgKey: "medial",
    hotspots: [
      {
        id: "med-heel",
        tag: "01 内侧电镀稳定架",
        badge: "MEDIAL 01 // 3.4X INNER HEEL CAGE",
        color: "#C084FC",
        borderClass: "border-purple-400/80",
        bgClass: "bg-purple-500/12",
        textClass: "text-purple-300",
        dotBg: "bg-purple-400 text-obsidian font-bold",
        rect: { top: "42%", left: "24%", w: "12%", h: "17%", labelPos: "-top-5 right-0" },
        cropPos: "30% 50%",
        cropSize: "350% 350%",
        zoom: "3.4X",
        macroKey: "heel",
        macroTag: "REAR 45° // 360° 环绕后跟骨架",
        title: "非对称内侧锁踝电镀骨架",
        desc: "液态镜面镀铬骨架延伸至内侧足跟，抑制内翻形变，同时与鞋领针织形成冷冽金属与温润织物的材质对撞。",
        spec: "STABILITY: ANTI-PRONATION · 镜面 PVD 镀层",
        loupeSide: "left",
        leaderPoints: "300,280 230,175 188,175",
        leaderDot: [300, 280],
      },
      {
        id: "med-arch",
        tag: "02 内弓力学飞翼",
        badge: "MEDIAL 02 // 3.4X ARCH SUPPORT WING",
        color: "#F59E0B",
        borderClass: "border-amber-400/80",
        bgClass: "bg-amber-500/12",
        textClass: "text-amber-300",
        dotBg: "bg-amber-400 text-obsidian font-bold",
        rect: { top: "40%", left: "41%", w: "13%", h: "15%", labelPos: "-top-5 left-0" },
        cropPos: "47% 47%",
        cropSize: "340% 340%",
        zoom: "3.4X",
        macroKey: "outer",
        macroTag: "OUTER VIEW // 双侧对称力学联动",
        title: "足弓内侧高弹 TPU 力学飞翼",
        desc: "内侧足弓处以高饱和撞色 TPU 飞翼承托足弓弧线，与下方半透明镂空桥架衔接，打造极致贴合的足弓回弹支撑。",
        spec: "ARCH LOCK: DUAL-SIDE TPU · 精准包裹",
        loupeSide: "right",
        leaderPoints: "475,264 700,175 812,175",
        leaderDot: [475, 264],
      },
      {
        id: "med-bridge",
        tag: "03 镂空悬空足弓",
        badge: "MEDIAL 03 // 3.5X HOLLOW ARCH BRIDGE",
        color: "#FB7185",
        borderClass: "border-rose-400/80",
        bgClass: "bg-rose-500/12",
        textClass: "text-rose-300",
        dotBg: "bg-rose-400 text-obsidian font-bold",
        rect: { top: "57%", left: "38%", w: "13%", h: "13%", labelPos: "-bottom-5 left-0" },
        cropPos: "44% 64%",
        cropSize: "360% 360%",
        zoom: "3.5X",
        macroKey: "outsole",
        macroTag: "OUTSOLE VIEW // 碳纤中桥底部透视",
        title: "贯通式镂空中腰抗扭桥",
        desc: "内侧视界完整展示中底镂空拱桥的轻量化切削工艺，减重 28% 的同时保持顶级碳纤维抗扭刚度。",
        spec: "WEIGHT SAVING: -28% · 中空流体力学切槽",
        loupeSide: "right",
        leaderPoints: "445,358 720,175 812,175",
        leaderDot: [445, 358],
      },
    ],
  },
  heel: {
    name: "05 电镀后跟",
    imgKey: "heel",
    hotspots: [
      {
        id: "heel-cage",
        tag: "01 液态镜面骨架",
        badge: "HEEL 01 // 3.6X MIRROR CHROME CAGE",
        color: "#C084FC",
        borderClass: "border-purple-400/80",
        bgClass: "bg-purple-500/15",
        textClass: "text-purple-300",
        dotBg: "bg-purple-400 text-obsidian font-bold",
        rect: { top: "34%", left: "33%", w: "15%", h: "20%", labelPos: "-top-5 right-0" },
        cropPos: "40% 44%",
        cropSize: "360% 360%",
        zoom: "3.6X",
        macroKey: "outer",
        macroTag: "SIDE PROFILE // 后跟流线衔接全景",
        title: "镜面液态 PVD 离子电镀外骨骼",
        desc: "经 7 道纳米级真空离子镀膜抛光，后跟环绕式金属骨架如液态水银般映射环境色彩，顶部尖锐扰流翼片塑造标志性背影辨识度。",
        spec: "FINISH: 7-LAYER PVD CHROME · 莫氏防刮涂层",
        loupeSide: "left",
        leaderPoints: "405,248 250,175 188,175",
        leaderDot: [405, 248],
      },
      {
        id: "heel-cushion",
        tag: "02 镂空缓震仓",
        badge: "HEEL 02 // 3.5X HOLLOW ENERGY CHAMBER",
        color: "#FB7185",
        borderClass: "border-rose-400/80",
        bgClass: "bg-rose-500/12",
        textClass: "text-rose-300",
        dotBg: "bg-rose-400 text-obsidian font-bold",
        rect: { top: "57%", left: "31%", w: "18%", h: "15%", labelPos: "-bottom-5 left-0" },
        cropPos: "40% 64%",
        cropSize: "350% 350%",
        zoom: "3.5X",
        macroKey: "outsole",
        macroTag: "OUTSOLE VIEW // 后跟大底渐变结构",
        title: "后掌高透渐变半透缓震仓",
        desc: "后跟多层镂空拱桥结构实现可视化形变缓震，半透明外底边缘在暗光展台中呈现晶莹通透的光影折射。",
        spec: "IMPACT ABSORPTION: 78% · 多孔柱状能量回弹",
        loupeSide: "right",
        leaderPoints: "400,360 700,175 812,175",
        leaderDot: [400, 360],
      },
      {
        id: "heel-upper",
        tag: "03 侧翼偏光衔接",
        badge: "HEEL 03 // 3.4X CHROMATIC PANEL",
        color: "#06B6D4",
        borderClass: "border-cyan-400/80",
        bgClass: "bg-cyan-500/12",
        textClass: "text-cyan-300",
        dotBg: "bg-cyan-400 text-obsidian font-bold",
        rect: { top: "38%", left: "53%", w: "14%", h: "16%", labelPos: "-top-5 left-0" },
        cropPos: "60% 46%",
        cropSize: "340% 340%",
        zoom: "3.4X",
        macroKey: "macroUpper",
        macroTag: "LAB MACRO // 双色缝线与编织特写",
        title: "后 45° 鞋面织物与侧翼过渡",
        desc: "后跟电镀外骨骼自然切入编织网布与热熔飞翼，多材质多层压合缝隙误差控制在 ±0.15mm 以内。",
        spec: "TOLERANCE: ±0.15mm · 激光定位热压合",
        loupeSide: "right",
        leaderPoints: "600,258 740,175 812,175",
        leaderDot: [600, 258],
      },
    ],
  },
  outsole: {
    name: "06 鞋底碳板",
    imgKey: "outsole",
    hotspots: [
      {
        id: "sole-window",
        tag: "01 中桥透视视窗",
        badge: "OUTSOLE 01 // 3.8X TRANSLUCENT APERTURE",
        color: "#06B6D4",
        borderClass: "border-cyan-400/80",
        bgClass: "bg-cyan-500/15",
        textClass: "text-cyan-300",
        dotBg: "bg-cyan-400 text-obsidian font-bold",
        rect: { top: "47%", left: "50.5%", w: "11%", h: "15%", labelPos: "-bottom-5 left-0" },
        cropPos: "56% 54%",
        cropSize: "380% 380%",
        zoom: "3.8X",
        macroKey: "macroChassis",
        macroTag: "LAB MACRO // 中桥透明气室视窗",
        title: "高硬度透明聚氨酯中桥视窗",
        desc: "鞋底中央采用高硬度透明聚氨酯防护视窗，完整呈现内部 3K 碳纤编织肌理与镂空能量导流桥架。",
        spec: "WINDOW: HIGH-CLARITY PU · 高硬耐刮封装",
        loupeSide: "left",
        leaderPoints: "560,305 280,175 188,175",
        leaderDot: [560, 305],
      },
      {
        id: "sole-carbon",
        tag: "02 3K 碳纤维板",
        badge: "OUTSOLE 02 // 3.6X 3K CARBON SHANK",
        color: "#C084FC",
        borderClass: "border-purple-400/80",
        bgClass: "bg-purple-500/12",
        textClass: "text-purple-300",
        dotBg: "bg-purple-400 text-obsidian font-bold",
        rect: { top: "42%", left: "61%", w: "12%", h: "14%", labelPos: "-top-5 left-0" },
        cropPos: "67% 49%",
        cropSize: "360% 360%",
        zoom: "3.6X",
        macroKey: "macroChassis",
        macroTag: "LAB MACRO // Toray T-700 3K 编织纹理",
        title: "全掌航空级 Toray T-700 3K 碳纤抗扭片",
        desc: "鞋底中桥完整裸露热压成型 3K 双向编织高模量碳纤维稳定板，提供 42.5 N·m 超强抗扭刚度，并独立激光蚀刻 001–500 限量编号。",
        spec: "COMPOSITE: TORAY T-700 3K · 42.5 N·m 刚度",
        loupeSide: "right",
        leaderPoints: "670,275 745,175 812,175",
        leaderDot: [670, 275],
      },
      {
        id: "sole-tread",
        tag: "03 水晶透明大底",
        badge: "OUTSOLE 03 // 3.4X PRISMATIC TREAD",
        color: "#FB7185",
        borderClass: "border-rose-400/80",
        bgClass: "bg-rose-500/12",
        textClass: "text-rose-300",
        dotBg: "bg-rose-400 text-obsidian font-bold",
        rect: { top: "53%", left: "26%", w: "16%", h: "18%", labelPos: "-bottom-5 left-0" },
        cropPos: "34% 62%",
        cropSize: "340% 340%",
        zoom: "3.4X",
        macroKey: "outer",
        macroTag: "SIDE PROFILE // 全鞋渐变流光过渡",
        title: "渐变水晶橡胶几何抓地纹路",
        desc: "外底随鞋款主题配色呈现通透水晶渐变质感，采用建筑折线多向抓地深沟槽设计，湿滑路面依然保持卓越抓地牵引力。",
        spec: "OUTSOLE: CRYSTAL GRADIENT RUBBER · 湿地止滑",
        loupeSide: "left",
        leaderPoints: "340,348 245,175 188,175",
        leaderDot: [340, 348],
      },
    ],
  },
}

const GLB_MODEL_PATH = "/20261202023516_67ad1ce4.glb"
const DEFAULT_THETA = -0.28
const DEFAULT_PHI = 1.42
const DEFAULT_RADIUS = 4.35

function generateObsidianStoneTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas")
  c.width = 512
  c.height = 512
  const ctx = c.getContext("2d")
  if (ctx) {
    ctx.fillStyle = "#141519"
    ctx.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 4200; i++) {
      const x = Math.random() * 512
      const y = Math.random() * 512
      const s = 1 + Math.random() * 3.5
      const v = 14 + Math.floor(Math.random() * 24)
      ctx.fillStyle = `rgba(${v},${v + 2},${v + 5},0.35)`
      ctx.fillRect(x, y, s, s)
    }
    ctx.strokeStyle = "rgba(255,255,255,0.03)"
    ctx.lineWidth = 1.5
    for (let i = 0; i < 18; i++) {
      ctx.beginPath()
      ctx.moveTo(Math.random() * 512, Math.random() * 512)
      ctx.quadraticCurveTo(
        Math.random() * 512,
        Math.random() * 512,
        Math.random() * 512,
        Math.random() * 512,
      )
      ctx.stroke()
    }
  }
  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(2, 2)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function generateSoftShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas")
  c.width = 512
  c.height = 256
  const ctx = c.getContext("2d")
  if (ctx) {
    const g = ctx.createRadialGradient(256, 128, 20, 256, 128, 220)
    g.addColorStop(0.0, "rgba(14,14,16,0.9)")
    g.addColorStop(0.45, "rgba(14,14,16,0.52)")
    g.addColorStop(0.8, "rgba(14,14,16,0.14)")
    g.addColorStop(1.0, "rgba(14,14,16,0.0)")
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 512, 256)
  }
  return new THREE.CanvasTexture(c)
}

function buildStudioEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer)
  const envScene = new THREE.Scene()
  // 适配 Three.js r176 线性色空间：适度提亮暗棚基色，避免电镀后跟金属暗部死黑
  envScene.background = new THREE.Color(0x1f2432)

  // 使用 HDR 增益（boost > 1.0）构建棚拍柔光灯箱反射，还原锐利通透的高定金属与织物高光
  const strips = [
    { pos: [0, 7.5, 2.5], rot: [Math.PI / 2.2, 0, 0], size: [13, 3.0], color: 0xffffff, boost: 2.6 },
    { pos: [0, 3.6, 7.4], rot: [0, Math.PI, 0], size: [9.5, 2.6], color: 0xf8fafc, boost: 1.9 },
    { pos: [6.8, 3.0, 4.5], rot: [0, -Math.PI / 2.6, 0], size: [6.2, 2.8], color: 0xf0f9ff, boost: 2.2 },
    { pos: [-7.0, 2.5, 3.8], rot: [0, Math.PI / 2.8, 0], size: [6.5, 2.8], color: 0xbae6fd, boost: 2.1 },
    { pos: [5.5, -0.8, -5.5], rot: [0, -Math.PI * 0.75, 0], size: [5.4, 2.2], color: 0xffedd5, boost: 1.8 },
    { pos: [0, 1.6, -7.5], rot: [0, 0, 0], size: [8.8, 2.4], color: 0xe9d5ff, boost: 1.9 },
    { pos: [0, -6.0, 0], rot: [-Math.PI / 2, 0, 0], size: [12.0, 12.0], color: 0x3b445a, boost: 1.2 },
  ]

  const tempGeos: THREE.BufferGeometry[] = []
  const tempMats: THREE.Material[] = []

  strips.forEach((s) => {
    const geo = new THREE.PlaneGeometry(s.size[0], s.size[1])
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(s.color).multiplyScalar(s.boost),
      side: THREE.DoubleSide,
    })
    tempGeos.push(geo)
    tempMats.push(mat)
    const m = new THREE.Mesh(geo, mat)
    m.position.set(s.pos[0], s.pos[1], s.pos[2])
    m.rotation.set(s.rot[0], s.rot[1], s.rot[2])
    envScene.add(m)
  })

  const rt = pmrem.fromScene(envScene, 0.02)
  tempGeos.forEach((g) => g.dispose())
  tempMats.forEach((m) => m.dispose())
  pmrem.dispose()
  return rt.texture
}

function attachMultiBandColorwayShader(
  material: THREE.MeshStandardMaterial,
  sharedUniforms: Record<string, { value: unknown }>,
) {
  material.onBeforeCompile = (shader) => {
    Object.keys(sharedUniforms).forEach((key) => {
      shader.uniforms[key] = sharedUniforms[key]
    })

    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <common>",
      `#include <common>
      uniform float uEnableRecolor;
      uniform float uCoolTargetHue;
      uniform float uCoolHueBlend;
      uniform float uCoolSatScale;
      uniform float uCoolLightScale;
      uniform float uCoolLightBias;
      uniform float uWarmTargetHue;
      uniform float uWarmSatScale;
      uniform float uWarmLightScale;
      uniform float uWarmLightBias;
      uniform vec3 uNeutralTint;
      uniform float uNeutralLightBias;

      vec3 koboRgb2Hsl(vec3 c) {
        float maxC = max(max(c.r, c.g), c.b);
        float minC = min(min(c.r, c.g), c.b);
        float h = 0.0;
        float s = 0.0;
        float l = 0.5 * (maxC + minC);
        float d = maxC - minC;
        if (d > 0.0001) {
          s = (l > 0.5) ? (d / (2.0 - maxC - minC)) : (d / (maxC + minC));
          if (maxC == c.r) {
            h = (c.g - c.b) / d + (c.g < c.b ? 6.0 : 0.0);
          } else if (maxC == c.g) {
            h = (c.b - c.r) / d + 2.0;
          } else {
            h = (c.r - c.g) / d + 4.0;
          }
          h /= 6.0;
        }
        return vec3(h, s, l);
      }

      float koboHue2Rgb(float p, float q, float t) {
        if (t < 0.0) t += 1.0;
        if (t > 1.0) t -= 1.0;
        if (t < 1.0 / 6.0) return p + (q - p) * 6.0 * t;
        if (t < 0.5) return q;
        if (t < 2.0 / 3.0) return p + (q - p) * (2.0 / 3.0 - t) * 6.0;
        return p;
      }

      vec3 koboHsl2Rgb(vec3 hsl) {
        if (hsl.y <= 0.0001) {
          return vec3(hsl.z);
        }
        float q = (hsl.z < 0.5) ? (hsl.z * (1.0 + hsl.y)) : (hsl.z + hsl.y - hsl.z * hsl.y);
        float p = 2.0 * hsl.z - q;
        return vec3(
          koboHue2Rgb(p, q, hsl.x + 1.0 / 3.0),
          koboHue2Rgb(p, q, hsl.x),
          koboHue2Rgb(p, q, hsl.x - 1.0 / 3.0)
        );
      }`,
    )

    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <map_fragment>",
      `#include <map_fragment>
      if (uEnableRecolor > 0.001) {
        vec3 srgb = pow(max(diffuseColor.rgb, vec3(0.0001)), vec3(1.0 / 2.2));
        vec3 hsl = koboRgb2Hsl(srgb);

        float dWarm = min(abs(hsl.x - 0.035), 1.0 - abs(hsl.x - 0.035));
        float warmHueMask = smoothstep(0.165, 0.055, dWarm);
        float satMask = smoothstep(0.09, 0.22, hsl.y);
        float wWarm = warmHueMask * satMask;
        float wCool = (1.0 - warmHueMask) * satMask;
        float wNeutral = 1.0 - satMask;

        float coolDelta = hsl.x - 0.65;
        if (coolDelta > 0.5) coolDelta -= 1.0;
        if (coolDelta < -0.5) coolDelta += 1.0;
        float newCoolH = fract(uCoolTargetHue + coolDelta * (1.0 - uCoolHueBlend) + 1.0);
        float newCoolS = clamp(hsl.y * uCoolSatScale, 0.0, 1.0);
        float newCoolL = clamp(hsl.z * uCoolLightScale + uCoolLightBias, 0.025, 0.96);
        vec3 coolRgb = koboHsl2Rgb(vec3(newCoolH, newCoolS, newCoolL));

        float warmDelta = hsl.x - 0.035;
        if (warmDelta > 0.5) warmDelta -= 1.0;
        if (warmDelta < -0.5) warmDelta += 1.0;
        float newWarmH = fract(uWarmTargetHue + warmDelta * 0.42 + 1.0);
        float newWarmS = clamp(hsl.y * uWarmSatScale, 0.0, 1.0);
        float newWarmL = clamp(hsl.z * uWarmLightScale + uWarmLightBias, 0.04, 0.96);
        vec3 warmRgb = koboHsl2Rgb(vec3(newWarmH, newWarmS, newWarmL));

        vec3 neutRgb = clamp(srgb * uNeutralTint + vec3(uNeutralLightBias), 0.0, 1.0);

        vec3 recoloredSrgb = coolRgb * wCool + warmRgb * wWarm + neutRgb * wNeutral;
        vec3 finalSrgb = mix(srgb, recoloredSrgb, uEnableRecolor);
        diffuseColor.rgb = pow(max(finalSrgb, vec3(0.0)), vec3(2.2));
      }`,
    )
  }
  material.customProgramCacheKey = () => "kobo-sneaker-multiband-colorway-v1"
  material.needsUpdate = true
}

function disposeObject3D(obj: THREE.Object3D) {
  obj.traverse((node) => {
    const mesh = node as THREE.Mesh
    if (mesh.geometry) {
      mesh.geometry.dispose()
    }
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
      mats.forEach((mat) => {
        const std = mat as THREE.MeshStandardMaterial
        std.map?.dispose()
        std.normalMap?.dispose()
        std.roughnessMap?.dispose()
        std.metalnessMap?.dispose()
        std.bumpMap?.dispose()
        mat.dispose()
      })
    }
  })
}

export function mountSneakerStage(
  rootEl: HTMLElement,
  options: SneakerStageOptions,
): SneakerStageHandle {
  let disposed = false
  let activeColorway: ColorwayKey = options.initialColorway || "prisma"
  let current2DAngle: AngleKey = "outer"
  let current2DHotspotIdx = 0
  let reticlesVisible = true
  let loupeActive = false
  let is3DMode = true
  let threeReady = false
  let autoOrbit = true
  let sectionCutMode = false
  let wireframeMode = false

  const cleanups: Array<() => void> = []
  const timers = new Set<number>()

  const addTimeout = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timers.delete(id)
      if (!disposed) fn()
    }, ms)
    timers.add(id)
    return id
  }

  const on = <K extends keyof HTMLElementEventMap>(
    el: EventTarget | null,
    event: K | string,
    handler: EventListenerOrEventListenerObject,
    opts?: AddEventListenerOptions,
  ) => {
    if (!el) return
    el.addEventListener(event, handler, opts)
    cleanups.push(() => el.removeEventListener(event, handler, opts))
  }

  const q = <T extends Element = HTMLElement>(selector: string): T | null =>
    rootEl.querySelector<T>(selector)

  const preloadedColorways = new Set<ColorwayKey>()
  function preloadColorwayAssets(cwName: ColorwayKey) {
    if (preloadedColorways.has(cwName)) return
    const meta = COLORWAY_META[cwName]
    if (!meta) return
    preloadedColorways.add(cwName)
    Object.values(meta.assets).forEach((src) => {
      const img = new Image()
      img.src = src
    })
  }

  function getAsset(assetKey: AssetKey, cwName: ColorwayKey = activeColorway): string {
    return COLORWAY_META[cwName]?.assets[assetKey] ?? COLORWAY_META.prisma.assets[assetKey]
  }

  preloadColorwayAssets(activeColorway)

  // DOM 节点引用（全部限定在 rootEl 作用域内）
  const heroImg = q<HTMLImageElement>('[data-stage="hero-sneaker-img"]')
  const stageInlineLoupe = q<HTMLElement>('[data-stage="stage-inline-loupe"]')
  const inlineLoupeTag = q<HTMLElement>('[data-stage="inline-loupe-tag"]')
  const inlineLoupeZoom = q<HTMLElement>('[data-stage="inline-loupe-zoom"]')
  const inlineLoupeCrop = q<HTMLElement>('[data-stage="inline-loupe-crop"]')
  const leaderSvg = q<SVGSVGElement>('[data-stage="callout-leader-svg"]')
  const leaderLine = q<SVGPolylineElement>('[data-stage="callout-leader-line"]')
  const leaderDot = q<SVGCircleElement>('[data-stage="callout-leader-dot"]')

  const detailCard = q<HTMLElement>('[data-stage="magnified-detail-card"]')
  const detailBadge = q<HTMLElement>('[data-stage="detail-card-badge"]')
  const detailTabBar = q<HTMLElement>('[data-stage="detail-tab-bar"]')
  const detailCrop = q<HTMLElement>('[data-stage="detail-card-crop"]')
  const detailZoom = q<HTMLElement>('[data-stage="detail-card-zoom"]')
  const detailImg = q<HTMLImageElement>('[data-stage="detail-card-img"]')
  const detailMacroTag = q<HTMLElement>('[data-stage="detail-card-macro-tag"]')
  const detailTitle = q<HTMLElement>('[data-stage="detail-card-title"]')
  const detailDesc = q<HTMLElement>('[data-stage="detail-card-desc"]')
  const detailSpec = q<HTMLElement>('[data-stage="detail-card-spec"]')

  const reticleLayer = q<HTMLElement>('[data-stage="reticle-layer"]')
  const angleCards = rootEl.querySelectorAll<HTMLButtonElement>(".angle-card")
  const view2dActiveLabel = q<HTMLElement>('[data-stage="view2d-active-angle-label"]')
  const view2dAngleStrip = q<HTMLElement>('[data-stage="view2d-angle-strip"]')
  const toggleReticlesBtn = q<HTMLButtonElement>('[data-stage="toggle-reticles"]')
  const toggleLoupeBtn = q<HTMLButtonElement>('[data-stage="toggle-loupe"]')
  const squareLoupe = q<HTMLElement>('[data-stage="square-loupe"]')
  const viewport2D = q<HTMLElement>('[data-stage="viewport-2d-layer"]')

  const view2DBtn = q<HTMLButtonElement>('[data-stage="view-2d-btn"]')
  const view3DBtn = q<HTMLButtonElement>('[data-stage="view-3d-btn"]')
  const sneakerStage = q<HTMLElement>('[data-stage="sneaker-stage"]')
  const stageGlow = q<HTMLElement>('[data-stage="stage-glow"]')
  const lightingLabel = q<HTMLElement>('[data-stage="stage-lighting-label"]')
  const controls3DBar = q<HTMLElement>('[data-stage="controls-3d-bar"]')
  const viewport3D = q<HTMLElement>('[data-stage="viewport-3d-layer"]')
  const canvas = q<HTMLCanvasElement>('[data-stage="sneaker-3d-canvas"]')
  const loadingOverlay = q<HTMLElement>('[data-stage="glb-loading-overlay"]')
  const loadingText = q<HTMLElement>('[data-stage="glb-loading-text"]')
  const loadingBar = q<HTMLElement>('[data-stage="glb-loading-bar"]')

  const stageModeReadout = q<HTMLElement>('[data-stage="stage-mode-readout"]')
  const hudOrbitStatus = q<HTMLElement>('[data-stage="hud-orbit-status"]')
  const hudYaw = q<HTMLElement>('[data-stage="hud-yaw"]')
  const hudPitch = q<HTMLElement>('[data-stage="hud-pitch"]')
  const hudZoom = q<HTMLElement>('[data-stage="hud-zoom"]')
  const btnZoomIn = q<HTMLButtonElement>('[data-stage="btn-zoom-in"]')
  const btnResetView = q<HTMLButtonElement>('[data-stage="btn-reset-view"]')
  const btnAutoOrbit = q<HTMLButtonElement>('[data-stage="btn-auto-orbit"]')
  const btnExplode3D = q<HTMLButtonElement>('[data-stage="btn-explode-3d"]')
  const btnWireframe3D = q<HTMLButtonElement>('[data-stage="btn-wireframe-3d"]')
  const colorwayBtns = rootEl.querySelectorAll<HTMLButtonElement>(".colorway-btn")

  let theta = DEFAULT_THETA
  let targetTheta = DEFAULT_THETA
  let phi = DEFAULT_PHI
  let targetPhi = DEFAULT_PHI
  let radius = DEFAULT_RADIUS
  let targetRadius = DEFAULT_RADIUS
  let velTheta = 0
  let velPhi = 0
  let dragging3D = false
  let prevX = 0
  let prevY = 0
  let rafId: number | null = null

  interface ThreeHandles {
    renderer: THREE.WebGLRenderer
    scene: THREE.Scene
    envTexture: THREE.Texture
    glbMaterials: THREE.MeshStandardMaterial[]
    targetShaderState: ColorwayShaderConfig & {
      neutralTintVec: THREE.Vector3
      envMapIntensity: number
      roughnessScale: number
      exposure: number
      rim1: THREE.Color
      rim2: THREE.Color
      rim3: THREE.Color
      ring1: THREE.Color
    }
    setWireframe: (enabled: boolean) => void
    resize: () => void
  }

  let threeHandles: ThreeHandles | null = null

  function setReticlesDisplay(show: boolean) {
    if (reticleLayer) {
      reticleLayer.style.opacity = show ? "1" : "0"
      reticleLayer.style.pointerEvents = show ? "" : "none"
    }
    if (leaderSvg) leaderSvg.style.opacity = show ? "1" : "0"
    if (stageInlineLoupe) stageInlineLoupe.style.opacity = show ? "1" : "0"
  }

  function activate2DHotspot(angleKey: AngleKey, idx: number) {
    const cfg = VIEW_2D_CONFIG[angleKey]
    if (!cfg || !cfg.hotspots[idx]) return
    current2DHotspotIdx = idx
    const hs = cfg.hotspots[idx]
    const angleImgSrc = getAsset(cfg.imgKey)
    const macroImgSrc = getAsset(hs.macroKey)

    if (reticleLayer) {
      reticleLayer.querySelectorAll<HTMLElement>(".reticle-box").forEach((box) => {
        box.classList.toggle("active", Number(box.dataset.hotspotIndex) === idx)
      })
    }
    if (detailTabBar) {
      detailTabBar.querySelectorAll<HTMLElement>(".detail-tab-dot").forEach((tab) => {
        const isAct = Number(tab.dataset.hotspotIndex) === idx
        tab.className = isAct
          ? `detail-tab-dot px-2 py-0.5 rounded-sm font-mono text-[10px] ${hs.dotBg}`
          : "detail-tab-dot px-2 py-0.5 rounded-sm font-mono text-[10px] bg-surface-elevated text-ash hover:text-bone border border-hairline"
      })
    }

    if (stageInlineLoupe) {
      stageInlineLoupe.classList.remove(
        "left-3.5",
        "right-3.5",
        "border-cyan-400/75",
        "border-cyan-400/80",
        "border-amber-400/80",
        "border-rose-400/80",
        "border-purple-400/80",
      )
      stageInlineLoupe.classList.add(hs.borderClass)
      stageInlineLoupe.style.left = hs.loupeSide === "left" ? "0.875rem" : "auto"
      stageInlineLoupe.style.right = hs.loupeSide === "right" ? "0.875rem" : "auto"
    }
    if (inlineLoupeTag) {
      inlineLoupeTag.textContent = hs.tag
      inlineLoupeTag.className = `${hs.textClass} font-bold tracking-wider`
    }
    if (inlineLoupeZoom) inlineLoupeZoom.textContent = hs.zoom
    if (inlineLoupeCrop) {
      inlineLoupeCrop.style.backgroundImage = `url('${angleImgSrc}')`
      inlineLoupeCrop.style.backgroundSize = hs.cropSize
      inlineLoupeCrop.style.backgroundPosition = hs.cropPos
    }

    if (leaderLine) {
      leaderLine.setAttribute("points", hs.leaderPoints)
      leaderLine.setAttribute("stroke", hs.color)
    }
    if (leaderDot) {
      leaderDot.setAttribute("cx", String(hs.leaderDot[0]))
      leaderDot.setAttribute("cy", String(hs.leaderDot[1]))
      leaderDot.setAttribute("fill", hs.color)
    }

    if (detailCard) {
      detailCard.classList.remove(
        "border-cyan-400/60",
        "border-cyan-400/80",
        "border-amber-400/80",
        "border-rose-400/80",
        "border-purple-400/80",
      )
      detailCard.classList.add(hs.borderClass)
    }
    if (detailBadge) {
      detailBadge.className = `font-mono text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 ${hs.textClass}`
      detailBadge.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-current animate-pulse"></span><span>${hs.badge}</span>`
    }
    if (detailCrop) {
      detailCrop.style.backgroundImage = `url('${angleImgSrc}')`
      detailCrop.style.backgroundSize = hs.cropSize
      detailCrop.style.backgroundPosition = hs.cropPos
    }
    if (detailZoom) detailZoom.textContent = `${hs.zoom} 框选放大`
    if (detailImg) detailImg.src = macroImgSrc
    if (detailMacroTag) detailMacroTag.textContent = hs.macroTag
    if (detailTitle) detailTitle.textContent = hs.title
    if (detailDesc) detailDesc.textContent = hs.desc
    if (detailSpec) detailSpec.textContent = hs.spec
  }

  function render2DHotspotsForAngle(angleKey: AngleKey, initialHotspotIdx = 0) {
    const cfg = VIEW_2D_CONFIG[angleKey]
    if (!cfg) return
    current2DAngle = angleKey
    const angleImgSrc = getAsset(cfg.imgKey)

    if (view2dActiveLabel) view2dActiveLabel.textContent = `当前视角：${cfg.name}`

    angleCards.forEach((btn) => {
      const active = btn.dataset.angle === angleKey
      btn.className = active
        ? "angle-card p-1.5 bg-surface-elevated rounded border border-cyan-400 cursor-pointer transition-all flex flex-col items-center gap-1 text-center shadow-[0_0_12px_rgba(6,182,212,0.25)]"
        : "angle-card p-1.5 bg-surface hover:bg-surface-elevated rounded border border-hairline hover:border-ash/50 cursor-pointer transition-all flex flex-col items-center gap-1 text-center"
      const span = btn.querySelector("span")
      if (span) {
        span.className = active
          ? "font-mono text-[10px] text-cyan-300 font-bold leading-tight"
          : "font-mono text-[10px] text-ash leading-tight"
      }
    })

    if (heroImg) {
      heroImg.style.opacity = "0.35"
      addTimeout(() => {
        heroImg.src = getAsset(cfg.imgKey)
        heroImg.style.opacity = "1"
      }, 110)
    }

    const safeIdx = Math.min(initialHotspotIdx, cfg.hotspots.length - 1)

    if (reticleLayer) {
      reticleLayer.innerHTML = ""
      cfg.hotspots.forEach((hs, index) => {
        const btn = document.createElement("button")
        btn.type = "button"
        btn.dataset.hotspotIndex = String(index)
        btn.className = `reticle-box ${index === safeIdx ? "active" : ""} pointer-events-auto absolute border border-dashed ${hs.borderClass} ${hs.bgClass} rounded-sm corner-bracket flex items-center justify-center cursor-pointer`
        btn.style.top = hs.rect.top
        btn.style.left = hs.rect.left
        btn.style.width = hs.rect.w
        btn.style.height = hs.rect.h
        btn.title = `点击或悬停放大查看：${hs.tag}`
        const [numTag, ...restParts] = hs.tag.split(" ")
        const restText = restParts.join(" ")
        btn.innerHTML = `
          ${index === safeIdx ? `<span class="w-2 h-2 rounded-full animate-ping absolute" style="background:${hs.color}"></span>` : ""}
          <span class="w-1.5 h-1.5 rounded-full relative" style="background:${hs.color}"></span>
          <span class="absolute ${hs.rect.labelPos} font-mono text-[8px] tracking-wider ${hs.textClass} bg-obsidian/95 px-1 sm:px-1.5 py-0.5 border ${hs.borderClass} rounded whitespace-nowrap leading-none"><span>${numTag}</span>${restText ? `<span class="hidden sm:inline"> ${restText}</span>` : ""}</span>
        `
        btn.addEventListener("click", () => activate2DHotspot(angleKey, index))
        btn.addEventListener("mouseenter", () => activate2DHotspot(angleKey, index))
        reticleLayer.appendChild(btn)
      })
    }

    if (detailTabBar) {
      detailTabBar.innerHTML = ""
      cfg.hotspots.forEach((hs, index) => {
        const tab = document.createElement("button")
        tab.type = "button"
        tab.dataset.hotspotIndex = String(index)
        tab.textContent = hs.tag
        tab.className =
          index === safeIdx
            ? `detail-tab-dot px-2 py-0.5 rounded-sm font-mono text-[10px] ${hs.dotBg}`
            : "detail-tab-dot px-2 py-0.5 rounded-sm font-mono text-[10px] bg-surface-elevated text-ash hover:text-bone border border-hairline"
        tab.addEventListener("click", () => activate2DHotspot(angleKey, index))
        detailTabBar.appendChild(tab)
      })
    }

    if (inlineLoupeCrop) inlineLoupeCrop.style.backgroundImage = `url('${angleImgSrc}')`
    activate2DHotspot(angleKey, safeIdx)
  }

  function updateAutoOrbitBtn() {
    if (!btnAutoOrbit) return
    btnAutoOrbit.textContent = autoOrbit ? "[↻] AUTO-ORBIT (ON)" : "[↻] AUTO-ORBIT (OFF)"
    btnAutoOrbit.className = autoOrbit
      ? "px-2 py-1 bg-surface-elevated hover:bg-surface border border-cyan-400/60 rounded text-[10px] text-cyan-400 transition-colors uppercase"
      : "px-2 py-1 bg-surface-elevated hover:bg-surface border border-hairline hover:border-ash/50 rounded text-[10px] text-ash transition-colors uppercase"
  }

  function init3DSneakerEngine() {
    if (threeReady || disposed || !canvas) return
    threeReady = true

    const init3D = COLORWAY_3D[activeColorway]
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = init3D.material.exposure
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.localClippingEnabled = true

    const scene = new THREE.Scene()
    const envTexture = buildStudioEnvironment(renderer)
    scene.environment = envTexture

    const camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.1, 100)

    // 适配 Three.js r155+ 物理光照单位（相对 r128 约需 ×π 补偿；PointLight 显式 decay=1 避免平方衰减熄灭）
    const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x1e2028, 1.05)
    scene.add(hemiLight)

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.75)
    keyLight.position.set(-2.6, 6.2, 5.2)
    scene.add(keyLight)

    const frontFill = new THREE.DirectionalLight(0xf8fafc, 0.85)
    frontFill.position.set(0.6, 1.8, 6.2)
    scene.add(frontFill)

    const fillLight = new THREE.DirectionalLight(0x93c5fd, 1.15)
    fillLight.position.set(4.8, 3.2, -4.5)
    scene.add(fillLight)

    const underFill = new THREE.DirectionalLight(0xe2e8f0, 0.85)
    underFill.position.set(0.0, -5.0, 2.5)
    scene.add(underFill)

    const rim1 = new THREE.PointLight(init3D.lights.rim1, 6.5, 18, 1)
    rim1.position.set(-4.2, 2.2, 3.2)
    scene.add(rim1)

    const rim2 = new THREE.PointLight(init3D.lights.rim2, 7.2, 18, 1)
    rim2.position.set(4.2, 0.8, 2.8)
    scene.add(rim2)

    const rim3 = new THREE.PointLight(init3D.lights.rim3, 5.5, 18, 1)
    rim3.position.set(0.2, -3.0, 2.4)
    scene.add(rim3)

    const rootGroup = new THREE.Group()
    rootGroup.position.y = 0.08
    scene.add(rootGroup)

    const sectionClipPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 3.0)
    const laserRingMat = new THREE.MeshBasicMaterial({
      color: init3D.lights.ring1,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
    })
    const laserRing = new THREE.Mesh(new THREE.RingGeometry(0.86, 0.9, 64), laserRingMat)
    laserRing.rotation.y = Math.PI / 2
    laserRing.visible = false
    rootGroup.add(laserRing)

    const initS = init3D.shader
    const shaderUniforms = {
      uEnableRecolor: { value: initS.enable },
      uCoolTargetHue: { value: initS.coolTargetHue },
      uCoolHueBlend: { value: initS.coolHueBlend },
      uCoolSatScale: { value: initS.coolSatScale },
      uCoolLightScale: { value: initS.coolLightScale },
      uCoolLightBias: { value: initS.coolLightBias },
      uWarmTargetHue: { value: initS.warmTargetHue },
      uWarmSatScale: { value: initS.warmSatScale },
      uWarmLightScale: { value: initS.warmLightScale },
      uWarmLightBias: { value: initS.warmLightBias },
      uNeutralTint: { value: new THREE.Vector3(...initS.neutralTint) },
      uNeutralLightBias: { value: initS.neutralLightBias },
    }

    const targetShaderState = {
      ...initS,
      neutralTintVec: new THREE.Vector3(...initS.neutralTint),
      envMapIntensity: init3D.material.envMapIntensity,
      roughnessScale: init3D.material.roughnessScale,
      exposure: init3D.material.exposure,
      rim1: new THREE.Color(init3D.lights.rim1),
      rim2: new THREE.Color(init3D.lights.rim2),
      rim3: new THREE.Color(init3D.lights.rim3),
      ring1: new THREE.Color(init3D.lights.ring1),
    }

    const glbMaterials: THREE.MeshStandardMaterial[] = []
    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy
      ? renderer.capabilities.getMaxAnisotropy()
      : 8

    const gltfLoader = new GLTFLoader()
    gltfLoader.load(
      GLB_MODEL_PATH,
      (gltf) => {
        if (disposed) {
          disposeObject3D(gltf.scene)
          return
        }
        const model = gltf.scene

        const rawBox = new THREE.Box3().setFromObject(model)
        const rawSize = rawBox.getSize(new THREE.Vector3())
        const rawCenter = rawBox.getCenter(new THREE.Vector3())

        const longestAxis = Math.max(rawSize.x, rawSize.y, rawSize.z) || 1
        const targetLength = 3.16
        const scaleFactor = targetLength / longestAxis

        model.scale.setScalar(scaleFactor)
        model.position.set(
          -rawCenter.x * scaleFactor,
          -rawCenter.y * scaleFactor,
          -rawCenter.z * scaleFactor,
        )

        const alignGroup = new THREE.Group()
        alignGroup.rotation.y = -Math.PI / 2
        alignGroup.add(model)

        const alignedBox = new THREE.Box3().setFromObject(alignGroup)
        const desiredBottomY = -0.58
        alignGroup.position.y += desiredBottomY - alignedBox.min.y

        model.traverse((node) => {
          const mesh = node as THREE.Mesh
          if (!mesh.isMesh || !mesh.material) return
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
          mats.forEach((rawMat) => {
            const mat = rawMat as THREE.MeshStandardMaterial
            if (mat.map) {
              mat.map.anisotropy = maxAnisotropy
              mat.map.colorSpace = THREE.SRGBColorSpace
              mat.map.needsUpdate = true
            }
            if (mat.normalMap) mat.normalMap.anisotropy = maxAnisotropy
            if (mat.roughnessMap) mat.roughnessMap.anisotropy = maxAnisotropy
            if (mat.metalnessMap) mat.metalnessMap.anisotropy = maxAnisotropy

            mat.userData.baseRoughness = typeof mat.roughness === "number" ? mat.roughness : 1.0
            mat.envMapIntensity = targetShaderState.envMapIntensity
            mat.side = THREE.DoubleSide
            mat.clippingPlanes = [sectionClipPlane]
            mat.clipShadows = true
            mat.wireframe = wireframeMode

            attachMultiBandColorwayShader(mat, shaderUniforms)
            glbMaterials.push(mat)
          })
        })

        rootGroup.add(alignGroup)

        if (loadingBar) loadingBar.style.width = "100%"
        if (loadingText) loadingText.textContent = "GLB PBR MODEL READY"
        if (loadingOverlay) {
          addTimeout(() => {
            loadingOverlay.style.opacity = "0"
            addTimeout(() => loadingOverlay.classList.add("hidden"), 450)
          }, 120)
        }
      },
      (xhr) => {
        if (disposed) return
        if (xhr.lengthComputable && xhr.total > 0) {
          const pct = Math.min(99, Math.round((xhr.loaded / xhr.total) * 100))
          if (loadingBar) loadingBar.style.width = `${Math.max(8, pct)}%`
          if (loadingText) loadingText.textContent = `LOADING 3D GLB MESH... ${pct}%`
        }
      },
      (err) => {
        if (disposed) return
        console.error("Failed to load GLB sneaker model:", err)
        if (loadingText) {
          loadingText.textContent = "GLB MODEL LOAD ERROR — CHECK NETWORK"
        }
      },
    )

    // 暗黑磨砂黑曜石悬浮石材方台 + 柔和悬浮阴影
    const plinthGroup = new THREE.Group()
    scene.add(plinthGroup)

    const stoneTex = generateObsidianStoneTexture()
    const plinthMat = new THREE.MeshStandardMaterial({
      color: 0x1a1c22,
      map: stoneTex,
      bumpMap: stoneTex,
      bumpScale: 0.015,
      roughness: 0.84,
      metalness: 0.12,
    })
    const plinthBox = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.72, 2.35), plinthMat)
    plinthBox.position.set(0, -1.24, 0)
    plinthGroup.add(plinthBox)

    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 1.45),
      new THREE.MeshBasicMaterial({
        map: generateSoftShadowTexture(),
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      }),
    )
    shadowPlane.rotation.x = -Math.PI / 2
    shadowPlane.position.set(0, -0.876, 0)
    plinthGroup.add(shadowPlane)

    const ring1Mat = new THREE.MeshBasicMaterial({
      color: init3D.lights.ring1,
      transparent: true,
      opacity: 0.3,
    })
    const plinthEdge = new THREE.Mesh(new THREE.RingGeometry(1.92, 1.938, 96), ring1Mat)
    plinthEdge.rotation.x = -Math.PI / 2
    plinthEdge.position.set(0, -0.874, 0)
    plinthGroup.add(plinthEdge)

    const resize3D = () => {
      if (disposed) return
      const parent = canvas.parentElement
      if (!parent) return
      const w = parent.clientWidth || 640
      const h = parent.clientHeight || 360
      const aspect = w / h
      renderer.setSize(w, h, false)
      camera.aspect = aspect
      camera.fov = aspect < 1.55 ? 34 * (1.55 / Math.max(aspect, 1.0)) : 34
      camera.updateProjectionMatrix()
    }

    threeHandles = {
      renderer,
      scene,
      envTexture,
      glbMaterials,
      targetShaderState,
      setWireframe: (enabled: boolean) => {
        glbMaterials.forEach((m) => {
          m.wireframe = enabled
        })
      },
      resize: resize3D,
    }

    on(canvas, "pointerdown", (rawEvent) => {
      const e = rawEvent as PointerEvent
      dragging3D = true
      autoOrbit = false
      updateAutoOrbitBtn()
      prevX = e.clientX
      prevY = e.clientY
      velTheta = 0
      velPhi = 0
      canvas.setPointerCapture(e.pointerId)
    })

    on(canvas, "pointermove", (rawEvent) => {
      if (!dragging3D) return
      const e = rawEvent as PointerEvent
      const dx = e.clientX - prevX
      const dy = e.clientY - prevY
      prevX = e.clientX
      prevY = e.clientY

      velTheta = -dx * 0.0085
      velPhi = -dy * 0.0075
      targetTheta += velTheta
      targetPhi = Math.max(0.12, Math.min(Math.PI - 0.12, targetPhi + velPhi))
    })

    const endDrag = () => {
      dragging3D = false
    }
    on(canvas, "pointerup", endDrag)
    on(canvas, "pointercancel", endDrag)

    on(
      canvas,
      "wheel",
      (rawEvent) => {
        if (!is3DMode) return
        const e = rawEvent as WheelEvent
        e.preventDefault()
        targetRadius = Math.max(2.3, Math.min(6.8, targetRadius + e.deltaY * 0.003))
      },
      { passive: false },
    )

    on(window, "resize", resize3D)
    if (typeof ResizeObserver !== "undefined" && canvas.parentElement) {
      const ro = new ResizeObserver(() => resize3D())
      ro.observe(canvas.parentElement)
      cleanups.push(() => ro.disconnect())
    }
    resize3D()

    const clock = new THREE.Clock()
    let clipConst = 2.6

    const animate = () => {
      if (disposed) return
      rafId = window.requestAnimationFrame(animate)
      if (!is3DMode) return

      const t = clock.getElapsedTime()

      if (autoOrbit) {
        targetTheta += 0.0068
        targetPhi = 1.4 + Math.sin(t * 0.48) * 0.16
      } else if (!dragging3D) {
        if (Math.abs(velTheta) > 0.0005) {
          targetTheta += velTheta
          velTheta *= 0.93
        }
        if (Math.abs(velPhi) > 0.0005) {
          targetPhi = Math.max(0.12, Math.min(Math.PI - 0.12, targetPhi + velPhi))
          velPhi *= 0.9
        }
      }

      theta += (targetTheta - theta) * 0.12
      phi += (targetPhi - phi) * 0.12
      radius += (targetRadius - radius) * 0.12

      camera.position.x = radius * Math.sin(phi) * Math.sin(theta)
      camera.position.y = radius * Math.cos(phi) + 0.06
      camera.position.z = radius * Math.sin(phi) * Math.cos(theta)
      camera.lookAt(0, 0.02, 0)

      const undersideFade = Math.max(0, Math.min(1, (1.88 - phi) / 0.24))
      plinthGroup.visible = undersideFade > 0.02
      plinthGroup.position.y = -(1 - undersideFade) * 0.85

      const hoverY = Math.sin(t * 1.75) * 0.038
      rootGroup.position.y = 0.08 + hoverY
      const shScale = 1.0 - hoverY * 0.8
      shadowPlane.scale.set(shScale, shScale, 1)

      const targetClip = sectionCutMode ? Math.sin(t * 0.95) * 0.95 : 2.6
      clipConst += (targetClip - clipConst) * 0.09
      sectionClipPlane.constant = clipConst
      laserRing.visible = clipConst < 1.85
      if (laserRing.visible) {
        laserRing.position.set(clipConst, 0.0, 0.0)
        laserRingMat.opacity = sectionCutMode
          ? 0.55
          : Math.max(0, (1.85 - clipConst) * 0.4)
      }

      const lerpF = 0.11
      const u = shaderUniforms
      const ts = targetShaderState
      u.uEnableRecolor.value += (ts.enable - u.uEnableRecolor.value) * lerpF
      const lerpHue = (cur: number, dst: number) => {
        let d = dst - cur
        if (d > 0.5) d -= 1.0
        if (d < -0.5) d += 1.0
        let next = cur + d * lerpF
        if (next < 0) next += 1.0
        if (next >= 1) next -= 1.0
        return next
      }
      u.uCoolTargetHue.value = lerpHue(u.uCoolTargetHue.value, ts.coolTargetHue)
      u.uCoolHueBlend.value += (ts.coolHueBlend - u.uCoolHueBlend.value) * lerpF
      u.uCoolSatScale.value += (ts.coolSatScale - u.uCoolSatScale.value) * lerpF
      u.uCoolLightScale.value += (ts.coolLightScale - u.uCoolLightScale.value) * lerpF
      u.uCoolLightBias.value += (ts.coolLightBias - u.uCoolLightBias.value) * lerpF

      u.uWarmTargetHue.value = lerpHue(u.uWarmTargetHue.value, ts.warmTargetHue)
      u.uWarmSatScale.value += (ts.warmSatScale - u.uWarmSatScale.value) * lerpF
      u.uWarmLightScale.value += (ts.warmLightScale - u.uWarmLightScale.value) * lerpF
      u.uWarmLightBias.value += (ts.warmLightBias - u.uWarmLightBias.value) * lerpF

      u.uNeutralTint.value.lerp(ts.neutralTintVec, lerpF)
      u.uNeutralLightBias.value += (ts.neutralLightBias - u.uNeutralLightBias.value) * lerpF

      rim1.color.lerp(ts.rim1, lerpF)
      rim2.color.lerp(ts.rim2, lerpF)
      rim3.color.lerp(ts.rim3, lerpF)
      ring1Mat.color.lerp(ts.ring1, lerpF)
      laserRingMat.color.lerp(ts.ring1, lerpF)
      renderer.toneMappingExposure += (ts.exposure - renderer.toneMappingExposure) * lerpF
      glbMaterials.forEach((m) => {
        m.envMapIntensity += (ts.envMapIntensity - m.envMapIntensity) * lerpF
        const targetRough = Math.max(
          0.05,
          Math.min(1.0, ((m.userData.baseRoughness as number) || 1.0) * ts.roughnessScale),
        )
        m.roughness += (targetRough - m.roughness) * lerpF
      })

      const yawDeg = (((theta * 180) / Math.PI) % 360 + 360) % 360
      const pitchDeg = 90 - (phi * 180) / Math.PI
      const zoomFactor = DEFAULT_RADIUS / radius
      if (hudYaw) hudYaw.textContent = `${yawDeg.toFixed(1)}°`
      if (hudPitch) hudPitch.textContent = `${pitchDeg >= 0 ? "+" : ""}${pitchDeg.toFixed(1)}°`
      if (hudZoom) hudZoom.textContent = `${zoomFactor.toFixed(1)}X`

      renderer.render(scene, camera)
    }
    animate()
  }

  function applyColorway(name: ColorwayKey, emitChange: boolean) {
    const meta = COLORWAY_META[name]
    const cw3d = COLORWAY_3D[name]
    if (!meta || !cw3d) return

    activeColorway = name
    preloadColorwayAssets(name)

    if (stageGlow) {
      stageGlow.className = `absolute w-[85%] h-[85%] rounded-full bg-gradient-to-tr ${meta.glowClass} blur-3xl pointer-events-none transition-all duration-700`
    }
    if (lightingLabel) lightingLabel.textContent = meta.lightingLabel

    angleCards.forEach((btn) => {
      const thumbImg = btn.querySelector("img")
      const angle = btn.dataset.angle as AngleKey | undefined
      if (thumbImg && angle) {
        thumbImg.src = getAsset(angle, name)
      }
    })

    const currentCfg = VIEW_2D_CONFIG[current2DAngle]
    if (currentCfg) {
      if (heroImg) heroImg.src = getAsset(currentCfg.imgKey, name)
      activate2DHotspot(current2DAngle, current2DHotspotIdx)
    }

    colorwayBtns.forEach((btn) => {
      const active = btn.dataset.colorway === name
      btn.className = active
        ? `colorway-btn inline-flex items-center gap-1.5 px-2 py-1 text-[10px] tracking-wider rounded border font-mono transition-all ${meta.activeBtnClass}`
        : "colorway-btn inline-flex items-center gap-1.5 px-2 py-1 text-[10px] tracking-wider rounded border border-hairline text-ash hover:text-bone hover:border-ash/40 font-mono transition-all"
    })

    if (threeHandles) {
      const ts = threeHandles.targetShaderState
      const s = cw3d.shader
      ts.enable = s.enable
      ts.coolTargetHue = s.coolTargetHue
      ts.coolHueBlend = s.coolHueBlend
      ts.coolSatScale = s.coolSatScale
      ts.coolLightScale = s.coolLightScale
      ts.coolLightBias = s.coolLightBias
      ts.warmTargetHue = s.warmTargetHue
      ts.warmSatScale = s.warmSatScale
      ts.warmLightScale = s.warmLightScale
      ts.warmLightBias = s.warmLightBias
      ts.neutralTintVec.set(s.neutralTint[0], s.neutralTint[1], s.neutralTint[2])
      ts.neutralLightBias = s.neutralLightBias
      ts.envMapIntensity = cw3d.material.envMapIntensity
      ts.roughnessScale = cw3d.material.roughnessScale
      ts.exposure = cw3d.material.exposure
      ts.rim1.setHex(cw3d.lights.rim1)
      ts.rim2.setHex(cw3d.lights.rim2)
      ts.rim3.setHex(cw3d.lights.rim3)
      ts.ring1.setHex(cw3d.lights.ring1)
    }

    if (emitChange) {
      options.onColorwayChange?.(name)
    }
  }

  function setViewMode(mode3D: boolean) {
    is3DMode = mode3D
    if (mode3D) {
      viewport2D?.classList.add("hidden")
      viewport3D?.classList.remove("hidden")
      view2dAngleStrip?.classList.add("hidden")
      controls3DBar?.classList.remove("hidden")
      if (sneakerStage) {
        sneakerStage.classList.remove("aspect-[16/9]")
        sneakerStage.classList.add("aspect-[4/3]", "sm:aspect-[16/9]")
      }
      if (view3DBtn) {
        view3DBtn.className =
          "px-2.5 py-1 text-[11px] font-medium tracking-wider bg-bone text-obsidian rounded transition-colors uppercase flex items-center gap-1"
      }
      if (view2DBtn) {
        view2DBtn.className =
          "px-2.5 py-1 text-[11px] font-medium tracking-wider text-ash hover:text-bone rounded transition-colors uppercase"
      }
      if (stageModeReadout) stageModeReadout.textContent = "GLB PBR 3D 自由轨道"
      if (hudOrbitStatus) {
        hudOrbitStatus.innerHTML =
          '<span class="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping"></span> 3D GLB FREE-ORBIT'
      }
      init3DSneakerEngine()
      window.requestAnimationFrame(() => threeHandles?.resize())
    } else {
      viewport3D?.classList.add("hidden")
      viewport2D?.classList.remove("hidden")
      view2dAngleStrip?.classList.remove("hidden")
      controls3DBar?.classList.add("hidden")
      if (sneakerStage) {
        sneakerStage.classList.remove("aspect-[4/3]", "sm:aspect-[16/9]")
        sneakerStage.classList.add("aspect-[16/9]")
      }
      if (view2DBtn) {
        view2DBtn.className =
          "px-2.5 py-1 text-[11px] font-medium tracking-wider bg-bone text-obsidian rounded transition-colors uppercase"
      }
      if (view3DBtn) {
        view3DBtn.className =
          "px-2.5 py-1 text-[11px] font-medium tracking-wider text-ash hover:text-bone rounded transition-colors uppercase flex items-center gap-1"
      }
      if (stageModeReadout) stageModeReadout.textContent = "2D 六视角精准放大"
      if (hudOrbitStatus) {
        hudOrbitStatus.innerHTML =
          '<span class="w-1.5 h-1.5 rounded-full bg-cyan-400"></span> 2D 6-VIEW READY'
      }
    }
  }

  // 绑定所有 UI 交互监听
  angleCards.forEach((btn) => {
    on(btn, "click", () => {
      if (is3DMode) setViewMode(false)
      const angle = btn.dataset.angle as AngleKey | undefined
      if (angle) render2DHotspotsForAngle(angle)
    })
  })

  on(toggleReticlesBtn, "click", () => {
    reticlesVisible = !reticlesVisible
    setReticlesDisplay(reticlesVisible)
    if (toggleReticlesBtn) {
      toggleReticlesBtn.innerHTML = reticlesVisible
        ? '<span class="material-symbols-outlined text-xs">adjust</span><span>方框标定: ON</span>'
        : '<span class="material-symbols-outlined text-xs">filter_center_focus</span><span>方框标定: OFF</span>'
      toggleReticlesBtn.className = reticlesVisible
        ? "px-2 py-1 text-[10px] text-cyan-400 font-mono tracking-wider flex items-center gap-1 transition-colors rounded border border-cyan-500/30 bg-cyan-950/20"
        : "px-2 py-1 text-[10px] text-ash hover:text-cyan-400 font-mono tracking-wider flex items-center gap-1 transition-colors rounded border border-hairline"
    }
  })

  on(toggleLoupeBtn, "click", () => {
    loupeActive = !loupeActive
    if (toggleLoupeBtn) {
      toggleLoupeBtn.innerHTML = loupeActive
        ? '<span class="material-symbols-outlined text-xs">zoom_in</span><span>放大镜: ON</span>'
        : '<span class="material-symbols-outlined text-xs">zoom_in</span><span>放大镜: OFF</span>'
      toggleLoupeBtn.className = loupeActive
        ? "px-2 py-1 text-[10px] text-cyan-400 font-mono tracking-wider flex items-center gap-1 transition-colors rounded border border-cyan-500/30 bg-cyan-950/20"
        : "px-2 py-1 text-[10px] text-ash hover:text-cyan-400 font-mono tracking-wider flex items-center gap-1 transition-colors rounded border border-hairline"
    }
    if (!loupeActive && squareLoupe) squareLoupe.classList.add("hidden")
  })

  if (viewport2D && squareLoupe && heroImg) {
    on(viewport2D, "mousemove", (rawEvent) => {
      if (!loupeActive || is3DMode) return
      const e = rawEvent as MouseEvent
      const rect = viewport2D.getBoundingClientRect()
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top
      const lensSize = 176
      const zoom = 3.0

      squareLoupe.classList.remove("hidden")
      squareLoupe.style.left = `${Math.max(8, Math.min(rect.width - lensSize - 8, x - lensSize / 2))}px`
      squareLoupe.style.top = `${Math.max(8, Math.min(rect.height - lensSize - 8, y - lensSize / 2))}px`
      squareLoupe.style.backgroundImage = `url("${heroImg.src}")`
      squareLoupe.style.backgroundSize = `${rect.width * zoom}px ${rect.height * zoom}px`
      squareLoupe.style.backgroundPosition = `${-(x * zoom - lensSize / 2)}px ${-(y * zoom - lensSize / 2)}px`
    })

    on(viewport2D, "mouseleave", () => {
      squareLoupe.classList.add("hidden")
    })
  }

  colorwayBtns.forEach((btn) => {
    on(btn, "click", () => {
      const cw = btn.dataset.colorway as ColorwayKey | undefined
      if (cw) applyColorway(cw, true)
    })
  })

  on(view2DBtn, "click", () => setViewMode(false))
  on(view3DBtn, "click", () => setViewMode(true))

  on(btnZoomIn, "click", () => {
    if (!is3DMode) setViewMode(true)
    targetRadius = Math.max(2.3, targetRadius - 0.55)
  })

  on(btnResetView, "click", () => {
    targetTheta = DEFAULT_THETA
    targetPhi = DEFAULT_PHI
    targetRadius = DEFAULT_RADIUS
    velTheta = 0
    velPhi = 0
    autoOrbit = true
    sectionCutMode = false
    updateAutoOrbitBtn()
    if (btnExplode3D) {
      btnExplode3D.innerHTML =
        '<span class="material-symbols-outlined text-xs">layers</span><span>剖面透视: OFF</span>'
      btnExplode3D.className =
        "px-2.5 py-1 bg-obsidian/85 hover:bg-surface-elevated border border-purple-400/50 text-purple-300 rounded transition-colors flex items-center gap-1"
    }
    if (!is3DMode) render2DHotspotsForAngle("outer")
  })

  on(btnAutoOrbit, "click", () => {
    if (!is3DMode) setViewMode(true)
    autoOrbit = !autoOrbit
    updateAutoOrbitBtn()
  })

  on(btnExplode3D, "click", () => {
    sectionCutMode = !sectionCutMode
    if (btnExplode3D) {
      btnExplode3D.innerHTML = sectionCutMode
        ? '<span class="material-symbols-outlined text-xs">layers</span><span>剖面透视: ON</span>'
        : '<span class="material-symbols-outlined text-xs">layers</span><span>剖面透视: OFF</span>'
      btnExplode3D.className = sectionCutMode
        ? "px-2.5 py-1 bg-purple-500/30 border border-purple-400 text-purple-200 rounded transition-colors flex items-center gap-1"
        : "px-2.5 py-1 bg-obsidian/85 hover:bg-surface-elevated border border-purple-400/50 text-purple-300 rounded transition-colors flex items-center gap-1"
    }
  })

  on(btnWireframe3D, "click", () => {
    wireframeMode = !wireframeMode
    threeHandles?.setWireframe(wireframeMode)
    if (btnWireframe3D) {
      btnWireframe3D.innerHTML = wireframeMode
        ? '<span class="material-symbols-outlined text-xs">grid_4x4</span><span>线框透视: ON</span>'
        : '<span class="material-symbols-outlined text-xs">grid_4x4</span><span>线框透视: OFF</span>'
      btnWireframe3D.className = wireframeMode
        ? "px-2.5 py-1 bg-cyan-500/25 border border-cyan-400 text-cyan-200 rounded transition-colors flex items-center gap-1"
        : "px-2.5 py-1 bg-obsidian/85 hover:bg-surface-elevated border border-hairline hover:border-cyan-400/60 text-ash hover:text-cyan-300 rounded transition-colors flex items-center gap-1"
    }
  })

  // 启动默认状态：直接进入 3D 展台并预加载 2D 标定热点
  render2DHotspotsForAngle("outer")
  setViewMode(true)
  applyColorway(activeColorway, false)

  return {
    setColorway(cw: ColorwayKey) {
      if (!disposed && cw !== activeColorway) {
        applyColorway(cw, false)
      }
    },
    destroy() {
      disposed = true
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId)
        rafId = null
      }
      timers.forEach((id) => window.clearTimeout(id))
      timers.clear()
      cleanups.forEach((fn) => fn())
      cleanups.length = 0

      if (threeHandles) {
        disposeObject3D(threeHandles.scene)
        threeHandles.envTexture.dispose()
        threeHandles.renderer.dispose()
        threeHandles = null
      }
    },
  }
}
