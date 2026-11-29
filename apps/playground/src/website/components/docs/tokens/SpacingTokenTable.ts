/** 移植上游 tokens/SpacingTokenTable.tsx 与 SizeTokenTable.tsx。 */
import {defineComponent, h} from 'vue';
import {HStack} from '@syntrofic/core/Layout';
import {Text} from '@syntrofic/core/Text';
import {Table, pixel} from '@syntrofic/core/Table';
import {getTokensByPrefix} from './helpers';
import type {TokenTableProps} from './types';

function makeBarTable(prefix: string, renderPreview: (value: string) => unknown) {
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
            renderCell: (item: Record<string, unknown>) =>
              h(HStack, {gap: 2, vAlign: 'center'}, () => [
                renderPreview(item.value as string),
                h(Text, {type: 'code', color: 'secondary'}, () => item.value as string),
              ]),
          },
        ],
        density: 'spacious',
        dividers: 'rows',
      });
    },
    {props: ['theme']},
  );
}

export const SpacingTokenTable = makeBarTable('--spacing-', (value: string) =>
  h('div', {class: 'docs-spacing-bar', style: {width: value}}),
);

export const SizeTokenTable = makeBarTable('--size-', (value: string) =>
  h('div', {class: 'docs-size-box', style: {width: value, height: value}}),
);
