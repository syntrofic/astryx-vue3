/** 移植上游 tokens/ElevationTokenTable.tsx。 */
import {defineComponent, h} from 'vue';
import {Table, pixel} from '@syntrofic/core/Table';
import {getTokensByPrefix} from './helpers';
import type {TokenTableProps} from './types';

export const ElevationTokenTable = defineComponent(
  (props: TokenTableProps) => () => {
    const data = getTokensByPrefix(props.theme.tokens, '--shadow-').map(name => ({
      tokenName: name,
      value: props.theme.token(name) || '',
    }));
    return h(Table, {
      data: data as Record<string, unknown>[],
      columns: [
        {key: 'tokenName', header: 'Token', width: pixel(220)},
        {
          key: 'preview',
          header: 'Preview',
          width: pixel(80),
          renderCell: (item: Record<string, unknown>) =>
            h('div', {class: 'docs-shadow-box', style: {boxShadow: item.value as string}}),
        },
      ],
      density: 'spacious',
      dividers: 'rows',
    });
  },
  {props: ['theme'], name: 'ElevationTokenTable'},
);
