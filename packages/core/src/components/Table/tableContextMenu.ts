// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Table/tableContextMenu.tsx（175 行）

import {defineComponent, h, shallowRef, type PropType} from 'vue';
import {ContextMenu, type ContextMenuOption} from '../ContextMenu';
import type {DropdownMenuItemData} from '../DropdownMenu';
import {Icon} from '../Icon';
import type {TableContextAction, TableContextActions} from './Table.types';

export function resolveContextActions(
  actions: TableContextActions | undefined,
): TableContextAction[] {
  return typeof actions === 'function' ? actions() : actions ?? [];
}

export function hasTableContextActions(
  actions: TableContextActions | undefined,
): actions is TableContextActions {
  return typeof actions === 'function' || (Array.isArray(actions) && actions.length > 0);
}

function toContextMenuOptions(actions: TableContextAction[]): ContextMenuOption[] {
  const groups = new Map<string, TableContextAction[]>();
  for (const action of actions) {
    const group = action.group ?? '__ungrouped__';
    const entries = groups.get(group);
    if (entries) entries.push(action);
    else groups.set(group, [action]);
  }

  const options: ContextMenuOption[] = [];
  for (const entries of groups.values()) {
    if (options.length > 0) options.push({type: 'divider'});
    for (const action of entries) {
      options.push({
        label: typeof action.label === 'string' ? action.label : action.id,
        icon: action.checked
          ? h(Icon, {icon: 'check', size: 'xsm', 'aria-hidden': true})
          : action.icon as DropdownMenuItemData['icon'],
        isDisabled: action.disabled,
        onClick: action.onSelect,
        variant: action.variant,
      });
    }
  }
  return options;
}

/** Resolve plugin getters only when their menu opens, so each opening sees current data. */
export const TableContextMenu = defineComponent({
  name: 'AstryxTableContextMenu',
  props: {
    actions: {type: [Array, Function] as PropType<TableContextActions>, required: true},
  },
  setup(props, {slots}) {
    const lazyItems = shallowRef<ContextMenuOption[]>([]);
    return () => h(ContextMenu, {
      items: typeof props.actions === 'function'
        ? lazyItems.value
        : toContextMenuOptions(props.actions),
      onOpenChange: (open: boolean) => {
        if (typeof props.actions === 'function') {
          lazyItems.value = open ? toContextMenuOptions(props.actions()) : [];
        }
      },
    }, slots);
  },
});
