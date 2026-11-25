// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Lab/LineClamp in Astryx Storybook v0.7.17 (MIT).
import {defineComponent, h, type VNodeChild} from 'vue';
import {LineClamp, type LineClampProps} from '@syntrofic/lab';
import type {Fixture} from './storyCatalog';

const longText = 'Astryx is an open source design system that grew inside Meta over the last eight years, where it became the most-used and largest design system in the company — powering thousands of apps and shaped by the engineers, designers, and product teams who depend on it every day.';
const choices = {as: ['div', 'span', 'p'], truncateTooltipPlacement: ['above', 'below', 'start', 'end']} as const;
function story(name: string, maxLines: number, content: string | (() => VNodeChild) = longText, tooltip = true): Fixture {
  const editableText = typeof content === 'string';
  return {
    name, props: {maxLines, as: 'div', hasTruncateTooltip: tooltip, truncateTooltipPlacement: 'above',
      ...(editableText ? {children: content} : {})},
    argOptions: choices, fullscreenArgs: ['maxLines', 'hasTruncateTooltip', ...(editableText ? ['children'] : [])],
    view: defineComponent({
      name: `LineClamp${name}`,
      props: {
        maxLines: {type: Number, required: true},
        as: {type: String, required: true},
        hasTruncateTooltip: Boolean,
        truncateTooltipPlacement: {type: String, required: true},
        children: String,
      },
      setup: props => () => h('div', {style: {maxWidth: '320px'}}, [
        h(LineClamp, {maxLines: props.maxLines, hasTruncateTooltip: props.hasTruncateTooltip,
          as: props.as as LineClampProps['as'],
          truncateTooltipPlacement: props.truncateTooltipPlacement as LineClampProps['truncateTooltipPlacement'],
        }, {default: () => typeof content === 'string' ? props.children ?? content : content()}),
      ]),
    }),
  };
}
const stories: readonly Fixture[] = [
  story('Default', 3),
  story('TwoLines', 2),
  story('SingleLine', 1),
  story('WithoutTooltip', 2, undefined, false),
  story('MixedContent', 2, () => ['This card description mixes ', h('strong', 'bold'), ', ', h('em', 'italic'),
    ', and plain text. LineClamp clamps all of it as one block and adds no typography of its own.']),
  story('ShortContentNotClamped', 3, 'This content is short enough that it never clamps.'),
  story('WithClippedLink', 2, () => [longText, ' ', h('a', {href: 'https://example.com', 'data-testid': 'trailing-link'}, 'Read the full story')]),
];
export default stories;
