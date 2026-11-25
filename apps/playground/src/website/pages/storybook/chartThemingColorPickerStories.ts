// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, ref, type CSSProperties, type PropType} from 'vue';
import {Button, Card, Stack} from '@syntrofic/core';
import {Heading, Text} from '@syntrofic/core/Text';
import {defineTheme, Theme, useTheme} from '@syntrofic/core/theme';
import {story} from './tableSatelliteStoryHelpers';
import {waitForStoryElement} from './storyInteractions';

type Mode = 'light' | 'dark';
const pickerTheme = defineTheme({
  name: 'chart-color-picker',
  tokens: {
    '--color-data-categorical-blue': ['#005A4E', '#72E1C1'],
    '--color-data-categorical-orange': ['#7A2E00', '#FFB280'],
    '--color-data-categorical-purple': ['#5A21A8', '#C6A7FF'],
  },
});
const options = [
  {id: '--color-data-categorical-blue', label: 'Blue'},
  {id: '--color-data-categorical-orange', label: 'Orange'},
  {id: '--color-data-categorical-purple', label: 'Purple'},
] as const;
type Choice = {kind: 'theme'; token: typeof options[number]['id']} | {kind: 'custom'; color: string};
const actions: CSSProperties = {display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--spacing-2)'};
const border = '1px solid var(--color-border)';

const Picker = defineComponent({
  props: {
    mode: {type: String as PropType<Mode>, required: true},
    onModeChange: {type: Function as PropType<() => void>, required: true},
  },
  setup(props) {
    const {token} = useTheme();
    const choice = ref<Choice>();
    const custom = ref('#336699');
    const barStyle = (color: string, height: number): CSSProperties => ({
      backgroundColor: color, height: height + 'px', width: '72px',
      borderRadius: 'var(--radius-element) var(--radius-element) 0 0',
    });
    return () => {
      const picked = choice.value;
      const state = picked?.kind ?? 'automatic';
      const colorToken = picked?.kind === 'theme' ? picked.token : options[0].id;
      const resolved = picked?.kind === 'custom' ? picked.color : token(colorToken);
      const paint = picked?.kind === 'custom' ? picked.color : `var(${colorToken})`;
      return h(Card, null, {default: () => h(Stack, {direction: 'vertical', gap: 4}, {default: () => [
        h(Stack, {direction: 'vertical', gap: 1}, {default: () => [
          h(Heading, {level: 3}, {default: () => 'Series color'}),
          h(Text, {type: 'supporting', color: 'secondary'}, {
            default: () => 'Theme choices follow the current mode. Exact custom colors stay fixed.',
          }),
        ]}),
        h('div', {style: {
          alignItems: 'end', display: 'flex', gap: 'var(--spacing-4)', height: '220px',
          padding: 'var(--spacing-6)', backgroundColor: 'var(--color-background-muted)', borderRadius: 'var(--radius-container)',
        }}, [
          h('div', {'data-chart-color-preview': '', style: barStyle(paint, 112)}),
          h('div', {style: barStyle('var(--color-data-categorical-orange)', 164)}),
        ]),
        h('div', {style: actions, role: 'group', 'aria-label': 'Theme color choices'}, [
          h(Button, {
            label: 'Automatic', 'aria-pressed': picked === undefined, variant: picked ? 'secondary' : 'primary',
            onClick: () => { choice.value = undefined; },
          }),
          ...options.map(option => {
            const selected = picked?.kind === 'theme' && picked.token === option.id;
            return h('div', {key: option.id, style: {display: 'grid', justifyItems: 'center', gap: 'var(--spacing-1)'}}, [
              h('button', {
                type: 'button', 'aria-pressed': selected, 'aria-label': option.label + ' chart color', 'data-color-token': option.id,
                style: {
                  backgroundColor: `var(${option.id})`, border: selected ? '3px solid var(--color-border-emphasized)' : border,
                  borderRadius: 'var(--radius-full)', width: '36px', height: '36px', cursor: 'pointer',
                },
                onClick: () => { choice.value = {kind: 'theme', token: option.id}; },
              }),
              h(Text, {type: 'supporting'}, {default: () => option.label}),
            ]);
          }),
        ]),
        h('div', {style: actions}, [
          h('input', {
            type: 'color', 'aria-label': 'Exact custom color', value: custom.value,
            style: {height: '36px', width: '48px', border, borderRadius: 'var(--radius-element)', padding: '2px'},
            onChange: (event: Event) => { custom.value = (event.currentTarget as HTMLInputElement).value; },
          }),
          h(Button, {label: 'Apply custom color', onClick: () => {
            if (/^#[0-9a-f]{6}$/i.test(custom.value)) choice.value = {kind: 'custom', color: custom.value.toUpperCase()};
          }}),
          h(Button, {label: 'Reset', variant: 'secondary', onClick: () => { choice.value = undefined; }}),
          h(Button, {label: 'Switch to ' + (props.mode === 'light' ? 'dark' : 'light') + ' mode', variant: 'secondary',
            onClick: props.onModeChange}),
        ]),
        h(Text, null, {default: () => h('span', {'data-choice-state': state, 'data-preview-color': resolved},
          (state === 'automatic' ? 'Automatic' : state === 'theme' ? 'Theme color' : 'Custom color') + ': ' + resolved)}),
      ]})});
    };
  },
});

export default [
  story('EndUserChoices', () => {
    const mode = ref<Mode>('light');
    return () => h(Theme, {theme: pickerTheme, mode: mode.value}, {
      default: () => h(Picker, {mode: mode.value, onModeChange: () => { mode.value = mode.value === 'light' ? 'dark' : 'light'; }}),
    });
  }, {
    play: async (root, signal) => {
      const win = root.ownerDocument.defaultView;
      if (!win) throw new Error('The story requires a browser window');
      const button = (label: string) => [...root.querySelectorAll('button')].find(element =>
        (element.getAttribute('aria-label') ?? element.textContent?.trim()) === label);
      async function expectColor(state: string, hex: string, rgb: string) {
        await waitForStoryElement(root, signal, () => {
          const indicator = root.querySelector<HTMLElement>('[data-choice-state]');
          const bar = root.querySelector<HTMLElement>('[data-chart-color-preview]');
          return bar && indicator?.dataset.choiceState === state && indicator.dataset.previewColor === hex &&
            win?.getComputedStyle(bar).backgroundColor === rgb ? indicator : null;
        });
      }
      await expectColor('automatic', '#005A4E', 'rgb(0, 90, 78)');
      if (button('Automatic')?.getAttribute('aria-pressed') !== 'true') throw new Error('Automatic is not selected');
      button('Purple chart color')?.click();
      await expectColor('theme', '#5A21A8', 'rgb(90, 33, 168)');
      if (button('Purple chart color')?.getAttribute('aria-pressed') !== 'true') throw new Error('Purple is not selected');
      button('Switch to dark mode')?.click();
      await expectColor('theme', '#C6A7FF', 'rgb(198, 167, 255)');
      const input = root.querySelector<HTMLInputElement>('input[type="color"][aria-label="Exact custom color"]');
      if (!input) throw new Error('The exact color input is missing');
      input.value = '#33aaff';
      input.dispatchEvent(new win.Event('change', {bubbles: true}));
      button('Apply custom color')?.click();
      await expectColor('custom', '#33AAFF', 'rgb(51, 170, 255)');
      button('Switch to light mode')?.click();
      await expectColor('custom', '#33AAFF', 'rgb(51, 170, 255)');
      button('Reset')?.click();
      await expectColor('automatic', '#005A4E', 'rgb(0, 90, 78)');
      if (button('Automatic')?.getAttribute('aria-pressed') !== 'true') throw new Error('Reset did not restore automatic color');
    },
  }),
];
