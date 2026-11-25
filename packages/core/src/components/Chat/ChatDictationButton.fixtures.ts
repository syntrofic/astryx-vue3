// Copyright (c) Meta Platforms, Inc. and affiliates.
// ChatDictationButton parity fixtures。

/**
 * @file ChatDictationButton.fixtures.ts
 * @output ChatDictationButton 的 parity fixtures
 * @position `node scripts/parity/parity-dom.mjs ChatDictationButton` 的输入。
 *
 * 注：`dictation` 是 hook 返回值，必须带 `toggle` 函数（不可 JSON 序列化）；
 * fixtures 两侧共用同一对象，SSR 不会调用它。其余字段均可序列化。
 * 官方断言：不支持时默认不渲染（isHiddenWhenUnsupported）。
 */

const dictationBase = {
  isSupported: true,
  isListening: false,
  isSpeaking: false,
  volume: 0,
  bands: [0, 0, 0, 0, 0],
  rawBands: [0, 0, 0, 0, 0],
  interimTranscript: '',
  start: () => {},
  stop: () => {},
  abort: () => {},
  toggle: () => {},
};

export const fixtures = [
  {name: 'default-supported', props: {dictation: dictationBase}},
  {name: 'size-sm', props: {dictation: dictationBase, size: 'sm'}},
  {name: 'custom-label', props: {dictation: dictationBase, label: 'Talk'}},
  {
    name: 'unsupported-hidden',
    props: {dictation: {...dictationBase, isSupported: false}},
  },
  {
    name: 'unsupported-visible-disabled',
    props: {dictation: {...dictationBase, isSupported: false}, isHiddenWhenUnsupported: false},
  },
  {
    name: 'listening',
    props: {
      dictation: {
        ...dictationBase,
        isListening: true,
        volume: 0.3,
        bands: [0.1, 0.4, 0.6, 0.3, 0.2],
      },
    },
  },
] as const;
