// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/utils/isRenderable.ts +
//   src/DropdownMenu/renderDropdownItems.tsx（菜单数据项渲染子集）

/**
 * @file internal.ts
 * @input ReactNode 投影值 / DropdownMenuOption[] 数据
 * @output RenderNode / SlotRenderer / BreadcrumbItemContent / BreadcrumbMenuContent /
 *   isRenderable
 * @position Breadcrumbs 目录内部渲染原语（不对外导出）。
 *
 * 说明：契约禁止跨组件目录 import 私有文件，因此这里用公开的 DropdownMenu 组件
 * （`DropdownMenuItem` / `DropdownMenuDivider` / `DropdownMenuSubMenu`）重写官方
 * `renderDropdownItems` 的数据项映射（约 60 行），DOM 与官方逐节点一致。
 */

import {
  cloneVNode,
  defineComponent,
  h,
  isVNode,
  type PropType,
  type VNode,
  type VNodeChild,
} from 'vue';
import {themeProps} from '../../utils';
import {
  DropdownMenuDivider,
  DropdownMenuItem,
  DropdownMenuSubMenu,
} from '../DropdownMenu';
import type {
  DropdownMenuItemData,
  DropdownMenuOption,
  DropdownMenuSection,
} from '../DropdownMenu';

/** 官方 `isRenderable`：null/undefined/boolean/'' 视为空。 */
export function isRenderable(node: unknown): boolean {
  return node != null && typeof node !== 'boolean' && node !== '';
}

function cloneChild(node: VNodeChild): VNodeChild {
  if (Array.isArray(node)) return node.map(cloneChild);
  return isVNode(node) ? cloneVNode(node) : node;
}

/** 无渲染节点：把 ReactNode 投影（字符串/VNode）原样作为子节点渲染。 */
export const RenderNode = defineComponent({
  name: 'AstryxBreadcrumbRenderNode',
  props: {node: {type: null, default: undefined}},
  setup(props) {
    return () => cloneChild(props.node as VNodeChild);
  },
});

/** 无渲染插槽：执行一个返回 VNode[] 的插槽函数（分隔符插槽跨层复用）。 */
export const SlotRenderer = defineComponent({
  name: 'AstryxBreadcrumbSlotRenderer',
  props: {render: {type: Function as PropType<() => VNode[]>, required: true}},
  setup(props) {
    return () => props.render();
  },
});

/**
 * BreadcrumbItem 的标签内容：`startIcon` 包裹层 + children（官方 `content` 常量）。
 * `startIcon` 是 ReactNode：Vue 投影为 prop（字符串/数字/VNode）或 `#start-icon` 插槽。
 */
export const BreadcrumbItemContent = defineComponent({
  name: 'AstryxBreadcrumbItemContent',
  props: {
    startIcon: {type: null, default: undefined},
    hasStartIconSlot: {type: Boolean, default: false},
  },
  setup(props, {slots}) {
    return () => {
      const nodes: VNode[] = [];
      if (props.hasStartIconSlot || isRenderable(props.startIcon)) {
        nodes.push(
          h(
            'span',
            {class: 'astryx-breadcrumb-item__icon'},
            props.hasStartIconSlot
              ? (slots['start-icon']?.() ?? [])
              : [cloneChild(props.startIcon as VNodeChild)],
          ),
        );
      }
      nodes.push(...(slots.default?.() ?? []));
      return nodes;
    };
  },
});

/** 官方 `renderDropdownItems` 里的 section 标题排版（inline style 逐条照抄）。 */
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
      {default: () => renderMenuItems(item.items ?? [])},
    );
  }
  const {items: _submenuItems, id: _id, ...itemProps} = item;
  return h(DropdownMenuItem, {...itemProps, key: getItemKey(item, index)});
}

/** 数据项 → VNode 列表（divider / section / 叶子 / 子菜单），与官方逐项一致。 */
export function renderMenuItems(items: DropdownMenuOption[]): VNode[] {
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
          {
            key: getSectionKey(option, index),
            role: 'group',
            'aria-label': option.title,
          },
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

/** `menu` 数据数组的渲染组件（官方 `renderDropdownItems(menu)` 的投影）。 */
export const BreadcrumbMenuContent = defineComponent({
  name: 'AstryxBreadcrumbMenuContent',
  props: {items: {type: Array as PropType<DropdownMenuOption[]>, required: true}},
  setup(props) {
    return () => renderMenuItems(props.items);
  },
});
