<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, shallowRef, type VNode} from 'vue';
import {useMenuPress} from '../../composables/useMenuPress';
import {Divider} from '../Divider';
import {Heading} from '../Heading';
import {Icon, renderIconSlot} from '../Icon';
import {resolveAnchor} from '../Layer';
import {List, ListItem} from '../List';
import type {DropdownMenuItemData, DropdownMenuOption} from './DropdownMenu.types';
import {isModifiedClick} from './menuItemRoles';

const props = defineProps<{items: DropdownMenuOption[]}>();
const emit = defineEmits<{
  select: [item: DropdownMenuItemData, event: MouseEvent];
  openSubmenu: [item: DropdownMenuItemData, title: string | undefined];
}>();

const actionSelector = 'button:not(:disabled), a[href]:not([aria-disabled="true"])';
const listEl = shallowRef<HTMLElement | null>(null);
const press = useMenuPress({menuRef: listEl, itemSelector: actionSelector});
function setListElement(value: unknown): void {
  listEl.value = resolveAnchor(value);
}

function actionRow(item: DropdownMenuItemData, index: number): VNode {
  const isSubmenu = (item.items?.length ?? 0) > 0;
  const isLink = !isSubmenu && item.href != null;
  const isDestructive = item.variant === 'destructive';
  function activate(event: MouseEvent): void {
    if (item.isDisabled) {
      if (isLink) event.preventDefault();
      return;
    }
    if (event.detail > 0) {
      (event.target as HTMLElement | null)?.closest<HTMLElement>(actionSelector)?.blur();
    }
    if (isSubmenu) {
      const title = typeof item.label === 'string' ? item.label :
        resolveAnchor(event.currentTarget)?.querySelector('.astryx-item__label')?.textContent?.trim() || undefined;
      emit('openSubmenu', item, title);
    } else {
      emit('select', isLink && isModifiedClick(event) ? {...item, onClick: undefined} : item, event);
    }
  }
  function captureLink(event: MouseEvent): void {
    if ((event.target as Element | null)?.closest('a[href]')) activate(event);
  }
  return h(ListItem, {
    key: item.id ?? index,
    label: item.label,
    description: item.description,
    endContent: isSubmenu ? h(Icon, {
      icon: 'chevronRight',
      size: 'sm',
      color: 'secondary',
      class: 'astryx-dropdown-menu__sheet-chevron',
    }) : item.endContent,
    isDisabled: item.isDisabled,
    href: isLink ? item.href : undefined,
    target: isLink ? item.target : undefined,
    rel: isLink ? item.rel : undefined,
    onClick: isLink ? undefined : activate,
    onClickCapture: isLink ? captureLink : undefined,
    class: isDestructive ? 'astryx-dropdown-menu__sheet-destructive-action' : undefined,
  }, item.icon ? {
    start: () => renderIconSlot(item.icon, {size: 'sm', color: isDestructive ? 'error' : 'secondary'}),
  } : undefined);
}

function ActionRows(): VNode[] {
  return props.items.map((option, index) => {
    if ('type' in option && option.type === 'divider') {
      return h('li', {
        key: `divider-${index}`,
        role: 'presentation',
        class: 'astryx-dropdown-menu__sheet-structural-item',
      }, [h(Divider, {class: 'astryx-dropdown-menu__sheet-divider'})]);
    }
    if ('type' in option && option.type === 'section') {
      return h('li', {
        key: `section-${option.id ?? index}`,
        class: 'astryx-dropdown-menu__sheet-structural-item',
      }, [h('div', {
        role: 'group',
        'aria-label': option.title,
        class: 'astryx-dropdown-menu__sheet-section',
      }, [
        option.title ? h(Heading, {level: 4, class: 'astryx-dropdown-menu__sheet-section-heading'}, {
          default: () => option.title,
        }) : null,
        h(List, {density: 'spacious'}, {default: () => option.items.map(actionRow)}),
      ])]);
    }
    return actionRow(option, index);
  });
}
</script>

<template>
  <List
    :ref="setListElement"
    density="spacious"
    :tabindex="-1"
    class="astryx-dropdown-menu__sheet-list"
    v-bind="press.menuProps">
    <ActionRows />
  </List>
</template>
