import {defineComponent, h, onMounted, provide, toRef, toValue, watchEffect, type MaybeRefOrGetter, type PropType, type VNodeChild} from 'vue';
import type {Reorderable} from '../../reorderable';
import type {ReorderKey} from '../../reorderable/createReorderable';
import type {ItemAlign} from './ListItem.types';
import ListReorderHint from './ListReorderHint.vue';
import {ListContext} from './ListContext';
import {type ListReorder, useListReorder} from './useListReorder';
import './listReorder.css';

export type ListReorderContextValue = ListReorder;
export interface ListReorderHandleProps {
  readonly label: VNodeChild;
  readonly itemKey: ReorderKey;
  readonly rowLabel?: string;
  readonly rowLabelledBy?: string;
  readonly isDisabled?: boolean;
  readonly rowAlign?: ItemAlign;
}

export function useListReorderScope(
  reorderable: MaybeRefOrGetter<Reorderable | undefined>,
  getList: () => HTMLElement | null,
  hintId: string,
): ListReorderContextValue {
  const scope = useListReorder(toRef(getList), () => toValue(reorderable), hintId);
  onMounted(() => {
    watchEffect(onCleanup => {
      const list = getList();
      if (!list) return;
      list.addEventListener('focusout', scope.onFocusOut);
      onCleanup(() => list.removeEventListener('focusout', scope.onFocusOut));
    });
  });
  return scope;
}

const ReorderProvider = defineComponent({
  name: 'ListReorderProvider',
  props: {reorder: {type: Object as PropType<ListReorderContextValue>, required: true}},
  setup(props, {slots}) {
    provide(ListContext, {
      density: 'balanced',
      hasDividers: false,
      edge: 'padded',
      listStyle: 'none',
      get reorder() { return props.reorder; },
    });
    return () => [slots.default?.(), h(ListReorderHint, {reorder: props.reorder})];
  },
});

export const ListReorderScope = defineComponent({
  name: 'ListReorderScope',
  props: {reorder: Object as PropType<ListReorderContextValue | null>},
  setup(props, {slots}) {
    // 官方 `useListReorderScope` 在没有会话时返回 null、`ListReorderScope` 只渲染
    // children；Vue 的会话对象始终存在，`enabled`（无 reorderable/options 时为 false）
    // 是等价的「无会话」判据。
    return () => props.reorder != null && props.reorder.enabled.value
      ? h(ReorderProvider, {reorder: props.reorder}, slots)
      : slots.default?.();
  },
});
