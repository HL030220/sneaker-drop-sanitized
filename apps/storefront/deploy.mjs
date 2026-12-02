import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const root = process.cwd();
const file = path.join(root, ".env.production");
if (!fs.existsSync(file)) throw new Error("Missing production environment file");
const vars = Object.fromEntries(fs.readFileSync(file, "utf8").split(/\r?\n/).filter(x => x && !x.startsWith("#") && x.includes("=")).map(x => { const i = x.indexOf("="); return [x.slice(0, i).trim(), x.slice(i + 1).trim()]; }));
if (vars.VITE_MEDUSA_BACKEND_URL !== "https://api.example.com" || !/^pk_[A-Za-z0-9]+$/.test(vars.VITE_MEDUSA_PUBLISHABLE_KEY || "") || /placeholder|replace|localhost/i.test(vars.VITE_MEDUSA_PUBLISHABLE_KEY) || !/^pk_test_[A-Za-z0-9]+$/.test(vars.VITE_STRIPE_PUBLISHABLE_KEY || "")) throw new Error("Invalid production environment configuration");
execSync("pnpm build", { stdio: "inherit", env: { ...process.env, ...vars } });
const npmRoot = execSync("npm root -g", { encoding: "utf8" }).trim();
const utils = await import(pathToFileURL(path.join(npmRoot, "cf", "node_modules", "@cloudflare", "build-output-utils", "dist", "index.mjs")).href);
await utils.cleanBuildOutputDir(root);
await utils.writeRootConfig(root, {}, { isPreview: false, mode: undefined });
await utils.writeWorkerConfig({ root, config: { name: "kobo-archive", compatibilityDate: "2026-12-02", workersDev: true, domains: ["store.example.com"], assets: { htmlHandling: "auto-trailing-slash", notFoundHandling: "single-page-application" }, observability: { enabled: true, logs: { enabled: true }, traces: { enabled: true } } } });
await utils.writeAssets({ root, sourceDirectory: "dist" });
execSync("cf deploy --prebuilt", { stdio: "inherit" });
