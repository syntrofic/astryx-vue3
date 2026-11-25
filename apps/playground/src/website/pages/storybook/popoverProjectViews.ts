// Copyright (c) Meta Platforms, Inc. and affiliates.

import {computed, defineComponent, h, ref, type PropType} from 'vue';
import {BottomSheet} from '@syntrofic/core/BottomSheet';
import {Button} from '@syntrofic/core/Button';
import {Divider} from '@syntrofic/core/Divider';
import {useMediaQuery} from '@syntrofic/core/hooks';
import {List, ListItem} from '@syntrofic/core/List';
import {Popover} from '@syntrofic/core/Popover';
import {Section} from '@syntrofic/core/Section';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import {storyHeading, storyText} from './overlayStoryHelpers';

const viewportCanvas = {
  boxSizing: 'border-box', inlineSize: '100%', minBlockSize: '100dvh',
  padding: 'var(--spacing-4)', overflow: 'clip',
} as const;
const actions = [
  {id: 'owner', label: 'Assign owner', description: 'Route follow-up to a teammate.'},
  {id: 'label', label: 'Add label', description: 'Group this item with related work.'},
  {id: 'due-date', label: 'Set due date', description: 'Pick a lightweight reminder for review.'},
] as const;
const destinations = [
  ['Apollo launch', 'Marketing · 12 open tasks'],
  ['Customer insights', 'Research · 8 open tasks'],
  ['Design systems', 'Platform · 24 open tasks'],
  ['Growth experiments', 'Product · 6 open tasks'],
  ['Incident review', 'Operations · 4 open tasks'],
  ['Mobile quality', 'Engineering · 15 open tasks'],
  ['Quarterly planning', 'Strategy · 9 open tasks'],
  ['Recruiting plan', 'People · 7 open tasks'],
  ['Security follow-up', 'Trust · 3 open tasks'],
  ['Website refresh', 'Brand · 11 open tasks'],
] as const;

export const MatchTriggerViewport = defineComponent({
  name: 'PopoverMatchTriggerViewport',
  setup: () => () => h('div', {style: viewportCanvas}, [h(Popover, {
    placement: 'below', alignment: 'start', label: 'Match-trigger viewport evidence', 'data-testid': 'match-trigger-popover',
  }, {
    default: () => h(Button, {label: 'Oversized match-width trigger', xstyle: {inlineSize: '640px'}}),
    content: () => h(VStack, {gap: 2, xstyle: {maxInlineSize: '520px', overflowWrap: 'anywhere'}}, {default: () => [
      storyHeading('Match-trigger sizing'),
      storyText('The anchor is wider than this viewport, but the Popover stays inside the available inline space.'),
    ]}),
  })]),
});

export const TallContent = defineComponent({
  name: 'PopoverTallContent',
  emits: {action: (_label: string, _value: string) => true},
  setup(_, {emit}) {
    const selected = ref<string | null>(null);
    return () => h('div', {style: viewportCanvas}, [h(Popover, {
      placement: 'below', alignment: 'start', label: 'Move to project', width: 320,
      'data-testid': 'tall-popover', xstyle: {maxBlockSize: 'min(50dvb, 360px)'},
    }, {
      default: () => h(Button, {label: 'Move task'}),
      content: () => h(List, {density: 'compact', hasDividers: true}, {
        header: () => h(VStack, {gap: 1}, {default: () => [
          storyHeading('Move to project'),
          h(Text, {type: 'supporting', color: 'secondary'}, () => 'Choose a destination for this task.'),
        ]}),
        default: () => destinations.map(([label, description]) => h(ListItem, {
          key: label, label, description, isSelected: selected.value === label,
          onClick: () => { selected.value = label; emit('action', 'Selected project', label); },
        })),
      }),
    })]);
  },
});

const choices = ['popover', 'bottom-sheet'] as const;
type Presentation = typeof choices[number];
type ProjectAction = typeof actions[number]['id'];

export const presentationChoices = {presentation: choices, touchPresentation: choices};
export const ProjectActionSurface = defineComponent({
  name: 'PopoverProjectActionSurface',
  props: {
    presentation: String as PropType<Presentation>,
    touchPresentation: {type: String as PropType<Presentation>, default: 'bottom-sheet'},
  },
  emits: {action: (_label: string, _value?: unknown) => true},
  setup(props, {emit}) {
    const touch = useMediaQuery('(max-width: 639px) and (pointer: coarse) and (hover: none)', false);
    const presentation = computed<Presentation>(() => props.presentation ??
      (touch.value && props.touchPresentation === 'bottom-sheet' ? 'bottom-sheet' : 'popover'));
    const open = ref(false);
    const selected = ref<ProjectAction | null>(null);
    const selectedLabel = computed(() => actions.find(action => action.id === selected.value)?.label ?? 'none');
    function setOpen(value: boolean) { open.value = value; emit('action', 'Open changed', value); }
    function select(value: ProjectAction | null) { selected.value = value; emit('action', 'Selected', value); }

    const content = () => h(VStack, {gap: 3, xstyle: {inlineSize: '100%'}}, {default: () => [
      h(List, {density: 'compact', hasDividers: true}, {
        header: () => h(VStack, {gap: 1}, {default: () => [
          storyHeading('Project actions'),
          h(Text, {type: 'supporting', color: 'secondary'}, () => presentation.value === 'popover'
            ? 'Compact supplemental actions stay anchored to the trigger and keep the surrounding context visible.'
            : 'The same actions can move into a BottomSheet when a product explicitly wants a bottom-edge touch surface.'),
        ]}),
        default: () => actions.map(action => h(ListItem, {
          key: action.id, label: action.label, description: action.description, isSelected: selected.value === action.id,
          onClick: () => select(action.id),
        })),
      }),
      h(Divider),
      h(HStack, {gap: 2, hAlign: 'between'}, {default: () => [
        h(Text, {type: 'supporting', color: 'secondary'}, () => `Selected: ${selectedLabel.value}`),
        h(Button, {label: 'Reset selection', variant: 'ghost', onClick: () => select(null)}, () => 'Reset'),
      ]}),
    ]});
    return () => h('div', {style: viewportCanvas}, presentation.value === 'bottom-sheet' ? [
      h(Button, {label: 'Open project actions', onClick: () => setOpen(true)}),
      h(BottomSheet, {isOpen: open.value, onOpenChange: setOpen, label: 'Project actions', height: 'hug'}, {
        default: () => h(Section, {padding: 4}, {default: content}),
      }),
    ] : [h(Popover, {
      isOpen: open.value, onOpenChange: setOpen, placement: 'below', alignment: 'start', label: 'Project actions', width: 320,
    }, {default: () => h(Button, {label: 'Open project actions'}), content})]);
  },
});
