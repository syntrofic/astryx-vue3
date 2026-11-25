# Top Nav Item

> 状态：**todo** · Tier 5 · 应用骨架与数据 · 官方分类：Navigation / Navigation · 官方源码 `TopNav`（3651 行）

Navigation link item for use in TopNav startContent: renders as an anchor with hover and selected states.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `label` | `string` | ✅ | `` | Accessible label for the nav item. Rendered as visible text by default. When isIconOnly is true, used as aria-label instead. |
| `href` | `string` |  | `` | Navigation target URL. |
| `isSelected` | `boolean` |  | `false` | Whether this nav item is currently selected. Sets aria-current="page" and applies highlighted styles. |
| `isDisabled` | `boolean` |  | `false` | Whether the nav item is disabled. Sets aria-disabled, drops href/target so the item cannot navigate, and prevents interaction. |
| `isIconOnly` | `boolean` |  | `false` | Renders the item as a square icon-only element. When true, label becomes the aria-label and visible text is hidden. Requires icon to be set. |
| `icon` | `ReactNode` |  | `` | Optional icon to display before the label. |
| `children` | `ReactNode` |  | `` | Custom content to render instead of the label text. |
| `as` | `LinkComponentType` |  | `` | Custom component to render instead of <a>. Overrides the provider-level default set by LinkProvider. Must accept href, className, style, and children props. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

# TopNavItem 一致性报告

- 官方来源：`packages/core/src/TopNav/TopNavItem.tsx`（370 行）+ `TopNavItem.doc.mjs`
- Vue 实现：`packages/core/src/components/TopNav/TopNavItem.vue`
- 结论：DOM ✅ / 样式 ✅ / 行为 ✅
- 覆盖：fixtures 6 条（default / href / selected / disabled-link / icon-only / link-attrs：
  target/rel/download/referrerPolicy）；单测 7 例（action 键盘 Enter/Space、禁用点击阻止、
  children 覆盖 label、icon-only aria-label）。
- 已对齐：`<a>` 根与 `href/target/rel/download/referrerPolicy` 透传、`aria-current="page"` +
  `data-selected="selected"`、禁用无 href + `role="link"` + `aria-disabled` + `tabindex=0`、
  action（无 href 有 onClick）`role="button"` + `tabindex=0` + Enter 立即 / Space keyup 激活、
  `isIconOnly` 只渲染 icon + aria-label、抽屉模式（`data-mode="drawer"`）使用 NavItem 共享行外观。

## 已登记偏差

| 位置 | 偏差 | 原因 | 影响 |
| --- | --- | --- | --- |
| `withholdCallerHandlers` | 禁用态未过滤调用方透传的 `on*` 处理（仅组件自身 onClick/键盘路径被拦截） | Vue attrs 透传层无法逐项过滤 | 禁用条目上调用方自带的原生监听仍可能被触发（组件文档承诺的交互语义不受影响） |
| 触摸按压模型 | 只写 `data-astryx-pressable=""`，`data-astryx-press="on/fading"` 控制器未移植 | 共享 press 控制器（W1 composables 仅 `usePressFeedback` 安装器）未接入组件 | 触摸端无按压高亮（桌面 `:active` 正常） |
| 抽屉模式 | **TEMP-PENDING（W10-A10：AppShell 已 provide `TopNavRenderContext`，抽屉形态待接线）** |

## 未覆盖/后续

- 触摸 press 属性（待共享 press 控制器接线到 TopNav 家族）；
- `as` 自定义 LinkProvider 组件的完整透传（SafeLink 已支持 href；fixtures 仅覆盖原生 `<a>`）。
---

## L5 视觉回归（Wave 10，2026-11-24）

- 结果：`node scripts/parity/parity-visual.mjs TopNavItem` **6/6 ✅、最大差异率 0.000%**
  （修复前 `disabled-link` ❌ 8.78%）。
- 根因：默认横向模式的 `focusOutlineProps.focusVisible(..., isDisabled && navItemStyles.disabled, ...)`
  会合成共享 `navItemStyles.disabled`（`color: --color-text-disabled` + `pointer-events: none`），
  Vue 只照抄了 `cursor: default`，禁用文字仍是 `--color-text-secondary`（L5 上文字明显偏深）。
- 修法：在默认模式 CSS 末尾补禁用规则 `color: var(--color-text-disabled); pointer-events: none;`。
  放在 `selected` 之后，复现官方 stylex.props 中 `isDisabled && navItemStyles.disabled` 靠后的
  优先级（禁用 + selected 同时命中时禁用色胜出）。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。