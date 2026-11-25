// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file CommandPalette.text.ts
 * @input i18n/generated-english/CommandPalette/*.generated.ts + i18n/messageFormat
 * @output `commandPaletteText` —— Vue 版公开 barrel 已有的兼容导出
 * @position 仅供根 barrel 的公开导出（官方没有这个导出）；组件内部的文案
 *   走共享 i18n（`useComponentTranslator` + `registerEnglishFallback`）。
 *
 * 旧实现是同目录 `CommandPalette.i18n.ts` 里手抄的一份英文表，与
 * `i18n/generated-english/CommandPalette/` 重复维护。现在英文的**单一来源**
 * 是生成目录，这里只做 ICU 插值包装，避免再次漂移。
 */

import {formatMessage} from '../../i18n/messageFormat';
import paletteEnglish from '../../i18n/generated-english/CommandPalette/CommandPalette.generated';
import footerEnglish from '../../i18n/generated-english/CommandPalette/CommandPaletteFooter.generated';
import inputEnglish from '../../i18n/generated-english/CommandPalette/CommandPaletteInput.generated';
import listEnglish from '../../i18n/generated-english/CommandPalette/CommandPaletteList.generated';

/** 英文目录（无 Provider 时的回退 locale）。 */
const ENGLISH: Readonly<Record<string, string>> = {
  ...paletteEnglish,
  ...footerEnglish,
  ...inputEnglish,
  ...listEnglish,
};

function t(key: string, vars?: Record<string, unknown>): string {
  return formatMessage(ENGLISH[key] ?? key, vars, 'en');
}

export const commandPaletteText = {
  label: t('@astryx.commandPalette.label'),
  emptySearch: t('@astryx.commandPalette.emptySearch'),
  emptyBootstrap: t('@astryx.commandPalette.emptyBootstrap'),
  resultCount: (count: number) => t('@astryx.commandPalette.resultCount', {count}),
  input: {
    placeholder: t('@astryx.commandPalette.input.placeholder'),
    label: t('@astryx.commandPalette.input.label'),
  },
  loading: t('@astryx.commandPalette.loading'),
  list: {
    label: t('@astryx.commandPalette.list.label'),
  },
  footer: {
    navigate: t('@astryx.commandPalette.footer.navigate'),
    select: t('@astryx.commandPalette.footer.select'),
    close: t('@astryx.commandPalette.footer.close'),
  },
} as const;
