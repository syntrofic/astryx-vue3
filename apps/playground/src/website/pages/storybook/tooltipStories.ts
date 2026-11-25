// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, ref, type VNode} from 'vue';
import {HStack} from '@syntrofic/core/Layout';
import {useTooltip, type TooltipProps} from '@syntrofic/core/Tooltip';
import type {Fixture} from './storyCatalog';
import {button, padded, tooltip, tooltipStory as story} from './tooltipStoryHelpers';

const tallContent = () => h('div', Array.from({length: 60}, (_, index) => {
  const line = `Line ${index + 1} of a tooltip taller than the space around it`;
  return h('div', {key: line}, line);
}));

const tooltipControls = {
  alignment: 'center', delay: 200, hideDelay: 0, isEnabled: true, touchTrigger: 'auto',
} satisfies TooltipProps;

function args(name: string, props: TooltipProps, label = 'Hover me', title?: string, tall = false): Fixture {
  const defaults = {...tooltipControls, ...props};
  return {
    name,
    title,
    layout: tall ? 'fullscreen' : undefined,
    props: defaults,
    fullscreenArgs: ['placement', ...Object.keys(tooltipControls),
      ...(typeof props.content === 'string' ? ['content'] : [])],
    view: defineComponent({
      name,
      inheritAttrs: false,
      setup(_props, {attrs}) {
        return () => {
          const preview = tooltip({...defaults, ...attrs}, () => button(label));
          return tall ? h('div', {style: {...centered, minHeight: '250vh'}}, [preview]) : preview;
        };
      },
    }),
  };
}

function horizontal(children: () => VNode[]) {
  return h(HStack, {gap: 4}, {default: children});
}

const fullscreen = {layout: 'fullscreen'} as const;
const fixedButtonStyle = {position: 'fixed', insetBlockStart: '16px', insetInlineStart: '16px'} as const;
const centered = {minHeight: '100vh', display: 'grid', placeItems: 'center'};

const fixtures: readonly Fixture[] = [
  args('Default', {placement: 'above', content: 'This is a helpful tooltip'}),
  args('Below', {placement: 'below', content: 'Tooltip appears below'}),
  args('Start', {placement: 'start', content: 'Tooltip on start'}),
  args('RTLLogicalPlacement', {
    placement: 'start', content: 'Tooltip on logical start', isDefaultOpen: true,
  }, 'RTL placement target'),
  args('End', {placement: 'end', content: 'Tooltip on end'}),
  args('CustomDelay', {placement: 'above', delay: 500, content: 'Slower tooltip (500ms delay)'}, 'Slow tooltip'),
  args('Disabled', {placement: 'above', isEnabled: false, content: 'You should not see this'}, 'Hover me', 'Disabled Tooltip'),
  story('AllPlacements', () => () => h('div', {
    style: {padding: '100px', display: 'flex', gap: '24px', flexWrap: 'wrap'},
  }, (['above', 'below', 'start', 'end'] as const).map(placement => {
    const label = placement[0]!.toUpperCase() + placement.slice(1);
    return tooltip({placement, content: label}, () => button(label));
  }))),
  story('WithHook', () => {
    const controller = useTooltip({placement: 'above', delay: 100});
    return () => padded([
      button('Using hook directly', {ref: controller.ref, 'aria-describedby': controller.describedBy}),
      controller.renderTooltip('Tooltip via hook'),
    ]);
  }),
  story('CustomToggleTrigger', () => {
    const pinned = ref(false);
    const controller = useTooltip({onHide: () => { pinned.value = false; }});
    return () => padded([
      button('About billing', {
        variant: 'secondary',
        ref: controller.ref,
        'aria-describedby': controller.describedBy,
        'aria-expanded': pinned.value,
        'aria-controls': controller.describedBy,
        onClick() {
          if (pinned.value) {
            controller.hide();
            pinned.value = false;
          } else {
            controller.show();
            pinned.value = true;
          }
        },
      }, '?'),
      controller.renderTooltip('Billed monthly, on the first day'),
    ]);
  }),
  args('LongContent', {
    placement: 'above',
    content: 'This is a longer tooltip that contains more detailed information about the element.',
  }, 'Hover for more info'),
  args('TallContent', {placement: 'above', content: tallContent()}, 'Hover for details', undefined, true),
  story('TallContentMovingHost', () => {
    const inParagraph = ref(false);
    const controller = useTooltip({placement: 'above', isOpen: true});
    return () => h('div', {style: centered}, [
      h('div', {style: fixedButtonStyle}, [
        button("Move the tooltip's host", {onClick: () => { inParagraph.value = !inParagraph.value; }}),
      ]),
      button('Tall tooltip trigger', {ref: controller.ref, 'aria-describedby': controller.describedBy}),
      h(inParagraph.value ? 'p' : 'div', [controller.renderTooltip(tallContent())]),
    ]);
  }, fullscreen),
  story('TallContentReplacedTrigger', () => {
    const generation = ref(0);
    const controller = useTooltip({placement: 'above', isOpen: true});
    return () => h('div', {style: {minHeight: '100vh'}}, [
      h('div', {style: fixedButtonStyle}, [
        button('Replace the trigger', {onClick: () => { generation.value++; }}),
      ]),
      h('div', {style: {blockSize: '682px', display: 'flex', justifyContent: 'center', alignItems: 'flex-end'}}, [
        button(`Trigger ${generation.value + 1}`, {
          key: generation.value, ref: controller.ref, 'aria-describedby': controller.describedBy,
        }),
      ]),
      controller.renderTooltip(h('div', [
        h('div', 'A tooltip that stays open'),
        ...Array.from({length: 17}, (_, index) => h('div', {key: index}, `Line ${index + 1}`)),
      ])),
    ]);
  }, fullscreen),
  story('MultipleTooltips', () => () => padded([horizontal(() => [
    tooltip({content: 'Save your changes', placement: 'above'}, () => button('Save')),
    tooltip({content: 'Discard changes', placement: 'above'}, () => button('Cancel')),
    tooltip({content: 'Delete permanently', placement: 'above'}, () => button('Delete', {variant: 'destructive'})),
  ])])),
  story('TextNode', () => () => padded([h('p', [
    'This paragraph contains a ',
    tooltip({content: 'Tooltip on inline text!', placement: 'above'}, () => 'hover-able term'),
    ' that explains what something means.',
  ])])),
  story('TextNodeInline', () => () => padded([h('p', [
    'Learn more about our ',
    tooltip({content: 'Your data is encrypted and never shared', placement: 'above'}, () => 'privacy policy'),
    ' and ',
    tooltip({content: 'Standard 30-day agreement', placement: 'above'}, () => 'terms of service'),
    '.',
  ])])),
  story('TouchTriggers', () => () => padded([horizontal(() => [
    tooltip({content: 'Saves your changes', placement: 'above'}, () => button('Save')),
    tooltip({content: 'Tooltip on inline text!', placement: 'above'}, () => 'hover-able term'),
    tooltip({content: 'Rows are ranked by how many places import the icon', placement: 'above', touchTrigger: 'tap'},
      () => button('What is this?', {variant: 'secondary'}, '?')),
  ])])),
];

export default fixtures;
