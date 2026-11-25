// Copyright (c) Meta Platforms, Inc. and affiliates.
// Toast parity fixtures（parity-dom 的输入；每个枚举值 + 每个条件分支至少一例）。

/**
 * @file Toast.fixtures.ts
 * @output Toast（内联卡片）的 parity fixtures
 * @position `node scripts/parity/parity-dom.mjs Toast` 的输入。
 *
 * 覆盖：info / error 两个 type、自动关闭开关、默认与自定义时长、endContent
 * 文本分支、isExiting 退场分支、数字 body。
 *
 * 未覆盖（见 docs/parity/Toast.md）：
 * - `renderContent`（函数型 prop，无法 JSON 序列化）与 `endContent` 的元素
 *   分支——由 Toast.test.ts 的行为用例覆盖；
 * - 视口/堆栈相关状态（toast 行、transition 生命周期）只存在于客户端，SSR
 *   无可比 DOM，见 ToastViewport.fixtures.ts 与单测。
 */

export const fixtures = [
  {
    name: 'info-default',
    props: {
      type: 'info',
      body: 'Changes saved',
      isAutoHide: true,
      autoHideDuration: 5000,
    },
  },
  {
    name: 'error-persistent',
    props: {
      type: 'error',
      body: 'Could not save',
      isAutoHide: false,
      autoHideDuration: 5000,
    },
  },
  {
    name: 'info-end-content',
    props: {
      type: 'info',
      body: 'Message sent',
      endContent: 'Undo',
      isAutoHide: true,
      autoHideDuration: 5000,
    },
  },
  {
    name: 'error-end-content',
    props: {
      type: 'error',
      body: 'Upload failed',
      endContent: 'Retry',
      isAutoHide: true,
      autoHideDuration: 8000,
    },
  },
  {
    name: 'info-exiting',
    props: {
      type: 'info',
      body: 'Leaving now',
      isAutoHide: true,
      autoHideDuration: 5000,
      isExiting: true,
    },
  },
  {
    name: 'info-number-body',
    props: {
      type: 'info',
      body: 42,
      isAutoHide: true,
      autoHideDuration: 5000,
    },
  },
] as const;
