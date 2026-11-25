// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Chat/useChatPasteAsToken.ts

/**
 * @file useChatPasteAsToken.ts
 * @output useChatPasteAsToken —— 把长粘贴转成 token chip
 * @position Chat 家族内部 hook；ChatComposerInput 默认使用，也可独立组合。
 */

import type {Ref} from 'vue';
import {formatPastedTextLabel, useChatTranslate} from './i18n';
import type {ChatComposerInputHandle, PasteAsTokenEventHandler} from './ChatComposerInput.types';
import type {ChatComposerToken} from './chatComposerToken';

export interface UseChatPasteAsTokenOptions {
  /** Ref to the composer input handle for inserting tokens. */
  inputRef: Ref<ChatComposerInputHandle | null>;
  /** Character count threshold — pastes longer than this become tokens. @default 200 */
  threshold?: number;
  /** Convert pasted text into a token. Return the token to insert. */
  toToken?: (text: string) => ChatComposerToken;
}

export interface UseChatPasteAsTokenReturn {
  /** Pass as `pasteAsToken` on ChatComposerInput. Returns true when converted. */
  onPaste: PasteAsTokenEventHandler;
}

export function useChatPasteAsToken({
  inputRef,
  threshold = 200,
  toToken,
}: UseChatPasteAsTokenOptions): UseChatPasteAsTokenReturn {
  const translate = useChatTranslate();
  const onPaste: PasteAsTokenEventHandler = (_event, text) => {
    if (text.length <= threshold) {
      return false;
    }
    const token = toToken?.(text) ?? {
      value: text,
      label: formatPastedTextLabel(text, translate),
      variant: 'neutral' as const,
    };
    inputRef.value?.insertToken(token);
    return true;
  };
  return {onPaste};
}
