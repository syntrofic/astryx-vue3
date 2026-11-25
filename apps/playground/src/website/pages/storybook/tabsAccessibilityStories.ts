// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, ref} from 'vue';
import {Tab, TabList} from '@syntrofic/core';
import type {Fixture} from './storyCatalog';

const tabs = [
  {value: 'overview', label: 'Overview', content: 'Everything at a glance.'},
  {value: 'activity', label: 'Activity', content: 'What happened recently.'},
  {value: 'members', label: 'Members', content: 'Who has access.'},
] as const;

function story(name: string, binding: string, id: string, options: {
  dir?: 'rtl'; disabledActivity?: boolean; hiddenLabel?: boolean;
} = {}): Fixture {
  return {name, title: `${binding} — ${id}`, view: defineComponent({
    name,
    setup() {
      const selected = ref('overview');
      return () => h('div', {dir: options.dir ?? 'ltr'}, [
        h('button', {type: 'button'}, 'Before tabs'),
        h(TabList, {
          value: selected.value, onChange: (value: string) => { selected.value = value; },
          role: 'tablist', 'aria-label': 'Project views',
        }, {default: () => tabs.map(({value, label}) => {
          const hide = value === 'overview' && options.hiddenLabel;
          return h(Tab, {
            key: value, value, label, id: `tabs-a11y-tab-${value}`,
            panelId: `tabs-a11y-panel-${value}`, isLabelHidden: hide,
            'aria-disabled': (value === 'activity' && options.disabledActivity) || undefined,
          }, hide ? {icon: () => h('span', {'aria-hidden': 'true'}, '▣')} : undefined);
        })}),
        ...tabs.map(({value, content}) => h('div', {
          key: value, id: `tabs-a11y-panel-${value}`, role: 'tabpanel',
          'aria-labelledby': `tabs-a11y-tab-${value}`, tabindex: 0, hidden: value !== selected.value,
        }, content)),
        h('button', {type: 'button'}, 'After tabs'),
      ]);
    },
  })};
}

export default [
  story('TabListSelectedLtr', 'TabList', 'tab-list-selected-ltr'),
  story('TabListSelectedRtl', 'TabList', 'tab-list-selected-rtl', {dir: 'rtl'}),
  story('TabListDisabledSkip', 'TabList', 'tab-list-disabled-skip', {disabledActivity: true}),
  story('TabSelectedVisibleLabel', 'Tab', 'tab-selected-visible-label'),
  story('TabUnselectedVisibleLabel', 'Tab', 'tab-unselected-visible-label'),
  story('TabDisabledUnselected', 'Tab', 'tab-disabled-unselected', {disabledActivity: true}),
  story('TabSelectedHiddenLabel', 'Tab', 'tab-selected-hidden-label', {hiddenLabel: true}),
  story('TabpanelActive', 'TabsComposition', 'tabpanel-active'),
  story('TabpanelInactive', 'TabsComposition', 'tabpanel-inactive'),
] satisfies readonly Fixture[];
