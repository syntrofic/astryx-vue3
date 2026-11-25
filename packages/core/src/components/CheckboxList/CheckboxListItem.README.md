# CheckboxListItem（复选组行）

> 官方来源：`.reference/.../src/CheckboxList/CheckboxListItem.tsx`（411 行）。
> 一致性报告：[docs/parity/CheckboxListItem.md](../../../../../docs/parity/CheckboxListItem.md)。

`CheckboxList` 的子项（也可 standalone 使用）：组合 `Item`（官方 `ListItem` → `Item`）
得到 `li.astryx-item.astryx-list-item` 行，startContent 是视觉隐藏标签的 `CheckboxInput`，
标签/描述/endContent 由 Item 的行槽渲染。**本组件不再内联复刻行布局/行点击逻辑。**

- **props**：`label` / `value` / `description` / `endContent` / `isDisabled` /
  `isLoading` / `isChecked` / `onCheck` / `align`（类型见 `CheckboxList.types.ts`）。
- **插槽**：默认插槽 = 富标签（启用 `aria-labelledby` 命名）；`description` /
  `end-content` 命名插槽（富内容）；字符串内容也可走 prop。
- **模式**：父级 `CheckboxList` 提供 `value` 数组 → collection（勾选态来自数组，
  缺 `value` 抛错）；否则 standalone（`isChecked`/`onCheck`）。
- **行为**：行点击经 Item 委托给 checkbox（行内唯一 tab stop）；禁用/只读/loading 合并
  父级与单项；必填组的原生 `required` 由 `RequiredGroup` 决定；行描述 id 由 Item 发布，
  复选框经 `useItemDescription()` 读取后拼 `aria-describedby`。
- **Vue 映射**：Item 的 `interactiveEl` 只接受元素，而控件在父级渲染时尚不存在 →
  传稳定的「活元素句柄」（Proxy，按需解析到挂载后的 input），首渲染/SSR 即委托模式。
- **TEMP-PENDING**：`ListItem` / `List`（行上下文 / 列表容器）未移植；禁用行的委托
  合成点击由句柄短路（官方 `useClickableContainerProxy` 的 disabled 守卫待 Item 补上）。

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node scripts/parity/parity-dom.mjs CheckboxListItem   # fixtures 8/8 ✅（standalone）
node_modules/.bin/vitest run packages/core/src/components/CheckboxList  # 21 passed
```
