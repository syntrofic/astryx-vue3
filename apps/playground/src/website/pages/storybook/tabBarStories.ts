// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, onBeforeUnmount, onMounted, ref, type VNodeChild} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {LayerProvider} from '@syntrofic/core/Layer';
import {ScrollableArea} from '@syntrofic/core/ScrollableArea';
import {TabBar} from '@syntrofic/lab';
import {rows, screen, sections, tabItems, type Section} from './tabBarStorySupport';
import type {Fixture} from './storyCatalog';

const main = sections.slice(0, 4);
type Options = {items?: readonly Section[]; initial?: string; keeps?: string[]; disabled?: string[]; event?: 'remove' | 'drop'; rtl?: boolean};
type StoryWindow = Window & {__tabBarChanges?: string[]};

function normal(options: Options = {}) {
  return () => {
    const items = ref(options.items ?? main);
    const value = ref(options.initial ?? 'home');
    const count = ref(0);
    const shown = ref(true);
    const anchor = ref<HTMLElement>();
    const log = (choice: string) => {
      const view = anchor.value?.ownerDocument.defaultView as StoryWindow | undefined;
      if (view) view.__tabBarChanges = [...(view.__tabBarChanges ?? []), choice];
    };
    const remove = () => { log('(removed)'); shown.value = false; };
    const drop = () => { items.value = items.value.slice(0, -1); };
    const listener = options.event === 'remove' ? remove : drop;
    const event = options.event === 'remove' ? 'touchend' : 'tabbar:drop-last';
    let view: Window | null | undefined;
    onMounted(() => {
      view = anchor.value?.ownerDocument.defaultView;
      if (options.event) view?.addEventListener(event, listener);
    });
    onBeforeUnmount(() => view?.removeEventListener(event, listener));
    return () => h('div', {ref: anchor, dir: options.rtl ? 'rtl' : undefined}, shown.value ? [
      screen(items.value.find(section => section.value === value.value)?.label ?? '', count.value),
      h(TabBar, {value: value.value, label: 'Sections', 'data-testid': 'tab-bar',
        onChange: next => {
          if (options.event) log(next);
          if (!options.keeps?.includes(next)) value.value = next;
        }, onReselect: () => { count.value += 1; }},
      {default: () => tabItems(items.value, {badges: {library: 3}, disabled: options.disabled})}),
    ] : h('p', {style: {padding: '16px'}}, 'Removed'));
  };
}

function chips() {
  return h('div', {style: {flexShrink: 0}}, [
    h(ScrollableArea, {axis: 'inline', label: 'Filters'}, {default: () => h('div', {
      style: {display: 'flex', gap: '8px', padding: '8px 16px', width: 'max-content'},
    }, Array.from({length: 12}, (_, index) => h('span', {
      key: index, style: {flexShrink: 0, padding: '4px 12px', borderRadius: '16px', background: 'rgba(127, 127, 127, 0.15)'},
    }, `Filter ${index + 1}`)))}),
  ]);
}

function panels() {
  const value = ref('home');
  const count = ref(0);
  return () => h('div', {style: {position: 'fixed', inset: 0, display: 'flex', flexDirection: 'column'}}, [
    h(ScrollableArea, {label: 'Pinned', height: 120, 'data-testid': 'other-scroller'},
      {default: () => rows('Pinned', 20, '12px 16px')}),
    h('p', {'data-testid': 'reselects', style: {margin: 0, padding: '8px 16px'}}, `Reselected ${count.value} times`),
    h('div', {style: {position: 'relative', flex: 1}}, main.map(section => h('div', {
      key: section.value, id: `panel-${section.value}`, role: 'tabpanel', 'aria-label': section.label,
      style: {position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
        visibility: section.value === value.value ? 'visible' : 'hidden'},
    }, [
      chips(),
      h('div', {style: {flex: 1, minHeight: 0, display: 'flex'}}, [
        h(ScrollableArea, {label: section.label, width: '100%', height: '100%', 'data-testid': `scroller-${section.value}`},
          {default: () => [...rows(section.label, 60, '12px 16px'), h('div', {style: {height: '104px'}})]}),
      ]),
    ]))),
    h(TabBar, {value: value.value, label: 'Sections', onChange: next => { value.value = next; },
      onReselect: () => { count.value += 1; }}, {default: () => tabItems(main, {panels: true})}),
  ]);
}

function badges() {
  const count = ref(0);
  const value = ref('home');
  return () => {
    const badge = count.value === 0 ? '' : count.value > 99 ? '99+' : count.value;
    return [
      h('div', {style: {padding: '16px', display: 'flex', gap: '8px'}}, [
        h(Button, {label: 'Add one', onClick: () => { count.value += 1; }}),
        h(Button, {label: 'Add ten', onClick: () => { count.value += 10; }}),
        h(Button, {label: 'Clear', variant: 'secondary', onClick: () => { count.value = 0; }}),
      ]),
      h(TabBar, {value: value.value, label: 'Sections', 'data-testid': 'tab-bar', onChange: next => { value.value = next; }},
        {default: () => tabItems([sections[0], sections[4], sections[2], sections[3]], {
          badges: {inbox: badge, browse: '!'}, badgeLabels: badge === '' ? {} : {inbox: `${badge} unread`},
        })}),
    ];
  };
}

const fixture = (name: string, setup: () => () => VNodeChild, title?: string): Fixture => ({
  name, title, layout: 'fullscreen',
  view: defineComponent({name: `TabBarStory${name}`, setup() {
    const render = setup();
    return () => h(LayerProvider, {inset: {blockEnd: 83}}, {default: render});
  }}),
});
const stories: readonly Fixture[] = [
  fixture('Default', normal()),
  fixture('ScrollToTop', panels, 'Panel scroll areas'),
  fixture('KeepsSelection', normal({keeps: ['profile']})),
  fixture('NoSelection', normal({initial: 'none'})),
  fixture('RemovedOnLift', normal({event: 'remove'})),
  fixture('DropsLastTab', normal({event: 'drop'})),
  fixture('Badges', badges),
  fixture('FiveTabs', normal({items: [...main.slice(0, 2), sections[4], ...main.slice(2)]})),
  fixture('DisabledTab', normal({disabled: ['browse']})),
  fixture('DisabledTabNoSelection', normal({initial: 'none', disabled: ['browse']})),
  fixture('ThreeTabs', normal({items: main.slice(0, 3)})),
  fixture('RightToLeft', normal({initial: 'library', rtl: true})),
];
export default stories;
