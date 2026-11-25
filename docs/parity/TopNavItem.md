# TopNavItem 一致性报告

本轮交互改动按源码对照记录，本轮未运行验收。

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
| 禁用事件 | 只透传调用方的 focus/blur 监听 | 其它交互回调由显式 attrs 透传过滤 | 源码已接线 |
| 触摸按压模型 | 接入 `usePressFeedback` 控制器及共享覆盖层 | 保留选中项的背景填充 | 源码已接线 |

## 未覆盖/后续

- 触摸按压覆盖层待运行验证；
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
