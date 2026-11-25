// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Lab/CommentPin in Astryx Storybook v0.7.17 (MIT).
import {defineComponent, h, onMounted, ref, type VNode} from 'vue';
import {HStack, Text, VStack} from '@syntrofic/core';
import {CommentPin, type CommentPinProps} from '@syntrofic/lab';
import type {Fixture} from './storyCatalog';

const people = {
  ada: {id: 'ada', name: 'Ada Lovelace', avatarSrc: 'https://i.pravatar.cc/80?img=47'},
  lin: {id: 'lin', name: 'Lin Chen', avatarSrc: 'https://i.pravatar.cc/80?img=32'},
  mira: {id: 'mira', name: 'Mira Patel', avatarSrc: 'https://i.pravatar.cc/80?img=5'},
  noah: {id: 'noah', name: 'Noah Williams', avatarSrc: 'https://i.pravatar.cc/80?img=12'},
  sam: {id: 'sam', name: 'Sam Rivera', avatarSrc: 'https://i.pravatar.cc/80?img=15'},
};
const everyone = [people.ada, people.lin, people.mira, people.noah, people.sam] as const;
const sizes = ['sm', 'md', 'lg'] as const;

const single = {label: 'Open annotation from Ada', participants: [people.ada]} as const;
const grouped = {label: 'Open 4 grouped annotations from Ada and Lin', participants: [people.ada, people.lin], threadCount: 4} as const;
const overflow = {label: 'Open 8 grouped annotations from Ada, Lin, and 3 others', participants: everyone, threadCount: 8} as const;
const unread = {label: 'Open unread annotation from Mira', participants: [people.mira], unreadCount: 1} as const;
const unreadGroup = {...overflow, label: 'Open 8 grouped annotations from Ada, Lin, and 3 others, 3 unread', unreadCount: 3} as const;
const selectedGroup = {
  label: 'Current group of 12 annotations from Ada, Lin, and 3 others',
  participants: everyone, threadCount: 12, isSelected: true,
} as const;
const sizeRows: [string, CommentPinProps][] = [
  ['Single', single], ['Grouped', grouped], ['Group overflow', overflow],
  ['Unread single', unread], ['Unread group', unreadGroup], ['Selected group', selectedGroup],
];

function story(name: string, setup: () => () => VNode): Fixture {
  return {name, layout: 'centered', view: defineComponent({name: `CommentPin${name}`, setup})};
}

function text(content: string, minWidth: string) {
  return h(Text, {type: 'supporting', xstyle: {minWidth}}, {default: () => content});
}
function row(label: string, content: () => VNode[]) {
  return h(HStack, {gap: 4, vAlign: 'center', xstyle: {minHeight: '44px'}}, {
    default: () => [text(label, '140px'), ...content()],
  });
}
function matrix(content: () => VNode[]) {
  return h(VStack, {gap: 3, xstyle: {padding: 'var(--spacing-8)'}}, {default: content});
}
const FocusedSelectedPin = defineComponent({
  setup() {
    const pin = ref<{focus: () => void} | null>(null);
    onMounted(() => pin.value?.focus());
    return () => h(CommentPin, {
      ref: pin,
      label: 'Focused current annotation from Ada',
      participants: [people.ada],
      isSelected: true,
    });
  },
});

const states: [string, CommentPinProps][] = [
  ['Other pin dimmed', {label: 'Open another annotation from Mira', participants: [people.mira], isDimmed: true}],
  ['Grouped', grouped],
  ['Selected group', {...selectedGroup, label: 'Current group of 12 annotations from Ada, Lin, and Mira',
    participants: [people.ada, people.lin, people.mira]}],
  ['Group overflow', overflow],
  ['Unread single', unread],
  ['Unread group', unreadGroup],
  ['Resolved, selected', {label: 'Current resolved annotation from Mira', participants: [people.mira],
    isResolved: true, isSelected: true}],
  ['Disabled / pending', {...single, label: 'Pending annotation from Ada', isSelected: true, isDisabled: true}],
];

function argsStory(name: string, args: CommentPinProps): Fixture {
  return {
    name, layout: 'centered', view: CommentPin,
    props: {
      size: 'sm', threadCount: 1, unreadCount: 0, isSelected: false, isDimmed: false, isResolved: false, isDisabled: false,
      ...args, participants: JSON.stringify(args.participants),
    },
    argOptions: {size: sizes},
    fullscreenArgs: ['label', 'participants', 'threadCount', 'unreadCount', 'isSelected', 'isDimmed', 'isResolved', 'isDisabled'],
    argMappings: {
      participants: value => {
        if (typeof value !== 'string') return args.participants;
        try {
          const participants: unknown = JSON.parse(value);
          if (Array.isArray(participants) && participants.length > 0 && participants.every(participant =>
            participant && typeof participant.id === 'string' && typeof participant.name === 'string' &&
            (participant.avatarSrc === undefined || typeof participant.avatarSrc === 'string'),
          )) return participants;
        } catch {
          return args.participants;
        }
        return args.participants;
      },
    },
  };
}

const stories: readonly Fixture[] = [
  argsStory('Default', single),
  argsStory('Grouped', grouped),
  story('Sizes', () => () => matrix(() => [
    row('Size', () => sizes.map(size => text(size, '120px'))),
    ...sizeRows.map(([label, props]) => row(label, () => sizes.map(size =>
      h(HStack, {key: size, xstyle: {minWidth: '120px'}}, {default: () => h(CommentPin, {...props, size})}),
    ))),
  ])),
  story('StateMatrix', () => () => matrix(() => [
    row('Single', () => [h(CommentPin, single)]),
    row('Selected', () => [h(CommentPin, {...single, label: 'Current annotation from Ada', isSelected: true})]),
    row('Selected + focus', () => [h(FocusedSelectedPin)]),
    ...states.map(([label, props]) => row(label, () => [h(CommentPin, props)])),
  ])),
  story('OverContentAndInMargin', () => {
    const selected = ref<'content' | 'margin' | null>('content');
    function toggle(id: 'content' | 'margin') {
      selected.value = selected.value === id ? null : id;
    }
    return () => h('div', {style: {
      position: 'relative', width: '520px', height: '300px', overflow: 'hidden',
      borderRadius: 'var(--radius-container)', backgroundColor: 'var(--color-background-surface)',
      boxShadow: 'var(--shadow-med)',
    }}, [
      h('img', {
        src: 'https://images.unsplash.com/photo-1558655146-d09347e92766?w=1040&h=600&fit=crop&auto=format',
        alt: 'Design materials arranged on a desk',
        style: {display: 'block', width: '100%', height: '100%', objectFit: 'cover'},
      }),
      h(CommentPin, {
        ...grouped, label: 'Open 4 grouped annotations over the image',
        isSelected: selected.value === 'content', isDimmed: selected.value != null && selected.value !== 'content',
        onClick: () => toggle('content'),
        xstyle: {position: 'absolute', insetInlineStart: '38%', insetBlockStart: '34%', transform: 'translateY(-100%)'},
      }),
      h('div', {style: {
        position: 'absolute', insetBlock: 0, insetInlineEnd: 0, width: '72px',
        backgroundColor: 'var(--color-background-muted)', borderInlineStart: '1px solid var(--color-border)',
      }}, [
        h(CommentPin, {
          label: 'Open margin annotation from Mira', participants: [people.mira],
          isSelected: selected.value === 'margin', isDimmed: selected.value != null && selected.value !== 'margin',
          onClick: () => toggle('margin'),
          xstyle: {position: 'absolute', insetInlineStart: '50%', insetBlockStart: '66%', transform: 'translateY(-100%)'},
        }),
      ]),
    ]);
  }),
];
export default stories;
