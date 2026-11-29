/** 移植上游 tokens/FontTokenTables.tsx。 */
import {defineComponent, h} from 'vue';
import {Text} from '@syntrofic/core/Text';
import {Table, pixel, proportional} from '@syntrofic/core/Table';
import {getTokensByPrefix} from './helpers';
import type {TokenTableProps} from './types';

const FONT_SAMPLE = 'The quick brown fox jumps over the lazy dog';

function primaryFamily(value: string): string {
  let depth = 0;
  for (let i = 0; i < value.length; i++) {
    const ch = value[i];
    if (ch === '(') depth++;
    else if (ch === ')') depth--;
    else if (ch === ',' && depth === 0) return value.slice(0, i).trim();
  }
  return value.trim();
}

function makeFontTable(
  prefix: string,
  sampleStyle: (value: string) => Record<string, string>,
  formatValue: (value: string) => string,
) {
  return defineComponent(
    (props: TokenTableProps) => () => {
      const data = getTokensByPrefix(props.theme.tokens, prefix).map(name => ({
        tokenName: name,
        value: props.theme.token(name) || '',
      }));
      return h(Table, {
        data: data as Record<string, unknown>[],
        columns: [
          {key: 'tokenName', header: 'Token', width: pixel(200)},
          {
            key: 'value',
            header: 'Value',
            width: pixel(200),
            renderCell: (item: Record<string, unknown>) =>
              h(Text, {type: 'code', color: 'secondary'}, () =>
                formatValue(item.value as string),
              ),
          },
          {
            key: 'example',
            header: 'Example',
            width: proportional(1, {minWidth: 200}),
            renderCell: (item: Record<string, unknown>) =>
              h(
                'span',
                {class: 'docs-font-sample', style: sampleStyle(item.value as string)},
                FONT_SAMPLE,
              ),
          },
        ],
        density: 'spacious',
        dividers: 'rows',
      });
    },
    {props: ['theme']},
  );
}

export const FontFamilyTokenTable = makeFontTable(
  '--font-family-',
  value => ({fontFamily: value}),
  primaryFamily,
);
export const FontWeightTokenTable = makeFontTable(
  '--font-weight-',
  value => ({fontWeight: value}),
  v => v,
);
export const FontSizeTokenTable = makeFontTable(
  '--font-size-',
  value => ({fontSize: value}),
  v => v,
);
