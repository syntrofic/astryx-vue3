#!/usr/bin/env bash
# 修复「DSH 自带 node 无法加载 pnpm 安装的原生模块（rolldown）」的签名问题。
#
# 现象：DSH runtime 的 node 带 hardened runtime，加载 ad-hoc 签名的 .node 时被
#       macOS library validation 拒绝（different Team IDs），导致 vite/vitest 启动失败。
# 方案：把 DSH node 复制到仓库内 .tools/，用 ad-hoc 签名 + 关闭 library validation 的权利重新签名。
#       不修改 DSH 安装文件；幂等，可重复执行。
#
# 用法：bash scripts/setup-node.sh
# 之后：export PATH="$(pwd)/.tools/node/bin:$PATH"
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SRC_NODE="${DSH_NODE:-$HOME/.dsh/dsh-runtimes/dsh-primary-runtime/dependencies/node/bin/node}"
DEST_DIR="$ROOT/.tools/node/bin"
DEST_NODE="$DEST_DIR/node"
ENT="$ROOT/.tools/entitlements.plist"

if [[ ! -x "$SRC_NODE" ]]; then
  echo "✖ 找不到 DSH node: $SRC_NODE" >&2
  exit 1
fi

mkdir -p "$DEST_DIR"
cat > "$ENT" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>com.apple.security.cs.disable-library-validation</key>
  <true/>
  <key>com.apple.security.cs.allow-unsigned-executable-memory</key>
  <true/>
</dict>
</plist>
PLIST

cp -f "$SRC_NODE" "$DEST_NODE"
chmod +x "$DEST_NODE"
codesign --force --sign - --entitlements "$ENT" "$DEST_NODE" >/dev/null 2>&1
codesign -d --entitlements :- "$DEST_NODE" 2>&1 | grep -q disable-library-validation || {
  echo "✖ 重签失败（entitlement 未生效）" >&2
  exit 1
}

# 冒烟：确认 vite 能启动并加载 SSR 模块（rolldown/原生模块签名的实际验证）
if [[ -f "$ROOT/node_modules/vite/package.json" ]]; then
  PROBE="$ROOT/.tools/probe.mjs"
  cat > "$PROBE" <<'JS'
import {createServer} from 'vite';
const s = await createServer({server: {middlewareMode: true}, logLevel: 'silent'});
await s.close();
JS
  if ! PATH="$DEST_DIR:$PATH" node "$PROBE" >/dev/null 2>&1; then
    echo "✖ vite 冒烟失败：重签后的 node 仍无法启动 vite" >&2
    rm -f "$PROBE"
    exit 1
  fi
  rm -f "$PROBE"
  echo "✔ vite 冒烟通过"
fi

echo "✔ 修复完成：$DEST_NODE"
echo "  用法：export PATH=\"$DEST_DIR:\$PATH\""
