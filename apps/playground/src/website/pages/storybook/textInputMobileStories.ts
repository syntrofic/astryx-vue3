// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, ref, type CSSProperties, type Ref, type VNodeChild} from 'vue';
import {BottomSheet} from '@syntrofic/core/BottomSheet';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {Heading} from '@syntrofic/core/Heading';
import {NumberInput} from '@syntrofic/core/NumberInput';
import {Section} from '@syntrofic/core/Section';
import {VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import {TextArea} from '@syntrofic/core/TextArea';
import {TextInput} from '@syntrofic/core/TextInput';
import {Toolbar} from '@syntrofic/core/Toolbar';
import type {Fixture} from './storyCatalog';

const page: CSSProperties = {padding: '16px'};
const tallIntro: CSSProperties = {minHeight: '60dvh'};
const scrollArea: CSSProperties = {height: '220px', overflowY: 'auto'};
const scrollTail: CSSProperties = {height: '400px'};
const barNotes = {
  docked: 'The toolbar rides up with the keyboard, its bottom on the keyboard’s top, and back down when it closes.',
  floating: 'The toolbar floats above the bottom edge, so the app positions it and it stays in place.',
  translated: 'The toolbar sets its own translate, so the app positions it and it stays in place.',
} as const;
const titles = {
  MobileKeyboard: 'Mobile keyboard',
  MobileKeyboardFloatingBar: 'Mobile keyboard: floating bar',
  MobileKeyboardOwnTranslate: 'Mobile keyboard: bar with its own translate',
  MobileKeyboardEndOfPage: 'Mobile keyboard: end of a short page',
  MobileKeyboardEndOfScrollArea: 'Mobile keyboard: end of a scroll area',
  MobileKeyboardLowScrollArea: 'Mobile keyboard: a scroll area low on the page',
  MobileKeyboardFloatingPanel: 'Mobile keyboard: a scroll area in a floating panel',
  MobileKeyboardFullViewportPanel: 'Mobile keyboard: a scroll area in a full-viewport panel',
  MobileKeyboardSheet: 'Mobile keyboard: a field in a sheet of a set height',
} as const;
type StoryName = keyof typeof titles;

function fixture(name: StoryName, setup: () => () => VNodeChild, fullscreen = true): Fixture {
  return {
    name,
    title: titles[name],
    ...(fullscreen ? {layout: 'fullscreen' as const} : {}),
    view: defineComponent({name: `TextInput${name}`, setup}),
  };
}

function intro(copy: string) {
  return h(VStack, {gap: 2}, {default: () => [
    h(Heading, {level: 3}, () => 'Mobile keyboard'),
    h(Text, {type: 'supporting', color: 'secondary'}, () => copy),
  ]});
}

function field(label: string, value: Ref<string>, isLabelHidden = false) {
  return h(TextInput, {
    label,
    value: value.value,
    isLabelHidden,
    onChange: (next: string) => { value.value = next; },
  });
}

function mobilePage(name: StoryName, bar: keyof typeof barNotes): Fixture {
  const barStyle: CSSProperties = {
    position: 'fixed',
    insetInline: 0,
    insetBlockEnd: bar === 'floating' ? '16px' : 0,
    translate: bar === 'translated' ? '0 -8px' : undefined,
  };
  return fixture(name, () => {
    const title = ref('');
    const quantity = ref<number | null>(null);
    const notes = ref('');
    const message = ref('');
    return () => h('div', {style: {...page, paddingBlockEnd: '160px'}}, [
      h('div', {style: {minHeight: '60vh'}}, [
        intro(`Focus each field. The page scrolls the focused field above the mobile keyboard and never pans. ${barNotes[bar]}`),
      ]),
      h('div', {style: {width: '320px'}}, [
        h(VStack, {gap: 4}, {default: () => [
          field('Title', title),
          h(NumberInput, {
            label: 'Quantity', value: quantity.value,
            onChange: (next: number | null) => { quantity.value = next; },
          }),
          h(TextArea, {
            label: 'Notes', value: notes.value,
            onChange: (next: string) => { notes.value = next; },
          }),
        ]}),
      ]),
      h('div', {style: {minHeight: '40vh'}}),
      h('div', {style: barStyle}, [
        h(Card, {}, {default: () => h(Toolbar, {label: 'Reply'}, {
          start: () => field('Message', message, true),
          end: () => h(Button, {label: 'Send', onClick: () => { message.value = ''; }}),
        })}),
      ]),
    ]);
  });
}

function endColumn(name: StoryName, isScrollArea: boolean): Fixture {
  const column: CSSProperties = {
    ...page, display: 'flex', flexDirection: 'column', boxSizing: 'border-box',
    minHeight: 'calc(100dvh + 84px)',
  };
  return fixture(name, () => {
    const value = ref('');
    const where = isScrollArea ? 'The scroll area' : 'The page';
    return () => {
      const content = h('div', {style: column}, [
        intro(`${where} scrolls 84 px. Focus its last field, at its end: the field ends above the mobile keyboard.`),
        h('div', {style: {flexGrow: 1}}),
        field('Last field', value),
      ]);
      return isScrollArea ? h('div', {style: {height: '100dvh', overflowY: 'auto'}}, [content]) : content;
    };
  });
}

const stories: readonly Fixture[] = [
  mobilePage('MobileKeyboard', 'docked'),
  mobilePage('MobileKeyboardFloatingBar', 'floating'),
  mobilePage('MobileKeyboardOwnTranslate', 'translated'),
  endColumn('MobileKeyboardEndOfPage', false),
  endColumn('MobileKeyboardEndOfScrollArea', true),
  fixture('MobileKeyboardLowScrollArea', () => {
    const first = ref('');
    const second = ref('');
    return () => h('div', {style: page}, [
      h('div', {style: tallIntro}, [
        intro("Focus a field in the scroll area below. The keyboard covers the area's whole box, so the page scrolls the field above the keyboard."),
      ]),
      h('div', {style: scrollArea}, [
        h(VStack, {gap: 4}, {default: () => [
          field('First field', first),
          field('Second field', second),
          h('div', {style: scrollTail}),
        ]}),
      ]),
    ]);
  }),
  fixture('MobileKeyboardFloatingPanel', () => {
    const first = ref('');
    const second = ref('');
    return () => h('div', {style: page}, [
      intro('Focus a field in the floating panel below. The keyboard covers the panel, so the page brings the field into view.'),
      h('div', {style: {...scrollArea, position: 'fixed', insetInline: '16px', insetBlockEnd: '16px'}}, [
        h(Card, {}, {default: () => h(VStack, {gap: 4}, {default: () => [
          field('Panel field', first),
          field('Second panel field', second),
          h('div', {style: scrollTail}),
        ]})}),
      ]),
    ]);
  }),
  fixture('MobileKeyboardFullViewportPanel', () => {
    const value = ref('');
    return () => h('div', {style: {...page, position: 'fixed', inset: 0, overflowY: 'auto'}}, [
      h('div', {style: tallIntro}, [
        intro("Focus the field below. The panel's scroll area brings it above the keyboard, and the page does not move."),
      ]),
      field('Panel field', value),
      h('div', {style: {height: '100dvh'}}),
    ]);
  }),
  fixture('MobileKeyboardSheet', () => {
    const isOpen = ref(false);
    const value = ref('');
    return () => h(VStack, {gap: 2}, {default: () => [
      h(Heading, {level: 3}, () => 'Mobile keyboard'),
      h(Text, {type: 'supporting', color: 'secondary'}, () =>
        'Open the sheet and focus its field. The keyboard covers the sheet, so the page brings the field into view.'),
      h(Button, {label: 'Open sheet', onClick: () => { isOpen.value = true; }}),
      h(BottomSheet, {
        isOpen: isOpen.value,
        label: 'Sheet of a set height',
        xstyle: {height: '300px'},
        onOpenChange: (next: boolean) => { isOpen.value = next; },
      }, {default: () => h(Section, {padding: 4}, {default: () => [
        field('Sheet field', value),
        h('div', {style: scrollTail}),
      ]})}),
    ]});
  }, false),
];

export default stories;
