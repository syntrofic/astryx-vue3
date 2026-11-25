// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, ref, shallowRef, type PropType, type Ref, type VNodeChild} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import type {LayerAlignment, LayerPlacement} from '@syntrofic/core/Layer';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {defineTheme, Theme} from '@syntrofic/core/theme';
import {Tour, TourStep} from '@syntrofic/lab';
import type {Fixture} from './storyCatalog';

type Target = Ref<HTMLElement | null>;
type Placement = {placement: LayerPlacement; alignment: LayerAlignment};

function componentEl(target: Target) {
  return (instance: unknown) => {
    target.value = (instance as {el?: HTMLElement | null} | null)?.el ?? null;
  };
}

function secondary(label: string, target: Target, onClick?: () => void) {
  return h(Button, {ref: componentEl(target), variant: 'secondary', label, onClick});
}

function step(targetRef: Target, heading: string, body: string, placement?: Partial<Placement>) {
  return h(TourStep, {targetRef, heading, ...placement}, {default: () => body});
}

function stack(children: VNodeChild[]) {
  return h(VStack, {gap: 4}, {default: () => children});
}

function tour(active: Ref<boolean>, steps: VNodeChild[], options: {hasBackdrop?: boolean; isStepCountShown?: boolean} = {}) {
  return h(Tour, {isActive: active.value, onDismiss: () => { active.value = false; }, ...options}, {default: () => steps});
}

function start(label: string, active: Ref<boolean>) {
  return h(Button, {label, onClick: () => { active.value = true; }});
}

const magenta = defineTheme({name: 'tour-magenta-demo', tokens: {'--color-accent': ['#D6006E', '#FF4FA3']}});

function fixture(name: string, setupStory: (props: Readonly<Placement>) => () => VNodeChild, options: Partial<Fixture> = {}): Fixture {
  return {name, layout: 'fullscreen', ...options,
    view: defineComponent({
      name: `TourStory${name}`,
      props: {
        placement: {type: String as PropType<LayerPlacement>, default: 'below'},
        alignment: {type: String as PropType<LayerAlignment>, default: 'center'},
      },
      setup(props) {
        const render = setupStory(props);
        return () => h('div', {style: {minHeight: '480px', padding: '32px'}}, [render()]);
      },
    }),
  };
}

const stories: readonly Fixture[] = [
  fixture('Showcase', () => {
    const active = ref(false);
    const save = shallowRef<HTMLElement | null>(null);
    const share = shallowRef<HTMLElement | null>(null);
    const settings = shallowRef<HTMLElement | null>(null);
    return () => stack([
      h(HStack, {gap: 2}, {default: () => [secondary('Save', save), secondary('Share', share), secondary('Settings', settings)]}),
      start('Start tour', active),
      tour(active, [
        step(save, 'Save your work', 'Changes save automatically to the cloud as you go.'),
        step(share, 'Share with your team', 'Invite teammates and manage access from here.'),
        step(settings, 'Tune your setup', 'Adjust preferences and defaults in Settings.'),
      ], {hasBackdrop: true, isStepCountShown: true}),
    ]);
  }),
  fixture('WithoutBackdrop', () => {
    const active = ref(false);
    const target = shallowRef<HTMLElement | null>(null);
    return () => stack([
      h(Heading, {level: 3}, {default: () => 'Feature callout'}),
      h(Text, {type: 'body'}, {default: () => 'A single-step tour with no dimmed background — a lightweight coachmark.'}),
      secondary('New feature', target), start('Highlight it', active),
      tour(active, [step(target, 'Try the new feature', 'We just shipped this — click to explore.', {placement: 'below'})]),
    ]);
  }),
  fixture('CardTarget', () => {
    const active = ref(false);
    const count = ref(0);
    const card = shallowRef<HTMLElement | null>(null);
    const refresh = shallowRef<HTMLElement | null>(null);
    return () => stack([
      h(Card, {ref: componentEl(card), padding: 4}, {default: () => h(VStack, {gap: 1}, {default: () => [
        h(Heading, {level: 4}, {default: () => 'Revenue'}), h(Text, {type: 'body'}, {default: () => '$1.2M this quarter'}),
      ]})}),
      h(HStack, {gap: 2}, {default: () => [
        secondary('Refresh', refresh, () => { count.value += 1; }),
        h(Text, {type: 'supporting', color: 'secondary'}, {default: () => `Refreshed ${count.value} times`}),
      ]}),
      start('Start tour', active),
      tour(active, [
        step(card, 'Your revenue', 'Totals for the quarter, updated daily.'),
        step(refresh, 'Refresh it', 'Press Refresh to try it. The tour stays open.'),
      ], {isStepCountShown: true}),
    ]);
  }),
  fixture('ScopedTheme', () => {
    const active = ref(false);
    const target = shallowRef<HTMLElement | null>(null);
    return () => h(Theme, {theme: magenta, mode: 'light'}, {default: () => stack([
      h(Heading, {level: 3}, {default: () => 'Scoped theme'}),
      h(Text, {type: 'body'}, {default: () =>
        'This subtree uses a scoped theme with a magenta accent. The highlight ring picks it up because the overlay is promoted in place, inside the Theme — not portaled to the body.'}),
      secondary('New feature', target), start('Highlight it', active),
      tour(active, [step(target, 'Themed highlight', "The ring uses this theme's accent color.")], {hasBackdrop: true}),
    ])});
  }, {title: 'Themed ring (scoped theme)'}),
  fixture('Placement', props => {
    const active = ref(true);
    const target = shallowRef<HTMLElement | null>(null);
    return () => h(VStack, {gap: 4, align: 'center', justify: 'center', style: {minHeight: '460px'}}, {default: () => [
      secondary('Target', target), !active.value ? start('Show step', active) : null,
      tour(active, [step(target, 'Positioned callout',
        `placement="${props.placement}" · alignment="${props.alignment}"`,
        {placement: props.placement, alignment: props.alignment})]),
    ]});
  }, {title: 'Placement & alignment', props: {placement: 'below', alignment: 'center'},
    argOptions: {placement: ['above', 'below', 'start', 'end'], alignment: ['start', 'center', 'end']}}),
];

export default stories;
