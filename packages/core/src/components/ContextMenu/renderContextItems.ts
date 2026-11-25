// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/DropdownMenu/renderDropdownItems.tsx
// （ContextMenu 私有副本：官方 ContextMenu 与 DropdownMenu 都 import 同一函数；
//  Vue 侧组件目录之间禁止 import 私有文件，故此处保留等价实现）

/**
 * @file renderContextItems.ts
 * @input ContextMenuOption[]（数据模式）
 * @output renderContextItems：数据项 → VNode 列表（divider / section / 叶子 / 子菜单）
 * @position ContextMenu 内部工具；输出与 DropdownMenu 的 renderDropdownItems 一致。
 */

import {h, type VNode} from 'vue';
import {themeProps} from '../../utils';
import DropdownMenuItem from '../DropdownMenu/DropdownMenuItem.vue';
import DropdownMenuDivider from '../DropdownMenu/DropdownMenuDivider.vue';
import DropdownMenuSubMenu from '../DropdownMenu/DropdownMenuSubMenu.vue';
import type {
  DropdownMenuItemData,
  DropdownMenuOption,
  DropdownMenuSection,
} from '../DropdownMenu';

const sectionHeadingStyle = {
  paddingBlock: 'var(--spacing-1)',
  paddingInline: 'var(--spacing-2)',
  fontFamily: 'var(--font-family-body)',
  fontSize: 'var(--text-supporting-size)',
  lineHeight: 'var(--text-supporting-leading)',
  color: 'var(--color-text-secondary)',
  userSelect: 'none',
} as const;

function getItemKey(item: DropdownMenuItemData, index: number): string {
  return `item-${item.id ?? index}`;
}

function getSectionKey(section: DropdownMenuSection, index: number): string {
  return `section-${section.id ?? index}`;
}

function renderItem(item: DropdownMenuItemData, index: number): VNode {
  if (item.items != null && item.items.length > 0) {
    return h(
      DropdownMenuSubMenu,
      {
        key: getItemKey(item, index),
        icon: item.icon,
        label: item.label,
        isDisabled: item.isDisabled,
      },
      {default: () => renderContextItems(item.items ?? [])},
    );
  }
  const {items: _submenuItems, id: _id, ...itemProps} = item;
  return h(DropdownMenuItem, {...itemProps, key: getItemKey(item, index)});
}

export function renderContextItems(items: DropdownMenuOption[]): VNode[] {
  const elements: VNode[] = [];
  for (let index = 0; index < items.length; index++) {
    const option = items[index];
    if (option == null) continue;
    if ('type' in option && option.type === 'divider') {
      elements.push(h(DropdownMenuDivider, {key: `divider-${index}`}));
    } else if ('type' in option && option.type === 'section') {
      const title = option.title;
      elements.push(
        h(
          'div',
          {key: getSectionKey(option, index), role: 'group', 'aria-label': option.title},
          [
            ...(title != null && title !== ''
              ? [
                  h(
                    'div',
                    {
                      'aria-hidden': 'true',
                      ...themeProps('dropdown-menu-section-heading'),
                      style: {...sectionHeadingStyle},
                    },
                    title,
                  ),
                ]
              : []),
            ...option.items.map(renderItem),
          ],
        ),
      );
    } else if (!('type' in option)) {
      elements.push(renderItem(option, index));
    }
  }
  return elements;
}
