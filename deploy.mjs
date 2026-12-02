// KŌBŌ ARCHIVE 一键同步优化资源并部署到 Cloudflare Workers Static Assets 的脚本
// 用法：node deploy.mjs
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const root = process.cwd();
const distDir = path.join(root, "dist");
const distAssetsDir = path.join(distDir, "assets");

// 仅复制线上页面实际引用的静态资源，排除设计稿和未使用的参考图
const coreFiles = [
  "index.html",
  "raffle.html",
  "stage-engine.js",
  "20261202023516_67ad1ce4.glb",
];

const usedAssets = [
  "prisma-hero.jpg",
  "prisma-front45.jpg",
  "prisma-front.jpg",
  "prisma-medial.jpg",
  "prisma-rear45.jpg",
  "prisma-outsole.jpg",
  "prisma-upper.jpg",
  "prisma-chassis.jpg",
  "solar-hero.jpg",
  "solar-front45.jpg",
  "solar-front.jpg",
  "solar-medial.jpg",
  "solar-rear45.jpg",
  "solar-outsole.jpg",
  "solar-upper.jpg",
  "solar-chassis.jpg",
  "glacier-hero.jpg",
  "glacier-front45.jpg",
  "glacier-front.jpg",
  "glacier-medial.jpg",
  "glacier-rear45.jpg",
  "glacier-outsole.jpg",
  "glacier-upper.jpg",
  "glacier-chassis.jpg",
  "raffle-packaging.jpg",
];

const headersContent = `# 3D 模型与图片资源启用长期缓存，提升二次访问加载速度
/*.glb
  Cache-Control: public, max-age=2592000, immutable

/assets/*
  Cache-Control: public, max-age=2592000

/stage-engine.js
  Cache-Control: public, max-age=86400

# HTML 页面短缓存，确保更新能及时生效
/*.html
  Cache-Control: public, max-age=300
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin

/
  Cache-Control: public, max-age=300
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
`;

// 1. 重建纯净的 dist/ 目录
fs.rmSync(distDir, { recursive: true, force: true });
fs.mkdirSync(distAssetsDir, { recursive: true });

for (const file of coreFiles) {
  fs.copyFileSync(path.join(root, file), path.join(distDir, file));
}
for (const img of usedAssets) {
  fs.copyFileSync(path.join(root, "assets", img), path.join(distAssetsDir, img));
}
fs.writeFileSync(path.join(distDir, "_headers"), headersContent, "utf8");

// 2. 生成 Cloudflare Build Output Specification (v0)
const npmRoot = execSync("npm root -g", { encoding: "utf8" }).trim();
const utilsPath = path.join(
  npmRoot,
  "cf",
  "node_modules",
  "@cloudflare",
  "build-output-utils",
  "dist",
  "index.mjs",
);
const utils = await import(pathToFileURL(utilsPath).href);

await utils.cleanBuildOutputDir(root);
await utils.writeRootConfig(root, {}, { isPreview: false, mode: undefined });
await utils.writeWorkerConfig({
  root,
  config: {
    name: "kobo-archive",
    compatibilityDate: "2026-12-02",
    workersDev: true,
    domains: ["store.example.com"],
    assets: {
      htmlHandling: "auto-trailing-slash",
      notFoundHandling: "none",
    },
    observability: {
      enabled: true,
      logs: { enabled: true },
      traces: { enabled: true },
    },
  },
});
await utils.writeAssets({ root, sourceDirectory: "dist" });

// 3. 调用官方 cf CLI 执行部署
execSync("cf deploy --prebuilt", { stdio: "inherit" });
