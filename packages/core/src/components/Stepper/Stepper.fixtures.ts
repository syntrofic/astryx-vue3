// Copyright (c) Meta Platforms, Inc. and affiliates.
// Stepper 的 parity fixtures（docs/02 §7 / parity-dom 输入）。

/**
 * @file Stepper.fixtures.ts
 * @output 水平/垂直 × separated/on-track × 自定义 label/attrs 的容器级 fixtures
 * @position `node scripts/parity/parity-dom.mjs Stepper` 的输入。
 *
 * 说明（与 AvatarGroup/TabList 同款限制）：parity harness 只能构造原生元素，
 * 不能构造 `<Step>` 组件。Stepper 容器对 children 不做自省（每个 Step 从 context
 * 推导状态），因此这里用原生 `<li>` 占位覆盖容器 DOM 契约：
 * 稳定类、`data-orientation` / `data-indicator-position`、`aria-label`、
 * frame/summary 结构，以及（SSR 下不出现的）紧凑分支不渲染。
 * Step 的真实 DOM（aria-current、进度条、指示器、标签/描述/内容、on-track 连接段）
 * 由 `Stepper.test.ts` 的 SSR 组合用例逐节点覆盖（官方 Step 无上下文会 throw，
 * 无法作为独立 parity 单元；见 docs/parity/Step.md）。
 */

const items = [
  {tag: 'li', attrs: {}, slots: {default: 'Cart'}},
  {tag: 'li', attrs: {}, slots: {default: 'Shipping'}},
  {tag: 'li', attrs: {}, slots: {default: 'Payment'}},
] as const;

export const fixtures = [
  {name: 'default-horizontal', props: {activeStep: 1}, slots: {default: items}},
  {
    name: 'vertical',
    props: {activeStep: 1, orientation: 'vertical'},
    slots: {default: items},
  },
  {
    name: 'horizontal-ontrack',
    props: {activeStep: 0, indicatorPosition: 'on-track'},
    slots: {default: items},
  },
  {
    name: 'vertical-ontrack',
    props: {activeStep: 2, orientation: 'vertical', indicatorPosition: 'on-track'},
    slots: {default: items},
  },
  {
    name: 'custom-label',
    props: {activeStep: 0, label: 'Checkout'},
    slots: {default: items},
  },
  {
    name: 'density-spacious',
    props: {activeStep: 1, density: 'spacious'},
    slots: {default: items},
  },
  {
    name: 'horizontal-options-no-compact-ssr',
    props: {
      activeStep: 1,
      horizontalOptions: {minimumStepWidth: 200, collapsedVariant: 'withLabel'},
    },
    slots: {default: items},
  },
  {
    name: 'consumer-attrs',
    props: {
      activeStep: 1,
      id: 'checkout-steps',
      'data-testid': 'stepper',
      'aria-describedby': 'checkout-help',
      className: 'consumer',
      style: {maxWidth: '480px'},
    },
    slots: {default: items},
  },
] as const;
