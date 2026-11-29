# CommandPalette 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/CommandPalette/CommandPalette.tsx`（747 行）+ `CommandPalette.doc.mjs`（371 行）+ `CommandPaletteContext.ts` / `busyStartSettle.ts`
- Vue 实现：`packages/core/src/components/CommandPalette/CommandPalette.vue`（+ 同目录 6 个子组件）
- 结论：**DOM ✅ / 样式 ✅ / 行为 ✅（附下方已登记偏差）**

## 覆盖

- `parity:dom`：7 个组件单元共 **37 fixtures** 全 ✅（本组件 8 条）；
  覆盖 inline / modal / 打开 / 关闭 / 自定义空态文案 / label / 数字与字符串宽高 / aria-label / className。
- `parity:css`：`CommandPalette` 目录聚合 15 个 style key（empty/footer/hint/group/heading/
  wrapper/icon/end/spinner/input/item/itemHighlighted/itemDisabled/itemSelected/list）
  全部 ✅（spec: `docs/specs/css/CommandPalette.json`）。
- 行为：`CommandPalette.test.ts` 23 例（bootstrap / 过滤 / 分组顺序 / listbox 连线 /
  无结果空态 / bootstrap 空态 / 自定义空态文案 / 方向键高亮 / PageUp/PageDown /
  Enter 选中 / 无高亮 Enter 空操作 / inline Escape / Home/End/空格原生 / 点击选中 /
  hover 高亮 / 受控值高亮（含官方分组索引语义）/ renderItem / item 作用域插槽）；
  全家桶 vitest 共 **55 例全通过**。

## 已登记偏差

1. **React 并发特性等价实现**：官方 `useTransition` / `useOptimistic` 用「乐观搜索词 +
   乐观结果 + 版本号」实现；语义（按键即时反馈、结果与查询原子提交、关闭使在途搜索失效）
   一致，但没有 React 的调度优先级 / pending 过渡。影响：无（仅调度细节）。
2. **键盘高亮滚动**：普通 div 列表通过共享 scroll owner 记录滚动状态。高亮行只滚动列表自身，实际移动指针后才接受键盘导航时延迟的 hover。
3. **模态内播报**：使用共享 `useAnnounce` 的上下文路由。
4. **Layout 容器名 provider**：官方 Dialog 通过 `LayoutContainerContext` 让子树 Layout
   输出 `data-container="dialog"`。Vue Dialog 目前提供的是 `Dialog.context.ts` 的私有
   同义 key（与 `Layout/contexts.ts` 的公开 key 不是同一 Symbol），因此 CommandPalette
   在子树内补 `provide(LayoutContainerContext, 'dialog')`，保证 DOM 与官方逐字符一致。
   影响：仅本组件子树；未修改 Dialog/Layout（超出写入范围）。
5. **受控值高亮的分组索引**：官方 `runSearch` 用**原始结果顺序**的 `items.findIndex`
   设置 combobox 索引，而 combobox 索引对应分组后的扁平顺序；分组存在时两者可能错位。
   本移植逐项对齐官方实现（不「修正」），并由单测固定该行为。
6. **软键盘**：默认搜索输入由共享 `useMobileKeyboard` 处理触摸焦点和 reveal。
6. **内容型 prop 的 Vue 形态**：`input` / `footer` / `renderItem` / `empty*Text` 官方是
   ReactNode；Vue 用同名插槽 + 同名 prop 回退（`renderItem` 保留函数 prop 并增加
   `#item` 作用域插槽）。`input` / `footer` 无法作为 JSON fixtures 传入 parity，
   由单测覆盖。
7. **未引入 ScrollableArea / Text**：官方 List 是 `overflow-y:auto` 的普通 div、Empty 是
   裸文本节点；引入二者会产生官方不存在的包裹元素/稳定类，破坏 DOM 契约（parity:dom
   逐节点比较）。故按官方实现，不套用这两个组件。
8. **i18n 已接线（2026-11-25，W10-A02）**：四个子组件各自
   `useComponentTranslator` + `registerEnglishFallback(generated-english/CommandPalette*)`
   （label / emptySearch / emptyBootstrap / resultCount / input.* / loading / list.label /
   footer.*）；本地英文表删除。根 barrel 历史导出的 `commandPaletteText` 改为
   `CommandPalette.text.ts`（由 generated-english + `formatMessage` 组成，无重复文案）。
9. **根组件 children 严格按上游忽略**：官方 `CommandPalette` 未解构 `children`，
   但 `<Dialog {...rest}>…</Dialog>` 的显式 JSX children 会覆盖 `rest.children`；
   因此调用方放在 `<CommandPalette>` 下的内容不会渲染。组合式
   `CommandPaletteGroup` / `CommandPaletteItem` 的官方用法是放进独立的
   `CommandPaletteList`，不是放进根组件。Vue 默认插槽按同一替换语义忽略，
   并由 SSR 回归测试固定；这不是功能增强。

## 验收命令与结果

```bash
node_modules/.bin/vitest run packages/core/src/components/CommandPalette
#   → Test Files 7 passed / Tests 55 passed

node scripts/parity/parity-dom.mjs CommandPalette CommandPaletteInput CommandPaletteList \
  CommandPaletteItem CommandPaletteGroup CommandPaletteFooter CommandPaletteEmpty
#   → fixtures ✅ 37 / ❌ 0 · 组件 7/7 通过

node scripts/parity/parity-css.mjs CommandPalette
#   → keys 15 · ✅ 15 · ⚠️ 0 · ❌ 0 · 多余属性 0 · @layer astryx-base ✅

node scripts/audit-contract.mjs
#   → CommandPalette：29 文件 · 8 fixtures · ✅

# 类型检查（并行期全量 vue-tsc 可能受其它代理未完成文件影响）：
node_modules/.bin/vue-tsc --noEmit -p <仅包含 CommandPalette 的 tsconfig>
#   → exit 0（被依赖的 Dialog/Layout/Selector/Typeahead 一并编译通过）
```

## 未覆盖 / 后续

- 模态路径的客户端交互（`showModal()` / 焦点包含 / 滚动锁 / Escape 关闭栈 / 遮罩点击）
  由 `Dialog` 自身测试与 parity 覆盖；本组件只在其上组合，未重复测试（jsdom 对模态
  支持有限）。
- `#input` / `#footer` 自定义插槽内容的 parity:dom（fixtures 只有 props；默认插槽按上游语义忽略）、
  `empty*Text` 传入 VNode/组件的播报内容：由单测与人工验收覆盖。
- 视觉一致性（`parity:visual`）未运行。

## P4 接线（2026-11-25，w14-wiring）

- 删除 `CommandPalette.i18n.ts`；`CommandPalette/CommandPaletteFoo` 各组件改用共享 i18n；
  `commandPaletteText` 兼容导出保留（根 barrel 仍导出该名字，属 Vue 版额外公开面）。
  CommandPalette 家族 55 例通过。

本轮按要求暂缓自动验收。

## 主题 census 对齐（2026-11-28，oracle PartData 门禁）

- 条目 overlay 已迁移到共享类 `astryx-interaction-overlay--background-color`（官方 `interactionOverlayStyles.backgroundColor` 同源，可用态组合）；本地 background-image hover 副本已移除。census 门禁的 command-palette-item 差异已清零。

门禁：`scripts/theme-editor-preview/theme-editor-census-oracle-parity.test.mjs`（对照 `oracle-census.generated.json`）。
