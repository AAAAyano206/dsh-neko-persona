/**
 * 把 DSH 自带的 @deepseek-ai/schemastery 及其依赖复制成真实文件放进 node_modules。
 *
 * 为什么要这一步：
 *   链接安装的 bundle 不在 profile 目录里，宿主对 @deepseek-ai/* 的解析映射到不了它；
 *   而直接软链到 app.asar 里也不行（ESM 的 realpath 进不去 asar）。所以把三个包复制出来。
 *
 * 用法（必须用 Electron 自带的 node，普通 node 读不了 asar）：
 *   ELECTRON_RUN_AS_NODE=1 \
 *     "/Applications/DeepSeek Harness.app/Contents/MacOS/DeepSeek Harness" \
 *     scripts/vendor-schema.cjs
 *
 * DSH 升级后如果 schemastery 版本变了，重跑一次即可。
 */
const fs = require("node:fs");
const path = require("node:path");

const APP =
  process.env.DSH_APP ?? "/Applications/DeepSeek Harness.app";
const ASAR = path.join(APP, "Contents/Resources/app.asar/dsh/node_modules");
const DST = path.join(__dirname, "..", "node_modules");
const PACKAGES = [
  "@deepseek-ai/schemastery",
  "@deepseek-ai/cosmokit",
  "@standard-schema/spec",
];

function copyTree(from, to) {
  const stat = fs.statSync(from);
  if (stat.isDirectory()) {
    fs.mkdirSync(to, { recursive: true });
    for (const name of fs.readdirSync(from)) {
      copyTree(path.join(from, name), path.join(to, name));
    }
    return;
  }
  fs.writeFileSync(to, fs.readFileSync(from));
}

for (const pkg of PACKAGES) {
  const from = path.join(ASAR, pkg);
  const to = path.join(DST, pkg);
  if (!fs.existsSync(from)) {
    console.error(`找不到 ${pkg}（${from}）——DSH 路径或版本可能变了`);
    process.exitCode = 1;
    continue;
  }
  fs.rmSync(to, { recursive: true, force: true });
  copyTree(from, to);
  console.log(`✓ ${pkg}`);
}
