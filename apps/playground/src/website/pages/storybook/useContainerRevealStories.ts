// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Core/Hooks/useContainerReveal in Astryx Storybook v0.7.17 (MIT).
import {defineComponent, h, mergeProps, ref, type PropType, type VNode, type VNodeChild} from 'vue';
import {Button, useContainerReveal, type ContainerRevealOptions, type ContentRevealOptions} from '@syntrofic/core';
import {PencilIcon, TrashIcon} from './iconStoryGlyphs';
import type {Fixture} from './storyCatalog';
import './useContainerRevealStory.css';

type RevealMode = 'actions' | 'delete' | 'timestamp' | 'timestampAndDelete';
const Row = defineComponent({
  props: {
    label: {type: String, required: true},
    mode: {type: String as PropType<RevealMode>, default: 'actions'},
    container: Object as PropType<ContainerRevealOptions>,
    content: Object as PropType<ContentRevealOptions>,
    enabled: {type: Boolean, default: true},
  },
  setup(props) {
    const {getContainerProps, getContentRevealProps} = useContainerReveal(() => ({isEnabled: props.enabled}));
    function action(kind: 'Edit' | 'Delete') {
      return h(Button, {label: `${kind} ${props.label}`, variant: 'ghost', isIconOnly: true}, {
        icon: () => h(kind === 'Edit' ? PencilIcon : TrashIcon, {style: {width: '16px', height: '16px'}}),
      });
    }
    return () => {
      const timestamp = props.mode === 'timestamp' || props.mode === 'timestampAndDelete';
      return h('div', mergeProps(getContainerProps(props.container), {class: 'container-reveal-story-row'}), [
        h('span', {class: 'container-reveal-story-row-label'}, props.label),
        timestamp ? h('span',
          mergeProps(getContentRevealProps({isRevealInverted: true}), {class: 'container-reveal-story-row-label'}),
          'edited 2h ago',
        ) : null,
        props.mode === 'timestamp' ? null : h('span',
          mergeProps(getContentRevealProps(props.content), {class: 'container-reveal-story-actions'}),
          props.mode === 'actions' ? [action('Edit'), action('Delete')] : [action('Delete')],
        ),
      ]);
    };
  },
});
function demo(content: VNodeChild[]) {
  return h('div', {class: 'container-reveal-story-stack'}, content);
}
function hint(value: string) {
  return h('p', {class: 'container-reveal-story-hint'}, value);
}
function toggle(label: string, onClick: () => void) {
  return h('div', {class: 'container-reveal-story-toggle'}, [h(Button, {label, variant: 'secondary', onClick})]);
}
function story(name: string, setup: () => () => VNode): Fixture {
  return {name, view: defineComponent({name: `ContainerReveal${name}`, setup})};
}
function files(labels: readonly string[], mode?: RevealMode, container?: ContainerRevealOptions, content?: ContentRevealOptions) {
  return labels.map(label => h(Row, {key: label, label, mode, container, content}));
}
const stories: readonly Fixture[] = [
  story('Reveal', () => () => demo([
    hint('Hover a row — or press Tab to focus into it — to reveal its actions. On a phone or tablet the actions are always visible.'),
    ...files(['report.pdf', 'budget.xlsx', 'notes.txt']),
  ])),
  story('InvertedConceal', () => () => demo([
    hint('The timestamp shows at rest and fades out on mouse hover (a visual declutter). It stays put for keyboard and touch users.'),
    ...files(['report.pdf', 'budget.xlsx'], 'timestamp'),
  ])),
  story('PreserveLayout', () => () => demo([
    hint('The action’s space is reserved even while hidden — no reflow when it fades in.'),
    ...files(['report.pdf', 'budget.xlsx'], 'delete', undefined, {isLayoutPreserved: true}),
  ])),
  story('NestedIsolation', () => () => demo([
    hint('Hover the outer row: only its own actions appear. The nested row keeps its actions hidden until you hover it directly.'),
    h('div', [h(Row, {label: 'Parent folder'}), h('div', {class: 'container-reveal-story-nested'}, [h(Row, {label: 'Nested file'})])]),
  ])),
  story('ManyRows', () => () => demo([
    hint('Twenty rows on one page. Hover any row — including the last — to reveal its actions.'),
    ...files(Array.from({length: 20}, (_, index) => `file-${String(index + 1).padStart(2, '0')}.txt`)),
  ])),
  story('ToggleEnabled', () => {
    const enabled = ref(true);
    return () => demo([
      toggle(enabled.value ? 'Reveal on hover' : 'Always visible', () => {enabled.value = !enabled.value;}),
      h(Row, {label: 'report.pdf', mode: 'delete', enabled: enabled.value}),
    ]);
  }),
  story('HoverIntentDelay', () => () => demo([
    hint('A 250ms dwell. Sweep the cursor across the rows — none of them light up. Stop on one and its actions appear. Tab moves through them with no delay at all.'),
    ...files(Array.from({length: 6}, (_, index) => `file-${index + 1}.txt`), 'actions', {hoverDelay: 250}),
  ])),
  story('ForcedContainerState', () => {
    const forced = ref<ContainerRevealOptions['forceState']>();
    return () => demo([
      toggle(`forceState: ${forced.value ?? 'unset (hover drives it)'}`, () => {
        forced.value = forced.value == null ? 'active' : forced.value === 'active' ? 'inactive' : undefined;
      }),
      h(Row, {label: 'report.pdf', mode: 'timestampAndDelete', container: {forceState: forced.value}}),
      hint("'active' brings the actions in and takes the timestamp out — one state, two opposite appearances. While it is 'inactive', hovering does nothing, but tabbing in still reveals the action, so it can never be trapped out of reach of the keyboard."),
    ]);
  }),
  story('ForcedContentVisibility', () => () => demo([
    hint('Row 1 follows the pointer, row 2 is pinned shown, row 3 is pinned hidden — and tabbing into row 3 still brings its action back.'),
    h(Row, {label: 'follows-hover.txt', mode: 'delete'}),
    h(Row, {label: 'pinned-shown.txt', mode: 'delete', content: {forceVisibility: 'shown'}}),
    h(Row, {label: 'pinned-hidden.txt', mode: 'delete', content: {forceVisibility: 'hidden'}}),
  ])),
];
export default stories;
