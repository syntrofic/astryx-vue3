/** 移植上游 tokens/ShapeTokenTable.tsx（RadiusTokenTable / BorderTokenTable / ShapeTokenTable）。 */
import {defineComponent, h} from 'vue';
import {VStack} from '@syntrofic/core/Layout';
import {Text, Heading} from '@syntrofic/core/Text';
import {Table, pixel, proportional} from '@syntrofic/core/Table';
import {getTokensByPrefix} from './helpers';
import type {TokenTableProps} from './types';

function makeExampleTable(prefix: string, renderExample: (value: string) => unknown) {
  return defineComponent(
    (props: TokenTableProps) => () => {
      const tokens = getTokensByPrefix(props.theme.tokens, prefix);
      if (tokens.length === 0) return null;
      const data = tokens.map(name => ({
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
              h(Text, {type: 'code', color: 'secondary'}, () => item.value as string),
          },
          {
            key: 'example',
            header: 'Example',
            width: proportional(1, {minWidth: 120}),
            renderCell: (item: Record<string, unknown>) => renderExample(item.value as string),
          },
        ],
        density: 'spacious',
        dividers: 'rows',
      });
    },
    {props: ['theme']},
  );
}

export const RadiusTokenTable = makeExampleTable('--radius-', (value: string) =>
  h('div', {class: 'docs-radius-box', style: {borderRadius: value}}),
);

export const BorderTokenTable = makeExampleTable('--border-', (value: string) =>
  h('div', {class: 'docs-border-line', style: {borderBottomWidth: value}}),
);

export const ShapeTokenTable = defineComponent(
  (props: TokenTableProps) => () =>
    h(VStack, {gap: 6}, () => [
      h(VStack, {gap: 3}, () => [
        h(Heading, {level: 3}, () => 'Radius'),
        h(RadiusTokenTable, {theme: props.theme}),
      ]),
      h(VStack, {gap: 3}, () => [
        h(Heading, {level: 3}, () => 'Border'),
        h(BorderTokenTable, {theme: props.theme}),
      ]),
    ]),
  {props: ['theme'], name: 'ShapeTokenTable'},
);
