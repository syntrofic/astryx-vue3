// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, ref} from 'vue';
import {ResizeHandle, useResizable, type UseResizableSingleConfig} from '@syntrofic/core/Resizable';
import type {Fixture} from './storyCatalog';

const PANE_ID = 'a11y-splitter-pane';
interface Scenario {
  direction?: 'horizontal' | 'vertical';
  isReversed?: boolean;
  rtl?: boolean;
  unbounded?: boolean;
  inContainer?: boolean;
  withoutControls?: boolean;
  disabled?: boolean;
  initial?: number;
  min?: number;
  collapsedSize?: number;
  collapsible?: boolean;
  startsCollapsed?: boolean;
  snaps?: number[];
}
function splitter(name: string, scenario: Scenario = {}): Fixture {
  return {name, layout: 'padded', view: defineComponent({
    name: `WindowSplitterAccessibility${name}`,
    setup() {
      const container = ref<HTMLDivElement | null>(null);
      const direction = scenario.direction ?? 'horizontal';
      const horizontal = direction === 'horizontal';
      const config: UseResizableSingleConfig = {
        direction, containerRef: scenario.inContainer ? container : undefined,
        defaultSize: scenario.initial ?? 200, minSize: scenario.min ?? 100,
        maxSize: scenario.unbounded ? undefined : 400, snaps: scenario.snaps,
        collapsible: scenario.collapsible, collapsedSize: scenario.collapsedSize,
        defaultIsCollapsed: scenario.startsCollapsed,
      };
      const region = useResizable(config);
      return () => {
        const pane = h('div', {id: PANE_ID, style: {
          [horizontal ? 'width' : 'height']: `${region.size}px`,
          background: 'var(--astryx-bg-surface, #f2f2f2)', padding: '12px',
        }}, 'Details');
        const handle = h(ResizeHandle, {
          resizable: region.props, label: horizontal ? 'Resize details pane' : 'Resize log pane',
          direction, isReversed: scenario.isReversed, isDisabled: scenario.disabled,
          'aria-controls': scenario.withoutControls ? undefined : PANE_ID,
        });
        return h('div', {dir: scenario.rtl ? 'rtl' : 'ltr', style: {padding: '16px'}}, [
          h('div', {ref: container, style: {
            display: 'flex', flexDirection: horizontal ? 'row' : 'column', width: '600px', height: '320px',
          }}, [
            ...(scenario.isReversed ? [handle, pane] : [pane, handle]),
            h('div', {style: {flex: 1, padding: '12px'}}, 'Main content'),
          ]),
        ]);
      };
    },
  })};
}
const stories: readonly Fixture[] = [
  splitter('BareHorizontal'),
  splitter('BareVertical', {direction: 'vertical'}),
  splitter('BareReversed', {isReversed: true}),
  splitter('BareRtl', {rtl: true}),
  splitter('BareCollapsible', {collapsible: true}),
  splitter('BareSmallMin', {collapsible: true, min: 20, collapsedSize: 50}),
  splitter('BareStartCollapsed', {collapsible: true, startsCollapsed: true, initial: 100}),
  splitter('BareUnbounded', {unbounded: true}),
  splitter('BareUnboundedInContainer', {unbounded: true, inContainer: true}),
  splitter('BareSnapped', {snaps: [100, 200, 300, 400]}),
  splitter('BareDocumentedUsage', {withoutControls: true}),
  splitter('BareDisabled', {disabled: true}),
];
export default stories;
