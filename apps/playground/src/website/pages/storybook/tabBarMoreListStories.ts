// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, ref} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {LayerProvider} from '@syntrofic/core/Layer';
import {TabBar, TabBarMoreList} from '@syntrofic/lab';
import {heading, screen, sections, tabItems} from './tabBarStorySupport';
import type {Fixture} from './storyCatalog';

const six = [...sections.slice(0, 4), ...sections.slice(5)];

function fixture(name: string, disabled: string[] = []): Fixture {
  return {name, layout: 'fullscreen', view: defineComponent({
    name: `TabBarMoreListStory${name}`,
    setup() {
      const value = ref('home');
      const count = ref(0);
      const change = (next: string) => { value.value = next; };
      const items = () => tabItems(six, {disabled, badges: {help: 2}});
      return () => h(LayerProvider, {inset: {blockEnd: 83}}, {default: () => {
        const overflow = six.slice(4).find(section => section.value === value.value);
        const padding = {style: {padding: '16px 16px 104px'}};
        const main = value.value === 'more' ? h('div', padding, [
          heading('More'), h(TabBarMoreList, {value: value.value, onChange: change}, {default: items}),
        ]) : overflow ? h('div', padding, [
          h(Button, {label: 'More', variant: 'ghost', onClick: () => change('more')}), heading(overflow.label),
        ]) : screen(six.find(section => section.value === value.value)?.label ?? '', count.value);
        return [main, h(TabBar, {value: value.value, onChange: change, onReselect: next => {
          if (next === 'more') change(next);
          else count.value += 1;
        }, label: 'Sections', 'data-testid': 'tab-bar'}, {default: items})];
      }});
    },
  })};
}
const stories: readonly Fixture[] = [fixture('MoreTab'), fixture('MoreDisabledRow', ['help'])];
export default stories;
