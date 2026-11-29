/** 移植上游 tokens/ColorTokenTable.tsx。 */
import {defineComponent, h, computed} from 'vue';
import {HStack} from '@syntrofic/core/Layout';
import {Text} from '@syntrofic/core/Text';
import {Table, pixel} from '@syntrofic/core/Table';
import {useMediaQuery} from '@syntrofic/core/composables';
import {getTokensByPrefix, resolveTokenForMode} from './helpers';
import type {TokenTableProps} from './types';

function ContextSwatch(props: {value: string; surface: 'light' | 'dark'}) {
  return h(
    'div',
    {
      class: 'docs-token-surface',
      style: {
        backgroundColor: props.surface === 'light' ? '#FFFFFF' : '#1C1C1E',
        colorScheme: props.surface,
      },
    },
    [h('div', {class: 'docs-token-surface-inner', style: {backgroundColor: props.value}})],
  );
}
ContextSwatch.props = ['value', 'surface'];

export const ColorTokenTable = defineComponent(
  (props: TokenTableProps) => {
    const isMobile = useMediaQuery('(max-width: 768px)');
    return () => {
      const data = getTokensByPrefix(props.theme.tokens, '--color-').map(name => ({
        tokenName: name,
        light: resolveTokenForMode(name, 'light'),
        dark: resolveTokenForMode(name, 'dark'),
      }));
      return h(Table, {
        data: data as Record<string, unknown>[],
        columns: [
          {key: 'tokenName', header: 'Token', width: pixel(260)},
          {
            key: 'value',
            header: 'Value',
            renderCell: (item: Record<string, unknown>) => {
              const light = item.light as string;
              const dark = item.dark as string;
              const isSame = light === dark;
              return h(HStack, {gap: 2, vAlign: 'center'}, () => [
                h(ContextSwatch, {value: light, surface: 'light'}),
                h(ContextSwatch, {value: dark, surface: 'dark'}),
                !isMobile.value &&
                  h(Text, {type: 'code', color: 'secondary'}, () =>
                    isSame ? light : `${light} / ${dark}`,
                  ),
              ]);
            },
          },
        ],
        density: 'spacious',
        dividers: 'rows',
      });
    };
  },
  {props: ['theme'], name: 'ColorTokenTable'},
);
