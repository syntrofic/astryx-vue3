// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Core/Collapsible in Astryx Storybook v0.7.17 (MIT).

import {defineComponent, h, onMounted, onUnmounted, ref, type CSSProperties, type VNodeChild} from 'vue';
import {Button, Card, Collapsible, CollapsibleGroup, VStack, type CollapsibleGroupProps} from '@syntrofic/core';
import type {Fixture} from './storyCatalog';
import {waitForStoryElement} from './storyInteractions';

type Row = {
  trigger: string;
  value?: string;
  body: VNodeChild;
  defaultIsOpen?: boolean;
  isDisabled?: boolean;
};
const paragraph: CSSProperties = {fontFamily: 'var(--font-family-body)', color: 'var(--color-text-primary)', margin: 0};
const page: CSSProperties = {backgroundColor: 'var(--color-background-body)', padding: 'var(--spacing-6)'};
const densities = ['compact', 'balanced', 'spacious'] as const;
function story(name: string, title: string, render: () => VNodeChild): Fixture {
  return {name, title, view: defineComponent({name: `Collapsible${name}`, setup: () => () => h('div', {style: page}, [render()])})};
}
function row({body, ...props}: Row) {
  return h(Collapsible, props, {default: () => h('p', {style: paragraph}, [body])});
}
function stack(rows: readonly Row[], card = true) {
  return h(VStack, {gap: 2}, {default: () => rows.map(item =>
    card ? h(Card, {key: item.trigger}, {default: () => row(item)}) : row(item))});
}
function group(props: CollapsibleGroupProps, rows: readonly Row[], card = false) {
  return h(CollapsibleGroup, props, {default: () => card ? stack(rows) : rows.map(row)});
}
function divided(name: string, title: string, initial: CollapsibleGroupProps, rows: readonly Row[]): Fixture {
  const initialValue = initial.defaultValue;
  const props = {...initial, density: 'balanced',
    defaultValue: Array.isArray(initialValue) ? initialValue.join(', ') : initialValue ?? '',
  };
  const rowValues = new Set(rows.map(row => row.value));
  const view = defineComponent({
    name: `Collapsible${name}`,
    props: ['type', 'hasDividers', 'defaultValue', 'density'],
    setup: args => () => {
      const values = String(args.defaultValue ?? '').split(',').map(value => value.trim())
        .filter(value => rowValues.has(value));
      const defaultValue = args.type === 'multiple' ? [...new Set(values)] : values[0];
      return h('div', {style: page}, [
        h('div', {key: JSON.stringify([args.type, defaultValue]), style: {maxWidth: '480px'}}, [
          group({...args, defaultValue}, rows),
        ]),
      ]);
    },
  });
  return {
    name, title, view, props, argOptions: {density: densities, type: ['single', 'multiple']},
    fullscreenArgs: ['hasDividers', 'defaultValue'],
  };
}
const questions: readonly Row[] = [
  {trigger: 'How do I reset my password?', value: 'q1', body: "Go to Settings → Security → Change Password. You'll receive a confirmation email."},
  {trigger: 'Can I change my username?', value: 'q2', body: 'Usernames can be changed once every 30 days from your profile settings.'},
  {trigger: 'How do I delete my account?', value: 'q3', body: 'Account deletion is permanent. Your data will be removed within 30 days.'},
];
const ControlledDemo = defineComponent({
  setup() {
    const open = ref<string | string[]>('section1');
    return () => h('div', [
      h('p', {style: {...paragraph, color: 'var(--color-text-secondary)', fontSize: '14px'}}, [
        'Currently open: ', h('strong', String(open.value) || '(none)'),
      ]),
      group({type: 'single', value: open.value, onChange: value => {open.value = value;}}, [1, 2, 3].map(i => ({
        trigger: `Section ${i}`, value: `section${i}`, body: `Content for section ${i}.`,
      })), true),
    ]);
  },
});
const CloseFocusDemo = defineComponent({
  setup() {
    const open = ref(true);
    function keydown(event: KeyboardEvent) {
      if (event.key === '[') open.value = !open.value;
    }
    onMounted(() => document.addEventListener('keydown', keydown));
    onUnmounted(() => document.removeEventListener('keydown', keydown));
    return () => h(VStack, {gap: 2}, {default: () => [
      h(Collapsible, {trigger: 'Details', isOpen: open.value, onOpenChange: value => {open.value = value;}}, {
        default: () => h(Button, {label: 'Inside', variant: 'secondary'}),
      }),
      h(Button, {label: 'Elsewhere', variant: 'secondary'}),
    ]});
  },
});

const replayCloseFocus: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const doc = canvas.ownerDocument;
  const view = doc.defaultView;
  if (!view) throw new Error('Expected a Collapsible canvas window');
  const button = (label: string) => waitForStoryElement(canvas, signal, () =>
    Array.from(canvas.querySelectorAll('button')).find(control =>
      (control.getAttribute('aria-label') ?? control.textContent?.trim()) === label,
    ),
  );
  const trigger = await button('Details');
  const closeFrom = async (from: HTMLButtonElement, destination: HTMLButtonElement) => {
    from.focus();
    from.dispatchEvent(new view.KeyboardEvent('keydown', {key: '[', bubbles: true, cancelable: true}));
    await waitForStoryElement(canvas, signal, () =>
      trigger.getAttribute('aria-expanded') === 'false' && doc.activeElement === destination ? destination : undefined,
    );
  };
  await closeFrom(await button('Inside'), trigger);
  trigger.click();
  await waitForStoryElement(canvas, signal, () => trigger.getAttribute('aria-expanded') === 'true' ? trigger : undefined);
  const elsewhere = await button('Elsewhere');
  await closeFrom(elsewhere, elsewhere);
};

const stories: readonly Fixture[] = [
  story('SingleMode', 'Single Mode — Leading Chevron', () => group({type: 'single', defaultValue: 'general', chevronPosition: 'start'}, [
    {trigger: 'General Settings', value: 'general', body: 'Configure your general preferences including language, timezone, and display options.'},
    {trigger: 'Privacy Settings', value: 'privacy', body: 'Manage who can see your profile, activity, and personal information.'},
    {trigger: 'Notification Settings', value: 'notifications', body: 'Choose which notifications you receive and how they are delivered.'},
  ], true)),
  story('MultipleMode', 'Multiple Mode', () => group({type: 'multiple', defaultValue: ['faq1', 'faq3']}, [
    {trigger: 'What is Astryx?', value: 'faq1', body: 'Astryx is a design system for building internal tools and products.'},
    {trigger: 'How do I install it?', value: 'faq2', body: ['Run ', h('code', 'npm install @astryxdesign/core'), ' to get started.']},
    {trigger: 'Is it open source?', value: 'faq3', body: 'Yes! Astryx is open source and available on GitHub.'},
  ], true)),
  story('Controlled', 'Controlled', () => h(ControlledDemo)),
  story('StandaloneCollapsible', 'Standalone Collapsible', () => stack([
    {trigger: 'Starts open (default)', body: 'This collapsible manages its own state. Click the trigger to toggle.'},
    {trigger: 'Starts collapsed', defaultIsOpen: false, body: 'This collapsible starts collapsed. Click to reveal.'},
  ])),
  story('Disabled', 'Disabled item', () => stack([
    {trigger: 'Enabled — click to toggle', body: 'This section can be toggled.'},
    {trigger: "Disabled — can't be toggled", isDisabled: true, body: 'The trigger is non-interactive and dimmed.'},
    {trigger: 'Disabled but open', isDisabled: true, defaultIsOpen: true, body: "Disabling doesn't collapse an already-open item; the content stays visible."},
  ])),
  story('WithoutCard', 'Without Card (standalone)', () => stack([
    {trigger: 'Show more details', body: "Collapsible works anywhere; it doesn't require a card wrapper."},
    {trigger: 'Another section', defaultIsOpen: false, body: 'This section starts collapsed.'},
  ], false)),
  divided('Dividers', 'Dividers', {type: 'single', hasDividers: true, defaultValue: 'q1'}, questions),
  divided('DividersMultiple', 'Dividers — Multiple', {type: 'multiple', hasDividers: true, defaultValue: ['a']}, [
    {trigger: 'Deployment Details', value: 'a', body: 'Deployed 2 hours ago from the main branch.'},
    {trigger: 'Environment Variables', value: 'b', body: '12 variables configured for this environment.'},
    {trigger: 'Build Logs', value: 'c', body: 'Build completed in 43 seconds.'},
  ]),
  story('DividersDensity', 'Dividers — Density', () => h(VStack, {gap: 6, style: {maxWidth: '480px'}}, {
    default: () => densities.map(density => group({type: 'multiple', hasDividers: true, density, defaultValue: ['one']}, [
      {trigger: `First section (${density})`, value: 'one', body: 'Row padding scales with density.'},
      {trigger: 'Second section', value: 'two', body: 'Collapsed by default.'},
    ])),
  })),
  story('FAQ', 'FAQ Page', () => group({type: 'single'}, [
    ...questions.slice(0, 2),
    {trigger: 'How do I delete my account?', value: 'q3', body: 'Account deletion is permanent. Go to Settings → Account → Delete Account. Your data will be removed within 30 days.'},
    {trigger: 'What payment methods are accepted?', value: 'q4', body: 'We accept Visa, Mastercard, American Express, and PayPal.'},
  ], true)),
  story('PressedState', 'Pressed state', () => stack([
    {trigger: 'Details — press and hold', body: 'The pressed overlay covers the trigger row.'},
    {trigger: 'Unavailable — no pressed state', isDisabled: true, body: 'Never opens.'},
  ])),
  {...story('CloseFocus', 'Close Focus', () => h(CloseFocusDemo)), play: replayCloseFocus},
];

export default stories;
