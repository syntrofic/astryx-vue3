/** 移植上游 tokens/TypographyTokenTable.tsx。 */
import {defineComponent, h} from 'vue';
import {VStack} from '@syntrofic/core/Layout';
import {Text} from '@syntrofic/core/Text';
import {Table, proportional, pixel} from '@syntrofic/core/Table';
import type {TokenTableProps} from './types';

const HEADING_LEVELS = [1, 2, 3, 4, 5, 6] as const;
const TEXT_TYPES = ['display-1', 'display-2', 'display-3', 'large', 'body', 'label', 'code', 'supporting'] as const;

const STYLE_LABEL: Record<string, string> = {
  'display-1': 'Display 1', 'display-2': 'Display 2', 'display-3': 'Display 3',
  'heading-1': 'H1', 'heading-2': 'H2', 'heading-3': 'H3',
  'heading-4': 'H4', 'heading-5': 'H5', 'heading-6': 'H6',
  body: 'Body', large: 'Large', label: 'Label', code: 'Code', supporting: 'Supporting',
};

const FONT_FAMILY_MAP: Record<string, string> = {
  'heading-1': '--font-family-heading', 'heading-2': '--font-family-heading',
  'heading-3': '--font-family-heading', 'heading-4': '--font-family-heading',
  'heading-5': '--font-family-heading', 'heading-6': '--font-family-heading',
  body: '--font-family-body', large: '--font-family-body', label: '--font-family-body',
  supporting: '--font-family-body', code: '--font-family-code',
  'display-1': '--font-family-heading', 'display-2': '--font-family-heading',
  'display-3': '--font-family-heading',
};

export const TypographyTokenTable = defineComponent(
  (props: TokenTableProps) => () => {
    const entries = [...HEADING_LEVELS.map(level => `heading-${level}`), ...TEXT_TYPES];
    const resolve = (name: string) => props.theme.token(name) || '';
    const data = entries.map(name => {
      const fontSize = resolve(`--text-${name}-size`);
      const fontWeight = resolve(`--text-${name}-weight`);
      const leading = resolve(`--text-${name}-leading`);
      const fontFamily = resolve(FONT_FAMILY_MAP[name] ?? '--font-family-body');
      const px =
        fontSize && leading ? Math.round(parseFloat(leading) * parseFloat(fontSize)) : null;
      return {
        name,
        label: STYLE_LABEL[name] ?? name,
        fontFamily,
        fontSize,
        fontWeight,
        leading: px ? `${leading} (${px}px)` : leading,
      };
    });
    return h(Table, {
      data: data as unknown as Record<string, unknown>[],
      columns: [
        {
          key: 'label',
          header: 'Sample',
          width: pixel(200),
          renderCell: (item: Record<string, unknown>) =>
            h(
              'span',
              {
                class: 'docs-font-sample',
                style: {
                  fontFamily: item.fontFamily as string,
                  fontSize: item.fontSize as string,
                  fontWeight: item.fontWeight as string,
                  lineHeight: (item.leading as string)?.split(' ')[0],
                },
              },
              item.label as string,
            ),
        },
        {
          key: 'tokens',
          header: 'Tokens',
          width: proportional(1, {minWidth: 280}),
          renderCell: (item: Record<string, unknown>) =>
            h(VStack, {gap: 1}, () => [
              h(Text, {type: 'code', color: 'secondary'}, () =>
                `${item.fontSize as string} · ${(item.fontFamily as string)?.split(',')[0]?.trim()}`,
              ),
              h(Text, {type: 'code', color: 'secondary'}, () =>
                `${item.fontWeight as string} · ${item.leading as string}`,
              ),
            ]),
        },
      ],
      density: 'spacious',
      dividers: 'rows',
    });
  },
  {props: ['theme'], name: 'TypographyTokenTable'},
);
