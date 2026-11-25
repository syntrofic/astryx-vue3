# DropdownMenuItem 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/DropdownMenu/DropdownMenuItem.tsx（335 行）`
- Vue 实现：`packages/core/src/components/DropdownMenu/DropdownMenuItem.vue`
- 结论：DOM ✅（parity:dom 10 fixtures）/ 样式 ✅（计入 DropdownMenu 的 parity:css 聚合，见
  [DropdownMenu.md](DropdownMenu.md)）/ 行为 ✅（见 `DropdownMenuItem.test.ts`）
- 覆盖：row role=menuitem / 描述 id / destructive data-variant / 禁用 aria-disabled+data-disabled / 链接行 href+rel noopener+draggable=false / className
- 已登记偏差：见 [DropdownMenu.md](DropdownMenu.md) 的偏差 1–13（bottom-sheet/触摸手势/
  layer 宿主/Item 与 Indicator 复刻/i18n 等，均为菜单族共性）
- 未覆盖：
  - parity:dom 只比较 SSR 关闭态（菜单内容永不进 SSR，与官方一致）；
  - 打开态的交互由 `.test.ts` 覆盖。

## 验收

```bash
node_modules/.bin/vitest run packages/core/src/components/DropdownMenu/DropdownMenuItem.test.ts
node scripts/parity/parity-dom.mjs DropdownMenuItem    # fixtures 全绿
```


## L5 视觉回归修复记录（w10-l5-size，2026-11-25）

**修复前**：12/12 ❌「尺寸不符」800×32 vs 800×36（padding-block 6px vs 8px）。

**根因**：官方把菜单行样式放在 `Item` 的 `xstyle` 里**最后应用**（StyleX 同属性后者胜出 →
`itemSizeStyles[md].paddingBlock = spacing-1-5` 覆盖 Item 的 density balanced = 8px）。Vue 侧
`.astryx-dropdown-menu-item`(0,1,0) 被 `Item.vue` 的 `.astryx-item[data-density='balanced']`(0,2,0)
反压 → 用了 Item 的 8px。

**修法**：`DropdownMenuItem.vue` 的选择器提为复合形式
`.astryx-item.astryx-dropdown-menu-item[data-size=…]`(0,3,0) 显式表达「菜单样式覆盖 Item 基座」
（已写入 docs/02 §15 的约定；DropdownMenuSubMenu 同文件族同样受益）。

**修复后**：12/12 ✅、最大差异率 0.000%。