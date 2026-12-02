# KŌBŌ ARCHIVE // 限量球鞋抽签平台 全栈开发规划书

> **文档性质**：工程级执行规划书（供开发 Agent 严格按阶段实现与验收）。  
> **作品定位**：面试展示用 Headless Commerce 限量发售平台（轻闭环 MVP，**必须先在本地全链路跑通并验收通过，再部署上线**，非商业生产零售站）。  
> **技术栈总览**：`Vite + React + TypeScript + Tailwind CSS`（前端 SPA） + `Medusa v2 + PostgreSQL`（后端与管理台） + `Stripe Test Mode`（Demo 付款） + `Cloudflare Workers Static Assets（前端） & Google Cloud Compute Engine + Docker Compose + Caddy（后端与数据库）`。

---

## 1. 项目边界与核心约束（Scope & Guardrails）

### 1.1 必须实现的核心闭环（In-Scope）
1. **前端重构与减法清理**：迁移现有静态站点至 `Vite + React + TypeScript`，保留并封装核心 3D GLB 展台与 2D 六视角放大交互；彻底清理防伪溯源、区块链、短信/实名认证等伪功能。
2. **动态商品与库存驱动**：由 Medusa v2 实时提供主发售球鞋 `AERO-01` 的 3 配色 × 尺码 SKU、价格（MYR）、实时库存（含售罄置灰）、活动倒计时与发售日历数据。
3. **用户认证与“我的抽签”**：复用 Medusa v2 原生 `emailpass` 邮箱注册/登录（JWT 模式），提供“我的抽签”抽屉展示报名记录、抽签编号及实时状态流转（`PENDING` → `WON` / `LOST` → `ORDERED`）。
4. **轻量右侧抽签抽屉（Raffle Drawer）**：废弃冗长的独立静态 `raffle.html`，将大幅瘦身后的抽签流程做成**首页右侧滑出抽屉**（支持 URL 路由/参数直达），避免整页跳转与重复内容维护。
5. **Medusa v2 自定义 `raffle` 模块与工作流**：实现数据库层“一人一签”防重、加密安全随机开奖、防并发状态机、Medusa Admin 一键开奖/演示重置后台页面。
6. **Stripe Demo 付款页闭环**：中签用户从“我的抽签”进入独立付款页面（`/checkout/:entryId`），通过 Stripe Test Mode（PaymentElement）完成 Demo 支付，调用 Medusa v2 `completeCartWorkflow` 真实扣减库存并生成订单。
7. **生产环境上线配置（方案 A）**：前端部署至 Cloudflare Workers Static Assets（`https://store.example.com`，免费全球边缘 CDN 托管 12 MB `.glb` 3D 模型与图片）；后端 Medusa v2 + Admin + PostgreSQL 16 通过 Docker Compose + Caddy 自动 HTTPS 部署至 Google Cloud Compute Engine (GCE) 单台虚拟机（`https://api.example.com`）。

### 1.2 明确不做的红线禁区（Out-of-Scope / Strict Non-Goals）
- **严禁保留或实现任何区块链/防伪功能**：不保留 NFC 芯片验证、链上哈希、智能合约摇号、Chainlink VRF、NFT Passport 等文案与假逻辑。
- **严禁接入真实第三方增值服务**：不做短信验证码、实名身份证核验、银行卡 RM 0.01 预授权、真实邮件发送（预约提醒仅落库即可）。
- **严禁做通用电商复杂功能**：不做多商品自由加购购物车、优惠券、积分、退款售后、客服系统、独立“档案库”二级详情页。
- **严禁重写 3D 渲染核心算法**：复用现有 [stage-engine.js](./stage-engine.js) 的 Three.js 场景、灯光、材质着色与 2D 六视角方框标定参数，仅做 ES Module 封装与生命周期管理。
- **视觉红线**：严格遵守 [DESIGN.md](./DESIGN.md)（暗色黑曜石 `#0E0E10`、字体 `Space Grotesk` / `Geist` / `Space Mono`、严禁 Emoji、严禁纯黑 `#000000`）。

---

## 2. 现有前端删减与清理清单（De-bloating Checklist）

开发 Agent 在迁移 [index.html](./index.html) 与 [raffle.html](./raffle.html) 时，必须逐项执行以下删减与统一：

| 模块 / 元素 | 原位置 | 执行动作 | 改造后替代方案 |
| :--- | :--- | :--- | :--- |
| 导航项 `防伪溯源`、`档案库` | `index.html` Header | **删除** | 导航栏精简为 3 项：`本期发售`、`发售日历`（锚点滚动）、`我的抽签` + 登录/用户状态按钮 |
| 顶部面包屑 `HASH: 0x8F9B...4C12`、`ON-CHAIN VERIFIED RAFFLE` | `index.html` / `raffle.html` | **删除** | 替换为真实后端状态标签（如 `DROP NO. 042 · LIVE ALLOCATION` 与实时总配额） |
| Hero 底部 3 个安全卡片中的 `实名制认证`、`免预授权资金`、`智能合约摇号` | `index.html` L144-157 | **改写** | 改为真实规则：`账号限抽 1 签（DB 唯一校验）`、`中签后 Stripe 结算`、`服务端随机抽选` |
| 材质解构中的 `NFC 芯片` / `NTAG424 DNA` / 链上数字证书文案 | `index.html` SPEC 02 & `raffle.html` | **删除/微调** | 保留 `全掌幻彩 3K 碳纤抗扭片` 与机械参数，移除所有 NFC/加密芯片/链上证书描述；2D 第六视角标签 `鞋底 NFC` 改为 `鞋底碳板` |
| `SECTION 04`（防伪认证 & 公链摇号大卡片） | `index.html` L665-698 | **精简合并** | 删除 NFC 卡片，保留单一简洁的“限量发售与抽签流程说明”条（3 步：选码登记 → 后台开奖 → 中签付款），或直接移入抽签抽屉折叠说明 |
| 原独立页面 `raffle.html` 的重复画廊、设计宣言、底部 3 卡片、联系顾问 | `raffle.html` 全文 | **废弃原页面** | 抽签表单大幅瘦身，重构为首页**右侧抽屉组件 `RaffleDrawer`**（仅含：已选配色与尺码摘要、收货地址表单、精简 3 条抽签规则、提交按钮） |
| 短信验证码、+86 手机号硬编码、三里屯默认地址、RM 0.01 预授权声明 | `raffle.html` L285-332 | **删除** | 收货表单改为标准字段（收件人姓名、联系电话、国家/城市、详细地址、邮编），登录后自动预填用户上次地址 |
| 页脚 `发售警报推送` 邮件输入框、`溯源验证` 链接 | `index.html` & `raffle.html` Footer | **删除** | 仅保留品牌版权信息与精简导航；预约提醒功能集中在首页 `发售日历` 表格的 `预约提醒` 按钮 |
| 尺码与配色口径冲突 | `index.html` vs `raffle.html` | **统一** | 统一为后端 SKU 驱动：3 配色（`PRISMA` / `SOLAR` / `GLACIER`）× 5 尺码（`EU 40.5` / `41.0` / `42.0` / `42.5` / `43.0`，可加 1 个 0 库存尺码 `EU 44.0` 演示售罄置灰态） |

---

## 3. 总体架构与仓库目录规划

### 3.1 系统交互架构

```mermaid
flowchart LR
    User["用户浏览器"] --> CF["Cloudflare Workers Static Assets\n(Vite + React SPA + 12MB GLB)\nstore.example.com"]
    CF -- "@medusajs/js-sdk (JWT Bearer)" --> Caddy["GCP Compute Engine (GCE VM)\nCaddy 2 自动 HTTPS 反代\napi.example.com"]
    Caddy -- "Docker 内网 :9000" --> API["Medusa v2 Backend + Admin\n(Node 22 容器)"]
    CF -- "Stripe Elements\n(confirmPayment)" --> Stripe["Stripe API (Test Mode)"]
    API -- "@medusajs/medusa/payment-stripe" --> Stripe
    Stripe -. "Webhook (HTTPS 兜底同步)" .-> Caddy
    API -- "Docker 内网 :5432" --> PG[("PostgreSQL 16 容器\n持久化卷 · 公网不可达")]
```

### 3.2 Monorepo 目录结构

在当前仓库根目录重构为清晰的 Monorepo 结构（后端与前端均使用 `pnpm`）：

```text
sneaker-drop/
├── DEVELOPMENT_PLAN.md              # 本开发与部署规划书
├── DESIGN.md                        # 视觉设计规范（严格遵守）
├── docker-compose.yml               # 本地开发一键启动 PostgreSQL（端口 5432）
├── deploy/
│   └── gce/                         # Phase 6 生产部署编排（Google Cloud GCE 方案 A）
│       ├── docker-compose.prod.yml  # 生产栈：postgres + backend + caddy（内网隔离）
│       ├── Caddyfile                # api.example.com 自动 HTTPS 反代配置
│       └── .env.prod.example        # 生产环境变量模板（真密钥仅存 VM 本地 .env.prod）
├── apps/
│   ├── backend/                     # Medusa v2 后端（含内置 Admin UI）
│   │   ├── Dockerfile               # 生产镜像（node:22-bookworm-slim + pnpm 12）
│   │   ├── .dockerignore            # 严禁将 .env / node_modules / .medusa 打入镜像
│   │   ├── docker-entrypoint.sh     # 启动前自动执行 db:migrate，再 exec pnpm start
│   │   ├── pnpm-workspace.yaml      # hoisted + allowBuilds（Docker 构建必带）
│   │   ├── medusa-config.ts         # 数据库、CORS、Stripe Payment、raffle 模块配置
│   │   ├── src/
│   │   │   ├── modules/
│   │   │   │   └── raffle/          # 自定义抽签核心模块
│   │   │   │       ├── index.ts
│   │   │   │       ├── service.ts   # extends MedusaService
│   │   │   │       └── models/
│   │   │   │           ├── raffle-campaign.ts
│   │   │   │           ├── raffle-entry.ts
│   │   │   │           └── drop-reminder.ts
│   │   │   ├── links/
│   │   │   │   └── raffle-campaign-product.ts  # defineLink 关联 Product
│   │   │   ├── workflows/
│   │   │   │   ├── enter-raffle.ts             # 报名防重与库存校验
│   │   │   │   ├── draw-raffle-winners.ts      # 加密随机开奖与状态机
│   │   │   │   ├── prepare-raffle-checkout.ts  # 中签创建专属 Cart & Stripe Session
│   │   │   │   ├── complete-raffle-order.ts    # 完成订单并回写 ORDERED
│   │   │   │   └── reset-raffle-demo.ts        # 管理员重置演示状态
│   │   │   ├── api/
│   │   │   │   ├── middlewares.ts              # 鉴权与 Zod 参数校验
│   │   │   │   ├── store/raffles/              # 前台接口
│   │   │   │   │   ├── active/route.ts
│   │   │   │   │   ├── calendar/route.ts
│   │   │   │   │   ├── reminders/route.ts
│   │   │   │   │   ├── [campaignId]/entries/route.ts
│   │   │   │   │   └── entries/
│   │   │   │   │       ├── me/route.ts
│   │   │   │   │       ├── [entryId]/checkout/route.ts
│   │   │   │   │       └── [entryId]/complete/route.ts
│   │   │   │   └── admin/raffles/              # 后台管理接口
│   │   │   │       ├── route.ts
│   │   │   │       └── [campaignId]/
│   │   │   │           ├── entries/route.ts
│   │   │   │           ├── draw/route.ts
│   │   │   │           └── reset/route.ts
│   │   │   ├── admin/
│   │   │   │   └── routes/raffles/page.tsx     # Medusa Admin 抽签控制台页面
│   │   │   └── scripts/
│   │   │       └── seed.ts                     # 幂等初始化脚本（Region/商品/库存/活动）
│   │   └── .env.example
│   └── storefront/                  # Vite + React + TypeScript 前端应用
│       ├── public/
│       │   ├── 20261202023516_67ad1ce4.glb     # 3D 球鞋模型（12.06 MB，从根目录迁移）
│       │   ├── _headers                        # Cloudflare 缓存与安全头策略
│       │   └── assets/                         # 仅迁移 25 张实际引用的 jpg
│       ├── src/
│       │   ├── main.tsx
│       │   ├── App.tsx                         # React Router（/ 与 /checkout/:entryId）
│       │   ├── lib/
│       │   │   ├── medusa.ts                   # @medusajs/js-sdk 单例（JWT 模式）
│       │   │   ├── stripe.ts                   # loadStripe 单例
│       │   │   └── stage-engine.ts             # 封装后的 3D/2D 展台模块（支持 destroy）
│       │   ├── contexts/
│       │   │   └── AuthContext.tsx             # 登录态、Token 恢复、当前用户信息
│       │   ├── components/
│       │   │   ├── Header.tsx                  # 精简 3 项导航 + 登录态
│       │   │   ├── SneakerStage.tsx            # React 包装器，安全挂载 stage-engine
│       │   │   ├── HeroDropSection.tsx         # 左侧参数/倒计时/实时尺码矩阵 + 右侧展台
│       │   │   ├── CraftsmanshipSection.tsx    # 材质解构（清理 NFC 后保留）
│       │   │   ├── DropCalendarSection.tsx     # 后端驱动发售日历 + 预约提醒
│       │   │   ├── RaffleDrawer.tsx            # 瘦身版右侧抽签登记抽屉
│       │   │   ├── MyRafflesDrawer.tsx         # 我的抽签状态与入口抽屉
│       │   │   └── AuthModal.tsx               # 邮箱注册/登录弹窗
│       │   └── pages/
│       │       ├── HomePage.tsx                # 主发售页（承载上述区块与抽屉）
│       │       └── CheckoutPage.tsx            # 独立 Stripe Demo 付款页与订单成功态
│       ├── deploy.mjs                          # Cloudflare Workers Static Assets 部署脚本
│       ├── vite.config.ts
│       └── .env.example
```

> **资产迁移注意**：迁移完成后，清理旧根目录下的 `index.html`、`raffle.html`、`stage-engine.js`、`dist/`、`.cloudflare/` 以及未使用的 `tex-3d-*` 临时贴图（或归档到 `legacy/` 并在最终确认无引用后删除），保持仓库整洁。

---

## 4. Medusa v2 后端详细设计

### 4.1 关键配置 (`apps/backend/medusa-config.ts`)
- 数据库：`DATABASE_URL`（PostgreSQL）。
- 跨域 CORS：`STORE_CORS`、`ADMIN_CORS`、`AUTH_CORS` 均从环境变量读取，支持逗号分隔的本地与线上域名（如 `http://localhost:5173,https://store.example.com`）。
- Payment Module 配置 Stripe Provider（使用官方 `@medusajs/medusa/payment` 与 `@medusajs/medusa/payment-stripe`）：
  ```ts
  {
    resolve: "@medusajs/medusa/payment",
    options: {
      providers: [
        {
          resolve: "@medusajs/medusa/payment-stripe",
          id: "stripe",
          options: {
            apiKey: process.env.STRIPE_API_KEY,
            webhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
            automaticPaymentMethods: true,
            capture: true, // Demo 环境自动请款，付款后订单直接呈现已支付状态
          },
        },
      ],
    },
  }
  ```
- 注册自定义模块：
  ```ts
  {
    resolve: "./src/modules/raffle",
  }
  ```
- **价格单位防坑铁律**：Medusa v2 Pricing Module 采用 **Major Units（主货币单位）**，`RM 3,280` 必须写入 `3280`（**严禁**写成 `328000`）。`@medusajs/medusa/payment-stripe` 会在调用 Stripe PaymentIntent 时自动换算为最小单位（`328000` sen）。

### 4.2 数据初始化脚本 (`src/scripts/seed.ts`)
脚本必须具备**幂等性**（重复执行不产生重复商品/区域），执行 `npx medusa exec ./src/scripts/seed.ts` 后自动完成以下初始化：
1. **Store & Sales Channel**：设置默认货币为 `myr`，创建/复用 `KOBO Default Channel`。
2. **Publishable API Key**：创建并关联到 `KOBO Default Channel`，在控制台输出 Key 便于写入前端 `.env`。
3. **Region**：创建 `Malaysia` 区域（`currency_code: "myr"`，`countries: ["my"]`，**绑定 `payment_providers: ["pp_stripe_stripe"]`**）。
4. **Stock Location & Fulfillment（防结账报错关键步骤）**：
   - 创建 Stock Location `KOBO Tokyo/MY Vault`，关联默认 Sales Channel 与 `manual_manual` Fulfillment Provider。
   - 创建默认 Fulfillment Set / Service Zone（覆盖 `my`），并创建一个免费 Shipping Option：`Standard Insured Express`（金额 `0` MYR）。**原因**：Medusa v2 `completeCartWorkflow` 要求购物车必须关联有效的 Shipping Method，预先创建该默认免费选项可让中签结算页免去繁琐物流选择。
5. **主发售商品 `AERO-01`（handle: `aero-01`）**：
   - Options：`Colorway`（`PRISMA`, `SOLAR`, `GLACIER`）与 `Size`（`40.5`, `41.0`, `42.0`, `42.5`, `43.0`, `44.0`）。
   - 生成 18 个 Variants，全部设置价格 `3280` MYR，`manage_inventory: true`，`allow_backorder: false`。
   - 为每个 Variant 初始化真实 Inventory Level：
     - `40.5` ~ `43.0`：每个 Variant 设置 `stocked_quantity: 3`（方便现场测试开奖与库存扣减）。
     - `44.0`：设置 `stocked_quantity: 0`（用于前端演示真实的“缺货 / SOLD”禁用状态）。
6. **默认抽签活动 `RaffleCampaign`**：
   - 关联 `AERO-01` 的 `product_id`，`drop_no: "DROP NO. 042"`，`status: "OPEN"`，`starts_at: now - 1h`，`ends_at: now + 72h`。
7. **发售日历商品（3 款历史/即将发售）**：
   - 复用 Medusa Product，通过 `metadata` 存储 `{ drop_no, subtitle, allotment, release_at, drop_status }`：
     - `DROP 043`：`VORTEX-09 RAW TITANIUM`（限量 300 双，`UPCOMING`）
     - `DROP 044`：`SOLIS LOW ARCHIVE EDITION`（限量 200 双，`UPCOMING`）
     - `DROP 041`：`OBSIDIAN-DUSK-00`（限量 400 双，`SOLD_OUT`）

### 4.3 自定义模块 `raffle` 数据模型 (`src/modules/raffle/models/`)

1. **`RaffleCampaign` (`raffle_campaign`)**
   - `id`: `model.id().primaryKey()`
   - `product_id`: `model.text()`
   - `drop_no`: `model.text()`（如 `DROP NO. 042`）
   - `title`: `model.text()`
   - `total_quota`: `model.number().default(500)`（展示配额文案）
   - `starts_at`: `model.dateTime()`
   - `ends_at`: `model.dateTime()`
   - `status`: `model.enum(["UPCOMING", "OPEN", "DRAWING", "COMPLETED"]).default("OPEN")`
   - `drawn_at`: `model.dateTime().nullable()`
   - `entries`: `model.hasMany(() => RaffleEntry, { mappedBy: "campaign" })`

2. **`RaffleEntry` (`raffle_entry`)**
   - `id`: `model.id().primaryKey()`
   - `entry_code`: `model.text().unique()`（格式如 `KOBO-8841`，用于前台凭据展示）
   - `campaign`: `model.belongsTo(() => RaffleCampaign, { mappedBy: "entries" })`
   - `customer_id`: `model.text()`
   - `customer_email`: `model.text()`
   - `variant_id`: `model.text()`
   - `colorway`: `model.text()`（冗余快照便于列表展示）
   - `size`: `model.text()`
   - `shipping_address`: `model.json()`（`{ first_name, last_name, phone, address_1, city, postal_code, country_code }`）
   - `status`: `model.enum(["PENDING", "WON", "LOST", "ORDERED"]).default("PENDING")`
   - `cart_id`: `model.text().nullable()`
   - `order_id`: `model.text().nullable()`
   - **联合唯一索引（防并发重复报名）**：
     ```ts
     .indexes([
       { on: ["campaign_id", "customer_id"], unique: true },
       { on: ["customer_id"], unique: false },
     ])
     ```

3. **`DropReminder` (`drop_reminder`)**
   - `id`: `model.id().primaryKey()`
   - `product_id`: `model.text()`
   - `customer_id`: `model.text().nullable()`
   - `customer_email`: `model.text()`
   - **联合唯一索引**：`.indexes([{ on: ["product_id", "customer_email"], unique: true }])`

4. **Module Link (`src/links/raffle-campaign-product.ts`)**
   - 使用 `defineLink(RaffleModule.linkable.raffleCampaign, ProductModule.linkable.product)` 展示 Medusa v2 跨模块解耦规范。

### 4.4 核心 Workflows 与补偿机制 (`src/workflows/`)

> **库存防冲突架构约定（关键防坑）**：  
> 本项目前台不开放普通现货加购，所有购买必须来自中签资格。开奖阶段按各 `variant_id` 的实时 `available_quantity` 严格限制中签人数，通过 Campaign 原子状态机 `OPEN -> DRAWING -> COMPLETED` 杜绝重复开奖与超发；真正扣减/预留 Medusa Inventory 由结算阶段的原生 `completeCartWorkflow` 原子执行（其内置 `reserveInventoryStep` 与失败补偿），彻底避免提前手动锁库存导致后续 `addToCart` 报 `insufficient inventory` 的冲突。

1. **`enterRaffleWorkflow`**
   - Step 1 (`validateCampaignAndInventoryStep`)：校验活动处于 `OPEN` 且当前时间在 `[starts_at, ends_at]`；查询目标 `variant_id` 属于该商品且可用库存 `available_quantity > 0`。
   - Step 2 (`createRaffleEntryStep`)：生成唯一 `entry_code` 并写入 `RaffleEntry`。捕获 PostgreSQL 唯一约束冲突（code `23505`）并抛出 `MedusaError(INVALID_DATA, "You have already entered this raffle")`（HTTP 409/400）。补偿：若后续失败删除该条目。
2. **`drawRaffleWinnersWorkflow`**
   - 输入：`{ campaign_id: string, force?: boolean }`（`force: true` 允许管理员无视截止时间立即开奖，便于面试演示）。
   - Step 1 (`lockCampaignForDrawStep`)：校验状态为 `OPEN`（若非 `force` 则同时校验已过 `ends_at`），原子更新状态为 `DRAWING`。补偿：回滚状态为 `OPEN`。
   - Step 2 (`selectWinnersByVariantStep`)：查询所有 `PENDING` 条目，按 `variant_id` 分组；通过 Medusa Query/Inventory 服务读取每个 `variant_id` 的当前 `available_quantity`；使用 `node:crypto` 的 `randomInt` 对每组报名记录执行 Fisher-Yates 洗牌，取前 `min(group.length, available_quantity)` 条作为中签集合，其余为未中签。
   - Step 3 (`applyDrawResultsStep`)：批量更新中签条目为 `WON`、未中签为 `LOST`，并将 Campaign 状态更新为 `COMPLETED`、`drawn_at = new Date()`。补偿：将条目状态回滚为 `PENDING`。
   - 返回统计摘要：`{ total_entries, won_count, lost_count, breakdown_by_variant }`。
3. **`prepareRaffleCheckoutWorkflow`**
   - 输入：`{ entry_id: string, customer_id: string }`。
   - Step 1 (`validateWinningEntryStep`)：校验 `entry` 存在、归属 `customer_id`、状态为 `WON`。
   - Step 2 (`ensureRaffleCartStep`)：若 `entry.cart_id` 已存在且 Cart 未完成，直接复用；否则调用 Medusa 原生 `createCartWorkflow` 创建 Cart（注入 `region_id`, `sales_channel_id`, `customer_id`, `email`, `shipping_address`, `billing_address`, `items: [{ variant_id: entry.variant_id, quantity: 1 }]`），并调用 `addShippingMethodToCartWorkflow` 自动挂载默认免费 Shipping Option，随后将 `cart_id` 写回 `entry`。
   - Step 3 (`initStripePaymentSessionStep`)：检查 Cart 是否已有 `pp_stripe_stripe` 的有效 Payment Session；若无，调用 Medusa 原生 `createPaymentCollectionForCartWorkflow` + `createPaymentSessionsWorkflow` 初始化 `pp_stripe_stripe` 会话。
   - 返回：`{ entry, cart, client_secret, payment_collection_id }`。
4. **`completeRaffleOrderWorkflow`**
   - 输入：`{ entry_id: string, customer_id: string }`。
   - Step 1：校验 `entry` 归属当前用户。**幂等处理**：若 `entry.status === "ORDERED"` 且已有 `order_id`，直接查询并返回对应 Order，不重复建单。
   - Step 2：调用 Medusa 原生 `completeCartWorkflow(container).run({ input: { id: entry.cart_id } })`，校验 Stripe PaymentIntent 已授权/支付并原子扣减库存生成真实 Medusa Order。
   - Step 3：更新 `RaffleEntry`：`status = "ORDERED"`, `order_id = order.id`。
   - 返回：`{ entry, order }`。
5. **`resetRaffleDemoWorkflow`（面试演示重置神器）**
   - 仅限 Admin 鉴权调用：将指定 `campaign_id` 状态重置回 `OPEN`，`ends_at` 顺延至 `now + 72h`，删除该活动的 `RaffleEntry` 测试记录，并将 `AERO-01` 非售罄尺码库存恢复为默认值 `3`。

### 4.5 API 契约清单

| 方法与路径 | 鉴权方式 | 请求参数 / Body | 关键响应内容 |
| :--- | :--- | :--- | :--- |
| `GET /store/raffles/active` | Publishable Key（可选 Customer JWT） | 无 | `{ campaign, product, variants: [{ id, colorway, size, price_myr, available_quantity, sold_out }], my_entry: RaffleEntry \| null }` |
| `GET /store/raffles/calendar` | Publishable Key（可选 Customer JWT） | 无 | `{ drops: [{ product_id, drop_no, title, subtitle, allotment, release_at, status, reminded }] }` |
| `POST /store/raffles/:campaignId/entries` | **Customer JWT 必填** | `{ variant_id, shipping_address }` | `201 Created`: `{ entry }`；重复报名返回 `409 Conflict` |
| `GET /store/raffles/entries/me` | **Customer JWT 必填** | 无 | `{ entries: [...] }`（含商品标题、配色、尺码、状态、中签单号、关联订单号与金额） |
| `POST /store/raffles/entries/:entryId/checkout` | **Customer JWT 必填** | 无 | `{ entry, cart, client_secret, amount_myr, currency_code: "myr" }` |
| `POST /store/raffles/entries/:entryId/complete` | **Customer JWT 必填** | 无 | `{ entry, order: { id, display_id, total, currency_code, created_at, shipping_address } }` |
| `POST /store/raffles/reminders` | Publishable Key（优先读登录用户邮箱） | `{ product_id, email? }` | `200 OK`: `{ reminded: true }`（幂等） |
| `GET /admin/raffles` | **Admin User 必填** | 无 | `{ campaigns: [{ ...campaign, stats: { total, pending, won, lost, ordered } }] }` |
| `GET /admin/raffles/:campaignId/entries` | **Admin User 必填** | 无 | `{ entries: [...] }` |
| `POST /admin/raffles/:campaignId/draw` | **Admin User 必填** | `{ force?: boolean }` | `{ summary: { total_entries, won_count, lost_count } }` |
| `POST /admin/raffles/:campaignId/reset` | **Admin User 必填** | 无 | `{ reset: true, campaign }` |

### 4.6 Medusa Admin 自定义抽签控制台 (`src/admin/routes/raffles/page.tsx`)
使用 `@medusajs/admin-sdk` (`defineRouteConfig`) 与 `@medusajs/ui` 组件库在 Admin 侧边栏增加 **Raffles** 页面，包含：
- 当前活动卡片：显示 `DROP NO. 042` 状态徽章、总报名数、各状态人数分布、各尺码剩余库存。
- 顶部操作栏：
  - **`Execute Draw (Force)`**（一键开奖按钮，二次确认弹窗，面试现场演示核心动作）。
  - **`Reset Demo`**（一键重置测试数据按钮，便于重复演示）。
- 报名明细表格：展示 `entry_code`、用户邮箱、所选配色/尺码、状态标签（`PENDING / WON / LOST / ORDERED`）、订单号跳转链接（点击可直达 Medusa 原生 Order 详情页查看已支付订单）。

---

## 5. 前端改造与交互规划 (`apps/storefront`)

### 5.1 核心技术栈
- `vite` + `react` + `react-dom` + `typescript`
- `react-router-dom`（仅 2 个路由：`/` 首页与 `/checkout/:entryId` 付款页）
- `tailwindcss`（通过 PostCSS 正式构建，废弃原 HTML 中的 Tailwind CDN）
- `three` + `@types/three`（使用 `three/examples/jsm/loaders/GLTFLoader.js`，废弃 CDN `<script>`）
- `@medusajs/js-sdk`（初始化配置 `auth: { type: "jwt" }`，Token 存 `localStorage`，规避前后端跨主域 Cookie 问题）
- `@stripe/stripe-js` + `@stripe/react-stripe-js`

### 5.2 `stage-engine.js` React 安全封装规范（防踩坑关键）
原 [stage-engine.js](./stage-engine.js) 为全局 IIFE，开发 Agent 必须按以下规范将其改造为 `src/lib/stage-engine.ts` 并由 `SneakerStage.tsx` 挂载：
1. **剥离业务逻辑**：彻底删除原脚本第 1–69 行（硬编码尺码点击、写死的倒计时、跳转 `raffle.html` 逻辑），这些全部由 React + Medusa API 驱动。
2. **作用域隔离**：改为导出函数 `mountSneakerStage(rootEl: HTMLElement, options: { initialColorway: ColorwayKey; onColorwayChange?: (cw: ColorwayKey) => void })`，内部优先使用 `rootEl.querySelector(...)` 而非全局 `document.getElementById`。
3. **StrictMode 安全释放**：返回 `{ setColorway(cw), destroy() }` 句柄。`destroy()` 必须执行：
   - `cancelAnimationFrame(rafId)`
   - 移除 `window` `resize` 及所有 DOM 事件监听器
   - 调用 Three.js `renderer.dispose()` 与场景几何体/材质释放
   - 清空引用，确保 React 18/19 StrictMode 双次挂载不出现双 WebGL 上下文和内存泄漏。
4. **双向状态联动**：用户在 3D 展台顶部切换 `PRISMA / SOLAR / GLACIER` 配色时，通过 `onColorwayChange` 通知 React 同步更新左侧标题配色文案及对应配色的 6 个尺码实时库存矩阵。

### 5.3 页面与核心组件交互设计

#### A. 首页 (`/`)
保留现有暗色建筑感 12 列非对称布局，动态接入后端：
- **Header**：Brand `KOBO ARCHIVE` + 3 个导航项（`本期发售` / `发售日历` / `我的抽签`）+ 状态指示灯（反映后端真实 `OPEN/COMPLETED` 状态）+ 用户登录/退出按钮（未登录显示 `登录 / 注册`，已登录显示邮箱缩写与下拉菜单）。
- **Hero 左栏（数据全部来自 `/store/raffles/active`）**：
  - 真实倒计时（基于 `campaign.ends_at` 与当前时间计算）。
  - 真实价格展示 `RM 3,280 MYR`。
  - **动态尺码矩阵**：依据当前选中的 `colorway` 过滤对应 Variants：
    - `available_quantity > 0`：可选，底部提示该尺码当前配额状态（如 `当前已选：PRISMA / EU 42.0 · 余量充足`）。
    - `available_quantity === 0`（如 `EU 44.0`）：禁用态、中划线样式并显示 `SOLD OUT`。
  - **主 CTA 按钮状态机**：
    - 未登录：点击弹出 `AuthModal`，登录成功后自动无缝打开 `RaffleDrawer`。
    - 已登录且未报名：显示 `立即参与抽签 (ENTER ALLOCATION DRAW)`，点击在右侧滑出 `RaffleDrawer`。
    - 已登录且已报名（`my_entry !== null`）：按钮切换为 `查看我的抽签凭据 (#KOBO-XXXX)`，点击直接打开 `MyRafflesDrawer`。
    - 活动已结束（`COMPLETED`）：按钮置灰显示 `本期抽签已结束`。
- **Hero 右栏**：`SneakerStage` 组件（完整保留 3D 自由轨道、剖面/线框透视、3 配色切换、2D 六视角及 3.5X 放大镜标定）。
- **材质解构区块**：保留 SPEC 01 与 SPEC 02（已清理 NFC/链上文案）。
- **发售日历区块**：渲染 `/store/raffles/calendar`，点击 `预约提醒 (REMIND)` 调用 `POST /store/raffles/reminders`（未登录弹出简短邮箱输入或引导登录），成功后按钮变为 `已设置提醒 ✓`。

#### B. 瘦身版右侧抽签抽屉 (`RaffleDrawer.tsx`)
> 替代原 `raffle.html`，挂载在首页右侧（宽度 `max-w-md` 滑出面板，带半透明磨砂遮罩），同时支持通过 `/?panel=raffle` 自动打开。
- **模块 1 · 已选规格卡片**：缩略图（随配色切换）+ 商品名 + 当前配色 + 已选尺码（支持在抽屉内快速切换同配色可用尺码）+ 价格 `RM 3,280 MYR`。
- **模块 2 · 收货地址表单**：精简必填项（收件人姓名、联系电话、详细地址、城市、邮编，国家默认 Malaysia `my`）。
- **模块 3 · 精简规则折叠条（仅 1 条）**：说明“每账号限抽 1 签，不预扣款；中签后请在我的抽签中通过 Stripe Demo 完成结算”。
- **模块 4 · 提交动作**：调用 `POST /store/raffles/:campaignId/entries`，loading 态防连点；成功后抽屉内直接切换为凭据回执卡（展示 `entry_code` 与“前往我的抽签”按钮）。

#### C. 我的抽签抽屉 (`MyRafflesDrawer.tsx`)
点击导航 `我的抽签` 右侧滑出，拉取 `GET /store/raffles/entries/me`：
- 展示当前用户的全部抽签卡片（缩略图、活动名、配色/尺码、抽签号 `KOBO-XXXX`、提交时间）。
- 按状态展示清晰的操作引导：
  - `PENDING`（待开奖）：青色呼吸标签 `WAITING FOR DRAW` + 刷新状态按钮。
  - `LOST`（未中签）：灰色标签 `NOT SELECTED`。
  - `WON`（已中签）：高亮点亮卡片 + 醒目主按钮 **`前往 Stripe 付款 (PROCEED TO CHECKOUT)`**，点击跳转 `/checkout/:entryId`。
  - `ORDERED`（已完成下单）：翠绿标签 `ORDER CONFIRMED · #display_id`，点击可展开订单摘要与收货地址。

#### D. 独立 Stripe Demo 付款页 (`/checkout/:entryId` — `CheckoutPage.tsx`)
1. 页面加载时校验登录态，调用 `POST /store/raffles/entries/:entryId/checkout` 获取 `{ entry, cart, client_secret, payment_collection_id, provider_id, amount_myr, currency_code }`（若该记录已 `ORDERED`，直接调用 `GET /store/raffles/entries/me` 或显示订单确认态）。
   - **重要联调说明**：当后端配置了有效 `STRIPE_API_KEY`（`sk_test_...`）并执行过 `pnpm seed` 时，接口返回 `provider_id: "pp_stripe_stripe"` 与非空 `client_secret`，前端渲染 Stripe `<PaymentElement />`；若本地尚未填入 Stripe Key（后端自动回退为 `provider_id: "pp_system_default"` 且 `client_secret: null`），页面应提示未配置 Stripe 测试密钥并提供回退确认按钮直接调用 `/complete`，避免白屏卡死。
   - **Medusa v2 注册鉴权避坑**：使用 `@medusajs/js-sdk` 注册新客户时，必须严格按三步执行：`sdk.auth.register("customer", "emailpass", ...)` 获取注册 token → 携带该 token 调用 `sdk.store.customer.create(...)` 创建客户档案 → 再调用 `sdk.auth.login("customer", "emailpass", ...)` 换取包含 `actor_id` 的正式客户 JWT（勿直接用注册 token 调 `/store/raffles/*`，否则缺少 `actor_id`）。
2. 左右两栏简洁暗黑建筑风布局（延续 `DESIGN.md` 暗色主题，配置 Stripe `Elements` 的 `appearance: { theme: "night", variables: { colorPrimary: "#06B6D4", colorBackground: "#16161A", colorText: "#F4F3EF" } }`，使 Stripe 表单与网站视觉浑然一体！）：
   - **左栏（订单摘要）**：球鞋配色实拍图、型号、配色、尺码、抽签编号、收货地址确认、运费 `RM 0`（免邮保价）、应付总额 `RM 3,280 MYR`。
   - **右栏（Stripe Demo 支付区）**：
     - 顶部提供一块克制的 **`STRIPE TEST MODE // DEMO CARD`** 提示框，展示测试卡号 `4242 4242 4242 4242`、有效期任意未来月年（如 `12/28`）、CVC `424` 及一键复制卡号按钮（方便面试官直接体验）。
     - 渲染 `<PaymentElement />` 与付款按钮 `确认支付 RM 3,280`。
3. **付款提交与成单时序**：
   ```ts
   const { error, paymentIntent } = await stripe.confirmPayment({
     elements,
     confirmParams: {
       return_url: `${window.location.origin}/checkout/${entryId}`,
     },
     redirect: "if_required",
   })
   // 若无错误且 paymentIntent.status 为 "succeeded" 或 "requires_capture"：
   // 立即调用 POST /store/raffles/entries/:entryId/complete
   // 成功后切换页面为“订单确认回执”视图，展示真实 Medusa Order Display ID 与“返回首页”按钮
   ```
4. **重定向兜底**：页面挂载时同时检查 URL Query 是否包含 `payment_intent_client_secret` 与 `redirect_status=succeeded`；若是，自动触发 `POST /store/raffles/entries/:entryId/complete` 完成建单。

---

## 6. 本地联调与上线部署方案（Local-First 原则）

> **强制执行原则**：开发阶段所有配置、调试与全链路闭环测试必须**优先在本地完成**（`http://localhost:5173` ↔ `http://localhost:9000` ↔ 本地 PostgreSQL + Stripe Test Mode）。在 **8.1 本地验收标准**全部通过且获得用户确认前，**严禁提前执行任何线上云端部署操作**。

### 6.1 本地开发环境配置（Phase 1–5 使用）

**本地后端 (`apps/backend/.env`)**：
```env
NODE_ENV=development
PORT=9000
DATABASE_URL=postgres://postgres:postgres@localhost:5432/kobo_medusa
JWT_SECRET=local-dev-jwt-secret-change-in-prod
COOKIE_SECRET=local-dev-cookie-secret-change-in-prod
STORE_CORS=http://localhost:5173
ADMIN_CORS=http://localhost:5173,http://localhost:9000
AUTH_CORS=http://localhost:5173,http://localhost:9000
STRIPE_API_KEY=sk_test_...
# 本地直连 confirmPayment + /complete 即可跑通成单；如需测试本地 Webhook 可配合 `stripe listen` 填写
STRIPE_WEBHOOK_SECRET=whsec_local_placeholder
MEDUSA_BACKEND_URL=http://localhost:9000
```

**本地前端 (`apps/storefront/.env.local`)**：
```env
VITE_MEDUSA_BACKEND_URL=http://localhost:9000
VITE_MEDUSA_PUBLISHABLE_KEY=pk_...
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_...
```

### 6.2 本地一键启动与联调流程
1. 启动数据库：根目录 `docker-compose.yml`（PostgreSQL 16，映射 `5432:5432`），执行 `docker compose up -d`（若本机已直接安装 PostgreSQL，也可复用本地实例）。
2. 初始化并启动后端：
   - `npx medusa db:migrate`
   - `npx medusa exec ./src/scripts/seed.ts`（记录输出的 `Publishable API Key` 填入前端 `.env.local`）
   - `npx medusa user -e admin@example.com -p <password>`
   - `npm run dev`（API：`http://localhost:9000`，Medusa Admin：`http://localhost:9000/app`）
3. 启动前端：`npm run dev`（`http://localhost:5173`）。
4. 本地 Stripe Demo 付款说明：
   - 在本地使用 `sk_test_...` 与 `pk_test_...` 即可真实调用 Stripe Test API 渲染 `<PaymentElement />` 并用测试卡 `4242 4242 4242 4242` 完成付款。
   - 因前端采用 `stripe.confirmPayment({ redirect: "if_required" })` 成功后主动调用 `POST /store/raffles/entries/:entryId/complete`，**本地无需公网 Webhook 即可 100% 跑通支付、扣库存与成单**；可选通过 Stripe CLI 运行 `stripe listen --forward-to localhost:9000/hooks/payment/stripe_stripe` 验证 Webhook 兜底。

### 6.3 生产上线配置与部署执行手册（方案 A：Google Cloud GCE + Cloudflare Workers，Phase 6 执行）

> **📌 架构选型锁定（方案 A）**  
> 本项目生产上线已确定采用 **混合最优架构（方案 A）**：
> - **前端 Storefront（`https://store.example.com`）**：部署至 **Cloudflare Workers Static Assets**。免费全球边缘 CDN 托管 `12.06 MB` 的 3D `.glb` 模型与 25 张球鞋实拍图，**完全避免 GCP 出站流量费**，并开启 SPA fallback。
> - **后端 Medusa v2 + Admin + PostgreSQL 16（`https://api.example.com`）**：部署至 **Google Cloud Compute Engine (GCE)** 单台虚拟机，通过 **Docker Compose + Caddy 2（自动申请/续期 Let's Encrypt HTTPS）** 一体化运行。零 Cloud SQL 额外费用、无冷启动，且 PostgreSQL 与 `9000` 端口仅在 Docker 内网互通不暴露公网。
> - **DNS 解析（Cloudflare DNS，Zone: `example.com`）**：`api.example.com` 指向 GCE 静态外网 IP，**Proxy Status 必须设为 `DNS Only`（灰云）**，确保 Caddy ACME 自动签发 HTTPS 证书与 Stripe Webhook 直连零阻碍。

---

#### 6.3.1 域名、端口与安全拓扑

| 组件 | 访问域名 / 地址 | 托管平台 | 公网暴露端口 | 备注 |
| :--- | :--- | :--- | :--- | :--- |
| 前端 SPA + 3D 资产 | `https://store.example.com` | Cloudflare Workers Static Assets (`kobo-archive`) | 443 (CF 边缘) | `notFoundHandling: "single-page-application"` |
| API + Medusa Admin | `https://api.example.com` (`/app` 为后台) | GCP GCE VM (`caddy:2-alpine` 反代) | `80`, `443` (TCP/UDP) | Cloudflare DNS `A` 记录设为 **DNS Only（灰云）** |
| Medusa v2 应用容器 | Docker 内网 `backend:9000` | GCP GCE VM (`node:22-bookworm-slim`) | **禁止暴露公网** | 仅 Caddy 通过 `kobo-internal` 网络反代 |
| PostgreSQL 16 | Docker 内网 `postgres:5432` | GCP GCE VM (`postgres:16-alpine`) | **禁止暴露公网** | 数据挂载命名卷 `kobo_pg_data` 持久化 |
| SSH 运维 | `<GCE_STATIC_IP>:22` | GCP GCE VM | `22`（建议优先走 IAP / `gcloud compute ssh`） | 部署与远程初始化 |

---

#### 6.3.2 部署 Agent 必须创建/修订的配置文件清单

部署 Agent 开始推云前，必须在仓库中补齐以下 7 个文件（**严禁改动已验收通过的业务源码**）：

1. **修正 `apps/backend/pnpm-workspace.yaml`**（消除 Linux Docker 容器下 `pnpm install` 对占位字符串的警告/报错）：
   ```yaml
   nodeLinker: hoisted
   allowBuilds:
     "@medusajs/telemetry": true
     "@swc/core": true
     "esbuild": true
     "msgpackr-extract": true
     "protobufjs": true
   onlyBuiltDependencies:
     - "@medusajs/telemetry"
     - "@swc/core"
     - "esbuild"
     - "msgpackr-extract"
     - "protobufjs"
   ```

2. **创建 `apps/backend/.dockerignore`**（严禁将本地 `.env` 与 `node_modules` 打入镜像）：
   ```dockerignore
   node_modules
   .medusa
   .env
   .env.*
   !.env.example
   dist
   coverage
   *.log
   .git
   ```

3. **创建 `apps/backend/docker-entrypoint.sh`**（必须使用 **LF** 换行符）：
   ```sh
   #!/bin/sh
   set -e

   echo "[kobo-backend] Running Medusa database migrations..."
   pnpm db:migrate

   echo "[kobo-backend] Starting Medusa v2 production server..."
   exec pnpm start
   ```

4. **创建 `apps/backend/Dockerfile`**（严格匹配 `engines.node >= 22.22.0` 与构建期烘焙 Admin 后端 URL）：
   ```dockerfile
   FROM node:22-bookworm-slim

   RUN apt-get update \
     && apt-get install -y --no-install-recommends ca-certificates curl \
     && rm -rf /var/lib/apt/lists/* \
     && npm install -g pnpm@12.4.2

   WORKDIR /app

   COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
   RUN pnpm install --frozen-lockfile

   COPY . .
   RUN sed -i 's/\r$//' /app/docker-entrypoint.sh && chmod +x /app/docker-entrypoint.sh

   # 关键防坑：Medusa Admin 前端静态包在 build 期将 MEDUSA_BACKEND_URL 烘焙进 JS Bundle
   ARG MEDUSA_BACKEND_URL=https://api.example.com
   ENV MEDUSA_BACKEND_URL=${MEDUSA_BACKEND_URL}
   ENV NODE_OPTIONS="--max-old-space-size=2560"

   RUN pnpm build

   ENV NODE_ENV=production
   ENV PORT=9000

   EXPOSE 9000
   ENTRYPOINT ["/app/docker-entrypoint.sh"]
   ```

5. **创建 `deploy/gce/docker-compose.prod.yml`、`deploy/gce/Caddyfile` 与 `deploy/gce/.env.prod.example`**：
   - `deploy/gce/docker-compose.prod.yml`：
     ```yaml
     services:
       postgres:
         image: postgres:16-alpine
         container_name: kobo-postgres-prod
         restart: unless-stopped
         environment:
           POSTGRES_DB: kobo_medusa
           POSTGRES_USER: postgres
           POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:?POSTGRES_PASSWORD is required}
         volumes:
           - kobo_pg_data:/var/lib/postgresql/data
         networks:
           - kobo-internal
         healthcheck:
           test: ["CMD-SHELL", "pg_isready -h 127.0.0.1 -U postgres -d kobo_medusa"]
           interval: 5s
           timeout: 3s
           retries: 15

       backend:
         build:
           context: ../../apps/backend
           dockerfile: Dockerfile
           args:
             MEDUSA_BACKEND_URL: ${MEDUSA_BACKEND_URL:?MEDUSA_BACKEND_URL is required}
         container_name: kobo-backend-prod
         restart: unless-stopped
         env_file:
           - .env.prod
         environment:
           NODE_ENV: production
           PORT: 9000
           DATABASE_URL: postgres://postgres:${POSTGRES_PASSWORD}@postgres:5432/kobo_medusa
         depends_on:
           postgres:
             condition: service_healthy
         networks:
           - kobo-internal
         healthcheck:
           test: ["CMD-SHELL", "curl -sf http://127.0.0.1:9000/health || exit 1"]
           interval: 10s
           timeout: 5s
           retries: 12
           start_period: 40s

       caddy:
         image: caddy:2-alpine
         container_name: kobo-caddy-prod
         restart: unless-stopped
         ports:
           - "80:80"
           - "443:443"
           - "443:443/udp"
         volumes:
           - ./Caddyfile:/etc/caddy/Caddyfile:ro
           - caddy_data:/data
           - caddy_config:/config
         depends_on:
           backend:
             condition: service_healthy
         networks:
           - kobo-internal

     networks:
       kobo-internal:
         driver: bridge

     volumes:
       kobo_pg_data:
       caddy_data:
       caddy_config:
     ```
   - `deploy/gce/Caddyfile`：
     ```caddyfile
     api.example.com {
         encode zstd gzip
         reverse_proxy backend:9000
     }

     # 可选应急兜底（默认不启用；仅当未来需将前端也迁出 Cloudflare 时取消注释并将前端 dist 挂载到 /srv/storefront）：
     # store.example.com {
     #     encode zstd gzip
     #     root * /srv/storefront
     #     try_files {path} /index.html
     #     file_server
     # }
     ```
   - `deploy/gce/.env.prod.example`（生产真文件 `.env.prod` 仅在 GCE VM 本地创建，**严禁提交或回传仓库**）：
     ```env
     NODE_ENV=production
     PORT=9000
     # 强随机数据库密码（仅字母数字，避免 URL 特殊字符转义问题），如 openssl rand -hex 24
     POSTGRES_PASSWORD=<replace_with_random_hex_password>
     # 强随机密钥（>= 32 字符），如 openssl rand -hex 32
     JWT_SECRET=<replace_with_random_hex_64>
     COOKIE_SECRET=<replace_with_random_hex_64>
     STORE_CORS=https://store.example.com
     ADMIN_CORS=https://api.example.com
     AUTH_CORS=https://store.example.com,https://api.example.com
     MEDUSA_BACKEND_URL=https://api.example.com
     # 使用 Stripe Test Mode 私钥（sk_test_...），必须在首次运行 pnpm seed 前填好！
     STRIPE_API_KEY=sk_test_...
     # 先填占位，Step 6 在 Stripe Dashboard 建完 Webhook 后回填真实 whsec_... 并重启 backend
     STRIPE_WEBHOOK_SECRET=whsec_replace_after_webhook_setup
     ```

6. **完善 `apps/storefront/public/_headers`**：
   ```text
   /*.glb
     Cache-Control: public, max-age=2592000, immutable

   /assets/*
     Cache-Control: public, max-age=2592000, immutable

   /*.html
     Cache-Control: public, max-age=300
     X-Content-Type-Options: nosniff
     Referrer-Policy: strict-origin-when-cross-origin

   /
     Cache-Control: public, max-age=300
     X-Content-Type-Options: nosniff
     Referrer-Policy: strict-origin-when-cross-origin
   ```

7. **创建 `apps/storefront/deploy.mjs`**（从 `apps/storefront` 目录执行 `node deploy.mjs`）：
   - 前置校验：检查 `apps/storefront/.env.production` 存在，且 `VITE_MEDUSA_BACKEND_URL` 为 `https://api.example.com`、`VITE_MEDUSA_PUBLISHABLE_KEY` 为线上新生成的 `pk_...`（不得为空/占位符/本地 `localhost`）、`VITE_STRIPE_PUBLISHABLE_KEY` 为真实 `pk_test_...`。
   - 调用 `pnpm build` 生成 `apps/storefront/dist/`（自动包含 `public/_headers`、12.06 MB `.glb` 与 25 张实拍图）。
   - 复用全局 `cf` 包的 `@cloudflare/build-output-utils`（参考根目录原 `deploy.mjs` 第 83–118 行），输出 Build Output Specification v0：
     - `name: "kobo-archive"`（覆盖更新原线上 Worker，直接复用域名绑定）
     - `domains: ["store.example.com"]`
     - `assets: { htmlHandling: "auto-trailing-slash", notFoundHandling: "single-page-application" }`（**核心变更：必须开启 SPA fallback**）
     - `writeAssets({ root, sourceDirectory: "dist" })`
   - 执行 `cf deploy --prebuilt`。

---

#### 6.3.3 严格按序执行的 8 步上线流水线（Runbook）

> **前置人工授权提示**：本机当前已登录 `cf` CLI（Zone `example.com` 权限就绪），尚未安装 `gcloud` CLI。部署 Agent 执行 Step 1 前需先安装 `gcloud` 并请用户完成 `gcloud auth login` 与确认目标 GCP Project ID（或由用户提供已在 GCP Console 创建好的 VM 名称/Zone/Project）。

- **Step 1 · 创建并初始化 Google Cloud GCE 虚拟机**
  1. 推荐规格：
     - 区域/可用区：`asia-southeast1-b`（新加坡，亚洲与马来西亚延迟最低）
     - 机型：`e2-medium`（2 vCPU / 4 GB RAM，稳定支撑 `medusa build` 与生产运行）
     - 系统盘：Ubuntu 24.04 LTS，`20 GB` 标准持久化磁盘 (`pd-standard`)
     - 网络：绑定 **预留静态外部 IP**（防止 VM 重启后 IP 变化导致 DNS 失效），勾选 `Allow HTTP traffic (80)` 与 `Allow HTTPS traffic (443)`（防火墙**严禁放行 `5432` 和 `9000`**）。
  2. 登录 VM 后安装 Docker Engine & Docker Compose Plugin（官方 apt 源），并配置 **2 GB Swap**（防止容器构建编译 Admin 前端时偶发 OOM）：
     ```bash
     sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile
     echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
     ```

- **Step 2 · 配置 Cloudflare DNS 解析**
  1. 在 `example.com` Zone 下新增 `A` 记录（可通过已登录的 `cf` CLI 或 Cloudflare Dashboard 操作）：
     - Type：`A`
     - Name：`api.kobostudio`（完整域名：`api.example.com`）
     - IPv4 address：`<GCE_STATIC_IP>`
     - Proxy status：**`DNS Only`（灰云，切勿开启小黄云代理！）**
     - TTL：`Auto`
  2. 验证生效：`nslookup api.example.com` 返回 `<GCE_STATIC_IP>` 后再进入 Step 4，以免 Caddy 申请证书失败触发限流。

- **Step 3 · 上传后端代码并在 VM 现场生成 `.env.prod`**
  1. 在本机打包纯净部署包（仅包含 `apps/backend`（排除 `node_modules` / `.medusa` / `.env`）与 `deploy/gce`），通过 `gcloud compute scp` 上传至 VM `/opt/kobo-archive/` 并解压，保持相对目录结构：
     `/opt/kobo-archive/apps/backend/` 与 `/opt/kobo-archive/deploy/gce/`。
  2. 在 VM `/opt/kobo-archive/deploy/gce/` 下基于 `.env.prod.example` 创建 `.env.prod`（权限 `chmod 600 .env.prod`）：
     - 使用 `openssl rand -hex 24` 生成 `POSTGRES_PASSWORD`，使用 `openssl rand -hex 32` 分别生成 `JWT_SECRET` 与 `COOKIE_SECRET`。
     - 填入真实的 Stripe Test Mode 私钥 `STRIPE_API_KEY=sk_test_...`（可复用本地测试私钥，**严禁回显到日志或提交至仓库**）。

- **Step 4 · 构建镜像、启动服务并验证自动 HTTPS**
  1. 在 VM `/opt/kobo-archive/deploy/gce` 执行：
     ```bash
     docker compose --env-file .env.prod -f docker-compose.prod.yml up -d --build
     ```
  2. 观察日志确认 `postgres` healthy → `backend` 完成 `pnpm db:migrate` 且启动监听 `9000` → `caddy` 成功签发 `api.example.com` Let's Encrypt 证书：
     ```bash
     docker compose --env-file .env.prod -f docker-compose.prod.yml ps
     docker compose --env-file .env.prod -f docker-compose.prod.yml logs -n 80 backend caddy
     ```
  3. 公网实测：`curl -i https://api.example.com/health` 返回 `HTTP/2 200 OK`。

- **Step 5 · 首次远程数据初始化与创建生产 Admin 账号**
  1. 执行幂等种子脚本（必须在 `.env.prod` 已配置真实 `STRIPE_API_KEY` 后运行）：
     ```bash
     docker compose --env-file .env.prod -f docker-compose.prod.yml exec backend pnpm seed
     ```
     - **检查输出确认**：日志必须包含 `Malaysia payment providers: pp_stripe_stripe, ...`。
     - **记下输出的线上全新 `Publishable API Key`（`pk_...`）**，供 Step 7 前端 `.env.production` 使用。
  2. 创建生产 Admin 管理员账号（使用强密码并安全告知用户）：
     ```bash
     docker compose --env-file .env.prod -f docker-compose.prod.yml exec backend npx medusa user -e admin@example.com -p "<生产强密码>"
     ```
  3. 浏览器打开 `https://api.example.com/app` 验证 Admin 登录正常且侧边栏 **Raffles** 页面显示 `DROP NO. 042`。

- **Step 6 · 绑定 Stripe Test Mode Webhook**
  1. 在 Stripe Dashboard（确保右上角处于 **Test mode / 测试模式**）→ `Developers` → `Webhooks` → `Add destination / Add endpoint`：
     - Endpoint URL：`https://api.example.com/hooks/payment/stripe_stripe`
     - 勾选事件：
       - `payment_intent.succeeded`
       - `payment_intent.amount_capturable_updated`
       - `payment_intent.payment_failed`
  2. 复制该 Endpoint 的 **Signing secret (`whsec_...`)**，更新 VM `/opt/kobo-archive/deploy/gce/.env.prod` 中的 `STRIPE_WEBHOOK_SECRET`，随后仅重建重启 `backend` 生效：
     ```bash
     docker compose --env-file .env.prod -f docker-compose.prod.yml up -d backend
     ```

- **Step 7 · 配置并部署前端至 Cloudflare Workers Static Assets**
  1. 在本机创建 `apps/storefront/.env.production`（加入 `.gitignore`，不入库）：
     ```env
     VITE_MEDUSA_BACKEND_URL=https://api.example.com
     VITE_MEDUSA_PUBLISHABLE_KEY=<Step 5 线上数据库生成的 pk_...>
     VITE_STRIPE_PUBLISHABLE_KEY=pk_test_...
     ```
  2. 在 `apps/storefront` 目录执行部署脚本：
     ```bash
     node deploy.mjs
     ```
  3. 验证 `https://store.example.com` 已切换为新版 React + 3D 应用（不再是旧静态页）。

- **Step 8 · 线上全链路复验与演示态复位**
  1. 严格按 **8.2 线上部署验收标准** 逐项验证（HTTPS、CORS、SPA 刷新、3D 加载缓存、完整注册 → 抽签 → 开奖 → Stripe 测试卡 `4242 4242 4242 4242` 成单 → Webhook 回调成功）。
  2. 验收通过后，在 `https://api.example.com/app` → **Raffles** 点击一次 **`Reset Demo`**，确保线上回归干净初始状态（库存全部恢复为 `3`、`EU 44.0` 为 `0`、无测试报名脏数据），随时可供面试官体验。
  3. （可选清理）待线上稳定运行并获用户确认后，再清理根目录旧静态文件（`index.html`, `raffle.html`, `stage-engine.js`, `deploy.mjs`, `dist/`, `assets/`, `20261202023516_67ad1ce4.glb`）。

---

#### 6.3.4 生产部署高频避坑清单（部署 Agent 必读）

1. **Admin 构建期 URL 陷阱**：`MEDUSA_BACKEND_URL` 必须在 `docker build` 阶段通过 `--build-arg` 传入（而不仅是容器运行时注入），否则打开 `https://api.example.com/app` 后 Admin 前端请求仍会打向 `http://localhost:9000`。
2. **线上独立 Publishable Key**：严禁直接复用本地 `.env.local` 中的 `pk_示例占位`！线上全新 PostgreSQL 数据库执行 `pnpm seed` 会生成新的 Publishable Key，前端 `.env.production` 必须使用线上新 Key，否则所有 `/store/*` 接口会返回 `400 Publishable API key required/invalid`。
3. **先填 Stripe Key 再跑 `seed`**：`medusa-config.ts` 会检测有效 `sk_test_...` 才加载 `pp_stripe_stripe`。务必先在 `.env.prod` 配好真实 `STRIPE_API_KEY` 启动容器，再执行 `pnpm seed`。
4. **Cloudflare DNS 灰云（DNS Only）**：`api.example.com` 务必关闭小黄云代理，避免 Cloudflare SSL 模式冲突、Caddy ACME 验证失败或代理干扰 Stripe Webhook 请求头。
5. **Node 版本与 Windows 换行符**：后端要求 Node `>= 22.22.0`（Dockerfile 固定 `node:22-bookworm-slim`），且 `docker-entrypoint.sh` 必须通过 `sed -i 's/\r$//'` 剔除 CRLF，避免 Linux 容器启动报错。
6. **严禁密钥泄露与端口裸奔**：严禁在对话输出、终端日志或镜像层暴露任何密钥明文；严禁将 `postgres:5432` 或 `backend:9000` 映射到宿主机公网接口。

---

## 7. 分阶段实施路线图（供开发 Agent 严格按序执行）

开发 Agent 必须按以下 **6 个里程碑**依次推进，**严格遵守“先本地跑通验收，再部署上线”的阶段闸门**：

### Phase 1：本地工程底座与 Medusa v2 后端初始化（✅ 已完成并验收）
- [x] 建立后端结构（`apps/backend`）及根目录 `docker-compose.yml`（PostgreSQL 16）。
- [x] 初始化 `apps/backend`（Medusa v2.23.1），配置 `medusa-config.ts`（含 `@medusajs/medusa/payment-stripe` 与 `raffle` 模块）。
- [x] 实现幂等 `seed.ts`（Region MYR + Stripe Provider + 免费 Shipping Option + `AERO-01` 18 个 SKU 库存 + 日历商品 + 默认 Campaign），已在本地跑通迁移与初始化，本地 Publishable Key 为 ``。

### Phase 2：`raffle` 自定义模块、Workflows 与全套 API（✅ 已完成并验收）
- [x] 创建 `RaffleCampaign`、`RaffleEntry`（含联合唯一索引）、`DropReminder` 模型与 `defineLink`，并生成执行数据库迁移。
- [x] 实现 5 个核心 Workflows（`enterRaffle`、`drawRaffleWinners`、`prepareRaffleCheckout`、`completeRaffleOrder`、`resetRaffleDemo`）及补偿步骤。
- [x] 实现全部 `/store/raffles/*` 与 `/admin/raffles/*` 接口及 `middlewares.ts`（JWT 鉴权 + Zod 请求校验）。
- [x] Jest 单元测试（29/29）与 `scripts/e2e-verify.mjs`（12/12）全部通过。

### Phase 3：Medusa Admin 抽签控制台 UI（✅ 已完成并验收）
- [x] 实现 `src/admin/routes/raffles/page.tsx`，接入 `/admin/raffles` 接口。
- [x] 已验证 `medusa build` 全绿通过且本地 `http://localhost:9000/app` 正常访问（管理员：`admin@example.com` / `<请设置管理员密码>`）。

### Phase 4：前端 Vite + React 迁移与 3D 展台封装（✅ 已完成并验收）
- [x] 初始化 `apps/storefront`（Vite + React 19 + TS + Tailwind CSS + Three.js r176 + `@medusajs/js-sdk` + `@stripe/react-stripe-js`），迁移 `12.06 MB` `.glb` 与 25 张实拍图片至 `public/`。
- [x] 严格按第 2 章清单清理所有防伪溯源/NFC/链上/预授权/短信冗余元素。
- [x] 将 `stage-engine.js` 重构封装为 `src/lib/stage-engine.ts` + `SneakerStage.tsx` 并完成 r176 物理光照与 HDR 棚拍反射校准，3D 旋转、剖面/线框、3 配色切换、2D 六视角及 3.5X 放大镜均验收通过。
- [x] 完成 `Header`、`HeroDropSection`（动态价格/倒计时/库存矩阵/售罄态）、`CraftsmanshipSection`、`DropCalendarSection`（含预约提醒）。

### Phase 5：本地全链路闭环联调（✅ 已完成并验收）
- [x] 实现 `AuthContext`（JWT 持久化）与 `AuthModal`（三步法邮箱注册与登录）。
- [x] 实现瘦身版右侧抽屉 `RaffleDrawer`（支持 `/?panel=raffle` 直达）与 `MyRafflesDrawer`。
- [x] 实现独立付款页 `/checkout/:entryId`（暗黑主题 Stripe `PaymentElement` + Test Card 快捷提示 + `confirmPayment` + 回调 `complete` 成单 + 成功回执页）。
- [x] 在本地（`http://localhost:5173` + `http://localhost:9000`）已接通真实 Stripe Test Mode 并通过用户全部本地验收，**Local-First 闸门已正式放行**。

> **📌 当前执行起点（Phase 6 部署放行）**：Phase 1–5 已全部完成并通过用户本地验收。**部署 Agent 请严格按照第 6.3 节（方案 A：Google Cloud GCE + Docker Compose + Caddy + Cloudflare Workers Static Assets）从 Phase 6 开始执行**，切勿改动已验收通过的前后端业务逻辑代码。

### Phase 6：生产部署上线与线上复验（方案 A：GCP GCE + Cloudflare Workers）
- [ ] **准备部署配置文件**：按 6.3.2 修正 `apps/backend/pnpm-workspace.yaml`，创建 `apps/backend/Dockerfile`、`.dockerignore`、`docker-entrypoint.sh`，创建 `deploy/gce/docker-compose.prod.yml`、`Caddyfile`、`.env.prod.example`，完善 `apps/storefront/public/_headers` 与创建 `apps/storefront/deploy.mjs`。
- [ ] **开通并初始化 GCP GCE 虚拟机**：创建 `asia-southeast1-b` / `e2-medium` / Ubuntu 24.04 LTS / 20 GB 磁盘 + 静态外网 IP（防火墙仅放行 22/80/443），安装 Docker Engine + Compose Plugin 并配置 2 GB Swap。
- [ ] **配置 Cloudflare DNS 并部署启动后端栈**：新增 `api.example.com` `A` 记录（**DNS Only 灰云**）指向 GCE 静态 IP；上传代码至 `/opt/kobo-archive`，在 VM 现场生成 `.env.prod`（含真实 `sk_test_...`）；启动 `docker compose --env-file .env.prod -f docker-compose.prod.yml up -d --build`，验证 `https://api.example.com/health` 返回 `200 OK`。
- [ ] **云端数据初始化与 Stripe Webhook 绑定**：在容器内运行 `pnpm seed`（确认输出 `pp_stripe_stripe` 并记下线上全新 `Publishable API Key`）与创建生产 Admin 账号；在 Stripe Test Mode 绑定 `https://api.example.com/hooks/payment/stripe_stripe` 并将 `whsec_...` 回填 `.env.prod` 重启 `backend`。
- [ ] **部署前端至 Cloudflare Workers Static Assets**：填写 `apps/storefront/.env.production`（使用线上新 `Publishable API Key`），运行 `node apps/storefront/deploy.mjs`（启用 `notFoundHandling: "single-page-application"`）覆盖发布至 `https://store.example.com`。
- [ ] **线上全链路复验与演示复位**：逐项通过 **8.2 线上部署验收标准**，最后在 `https://api.example.com/app` 执行一次 `Reset Demo`，确保线上随时可供面试官体验。

---

## 8. 端到端验收标准（Definition of Done）

### 8.1 本地验收标准（✅ 已通过）

1. **视觉与 3D 体验无回归**：桌面端与移动端均无横向溢出；3D GLB 正常加载、可自由拖拽缩放、剖面/线框切换正常；切换 3 个配色时 3D 材质、2D 六视角图与左侧尺码库存矩阵同步更新；全站已无任何“防伪溯源 / NFC / 链上哈希 / 智能合约 / 银行卡预授权 / 短信验证码”残留文案。
2. **库存与售罄真实驱动**：`EU 44.0`（库存为 0）在前端呈禁用售罄态且无法通过接口报名；后端修改某尺码库存后前端刷新立即同步。
3. **注册登录与防重校验**：新用户可通过邮箱注册并登录，刷新页面登录态保持；提交抽签成功后生成 `KOBO-XXXX` 凭据，同账号再次提交被后端唯一索引拦截返回明确错误提示。
4. **后台开奖与状态同步**：在本地 Medusa Admin（`http://localhost:9000/app`）`Raffles` 页面可见报名记录，点击“一键开奖”后，前台刷新“我的抽签”可见状态变为 `WON`（若库存不足则部分账号为 `LOST`）。
5. **Stripe Demo 付款与真实成单**：中签用户点击“前往 Stripe 付款”进入 `/checkout/:entryId`，使用测试卡 `4242 4242 4242 4242` 支付成功，页面展示真实订单号；同时在本地 Medusa Admin → `Orders` 中可见该笔已支付订单，且对应 SKU 的 Inventory 真实减少 1 双。
6. **幂等与容错**：已下单的抽签记录再次访问 `/checkout/:entryId` 不会重复创建支付或订单；在本地刷新 `/checkout/:entryId` 不会出现 404；管理员点击 `Reset Demo` 后活动与测试数据干净复位。
7. **预约提醒可用**：点击发售日历 `DROP 043` 的“预约提醒”成功落库，刷新页面仍显示“已预约”。

### 8.2 线上部署验收标准（Phase 6 完成后逐项复验）

1. **HTTPS、安全端口与跨域正常**：
   - `https://store.example.com`、`https://api.example.com/health`、`https://api.example.com/app` 均由有效 HTTPS 证书保护且访问正常；
   - 浏览器控制台无 CORS 报错，Admin 后台请求指向 `https://api.example.com`（非 `localhost`），前台 JWT 注册登录刷新保持；
   - 安全检查：公网探测 `<GCE_STATIC_IP>:5432` 与 `<GCE_STATIC_IP>:9000` 均不可达（仅 `80`/`443`/`22` 开放）。
2. **SPA 路由与静态缓存生效**：
   - 浏览器直接访问或刷新 `https://store.example.com/checkout/test` 返回 React 应用而非 Cloudflare 404；
   - `curl -I https://store.example.com/20261202023516_67ad1ce4.glb` 命中 `Cache-Control: public, max-age=2592000, immutable`。
3. **线上全流程复验与复位通过**：
   - 在 `https://store.example.com` 完整跑通一遍：`注册账号 → 抽签报名 → https://api.example.com/app 一键开奖 → 中签页用 Stripe 测试卡 4242 4242 4242 4242 支付成单 → Admin Orders 可见已支付订单且库存 -1`；
   - Stripe Dashboard（Test Mode）中对应 Webhook 事件投递状态为 `200 OK`；
   - 最终在 Admin `Raffles` 执行一次 `Reset Demo`，验证前台重新回到 `OPEN` 状态、所有测试报名清空、库存恢复初始态。
