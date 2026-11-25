// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h} from 'vue';
import ScrollableAreaStoryDemo from './scrollableAreaStoryDemo.vue';
import {conditionalKeyboardPlay, fittingStickyPlay, rtlProbePlay} from './scrollableAreaStoryPlay';
import type {Fixture} from './storyCatalog';

const controls = {
  axis: ['inline', 'block', 'both'], role: ['group', 'region'], overscroll: ['allow', 'contain'],
  stickyContainment: ['whenScrollable', 'always'],
} as const;
const playgroundProps = {
  axis: 'block', label: 'Scrollable example', role: 'group', overscroll: 'allow', stickyContainment: 'whenScrollable',
};

function story(name: string, play?: Fixture['play']): Fixture {
  const view = defineComponent({
    inheritAttrs: false,
    setup(_props, {attrs}) {
      return () => h(ScrollableAreaStoryDemo, {...attrs, scene: name});
    },
  });
  return {name, view, play};
}

const stories: readonly Fixture[] = [
  {
    ...story('Playground'),
    props: playgroundProps,
    argOptions: controls,
    fullscreenArgs: ['label'],
  },
  story('ConditionalKeyboardAccess', conditionalKeyboardPlay),
  story('Overscroll'),
  story('StickyLogicalEdges'),
  story('FittingStickyPassthrough', fittingStickyPlay),
  story('LogicalDirections'),
  story('RTLBehaviorProbe', rtlProbePlay),
  story('TransformedClippedAncestor'),
  story('NarrowContainer'),
  story('ContainerIntegration'),
  story('NativeScrollbarPresentation'),
];

export default stories;
