#!/usr/bin/env node
/**
 * 仓库静态健康检查（无需安装第三方依赖）：
 *   1. 所有 .js   通过 `node --check` 语法校验
 *   2. 所有 .json 通过 JSON.parse
 *   3. miniprogram/app.json 中声明的 pages 在文件系统中存在
 *   4. 每个云函数目录都包含 index.js + package.json
 *   5. miniprogram/shared 与各云函数 shared 内容与根 shared 一致（避免忘记 sync）
 *
 * 用 `npm run check`。
 */

const fs = require("fs");
const path = require("path");
const cp = require("child_process");
const crypto = require("crypto");

const ROOT = path.resolve(__dirname, "..");
const errors = [];

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name.startsWith(".git")) continue;
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

function checkJs() {
  const files = walk(ROOT).filter((f) => f.endsWith(".js"));
  let ok = 0;
  for (const f of files) {
    const r = cp.spawnSync(process.execPath, ["--check", f], { encoding: "utf8" });
    if (r.status !== 0) {
      errors.push(`JS syntax: ${path.relative(ROOT, f)}\n${r.stderr.trim()}`);
    } else {
      ok += 1;
    }
  }
  console.log(`[check] JS 语法 OK: ${ok}/${files.length}`);
}

function checkJson() {
  const files = walk(ROOT).filter((f) => f.endsWith(".json"));
  let ok = 0;
  for (const f of files) {
    try {
      JSON.parse(fs.readFileSync(f, "utf8"));
      ok += 1;
    } catch (e) {
      errors.push(`JSON parse: ${path.relative(ROOT, f)}\n${e.message}`);
    }
  }
  console.log(`[check] JSON 解析 OK: ${ok}/${files.length}`);
}

function checkPages() {
  const appJsonPath = path.join(ROOT, "miniprogram", "app.json");
  const app = JSON.parse(fs.readFileSync(appJsonPath, "utf8"));
  const pages = app.pages || [];
  const requires = [".js", ".wxml", ".json"];
  let ok = 0;
  for (const p of pages) {
    // 微信小程序 page 路径按 "miniprogram/<p>.{js,wxml,json}" 解析。
    const base = path.join(ROOT, "miniprogram", p);
    if (requires.every((ext) => fs.existsSync(base + ext))) {
      ok += 1;
    } else {
      errors.push(`app.json pages 缺文件: ${p}（需要 .js/.wxml/.json）`);
    }
  }
  console.log(`[check] app.json pages 完整: ${ok}/${pages.length}`);
}

function checkCloudFunctions() {
  const dir = path.join(ROOT, "cloudfunctions");
  if (!fs.existsSync(dir)) return;
  const fns = fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith("."));
  let ok = 0;
  for (const fn of fns) {
    const indexJs = path.join(dir, fn.name, "index.js");
    const pkg = path.join(dir, fn.name, "package.json");
    if (fs.existsSync(indexJs) && fs.existsSync(pkg)) ok += 1;
    else errors.push(`cloudfunction 不完整: ${fn.name}（需要 index.js + package.json）`);
  }
  console.log(`[check] 云函数完整性: ${ok}/${fns.length}`);
}

function hashDir(dir) {
  if (!fs.existsSync(dir)) return null;
  const h = crypto.createHash("sha256");
  const items = walk(dir).sort();
  for (const f of items) {
    h.update(path.relative(dir, f));
    h.update("\0");
    h.update(fs.readFileSync(f));
    h.update("\0");
  }
  return h.digest("hex");
}

function checkSharedSync() {
  const srcHash = hashDir(path.join(ROOT, "shared"));
  if (!srcHash) {
    errors.push("缺少 shared/ 源目录");
    return;
  }
  const targets = [
    path.join(ROOT, "miniprogram", "shared"),
    ...fs
      .readdirSync(path.join(ROOT, "cloudfunctions"), { withFileTypes: true })
      .filter((d) => d.isDirectory() && !d.name.startsWith("."))
      .map((d) => path.join(ROOT, "cloudfunctions", d.name, "shared"))
  ];
  let ok = 0;
  for (const t of targets) {
    const h = hashDir(t);
    if (h === srcHash) ok += 1;
    else errors.push(`shared 未同步: ${path.relative(ROOT, t)}（请运行 npm run sync）`);
  }
  console.log(`[check] shared 同步一致: ${ok}/${targets.length}`);
}

function main() {
  checkJs();
  checkJson();
  checkPages();
  checkCloudFunctions();
  checkSharedSync();
  if (errors.length > 0) {
    console.error("\n[check] 失败：\n" + errors.map((e) => "  - " + e).join("\n"));
    process.exit(1);
  }
  console.log("\n[check] 全部通过 ✓");
}

main();
