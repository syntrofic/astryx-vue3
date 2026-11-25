// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, ref, shallowRef, type VNodeChild} from 'vue';
import {Button, type ButtonVariant} from '@syntrofic/core/Button';
import {CheckboxInput} from '@syntrofic/core/CheckboxInput';
import {Divider} from '@syntrofic/core/Divider';
import {Drawer, DrawerHeader, type DrawerHeaderProps, type DrawerProps} from '@syntrofic/core/Drawer';
import {Layout, LayoutContent, LayoutFooter} from '@syntrofic/core/Layout';
import {Section} from '@syntrofic/core/Section';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {defineTheme, Theme} from '@syntrofic/core/theme';
import type {Fixture} from './storyCatalog';

type Action = (label: string, value: unknown) => void;
type DrawerOptions = Omit<DrawerProps, 'isOpen'> & {dir?: 'ltr' | 'rtl'};
type Choice = 'info' | 'form' | 'required';
const regions = ['us-east-1', 'eu-west-1', 'ap-south-1'];
const decoratedFrame = {width: 'min(560px, 100vw - 64px)', minHeight: '360px', padding: '32px'};

const body = (copy: string) => h(Text, {type: 'body'}, () => copy);
const supporting = (copy: string) => h(Text, {type: 'supporting', color: 'secondary'}, () => copy);
const heading = (title: string, level: 2 | 3 = 3) => h(Heading, {level}, () => title);
const stack = (children: VNodeChild[], gap: 1 | 2 | 3 | 4 = 4) => h(VStack, {gap}, {default: () => children});
const row = (children: VNodeChild[]) => h(HStack, {gap: 2}, {default: () => children});
const section = (children: () => VNodeChild) => h(Section, {padding: 4}, {default: children});

function story(name: string, setup: (action: Action) => () => VNodeChild, title?: string): Fixture {
  return {
    name,
    ...(title ? {title} : {}),
    view: defineComponent({
      name: `DrawerStory${name}`,
      emits: {action: (_label: string, _value: unknown) => true},
      setup(_props, {emit}) {
        const render = setup((label, value) => emit('action', label, value));
        return () => h('div', {style: decoratedFrame}, [render()]);
      },
    }),
  };
}

function drawerState(action: Action, name = 'Open changed') {
  const open = ref(false);
  const set = (next: boolean) => {
    open.value = next;
    action(name, next);
  };
  return {
    open,
    set,
    close: () => set(false),
    opener: (label: string, variant?: ButtonVariant) => h(Button, {label, variant, onClick: () => set(true)}),
    drawer: (options: DrawerOptions, content: () => VNodeChild) =>
      h(Drawer, {...options, isOpen: open.value, onOpenChange: set}, {default: content}),
  };
}

function drawerLayout(header: DrawerHeaderProps, content: () => VNodeChild, footer?: () => VNodeChild) {
  return h(Layout, {}, {
    header: () => h(DrawerHeader, {...header}),
    content: () => h(LayoutContent, {}, {default: content}),
    ...(footer ? {footer: () => h(LayoutFooter, {hasDivider: true}, {default: footer})} : {}),
  });
}

function descriptor(label: string, copy: string, key?: string) {
  return h(VStack, {gap: 2, key}, {default: () => [h(Text, {type: 'label'}, () => label), body(copy)]});
}

function directional(name: string, side: 'start' | 'end', direction: 'rtl' | 'ltr', title: string) {
  const rtl = direction === 'rtl';
  return story(name, action => {
    const state = drawerState(action);
    return () => [
      state.opener(rtl ? `Open self-directed RTL ${side} drawer` : 'Open nested LTR drawer'),
      state.drawer({label: 'Deployment details', side, dir: direction}, () =>
        drawerLayout({title: 'Deployment details', onOpenChange: state.set}, () => body(rtl
          ? 'The Drawer root owns this RTL region.'
          : 'This local LTR region overrides the ambient RTL page.'))),
    ];
  }, title);
}

function choiceStory<T extends string | number>(
  name: string,
  choices: readonly {value: T; label: string}[],
  options: (choice: T | null) => DrawerOptions,
  content: (choice: T | null, close: () => void) => VNodeChild,
) {
  return story(name, action => {
    const choice = shallowRef<T | null>(null);
    const close = () => {
      choice.value = null;
      action('Open changed', false);
    };
    return () => [
      row(choices.map(({value, label}) => h(Button, {key: label, label, onClick: () => {
        choice.value = value;
        action('Open changed', true);
      }}))),
      h(Drawer, {...options(choice.value), isOpen: choice.value != null, onOpenChange: (open: boolean) => {
        if (!open) close();
      }}, {default: () => content(choice.value, close)}),
    ];
  });
}

const paddedTheme = defineTheme({
  name: 'drawer-padding-demo',
  components: {drawer: {base: {padding: '24px'}}},
});

const stories: readonly Fixture[] = [
  story('Showcase', action => {
    const state = drawerState(action);
    return () => [
      state.opener('Open inspector'),
      state.drawer({label: 'Deployment details', width: 400}, () => drawerLayout({
        title: 'web-prod-04', subtitle: 'us-east-1, deployed 12 min ago', onOpenChange: state.set, hasDivider: true,
      }, () => stack([
        descriptor('Status', 'Healthy - all 6 instances passing readiness checks.'),
        descriptor('Build', '#4821 - main @ 03536f1'),
      ]))),
    ];
  }),
  story('RowInspector', action => {
    const state = drawerState(action);
    return () => [
      state.opener('Open drawer'),
      state.drawer({label: 'Details', hasScrim: false, width: 360}, () => section(() => stack([
        stack([heading('Details'), supporting('The page behind stays interactive.')], 1),
        h(Button, {label: 'Close inspector', variant: 'secondary', onClick: state.close}),
      ]))),
    ];
  }),
  story('StackedDrawers', action => {
    const order = drawerState(action, 'Order open changed');
    const item = drawerState(action, 'Line item open changed');
    return () => [
      order.opener('Open order'),
      order.drawer({label: 'Order details', hasScrim: false}, () => section(() => stack([
        heading('Order #4821'), body('Three line items, ready to ship.'),
        h(Button, {label: 'Open line item', 'data-autofocus': '', onClick: () => item.set(true)}),
      ]))),
      item.drawer({label: 'Line item details', hasScrim: false, width: 320}, () => section(() => stack([
        heading('Compute instance'), body('Quantity 6 · us-east-1'),
        h(Button, {label: 'Close line item', variant: 'secondary', 'data-autofocus': '', onClick: item.close}),
      ]))),
    ];
  }),
  choiceStory('Sides', [
    {value: 'start', label: 'Open from start'}, {value: 'end', label: 'Open from end'},
  ] as const, side => ({label: `Filters (${side ?? 'end'})`, side: side ?? 'end'}),
  side => section(() => stack([heading('Filter by region'), supporting(`Sliding in from the ${side ?? ''} edge.`)]))),
  directional('SelfDirectedRtlStart', 'start', 'rtl', 'Self-applied RTL start audit'),
  directional('SelfDirectedRtlEnd', 'end', 'rtl', 'Self-applied RTL end audit'),
  directional('NestedLtrOverride', 'end', 'ltr', 'Nested LTR override audit'),
  choiceStory('Widths', [
    {value: 320, label: '320px'}, {value: 480, label: '480px'}, {value: '50%', label: '50%'},
  ] as const, width => ({label: 'Details', width: width ?? 400}),
  width => section(() => stack([heading('web-prod-04'), body(`Desktop width budget: ${String(width)}`)]))),
  story('MobileWidth', action => {
    const partial = drawerState(action, '56px reveal drawer changed');
    const full = drawerState(action, 'Full width drawer changed');
    const selected = ref(regions.slice(0, 1));
    const filters = () => section(() => stack([
      stack([heading('Filter by region'), supporting(`Showing hosts in ${selected.value.length} of ${regions.length} regions`)], 1),
      stack(regions.map(region => h(CheckboxInput, {
        key: region, label: region, value: selected.value.includes(region),
        onChange: (checked: boolean) => {
          selected.value = checked ? [...selected.value, region] : selected.value.filter(value => value !== region);
          action('Regions changed', selected.value);
        },
      })), 2),
      h(Button, {label: 'Apply filters', 'data-autofocus': '', onClick: () => { full.close(); partial.close(); }}),
    ]));
    return () => [
      row([partial.opener('56px reveal on mobile'), full.opener('Full width on mobile', 'secondary')]),
      partial.drawer({label: 'Region filters'}, filters),
      full.drawer({label: 'Region filters (full width)', experimental: {isFullWidthOnMobile: true}}, filters),
    ];
  }),
  story('FloatsOverContent', action => {
    const state = drawerState(action);
    return () => [
      stack([
        h(Button, {label: state.open.value ? 'Close drawer' : 'Open drawer', onClick: () => state.set(!state.open.value)}),
        heading('Deployment log'),
        ...[
          'The page keeps its full width while the drawer is open.',
          'No column reflows, no content jumps, nothing is pushed aside.',
          'The drawer is painted on top and the layout underneath is',
          'untouched — which is exactly what a docked panel would not do.',
        ].map(body),
      ], 3),
      state.drawer({label: 'Deployment details', hasScrim: false}, () => section(() => stack([
        heading('web-prod-04'), supporting('Floating above the page, not docked beside it.'),
      ]))),
    ];
  }),
  story('Scrim', action => {
    const modal = drawerState(action, 'Modal open changed');
    const nonmodal = drawerState(action, 'Non-modal open changed');
    return () => [
      stack([
        row([modal.opener('With scrim'), nonmodal.opener('Without scrim', 'secondary')]),
        supporting('These buttons stay clickable while the scrim-less drawer is open.'),
      ], 3),
      modal.drawer({label: 'Modal details'}, () => section(() => stack([
        heading('Modal'), body('Scrim dims the page, focus is trapped, Escape or a scrim click closes.'),
      ]))),
      nonmodal.drawer({label: 'Non-modal details', hasScrim: false}, () => drawerLayout({
        title: 'Non-modal', onOpenChange: nonmodal.set,
      }, () => body('No scrim, no focus trap. The page behind keeps working while this stays open.'))),
    ];
  }),
  story('UnmountWhileOpen', action => {
    const state = drawerState(action);
    return () => [
      state.opener('Edit row'),
      state.open.value ? state.drawer({label: 'Edit row', hasScrim: false}, () => section(() => stack([
        body('This drawer renders only while open. Save removes it.'),
        h(Button, {label: 'Save', onClick: state.close}),
      ], 3))) : null,
    ];
  }),
  choiceStory<Choice>('Purpose', [
    {value: 'info', label: 'info'}, {value: 'form', label: 'form'}, {value: 'required', label: 'required'},
  ], purpose => ({label: `Purpose: ${purpose ?? 'info'}`, purpose: purpose ?? 'info'}),
  (purpose, close) => purpose === 'required'
    ? drawerLayout({title: 'Accept the terms'}, () => stack([
      body('Escape and the scrim do nothing. Only this button closes the drawer.'),
      h(Button, {label: 'Accept', 'data-autofocus': '', onClick: close}),
    ]))
    : drawerLayout({title: purpose === 'form' ? 'Edit details' : 'Details', onOpenChange: open => { if (!open) close(); }},
      () => body(purpose === 'form'
        ? 'Escape or the close button closes; a scrim click does not.'
        : 'Escape, a scrim click, or the close button closes.'))),
  story('LayoutComposition', action => {
    const state = drawerState(action);
    return () => [
      state.opener('Open with Layout'),
      state.drawer({label: 'Deployment details', width: 400}, () => drawerLayout({
        title: 'web-prod-04', subtitle: 'us-east-1, deployed 12 min ago', onOpenChange: state.set, hasDivider: true,
      }, () => stack(regions.map(region => descriptor(region, 'Healthy - all instances passing readiness checks.', region))),
      () => h(HStack, {gap: 2, hAlign: 'end'}, {default: () => [
        h(Button, {label: 'Cancel', variant: 'secondary', onClick: state.close}),
        h(Button, {label: 'Redeploy', variant: 'primary', onClick: state.close}),
      ]}))),
    ];
  }),
  story('ContainerPadding', action => {
    const state = drawerState(action);
    return () => [
      state.opener('Open padded drawer'),
      state.drawer({label: 'Run summary', width: 400, padding: 6}, () => stack([
        heading('Run summary', 2), body("Plain children sit inside the drawer's own padding - no Section wrapper needed."),
        h(Divider, {isFullBleed: true}),
        body('The divider above opts into bleed (isFullBleed): it compensates against the published inset and reaches both panel edges.'),
        h(Button, {label: 'Close', onClick: state.close}),
      ])),
    ];
  }),
  story('ThemedPadding', action => {
    const state = drawerState(action);
    return () => h(Theme, {theme: paddedTheme}, {default: () => [
      state.opener('Open themed drawer'),
      state.drawer({label: 'Run summary', width: 400}, () => stack([
        heading('Run summary', 2), body('The theme sets drawer padding to 24px; this text is inset by it.'),
        h(Button, {label: 'Close', onClick: state.close}),
      ])),
    ]});
  }),
];

export default stories;
