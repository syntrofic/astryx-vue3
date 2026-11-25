// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, ref, useTemplateRef, type PropType} from 'vue';
import {Button, Card, Section, Text, Toolbar, VStack, useKeyboardHint} from '@syntrofic/core';
import {story} from './tableSatelliteStoryHelpers';

const HintToolbar = defineComponent({
  props: {
    label: {type: String, required: true},
    orientation: {type: String as PropType<'horizontal' | 'vertical'>, required: true},
    items: {type: Array as PropType<string[]>, required: true},
  },
  setup(props) {
    const container = useTemplateRef<HTMLDivElement>('container');
    const selected = ref(0);
    const hint = useKeyboardHint({orientation: props.orientation});
    function keyDown(event: KeyboardEvent) {
      hint.onKeyDown(event);
      const root = container.value;
      if (!root) return;
      const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>('button'));
      const index = buttons.findIndex(button => button === root.ownerDocument.activeElement);
      if (index < 0) return;
      const [prev, next] = props.orientation === 'vertical' ? ['ArrowUp', 'ArrowDown'] : ['ArrowLeft', 'ArrowRight'];
      if (event.key !== prev && event.key !== next) return;
      event.preventDefault();
      const destination = (index + (event.key === next ? 1 : -1) + buttons.length) % buttons.length;
      selected.value = destination;
      buttons[index]!.tabIndex = -1;
      const button = buttons[destination]!;
      button.tabIndex = 0;
      button.focus();
    }
    return () => h('div', {
      ref: 'container', role: 'toolbar', 'aria-label': props.label, 'aria-orientation': props.orientation,
      onKeydown: keyDown, onFocusin: hint.onFocus, onFocusout: hint.onBlur,
      style: {display: 'inline-flex', flexDirection: props.orientation === 'vertical' ? 'column' : 'row',
        alignItems: props.orientation === 'vertical' ? 'stretch' : 'center', gap: '4px', padding: '8px', borderRadius: '8px',
        background: 'var(--color-background-muted)'},
    }, [
      ...props.items.map((item, index) => h('button', {
        key: item, type: 'button', tabindex: index === selected.value ? 0 : -1,
        style: {appearance: 'none', border: 'none', borderRadius: '6px', padding: '6px 12px',
          background: 'var(--color-background-popover)', color: 'var(--color-text-primary)',
          font: 'inherit', textAlign: props.orientation === 'vertical' ? 'start' : 'center', cursor: 'pointer'},
      }, item)),
      hint.hintElement.value,
    ]);
  },
});

function keyboardStory(name: string, vertical: boolean) {
  return story(name, () => () => h(Card, {padding: 4}, {default: () => h(VStack, {gap: 3}, {default: () => [
    h(Text, {type: 'body', weight: 'bold'}, {default: () => vertical ? 'Navigation' : 'Formatting'}),
    h(Text, {type: 'supporting', color: 'secondary'}, {default: () => vertical
      ? 'Tab into the list — the vertical hint teaches ↑ ↓ navigation.'
      : 'Tab into the toolbar with your keyboard — the hint appears once.'}),
    h(HintToolbar, {label: vertical ? 'Sidebar navigation' : 'Formatting',
      orientation: vertical ? 'vertical' : 'horizontal',
      items: vertical ? ['Overview', 'Reports', 'Settings'] : ['Bold', 'Italic', 'Underline']}),
  ]})}), {layout: 'centered'});
}

export default [
  keyboardStory('Default', false),
  keyboardStory('Vertical', true),
  story('WithToolbar', () => () => h(Card, {style: {width: '420px'}}, {default: () => [
    h(Toolbar, {label: 'Document actions'}, {
      start: () => ['Cut', 'Copy', 'Paste'].map(label => h(Button, {key: label, label, variant: 'ghost'})),
      end: () => h(Button, {label: 'Settings', variant: 'ghost'}),
    }),
    h(Section, null, {default: () => h(Text, {type: 'supporting', color: 'secondary'}, {default: () =>
      'Tab into the toolbar above — the arrow-key hint appears on first keyboard focus.'})}),
  ]}), {layout: 'centered'}),
];
