# Design System: KOBO ARCHIVE — 限量球鞋发售平台

## 1. Visual Theme & Atmosphere
高定球鞋档案库与当代光学工业画廊的结合。以克制深邃的暗色黑曜石空间（`#0E0E10`）作为展陈画布，极致衬托 **AERO-01 PRISMA（极光棱镜限定版）** 绚丽多色偏光球鞋的视觉张力：电光钴蓝、紫外紫罗兰、太阳耀橙与极光青绿在暗色聚光灯下交织跃动，辅以实时 3D 交互展台与精准的方形放大细节标定框。

## 2. Color Palette & Roles
- **Obsidian Slate (`#0E0E10`)** — 主背景画布（严禁纯黑 `#000000`）
- **Graphite Surface (`#16161A`)** — 卡片、抽签模块与次级容器底色
- **Elevated Carbon (`#1E1E24`)** — 悬浮态、尺码选择按钮及表格交互层
- **Alabaster Bone (`#F4F3EF`)** — 主标题与核心正文，柔和暖白避免刺眼
- **Ash Pewter (`#8E8E93`)** — 次级文案、材质说明、发售规则与元信息
- **Hairline Slate (`rgba(244, 243, 239, 0.12)`)** — 1px 建筑感结构分割线与边框
- **Polychromatic Spectrum Accents（球鞋与光学标定专用色）**：
  - **Electric Cobalt (`#2563EB`)** / **Prisma Purple (`#A855F7`)** / **Solar Coral (`#FF4D2D`)** / **Aurora Cyan (`#06B6D4`)** — 用于球鞋绚丽偏光配色、3D 轮廓布光、方形细节标定框与状态高亮
- **Vermilion Signal (`#C84B31`)** — 传统档案强调色，保留用于抽签核心警示与次级交互

## 3. Typography Rules
- **Display / Headline**: `Space Grotesk` — 紧字距（-0.03em），克制比例，通过字重与留白建立层级
- **Body**: `Geist` — 宽松行高（1.6），单行宽度控制在 60-65ch 以内，清晰可读
- **Mono / Labels**: `Space Mono` — 用于限量编号（如 `001 / 500`）、倒计时、鞋码（EU/US）、发售时间戳与 SKU 规格
- **Banned**: 严禁使用 `Inter`、通用衬线字体或廉价艺术字

## 4. Component Stylings
- **Buttons**: 利落建筑感 4px 圆角，无霓虹外发光。主按钮为 Vermilion Signal (`#C84B31`) 实心填充配 Alabaster Bone 文字；次按钮为 1px Hairline Slate 细框透明底。点击态微下沉 `-1px`。
- **Cards & Containers**: 优先用 1px 建筑分割线与留白构建层级，不堆砌厚重阴影；需要卡片容器时采用 `#16161A` 与 4px 圆角。
- **Size Selector**: 等宽数字网格（EU 39 – 46），清晰区分可选、选中（高亮边框）与售罄（低透明度斜线）状态。
- **Countdown & Edition Badges**: 采用等宽字体与细线徽章，无闪烁霓虹效果。

## 5. Layout Principles
- 采用 12 列 CSS Grid 建筑网格，最大容器宽度 1400px 居中。
- 首屏（Hero）采用**非对称分屏布局**：左侧为发售编号、大标题、核心参数与唯一主 CTA，右侧为超大尺度高质感限量球鞋主视觉与材质细节锚点。
- 严禁“三列等宽卡片”通用模板；发售日历与材质解构采用不对称两列交错网格（Asymmetric 2-Column / Editorial Grid）。
- 所有元素拥有独立清晰的空间分区，文字绝不与图片或其它文字重叠。
- 移动端（< 768px）严格折叠为单列，无横向溢出，所有交互元素点击热区 >= 44px。

## 6. Motion & Interaction
- 所有微交互采用阻尼弹簧物理动效（`stiffness: 100, damping: 20`），仅动画化 `transform` 与 `opacity`。
- 发售倒计时与限量状态指示具备克制的呼吸微动效。

## 7. Anti-Patterns (Banned)
- 严禁使用任何 Emoji
- 严禁纯黑 (`#000000`)、紫色/蓝色 AI 霓虹渐变或外发光
- 严禁居中对称的通用 SaaS Hero 模板与三列等宽功能卡片
- 严禁出现 “Scroll to explore” 提示语或跳动箭头
- 严禁堆砌虚假系统指标或 AI 套话文案
