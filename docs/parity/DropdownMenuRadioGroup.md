# DropdownMenuRadioGroup 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/DropdownMenu/DropdownMenuRadioGroup.tsx（124 行）`
- Vue 实现：`packages/core/src/components/DropdownMenu/DropdownMenuRadioGroup.vue`
- 结论：DOM ✅（parity:dom 3 fixtures）/ 样式 ✅（计入 DropdownMenu 的 parity:css 聚合，见
  [DropdownMenu.md](DropdownMenu.md)）/ 行为 ✅（见 `DropdownMenuRadioGroup.test.ts`）
- 覆盖：有值 / 无选中值 / 调用方 aria-labelledby；子行无法用 fixture 元素 schema 构造
- 已登记偏差：见 [DropdownMenu.md](DropdownMenu.md) 的偏差 1–13（bottom-sheet/触摸手势/
  layer 宿主/Item 与 Indicator 复刻/i18n 等，均为菜单族共性）
- 未覆盖：
  - parity:dom 只比较 SSR 关闭态（菜单内容永不进 SSR，与官方一致）；
  - 打开态的交互由 `.test.ts` 覆盖。

## 验收

```bash
node_modules/.bin/vitest run packages/core/src/components/DropdownMenu/DropdownMenuRadioGroup.test.ts
node scripts/parity/parity-dom.mjs DropdownMenuRadioGroup    # fixtures 全绿
```
