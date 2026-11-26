// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineAsyncComponent, defineComponent, h, type Component} from 'vue';

type ActionListModule = typeof import('./MenuBottomSheetActionList.vue');
let loadedActions: ActionListModule | undefined;
let pendingActions: Promise<ActionListModule> | undefined;

function loadActions(): Promise<ActionListModule> {
  pendingActions ??= import('./MenuBottomSheetActionList.vue').then(module => {
    loadedActions = module;
    return module;
  }, error => {
    pendingActions = undefined;
    throw error;
  });
  return pendingActions;
}

export function preloadMenuBottomSheetActionList(): void {
  void loadActions().catch(() => undefined);
}

const loadSheet = () => import('./MenuBottomSheet.vue');

export const MenuBottomSheet = defineAsyncComponent({
  async loader() {
    const [sheet] = await Promise.all([loadSheet(), loadActions().catch(() => undefined)]);
    return sheet;
  },
  suspensible: false,
});

export const MenuBottomSheetWithoutActionList = defineAsyncComponent({
  loader: loadSheet,
  suspensible: false,
});

const LazyActionList = defineAsyncComponent({loader: loadActions, suspensible: false});
export const MenuBottomSheetActionList = defineComponent({
  inheritAttrs: false,
  setup(_, {attrs, slots}) {
    // Keep the selected component for this mount so resolving a preload
    // cannot replace the action list and drop its focus.
    // 已经预加载时是具体 SFC、否则是异步包装，两者 props 类型不同；
    // attrs 原样透传（与官方 spread 一致），按通用 Component 渲染。
    const ActionList: Component = loadedActions?.default ?? LazyActionList;
    return () => h(ActionList, attrs, slots);
  },
});
