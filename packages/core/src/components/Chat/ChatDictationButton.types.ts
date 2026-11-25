// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Chat/ChatDictationButton.tsx（类型部分）

/**
 * @file ChatDictationButton.types.ts
 * @output ChatDictationButtonProps
 * @position ChatDictationButton 公共类型；与官方 .d.ts 对齐。
 */

import type {StyleValue} from 'vue';
import type {BaseProps} from '../../BaseProps';
import type {VueRef} from '../../composables/useMergedRefs';
import type {XStyle} from './chatTypes';
import type {UseSpeechRecognitionReturn} from './useSpeechRecognition';

export interface ChatDictationButtonProps extends /* @vue-ignore */ BaseProps<HTMLSpanElement> {
  /** Receives the native wrapper when dictation is shown. */
  elementRef?: VueRef<HTMLSpanElement>;
  /** The return value from useChatDictation or useSpeechRecognition. */
  dictation: UseSpeechRecognitionReturn;
  /** Button size. @default "md" */
  size?: 'sm' | 'md';
  /**
   * Hide the button when SpeechRecognition is unsupported. When false, the
   * unsupported button remains visible but disabled.
   * @default true
   */
  isHiddenWhenUnsupported?: boolean;
  /** Accessible label override. */
  label?: string;
  /** 普通 CSS 属性对象 / 数组。 */
  xstyle?: XStyle;
  /** 迁移别名：React className → Vue class。 */
  className?: string;
  /** React 的 style prop（迁移兼容）。 */
  style?: StyleValue;
}
