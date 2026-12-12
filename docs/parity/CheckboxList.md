# CheckboxList 一致性报告

- 官方来源：`packages/core/src/CheckboxList/CheckboxList.tsx`（371 行）+ `CheckboxListContext.tsx` +
  `requiredGroup.ts` + `index.ts` + `CheckboxList.doc.mjs`
- Vue 实现：`packages/core/src/components/CheckboxList/`
- 结论：**DOM ✅ / 样式 ✅（0 ❌）/ 行为 ✅**（Field 已复用；行已改为组合 `Item`；List 已移植，本目录用内联等价标记，见下）
- 覆盖：fixtures 15 条；density（balanced/compact）、hasDividers、isDisabled、isReadOnly、
  description、isLabelHidden、isOptional、isRequired、status error、width、collection 模式、
  元素 schema 子节点（1 个 / 2 个）
- 验收命令与结果：
  - `node_modules/.bin/vitest run packages/core/src/components/CheckboxList` → **21 passed**
  - `node scripts/parity/parity-dom.mjs CheckboxList CheckboxListItem` → **fixtures 15/15 + 8/8 ✅**
  - `node scripts/parity/parity-css.mjs CheckboxList` → **keys 1 · ✅ 1 · ❌ 0 · 多余属性 0**

## DOM 契约（与官方 SSR 逐字符对齐）

```html
<div class="astryx-field … astryx-checkbox-list">
  <span id="label-id" class="astryx-field-label …">Notifications</span>
  <div role="group" aria-labelledby="label-id">
    <ul role="list" class="astryx-list" data-density="balanced" data-list-style="none">…</ul>
  </div>
  <!-- status.message：FieldStatus（detached） -->
</div>
```

- 根 `astryx-field` + `astryx-checkbox-list`（官方 `mergeProps(themeProps('checkbox-list'), …)` 交给 Field）；
  标签为 `<span>`（组标签，不是 `<label>`）+ `aria-labelledby` 连线；描述包在 label group 内。
- `aria-describedby` 顺序 = 调用方 → 描述 → 状态消息 → 禁用原因；`aria-disabled` = 整组禁用
  或调用方值；错误状态只在各 checkbox 上置 `aria-invalid`（组本身不置，官方在 item 内处理）。
- List：`ul.astryx-list` + `data-density` + `data-list-style="none"`（默认）。
- 行（`CheckboxListItem`）：组合 `Item` → `li.astryx-item.astryx-list-item` + Item 的行布局/
  槽结构；组内可交互行为 Item 的委托模式（行内只有 checkbox 一个 tab stop）。
  详见 [CheckboxListItem.md](./CheckboxListItem.md)。
- 宽度：动态类 + 内联 `--astryx-checkbox-list-width`（镜像官方 StyleX 编译形态）。

## 行为（与官方逐条对齐）

- **collection 模式**（提供 `value` 数组）：子项勾选态来自数组，`onChange(values, toggledValue)`
  上抛；**standalone**（未提供 `value`）：子项用 `isChecked`/`onCheck`。
- `changeAction`：pending 值记入 `loadingValues`，对应项 checkbox 内 Spinner + `aria-busy`，
  阻止重试；其余项仍可交互（官方 useOptimistic ×2 语义）。
- `isRequired`：`RequiredGroup` 把原生 `required` 落在「无勾选时首个可用 checkbox」上，
  有勾选时全部撤下（浏览器据此阻止提交并聚焦该框）。Vue 版用响应式注册表实现；
  官方用 DOM 注册 + MutationObserver 处理顺序变化，Vue 版在注册/状态变化时重算。
- 整组禁用原因传给行内 `CheckboxInput`。0.7.23 从首帧起通过 `aria-describedby` 关联隐藏文本，首次显示后转由浮层内容提供同一描述。

## 已登记偏差

| 项 | 类型 | 原因 / 影响 |
| --- | --- | --- |
| `Field` | **复用（无偏差）** | 官方复用 `Field`（标签/描述/状态/宽度）；Vue 版直接使用已落地的 `components/Field` 公开 `Field`（Field parity ✅）。 |
| `Item`（行布局） | **复用（无偏差）** | 行由 `CheckboxListItem` 组合 `Item` 提供（官方 `ListItem` → `Item`；`ListItem` 尚未移植，直接组合 Item，`as="li"`）。行 DOM/委托交互与官方 SSR 一致，见 [CheckboxListItem.md](./CheckboxListItem.md)。 |
| `List`（列表容器） | ✅ 等价实现（List 已移植；代码复用归 G15） | 官方用 `List`（`ul.astryx-list` + 密度/分隔线/edge）组织行；本组件直接输出官方等价的 `ul.astryx-list[data-density][data-list-style]`，DOM/样式一致；改为组合 `List` 会新增包装层、改变官方 DOM，故保留内联。 | — |
| 禁用原因的 Tooltip | ✅ 已接线（2026-11-25，经 CheckboxInput） | 行内 CheckboxInput 复用 Tooltip 子系统；`aria-describedby` 连线与打开态由 CheckboxInput 单测覆盖。 |
| `RequiredGroup` 的实现方式 | 语义等价 | 官方 DOM 注册 + `observeMutations`（行 keyed 重排后仍正确）；Vue 版响应式注册表在注册/更新时重算。未移植 MutationObserver 的「纯 DOM 移动」触发（Vue 渲染路径下由组件更新驱动）。 |

## 键盘行为对照结论

官方 **没有** roving tabindex、也没有方向键/Home/End 组导航（`CheckboxList.tsx` /
`CheckboxListItem.tsx` 无任何键盘处理器；`ListItem` 的键盘入口仅服务于其自身的
可点击行模式）。这正是 checkbox group 与 radiogroup 的 APG 差异：

- 每个 checkbox 是一个独立 tab stop；Space 切换（原生），Enter 不切换（原生 checkbox 行为）；
- 行（`CheckboxListItem`）不是键盘焦点：`interactiveRef` 把行点击委托给 checkbox，
  保持「每个选项一个 tab stop」（WCAG 4.1.2 / APG checkbox pattern）；
- Vue 版逐条一致：不添加任何按键拦截，键盘事件全部交给原生 checkbox。

因此 `Home`/`End`/方向键在 CheckboxList 中**不移动焦点**（与官方一致，不是缺口）。

## 未覆盖 / 后续

- collection 模式下的 items 不在 parity fixtures 中（harness 的 slot schema 只能渲染元素，
  不能渲染 `CheckboxListItem` 组件）；item 的独立 DOM 由 `docs/parity/CheckboxListItem.md`
  （standalone fixtures 8 条）与组件测试覆盖。
- `List` 容器与 `ListItem` 行上下文（edge/reorder/divider）的视觉（见上）。

共享 `boxHold` 已接入。启用的控件盒锁定接触时的文字选择。仍停在盒上的长按抬起优先等待浏览器点击，缺失时才补发；滚动、取消、已认领长按及被取消的菜单或触摸结束都阻止回落。本轮未运行验收。
