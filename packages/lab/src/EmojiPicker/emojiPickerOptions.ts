// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {EmojiCategory, EmojiOption} from './EmojiPicker.types';

export const DEFAULT_FREQUENT_EMOJIS: readonly EmojiOption[] = Object.freeze([
  {emoji: '👍', name: 'Thumbs up'},
  {emoji: '❤️', name: 'Red heart'},
  {emoji: '😂', name: 'Face with tears of joy'},
  {emoji: '🎉', name: 'Party popper'},
  {emoji: '😮', name: 'Face with open mouth'},
  {emoji: '🙏', name: 'Folded hands'},
  {emoji: '👀', name: 'Eyes'},
  {emoji: '✅', name: 'Check mark button'},
]);

export const bundledLabelKeys = new WeakMap<EmojiCategory, string>();
const groupKeys: Readonly<Record<string, string>> = {
  'Smileys & emotion': '@astryx.emojiPicker.groupSmileysEmotion',
  'People & body': '@astryx.emojiPicker.groupPeopleBody',
  'Animals & nature': '@astryx.emojiPicker.groupAnimalsNature',
  'Food & drink': '@astryx.emojiPicker.groupFoodDrink',
  'Travel & places': '@astryx.emojiPicker.groupTravelPlaces',
  Activities: '@astryx.emojiPicker.groupActivities',
  Objects: '@astryx.emojiPicker.groupObjects',
  Symbols: '@astryx.emojiPicker.groupSymbols',
  Flags: '@astryx.emojiPicker.groupFlags',
};

let pendingData: Promise<readonly EmojiCategory[]> | undefined;
export function loadEmojiCategories() {
  pendingData ??= import('./emojiData').then(({EMOJI_GROUPS}) =>
    EMOJI_GROUPS.map(group => {
      const category: EmojiCategory = {
        name: group.name,
        emojis: group.emojis.map(([emoji, name, keywords]) => ({
          emoji, name, keywords: keywords === '' ? undefined : keywords.split(' '),
        })),
      };
      const key = groupKeys[group.name];
      if (key) bundledLabelKeys.set(category, key);
      return category;
    }), error => {
      pendingData = undefined;
      throw error;
    },
  );
  return pendingData;
}

export function matchesWords(option: EmojiOption, query: readonly string[]) {
  const words = [option.name, ...(option.keywords ?? [])].join(' ').toLowerCase().split(/[\s:,()-]+/);
  return query.every(part => words.some(word => word.startsWith(part)));
}

export const emojiColumns = 8;
export function emojiRows(options: readonly EmojiOption[]) {
  const rows: (EmojiOption | null)[][] = [];
  for (let index = 0; index < options.length; index += emojiColumns) {
    const row: (EmojiOption | null)[] = options.slice(index, index + emojiColumns);
    while (row.length < emojiColumns) row.push(null);
    rows.push(row);
  }
  return rows;
}
