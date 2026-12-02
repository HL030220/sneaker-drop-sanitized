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
