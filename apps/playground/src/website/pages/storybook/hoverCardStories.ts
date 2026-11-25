// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, type VNodeChild} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {HoverCard, useHoverCard, type HoverCardProps} from '@syntrofic/core/HoverCard';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import type {Fixture} from './storyCatalog';
import {nativeStoryElement, overlayStory, type OverlayStoryAction} from './overlayStoryHelpers';

function profile(jane = true) {
  return h('div', {style: {width: '200px'}}, [h(VStack, {gap: 2}, {default: () => [
    h('div', {style: {fontWeight: 600}}, jane ? 'Jane Doe' : 'John Smith'),
    h('div', {style: {fontSize: '14px', opacity: 0.7}}, jane ? 'Software Engineer' : 'Product Manager'),
    jane ? h('div', {style: {fontSize: '13px'}}, 'Building great products with great people.') : null,
  ]})]);
}

function card(props: HoverCardProps, trigger: () => VNodeChild, contents: () => VNodeChild = profile) {
  return h(HoverCard, {...props}, {content: contents, default: trigger});
}

const ProfileButton = defineComponent({
  name: 'HoverCardProfileButtonStory',
  inheritAttrs: false,
  props: {triggerLabel: {type: String, required: true}},
  emits: {action: (_label: string, _value: boolean) => true},
  setup(props, {attrs, emit}) {
    return () => card({
      ...attrs,
      onOpenChange: (open: boolean) => emit('action', 'Open changed', open),
    } as HoverCardProps, () => h(Button, {label: props.triggerLabel}));
  },
});

const hoverCardControls = {
  placement: 'above', alignment: 'center', delay: 300, hideDelay: 200, isEnabled: true, touchTrigger: 'auto',
} satisfies HoverCardProps;
function argsStory(name: string, props: HoverCardProps, triggerLabel = 'Hover me'): Fixture {
  return {
    name, view: ProfileButton,
    props: {triggerLabel, ...hoverCardControls, ...props},
    fullscreenArgs: Object.keys(hoverCardControls),
  };
}

const padded = {padding: '100px'};
function buttons(action: OverlayStoryAction) {
  return h(HStack, {gap: 2}, {default: () => [
    h(Button, {label: 'Follow', variant: 'primary', onClick: () => action('Follow')}),
    h(Button, {label: 'Message', onClick: () => action('Message')}),
  ]});
}

function auditProfile() {
  return h(VStack, {gap: 1}, {default: () => [
    h(Text, {type: 'label'}, () => 'Jane Doe'),
    h(Text, {type: 'supporting'}, () => 'Software engineer'),
  ]});
}

const stories: readonly Fixture[] = [
  argsStory('Default', {placement: 'above'}),
  argsStory('Below', {placement: 'below'}),
  argsStory('Start', {placement: 'start'}),
  argsStory('End', {placement: 'end'}),
  argsStory('CustomDelay', {placement: 'above', delay: 500, hideDelay: 300}, 'Slow hover (500ms)'),
  argsStory('Disabled', {placement: 'above', isEnabled: false}, 'Hover disabled'),
  overlayStory('AllPlacements', () => () => h('div', {
    style: {...padded, display: 'flex', gap: '24px', flexWrap: 'wrap'},
  }, (['Above', 'Below', 'Start', 'End'] as const).map(label =>
    card({placement: label.toLowerCase() as HoverCardProps['placement']}, () => h(Button, {label})),
  ))),
  overlayStory('WithHook', action => {
    const hook = useHoverCard({
      placement: 'above', delay: 200,
      onShow: () => action('Open changed', true), onHide: () => action('Open changed', false),
    });
    return () => h('div', {style: padded}, [
      h(Button, {label: 'Using hook directly', ref: value => hook.ref(nativeStoryElement(value)), 'aria-describedby': hook.describedBy}),
      hook.renderHoverCard(profile),
    ]);
  }),
  overlayStory('InteractiveContent', action => () => h('div', {style: padded}, [
    card({placement: 'below'}, () => h(Button, {label: 'Hover for interactive content'}), () =>
      h(VStack, {gap: 2}, {default: () => [h('div', 'Interactive hover card content'), buttons(action)]})),
  ])),
  overlayStory('TextNode', () => () => h('div', {style: padded}, [h('p', [
    'This feature was created by ', card({placement: 'above'}, () => 'Jane Doe'), ' and shipped last week.',
  ])])),
  overlayStory('TextNodeMultiple', () => () => h('div', {style: padded}, [h('p', [
    'The project is maintained by ', card({placement: 'above'}, () => 'Jane Doe'), ', ',
    card({placement: 'above'}, () => 'John Smith', () => profile(false)), ', and others.',
  ])])),
  overlayStory('LabelledTextTrigger', () => () => h('div', {style: padded}, [h('p', [
    'This feature was created by ',
    card({placement: 'below', label: 'Jane Doe profile', isOpen: true}, () => 'Jane Doe'),
    ' and shipped last week.',
  ])])),
  overlayStory('TouchTriggers', action => () => h('div', {style: padded}, [h(HStack, {gap: 4}, {default: () => [
    card({placement: 'above'}, () => h(Button, {label: 'Open profile', onClick: () => action('Open profile')})),
    card({placement: 'above'}, () => 'Jane Doe'),
  ]})])),
  overlayStory('OpenStates', action => () => h(VStack, {gap: 0}, {default: () => [
    h('div', {style: {paddingBlock: '24px 152px', paddingInline: '16px'}}, [
      h(Text, {as: 'p'}, () => [
        'Maintained by ', card({isOpen: true, placement: 'below', alignment: 'start'}, () => 'Jane Doe', auditProfile), '.',
      ]),
    ]),
    h('div', {style: {paddingBlock: '0 200px', paddingInline: '16px'}}, [
      card({isOpen: true, label: 'Jane Doe profile', placement: 'below', alignment: 'start'},
        () => h(Button, {label: 'Jane Doe'}),
        () => h(VStack, {gap: 3}, {default: () => [auditProfile(), buttons(action)]})),
    ]),
  ]})),
];

export default stories;
