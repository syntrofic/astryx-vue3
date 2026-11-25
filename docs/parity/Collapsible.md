# Collapsible 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/Collapsible/Collapsible.tsx`（614 行）
  + `useCollapsible.ts`（140 行）+ `CollapsibleGroupContext.tsx` + `index.ts`
- Vue 实现：`packages/core/src/components/Collapsible/`（`Collapsible.vue` +
  `Collapsible.types.ts` + `CollapsibleGroupContext.ts` + `useCollapsible.ts`）
- 结论：**DOM ✅ / 样式 ✅ / 行为 ✅**（`animatedLayout` 布局动画已接线，见下）
- 覆盖：fixtures 12 条；默认（非受控默认开）、defaultIsOpen=false、受控 isOpen
  true/false、isDisabled、disabled+open、chevronPosition start/end × 开/合、
  无 children、数字 trigger、className/data-testid；单测 13 例覆盖 aria 连线、
  toggle/emit、受控、禁用、插槽优先、焦点归还、useCollapsible hook
- 验收命令与结果（2026-11-24）：
  - `node scripts/parity/parity-dom.mjs Collapsible` → fixtures ✅ 12 / ❌ 0
  - `node scripts/parity/parity-css.mjs Collapsible` → keys 20 · ✅ 20 · ⚠️ 0 · ❌ 0
    （spec 含 CollapsibleGroup 的 `wrapper` key，同目录聚合比较）
  - `node_modules/.bin/vitest run packages/core/src/components/Collapsible` → 26/26 ✅
    （含 W10-A06 新增 `Collapsible.animatedLayout.test.ts` 3 例：关闭 FLIP + 留屏离场、
    打开 FLIP + 现身、不传 handle 无动画）

## DOM / 主题契约一致性（逐项）

| 契约 | 官方 | Vue 版 |
| --- | --- | --- |
| 根元素 | `.astryx-collapsible` + `data-density`（group 有 density 时）+ `data-divided="divided"` | ✅ 逐字符一致 |
| 触发按钮 | `<button type="button">` + `aria-expanded`（"true"/"false"）+ `aria-controls`（指向 content id） | ✅ 一致 |
| 关闭态 | content 元素**始终渲染**、由 `display:none` 隐藏（官方 `contentHidden` 类，无 `hidden` 属性、无 `aria-hidden`） | ✅ 一致（`.astryx-collapsible-content:not([data-open='open'])`） |
| `data-open` | 仅打开时输出 `data-open="open"`（trigger 与 content 都有） | ✅ 一致 |
| `data-chevron-position` | 始终输出（默认 `end`） | ✅ 一致 |
| 禁用 | `aria-disabled="true"` + `tabindex="-1"` + `data-disabled="disabled"` + 无 `data-astryx-pressable`；**无原生 `disabled`** | ✅ 一致 |
| pressable | 非禁用时 `data-astryx-pressable=""` | ✅ 一致 |
| trigger 内容 | `<span>`（triggerLabel: text-box-edge/trim/flex-grow）包 trigger 文本；end 时 chevron 在后、start 时在前 | ✅ 一致 |
| chevron | `<Icon size="sm" color="secondary">`：end→`chevronDown`（0°/180°），start→`chevronRight`（0°/90°，RTL `scaleX(-1)`），盒子固定 `--text-large-size` | ✅ 一致（内部类 + CSS 规则） |
| content 内层包装 | 始终一个裸 `<div>` 包 children（官方为 animatedLayout 的滑动盒） | ✅ 一致 |
| group 行 chrome | divided 时 item 画 `border-block-start`（`:first-child` 抑制）、density padding 在 trigger/content | ✅ 一致 |

## 样式映射（官方 `styles` + `densityStyles` + focus/press 组合）

| 官方 key | 要点 |
| --- | --- |
| `root` | `width:100%` |
| `trigger` | box-sizing、flex、space-between、pointer cursor（禁用 default）、body 字体 + `--text-large-*`、semibold、`--color-text-primary`、text-align start、`padding-block:0` + focusVisible 默认环重置 |
| `triggerLabel` | `text-box-edge: cap alphabetic` + `text-box-trim: trim-both` + `flex-grow:1` |
| `triggerDisabled` | `cursor: default` + `opacity: 0.5` |
| `chevron` / `chevronOpen` / `chevronClosed` / `chevronStart*` | 盒子取 `--text-large-size`、transform 过渡（duration-fast / ease-standard）、start 侧 `margin-inline-end: --spacing-2`、RTL 镜像 |
| `contentHidden` / `content` | `display:none` / body 字体 + `padding-block-start: --spacing-1` |
| `divided` | `border-block-start-width: --border-width`（`:first-child` → 0）+ style solid + `--color-border` |
| `densityStyles.*` | trigger `padding-block` spacing-1/2/3；content `padding-block-end` spacing-1/2/3 |
| `focusOutlineStyles.focusVisible` + `interactionOverlayStyles.pressedBackgroundColor` | `:focus-visible` 共享环 longhands；`--_press-paint` / `--_press-paint-image` 变量 + `:active`（coarse 下透明）+ `data-astryx-press` 手臂 |

## 已登记偏差

| 偏差 | 原因 | 影响 |
| --- | --- | --- |
| `animatedLayout`（布局高度动画手柄） | 在提交前测量旧位置，提交后排入共享批次。关闭内容先让出空间并留屏离场，同帧重新打开时撤销离场并接续已有可见比例。 | 位移采用主题 `--duration-medium` / `--ease-move`。Reduce Motion 细指针立即落位，粗指针淡化。帧级表现待核验。 |
| 内部类 `astryx-collapsible__trigger-label` / `__chevron*` | ADR-1 | 不承诺稳定；主题契约在 4 个 `.astryx-collapsible*` target 类 + `data-*` |
| `data-testid` 不声明为 prop | Vue 会把 kebab prop 名 camel 化（`data-testid` → `dataTestid`），声明后反而收不到 attr | 走 attrs 透传到根元素，最终 DOM 与官方一致（parity 已覆盖） |
| press release 曲线复用全库共享实现 | `--astryx-press-alpha` 注册与 release 动画由 `styles/tokens.css` + 共享 press 控制器承担（与 Button 同款） | 按压视觉与主题 token 一致；release 时长为主题 token，不单列 keyframes |

## 未覆盖 / 后续（GAP 依赖见 docs/09-known-gaps.md 与 docs/parity/temp-pending-triage.md）

1. `animatedLayout` 的官方余量：`LayoutChangeSnapshot`（Vue 用 pre/post watch 替代）、
   `holdLayoutExit` 的 margin 校正循环（本版用测量高度一次给负 margin）、`holdLayoutSwap` /
   `playLayoutSwap` / `holdLayoutEdge`、可见带（band）滚动区优化 —— 见
   `packages/core/src/motion/README.md` §5。
2. 关闭前记录内容内的焦点，关闭提交后使用共享焦点归还。已移到其他控件的焦点保持原位，归还时的焦点环按触发器所属文档的最后输入方式显示。跨文档和 Shadow DOM 待浏览器验证。
3. 触摸按压的 release keyframes（依赖共享 `interactionOverlay` 的完整移植；当前为 token 化的简化表达）。
4. CollapsibleGroup 上下文内的 combined/嵌套组合（group 内再套 group）未纳入 fixtures（见 CollapsibleGroup.md）。
