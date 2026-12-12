import {
  computed, defineComponent, h, inject, isVNode, onMounted, provide, shallowRef, toRef, toValue, watchEffect,
  type Component, type ComputedRef, type MaybeRefOrGetter, type PropType, type VNodeChild,
} from 'vue';
import type {Reorderable} from '../../reorderable';
import {optionsForReorderable, type ReorderableOptions, type ReorderKey} from '../../reorderable/createReorderable';
import {isHTMLElement} from '../../composables/nodeType';
import type {ItemAlign} from './ListItem.types';
import ListReorderHandle from './ListReorderHandle.vue';
import ListReorderHint from './ListReorderHint.vue';
import {ListContext} from './ListContext';
import {
  reorderListLayout, reorderRowLayout,
  type ReorderListFacts, type ReorderRowFacts, type ReorderRowLayout,
} from './reorderLayout';
import {type ListReorder, useListReorder} from './useListReorder';
import './listReorder.css';

export interface ListReorderHandleProps {
  readonly label: VNodeChild;
  readonly itemKey: ReorderKey;
  readonly rowLabel?: string;
  readonly rowLabelledBy?: string;
  readonly isDisabled?: boolean;
  readonly rowAlign?: ItemAlign;
  readonly placement?: 'start' | 'end';
  readonly isAlwaysVisible?: boolean;
  readonly isInRow?: boolean;
  readonly isInEndSlot?: boolean;
}

interface ListReorderRowNameProps {
  readonly row: MaybeRefOrGetter<HTMLElement | null>;
  readonly label: VNodeChild;
}

interface ListReorderSession {
  commit(): void;
  ownsCommit(): boolean;
  readonly Host: Component<{reorder: ListReorderContextValue}>;
  readonly Handle: Component<ListReorderHandleProps>;
  readonly RowName: Component<ListReorderRowNameProps>;
  readonly rowStyle: {'data-astryx-reorder-scope-row': ''};
  readonly listStyle: {class: 'astryx-list__reorder-scope'};
  rowLayout(row: ReorderRowFacts): ReorderRowLayout;
  listLayout(list: ReorderListFacts): {class: string};
}

export interface ListReorderContextValue {
  readonly session: ListReorderSession;
  readonly options: ReorderableOptions;
  readonly controller: ListReorder;
}

type ListReorderScopeResult = ComputedRef<ListReorderContextValue | null> & ListReorder;

function labelText(node: unknown): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(labelText).join(' ').trim();
  return isVNode(node) ? labelText(node.children) : '';
}

export function useListReorderScope(
  reorderable: MaybeRefOrGetter<Reorderable | undefined>,
  getList: () => HTMLElement | null,
  hintId: string,
): ListReorderScopeResult {
  const scope = useListReorder(toRef(getList), () => toValue(reorderable), hintId, true);
  onMounted(() => {
    watchEffect(onCleanup => {
      const list = getList();
      if (!list) return;
      list.addEventListener('focusout', scope.onFocusOut);
      onCleanup(() => list.removeEventListener('focusout', scope.onFocusOut));
    });
  });
  const Handle = defineComponent({
    name: 'ListReorderScopeHandle',
    props: {
      label: {type: null as unknown as PropType<VNodeChild>, required: true},
      itemKey: {type: [String, Number], required: true},
      rowLabel: String,
      rowLabelledBy: String,
      isDisabled: Boolean,
      rowAlign: String as PropType<ItemAlign>,
      placement: String as PropType<'start' | 'end'>,
      isAlwaysVisible: {type: Boolean, default: true},
      isInRow: Boolean,
      isInEndSlot: Boolean,
    },
    setup(props) {
      if (inject(ListContext, null)?.reorder !== scope) return () => null;
      const handle = shallowRef<InstanceType<typeof ListReorderHandle> | null>(null);
      const row = shallowRef<HTMLElement | null>(null);
      const label = computed(() => {
        const doc = row.value?.ownerDocument;
        const names = props.rowLabelledBy?.trim().split(/\s+/u).map(id => doc?.getElementById(id)?.textContent?.trim()).filter(Boolean).join(' ');
        return props.rowLabel?.trim() || names || labelText(props.label) || row.value?.textContent?.trim() || '';
      });
      watchEffect(onCleanup => {
        const list = getList();
        const element = handle.value?.$el;
        let parent = isHTMLElement(element) ? element.parentElement : null;
        while (parent && parent !== list && parent.parentElement !== list) parent = parent.parentElement;
        row.value = list && parent !== list ? parent : null;
        const target = row.value;
        if (!target) return;
        const needsMarker = !target.hasAttribute('data-astryx-reorder-scope-row');
        if (needsMarker) target.setAttribute('data-astryx-reorder-scope-row', '');
        const unregister = scope.register({
          element: target, key: props.itemKey, label: () => label.value,
          disabled: () => props.isDisabled || !scope.canReorder(props.itemKey),
        });
        onCleanup(() => {
          unregister();
          if (needsMarker) target.removeAttribute('data-astryx-reorder-scope-row');
        });
      }, {flush: 'post'});
      return () => h(ListReorderHandle, {
        ref: handle, reorder: scope, row: row.value, itemKey: props.itemKey, label: label.value,
        isDisabled: props.isDisabled || !scope.canReorder(props.itemKey),
        rowAlign: props.isInEndSlot ? undefined : props.rowAlign,
        isInEndSlot: props.isInEndSlot,
        atStart: props.placement === 'start', adaptive: !props.isAlwaysVisible,
        hangs: !props.isAlwaysVisible && !props.isInRow,
      });
    },
  });
  const RowName = defineComponent({
    name: 'ListReorderScopeRowName',
    props: {
      row: {type: [Object, Function] as PropType<ListReorderRowNameProps['row']>, required: true},
      label: {type: null as unknown as PropType<VNodeChild>, required: true},
    },
    setup(props) {
      if (inject(ListContext, null)?.reorder !== scope) return () => null;
      watchEffect(onCleanup => {
        const element = toValue(props.row);
        if (element?.parentElement !== getList() || !element) return;
        onCleanup(scope.register({
          element, key: undefined, disabled: () => true,
          label: () => labelText(props.label) || element.textContent?.trim() || '',
        }));
      }, {flush: 'post'});
      return () => null;
    },
  });
  const session: ListReorderSession = {
    commit: scope.commit, ownsCommit: scope.ownsCommit,
    Host: ReorderScopeHost, Handle, RowName,
    rowStyle: {'data-astryx-reorder-scope-row': ''},
    listStyle: {class: 'astryx-list__reorder-scope'},
    rowLayout: reorderRowLayout,
    listLayout: reorderListLayout,
  };
  const current = computed(() => {
    const options = optionsForReorderable(toValue(reorderable));
    return options ? {session, options, controller: scope} : null;
  });
  return Object.assign(current, scope);
}

const ReorderProvider = defineComponent({
  name: 'ListReorderProvider',
  props: {reorder: {type: Object as PropType<ListReorder>, required: true}},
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

const ReorderScopeHost = defineComponent({
  name: 'ListReorderScopeHost',
  props: {reorder: {type: Object as PropType<ListReorderContextValue>, required: true}},
  setup: (props, {slots}) => () => h(ReorderProvider, {reorder: props.reorder.controller}, slots),
});

export const ListReorderScope = defineComponent({
  name: 'ListReorderScope',
  inheritAttrs: false,
  props: {reorder: Object as PropType<ListReorderContextValue | ListReorder | null>},
  setup(props, {slots}) {
    return () => {
      const reorder = props.reorder;
      if (reorder == null) return slots.default?.();
      if ('session' in reorder) return h(reorder.session.Host, {reorder}, slots);
      return reorder.enabled.value ? h(ReorderProvider, {reorder}, slots) : slots.default?.();
    };
  },
});
