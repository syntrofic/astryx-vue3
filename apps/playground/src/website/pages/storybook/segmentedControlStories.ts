// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, nextTick, ref, type VNode, type VNodeChild} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {Icon} from '@syntrofic/core/Icon';
import {VStack} from '@syntrofic/core/Layout';
import {SegmentedControl, SegmentedControlItem, type SegmentedControlItemProps, type SegmentedControlProps} from '@syntrofic/core/SegmentedControl';
import {Heading, Text} from '@syntrofic/core/Text';
import type {Fixture} from './storyCatalog';
import {waitForStoryElement} from './storyInteractions';
import {ListBulletIcon, Squares2X2Icon, TableCellsIcon} from './segmentedControlStoryIcons';

type Report = (value: string) => void;
type Control = Omit<SegmentedControlProps, 'value' | 'onChange'>;
const sizes = ['sm', 'md', 'lg'] as const;
const viewModes = [{value: 'grid', label: 'Grid'}, {value: 'list', label: 'List'}, {value: 'table', label: 'Table'}];
const viewIcons = [Squares2X2Icon, ListBulletIcon, TableCellsIcon];
const basicPeriods = [{value: 'day', label: 'Day'}, {value: 'week', label: 'Week'}, {value: 'month', label: 'Month'}];
const periods = [...basicPeriods, {value: 'year', label: 'Year to date'}];
const filters = [{value: 'all', label: 'All'}, {value: 'active', label: 'Active'}, {value: 'completed', label: 'Completed'}];
const workspace = [
  {value: 'overview', label: 'Overview', summary: '4 projects, 2 due this week.'},
  {value: 'activity', label: 'Activity', summary: '18 updates since Monday.'},
  {value: 'members', label: 'Members', summary: '12 members, 3 pending invites.'},
  {value: 'billing', label: 'Billing', summary: 'Next invoice on October 1.'},
];

function control(props: SegmentedControlProps, items: SegmentedControlItemProps[]) {
  return h(SegmentedControl, props, {
    default: () => items.map(item => h(SegmentedControlItem, {...item, key: item.value})),
  });
}

function select(initial: string, report: Report) {
  const value = ref(initial);
  function change(next: string) {
    value.value = next;
    report(next);
  }
  return {
    value, change,
    render: (props: Control, items: SegmentedControlItemProps[]) =>
      control({...props, value: value.value, onChange: change}, items),
  };
}

function story(
  name: string,
  setup: (report: Report, attrs: Record<string, unknown>) => () => VNode,
  options: Partial<Fixture> = {},
): Fixture {
  return {
    name, ...options,
    view: defineComponent({
      name,
      inheritAttrs: false,
      emits: ['action'],
      setup(_props, {attrs, emit}) { return setup(value => emit('action', 'Selection changed', value), attrs); },
    }),
  };
}

function simple(
  name: string,
  initial: string,
  props: Control,
  items: SegmentedControlItemProps[],
  options: Partial<Fixture> = {},
) {
  return story(name, (report, attrs) => {
    const state = select(initial, report);
    return () => state.render({...props, ...attrs}, items);
  }, options);
}

function stack(props: Record<string, unknown>, children: () => VNodeChild[]) {
  return h(VStack, props, {default: children});
}

function group(canvas: HTMLElement, label: string) {
  return Array.from(canvas.querySelectorAll<HTMLElement>('[role="radiogroup"]'))
    .find(control => control.getAttribute('aria-label') === label);
}

function radio(control: HTMLElement, value: string): HTMLElement {
  const item = control.querySelector<HTMLElement>(`[role="radio"][data-value="${value}"]`);
  if (!item) throw new Error(`Missing ${value} segment`);
  return item;
}

function arrow(item: HTMLElement, key: 'ArrowLeft' | 'ArrowRight') {
  const view = item.ownerDocument.defaultView;
  if (!view) throw new Error('Missing segmented control frame');
  item.dispatchEvent(new view.KeyboardEvent('keydown', {key, bubbles: true, cancelable: true}));
}

function onlySelected(control: HTMLElement, value: string) {
  const checked = Array.from(control.querySelectorAll('[role="radio"][aria-checked="true"]'));
  return checked.length === 1 && checked[0] === radio(control, value) ? checked[0] : undefined;
}

const playDefault: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const control = await waitForStoryElement(canvas, signal, () => group(canvas, 'View mode'));
  const labels = Array.from(control.querySelectorAll('[role="radio"]'), item => item.textContent?.trim());
  if (labels.join('|') !== 'Grid|List|Table') throw new Error('Expected the three view mode radios');
  radio(control, 'list').click();
  await waitForStoryElement(canvas, signal, () => onlySelected(control, 'list'));
  radio(control, 'table').click();
  await waitForStoryElement(canvas, signal, () => onlySelected(control, 'table'));
};

const playSelectionMotion: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const period = await waitForStoryElement(canvas, signal, () => group(canvas, 'Period'));
  const fill = await waitForStoryElement(canvas, signal, () => group(canvas, 'Period, filling the row'));
  const day = radio(period, 'day');
  day.focus();
  arrow(day, 'ArrowRight');
  await waitForStoryElement(canvas, signal, () => onlySelected(period, 'week') && onlySelected(fill, 'week'));
  const next = await waitForStoryElement(canvas, signal, () =>
    Array.from(canvas.querySelectorAll('button')).find(button =>
      (button.getAttribute('aria-label') ?? button.textContent?.trim()) === 'Next period',
    ),
  );
  next.click();
  await waitForStoryElement(canvas, signal, () => onlySelected(period, 'month') && onlySelected(fill, 'month'));
};

const playDisabled: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const control = await waitForStoryElement(canvas, signal, () => group(canvas, 'Filter'));
  const all = radio(control, 'all');
  const tabStops = Array.from(control.querySelectorAll<HTMLElement>('[role="radio"]'))
    .filter(item => item.tabIndex === 0);
  if (control.getAttribute('aria-disabled') !== 'true' || tabStops.length !== 1 || tabStops[0] !== all) {
    throw new Error('Expected a disabled group with one selected tab stop');
  }
  all.focus();
  arrow(all, 'ArrowLeft');
  radio(control, 'active').click();
  await waitForStoryElement(canvas, signal, () => onlySelected(control, 'all'));
  if (canvas.ownerDocument.activeElement !== all) throw new Error('A disabled group moved keyboard focus');
};

const playDisabledItem: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const control = await waitForStoryElement(canvas, signal, () => group(canvas, 'Data granularity'));
  const hourly = radio(control, 'hourly');
  const daily = radio(control, 'daily');
  const weekly = radio(control, 'weekly');
  if (weekly.getAttribute('aria-disabled') !== 'true') throw new Error('Expected Weekly to be disabled');
  hourly.focus();
  arrow(hourly, 'ArrowRight');
  await waitForStoryElement(canvas, signal, () =>
    canvas.ownerDocument.activeElement === daily ? onlySelected(control, 'daily') : undefined,
  );
  weekly.click();
  await nextTick();
  if (signal.aborted) return;
  if (!onlySelected(control, 'daily')) throw new Error('Clicking the disabled segment changed the selection');
  arrow(daily, 'ArrowRight');
  await waitForStoryElement(canvas, signal, () =>
    canvas.ownerDocument.activeElement === hourly ? onlySelected(control, 'hourly') : undefined,
  );
};

const caption = {marginBottom: '8px', fontSize: '12px', color: 'var(--color-text-secondary)'};
const fixtures: readonly Fixture[] = [
  simple('Default', 'grid', {label: 'View mode'}, viewModes, {
    props: {size: 'md', isDisabled: false}, argOptions: {size: sizes},
    fullscreenArgs: ['isDisabled'], play: playDefault,
  }),
  story('InVerticalStack', report => {
    const state = select('viewer', report);
    const access = [{value: 'viewer', label: 'Viewer'}, {value: 'operator', label: 'Operator'}, {value: 'owner', label: 'Owner'}];
    return () => stack({width: '100%'}, () => [
      state.render({label: 'Access level', layout: 'hug'}, access),
    ]);
  }, {title: 'Inside a vertical stack'}),
  story('InNarrowCard', report => {
    const widths = [320, 390, 480].map(width => ({width, state: select('overview', report)}));
    return () => h('div', {style: {display: 'flex', gap: '24px', flexWrap: 'wrap', alignItems: 'flex-start'}}, [
      ...widths.map(({width, state}) => h('div', {key: width, style: {width: `${width}px`}}, [
        h('p', {style: caption}, `${width}px`),
        h(Card, {maxWidth: 480}, {
          default: () => stack({gap: 3}, () => [
            h(Heading, {level: 3}, {default: () => 'Team workspace'}),
            state.render({label: 'Workspace view'}, workspace.map(({value, label}) => ({value, label}))),
            h(Text, {color: 'secondary'}, {default: () => workspace.find(item => item.value === state.value.value)?.summary}),
          ]),
        }),
      ])),
    ]);
  }, {title: 'In a narrow card'}),
  story('WithIcons', (report, attrs) => {
    const state = select('grid', report);
    return () => state.render({label: 'View mode', ...attrs}, viewModes.map((item, index) => ({
      ...item, icon: h(Icon, {icon: viewIcons[index]!, color: 'inherit'}),
    })));
  }, {props: {size: 'md'}, argOptions: {size: sizes}}),
  story('IconOnly', (report, attrs) => {
    const state = select('grid', report);
    return () => state.render({label: 'View mode', ...attrs}, viewModes.slice(0, 2).map((item, index) => ({
      ...item, isLabelHidden: true, icon: h(Icon, {icon: viewIcons[index]!, color: 'inherit'}),
    })));
  }, {props: {size: 'sm'}, argOptions: {size: sizes}}),
  story('SizeVariants', report => {
    const state = select('day', report);
    return () => h('div', {style: {display: 'flex', flexDirection: 'column', gap: '24px'}}, sizes.map((size, index) =>
      h('div', {key: size}, [
        h('div', {style: caption}, ['Small', 'Medium (default)', 'Large'][index]),
        state.render({label: 'Time period', size}, basicPeriods),
      ]),
    ));
  }),
  simple('Disabled', 'all', {label: 'Filter', isDisabled: true}, filters, {play: playDisabled}),
  story('BelowAButton', report => {
    const state = select('month', report);
    const refreshes = ref(0);
    return () => h('div', {style: {display: 'flex', flexDirection: 'column', alignItems: 'start', gap: '8px'}}, [
      h(Button, {label: 'Refresh', onClick: () => { refreshes.value++; }}),
      state.render({label: 'Range', size: 'lg'}, basicPeriods),
      h(Text, {type: 'supporting'}, {default: () => `Refreshed ${refreshes.value} times`}),
    ]);
  }, {title: 'Below a button'}),
  simple('DisabledItem', 'hourly', {label: 'Data granularity'}, [
    {value: 'hourly', label: 'Hourly'}, {value: 'daily', label: 'Daily'},
    {value: 'weekly', label: 'Weekly', isDisabled: true},
  ], {play: playDisabledItem}),
  simple('DisabledWithMessage', 'all', {label: 'Filter', isDisabled: true, disabledMessage: 'Choose a project to filter tasks'}, filters),
  simple('PressedState', 'grid', {label: 'View mode'}, [
    {value: 'grid', label: 'Grid — selected'}, {value: 'list', label: 'List — press and hold'},
    {value: 'board', label: 'Board'}, {value: 'unavailable', label: 'Unavailable — no pressed state', isDisabled: true},
  ], {title: 'Pressed state'}),
  story('SelectionMotion', report => {
    const state = select('day', report);
    function next() {
      const index = periods.findIndex(period => period.value === state.value.value);
      state.change(periods[(index + 1) % periods.length]!.value);
    }
    return () => stack({gap: 4, width: '100%'}, () => [
      state.render({label: 'Period'}, periods),
      state.render({label: 'Period, filling the row', layout: 'fill'}, periods),
      h(Button, {label: 'Next period', onClick: next}),
    ]);
  }, {title: 'Selection motion', play: playSelectionMotion}),
];

export default fixtures;
