// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/DropdownMenu/renderDropdownItems.tsx

/**
 * @file renderDropdownItems.ts
 * @input DropdownMenuOption[]（数据模式）
 * @output renderDropdownItems：把数据项转成组件 VNode（两模式共用渲染与键盘路径）
 * @position DropdownMenu 内部工具；ContextMenu 有一份等价私有副本（官方两个模块
 *   各自 import 同一函数，Vue 禁止跨组件目录 import 私有文件，见 docs/parity）。
 */

import {h, type VNode} from 'vue';
import {themeProps} from '../../utils';
import DropdownMenuItem from './DropdownMenuItem.vue';
import DropdownMenuDivider from './DropdownMenuDivider.vue';
import DropdownMenuSubMenu from './DropdownMenuSubMenu.vue';
import type {
  DropdownMenuItemData,
  DropdownMenuOption,
  DropdownMenuSection,
} from './DropdownMenu.types';

/** 数据模式的 section 标题：与 DropdownMenuGroup 的 heading 排版一致。 */
const sectionHeadingStyle = {
  paddingBlock: 'var(--spacing-1)',
  paddingInline: 'var(--spacing-2)',
  fontFamily: 'var(--font-family-body)',
  fontSize: 'var(--text-supporting-size)',
  lineHeight: 'var(--text-supporting-leading)',
  color: 'var(--color-text-secondary)',
  userSelect: 'none',
} as const;

/** 官方 `getItemKey`：有 id 用 id，否则按位置。 */
function getItemKey(item: DropdownMenuItemData, index: number): string {
  return `item-${item.id ?? index}`;
}

function getSectionKey(section: DropdownMenuSection, index: number): string {
  return `section-${section.id ?? index}`;
}

/**
 * 一行的渲染：有嵌套 `items` 时成为子菜单（与复合模式的 DropdownMenuSubMenu
 * 对齐），否则是叶子项。`items`/`id` 不进入 DropdownMenuItem 的 props。
 */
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
      {default: () => renderDropdownItems(item.items ?? [])},
    );
  }
  const {items: _submenuItems, id: _id, ...itemProps} = item;
  return h(DropdownMenuItem, {...itemProps, key: getItemKey(item, index)});
}

/** 数据项 → VNode 列表（divider / section / 叶子 / 子菜单）。 */
export function renderDropdownItems(items: DropdownMenuOption[]): VNode[] {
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
