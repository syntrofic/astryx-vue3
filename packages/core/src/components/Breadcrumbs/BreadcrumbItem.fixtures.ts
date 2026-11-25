// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Breadcrumbs/BreadcrumbItem.tsx（parity:dom 输入）

/**
 * @file BreadcrumbItem.fixtures.ts
 * @output parity:dom 输入
 * @position 覆盖 isCurrent / 自动候选 / href / 自定义 as / 纯文本 / startIcon /
 *   className / data-testid 分支，以及 menu 数据分支（悬空 aria-controls）。
 *
 * 未覆盖（parity 限制 / 已登记）：
 * - `onClick` 分支：函数不可 JSON 序列化，且 fixture 不支持函数 props →
 *   BreadcrumbItem.test.ts 覆盖（button 渲染 + 回调）。
 * - `variant`：由 Breadcrumbs 上下文提供，standalone item 固定 default →
 *   Breadcrumbs.test.ts 覆盖 supporting 组合。
 *
 * menu 分支：官方 SSR 的触发器 `aria-controls` 指向关闭态**未渲染**的菜单 id
 * （悬空引用），`normalize.mjs` 现按文档出现顺序把悬空引用归一化为 `#ref-N`
 * → 两侧可比（React `_R_*` ≡ Vue `v-*`）；打开态的 role=menu/键盘/选中关闭
 * 仍由 BreadcrumbItem.test.ts 覆盖（Layer SSR 不渲染内容）。
 */

export const fixtures = [
  {name: 'default', props: {}, slots: {default: 'Plain'}},
  {name: 'current', props: {isCurrent: true}, slots: {default: 'My Project'}},
  {name: 'current-explicit-false', props: {isCurrent: false}, slots: {default: 'Plain'}},
  {name: 'href', props: {href: '/projects'}, slots: {default: 'Projects'}},
  {name: 'href-as-a', props: {href: '/x', as: 'a'}, slots: {default: 'X'}},
  {name: 'href-current-false', props: {href: '/x', isCurrent: false}, slots: {default: 'X'}},
  {name: 'start-icon', props: {href: '/', startIcon: '★'}, slots: {default: 'Home'}},
  {name: 'current-start-icon', props: {isCurrent: true, startIcon: '★'}, slots: {default: 'Home'}},
  {name: 'caller-class', props: {className: 'caller-class'}, slots: {default: 'Plain'}},
  {name: 'data-testid', props: {'data-testid': 'crumb-fixture'}, slots: {default: 'Plain'}},
  {
    name: 'menu-data',
    props: {menu: [{label: 'Edit'}, {label: 'Duplicate'}]},
    slots: {default: 'Project'},
  },
  {
    name: 'menu-data-supporting-size',
    props: {menu: [{label: 'Open'}, {label: 'Share'}], menuSize: 'sm'},
    slots: {default: 'Actions'},
  },
] as const;
