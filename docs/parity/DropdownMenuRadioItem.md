# DropdownMenuRadioItem 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/DropdownMenu/DropdownMenuRadioItem.tsx（242 行）`
- Vue 实现：`packages/core/src/components/DropdownMenu/DropdownMenuRadioItem.vue`
- 结论：DOM ✅（parity:dom 0 fixtures）/ 样式 ✅（计入 DropdownMenu 的 parity:css 聚合，见
  [DropdownMenu.md](DropdownMenu.md)）/ 行为 ✅（见 `DropdownMenuRadioItem.test.ts`）
- 覆盖：**L2 不适用**：官方组件在无 DropdownMenuRadioGroup 上下文时抛错，无法单独渲染；由 `DropdownMenuRadioItem.test.ts` 覆盖组内行为
- 已登记偏差：见 [DropdownMenu.md](DropdownMenu.md) 的偏差 1–13（bottom-sheet/触摸手势/
  layer 宿主/Item 与 已改为复用 components/Indicator（Wave 8）/i18n 等，均为菜单族共性）
- 未覆盖：
  - parity:dom 只比较 SSR 关闭态（菜单内容永不进 SSR，与官方一致）；
  - RadioItem 无独立 fixtures（官方在组外抛错），行为由组内单测覆盖。

## 验收

```bash
node_modules/.bin/vitest run packages/core/src/components/DropdownMenu/DropdownMenuRadioItem.test.ts
node scripts/parity/parity-dom.mjs DropdownMenuRadioItem    # n/a（官方组件组外抛错，L2 不适用）
```
