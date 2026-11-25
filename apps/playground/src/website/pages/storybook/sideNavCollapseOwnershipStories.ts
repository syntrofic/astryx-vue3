// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, type PropType} from 'vue';
import type {SideNavProps} from '@syntrofic/core/SideNav';
import {dashboard, projects, sideHeading, sideItem, sideNav, sideSection} from './sideNavStorySupport';
import type {Fixture} from './storyCatalog';

const resizeDefaults = {autoSaveId: 'sidenav-collapse-ownership-story', defaultWidth: 260};
function resizeOptions(value: unknown): SideNavProps['resizable'] {
  if (typeof value !== 'string') return resizeDefaults;
  try {
    const config: unknown = JSON.parse(value);
    if (typeof config === 'boolean') return config;
    if (config && typeof config === 'object' && 'defaultWidth' in config &&
        typeof config.defaultWidth === 'number' && Number.isFinite(config.defaultWidth) && config.defaultWidth > 0) {
      const autoSaveId = 'autoSaveId' in config && typeof config.autoSaveId === 'string' ? config.autoSaveId : undefined;
      return {defaultWidth: config.defaultWidth, autoSaveId};
    }
  } catch {
    return resizeDefaults;
  }
  return resizeDefaults;
}
const CollapseOwnership = defineComponent({
  props: {
    collapsible: {type: [Boolean, Object] as PropType<SideNavProps['collapsible']>, default: true},
    resizable: {
      type: [Boolean, Object] as PropType<SideNavProps['resizable']>,
      default: () => resizeDefaults,
    },
  },
  setup(props) {
    return () => h('div', {key: JSON.stringify(props.resizable), style: {height: '480px'}}, [
      sideNav([sideSection('Main', [
        sideItem(dashboard), sideItem({...projects, selectedIcon: undefined}),
      ])], sideHeading(), {collapsible: props.collapsible, resizable: props.resizable}),
    ]);
  },
});

const stories: readonly Fixture[] = [{
  name: 'CollapseOwnership',
  title: 'Collapse ownership',
  layout: 'centered',
  props: {collapsible: true, resizable: JSON.stringify(resizeDefaults)},
  fullscreenArgs: ['collapsible', 'resizable'],
  argMappings: {resizable: resizeOptions},
  view: CollapseOwnership,
}];

export default stories;
