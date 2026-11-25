// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineAsyncComponent, defineComponent, h} from 'vue';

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
    const ActionList = loadedActions?.default ?? LazyActionList;
    return () => h(ActionList, attrs, slots);
  },
});
