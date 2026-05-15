#!/usr/bin/env node
/**
 * 把 `shared/` 同步到所有需要它的目标位置：
 *   - miniprogram/shared/                （小程序运行时引用）
 *   - cloudfunctions/<fnName>/shared/    （每个云函数独立打包时一同上传）
 *
 * 之所以"复制"而不是 symlink：
 *   1) 微信开发者工具的小程序打包只看 miniprogramRoot 内的文件；
 *   2) 每个云函数上传部署时只打包自身目录；
 *   3) symlink 在 Windows / 部分 CI / 上传打包过程不被识别。
 *
 * 仓库已经把生成出来的副本一并 commit，这样 clone 下来无需先跑同步就能直接编译。
 * 修改 `shared/` 之后请重新运行 `npm run sync` 再提交。
 */

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const SRC = path.join(ROOT, "shared");

const TARGETS = [
  path.join(ROOT, "miniprogram", "shared"),
  ...listCloudFunctions().map((fn) => path.join(ROOT, "cloudfunctions", fn, "shared"))
];

function listCloudFunctions() {
  const dir = path.join(ROOT, "cloudfunctions");
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith("."))
    .map((d) => d.name);
}

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dst, entry.name);
    if (entry.isDirectory()) {
      copyDir(s, d);
    } else if (entry.isFile()) {
      fs.copyFileSync(s, d);
    }
  }
}

function rimraf(dir) {
  if (!fs.existsSync(dir)) return;
  fs.rmSync(dir, { recursive: true, force: true });
}

function main() {
  if (!fs.existsSync(SRC)) {
    console.error(`[sync-shared] 源目录不存在: ${SRC}`);
    process.exit(1);
  }
  let total = 0;
  for (const target of TARGETS) {
    rimraf(target);
    copyDir(SRC, target);
    total += 1;
    console.log(`[sync-shared] -> ${path.relative(ROOT, target)}`);
  }
  console.log(`[sync-shared] 完成，共同步 ${total} 个目标。`);
}

main();
