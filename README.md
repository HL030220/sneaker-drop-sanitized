# Sneaker Drop（脱敏版）

球鞋发售与抽签演示项目，包含 React 店面、Medusa 后端及 3D 商品展示。此副本移除了本地环境文件、部署缓存和实际部署地址；示例地址及凭据均需自行配置。

## 本地运行

需要 Node.js 22、pnpm、Docker 与 Docker Compose。

1. 在根目录运行 `docker compose up -d` 启动本地 PostgreSQL。
2. 复制 `apps/backend/.env.example` 为 `apps/backend/.env`，按需调整；在 `apps/backend` 运行 `pnpm install`、`pnpm db:migrate`、`pnpm seed` 和 `pnpm dev`。
3. 复制 `apps/storefront/.env.example` 为 `apps/storefront/.env.local`，填入后端生成的可公开 API key；在 `apps/storefront` 运行 `pnpm install` 和 `pnpm dev`。

部署配置中的 `example.com` 只是占位符。运行端到端脚本前须通过环境变量设置 `PUBLISHABLE_KEY`、`ADMIN_EMAIL` 和 `ADMIN_PASSWORD`。生产环境必须自行生成强密钥，并配置自己的域名及服务。
