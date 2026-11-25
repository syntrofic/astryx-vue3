// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, nextTick, ref} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {SideNav} from '@syntrofic/core/SideNav';
import {dashboard, navStory, projects, sideItem, sideSection} from './sideNavStorySupport';
import type {Fixture} from './storyCatalog';

const InlineRefCollapseDemo = defineComponent({
  setup() {
    const collapsed = ref(false);
    const renderCount = ref(0);

    async function toggle() {
      // Commit a render with a new template-ref callback before the collapse commit.
      renderCount.value++;
      await nextTick();
      collapsed.value = !collapsed.value;
    }

    return () => {
      const revision = renderCount.value;
      return h('div', {style: {display: 'flex', gap: '16px', height: '480px'}}, [
        h(SideNav, {
          ref: instance => { void instance; void revision; },
          collapsible: {
            isCollapsed: collapsed.value,
            onCollapsedChange: value => { collapsed.value = value; },
          },
        }, {default: () => sideSection('Main', [
          sideItem({...dashboard, selectedIcon: undefined}), sideItem({...projects, selectedIcon: undefined}),
        ])}),
        h(Button, {
          label: collapsed.value ? 'Expand after a render' : 'Collapse after a render',
          onClick: toggle,
        }),
      ]);
    };
  },
});

const stories: readonly Fixture[] = [
  navStory('InlineRefCollapse', 'Inline ref collapse', () => h(InlineRefCollapseDemo)),
];

export default stories;
