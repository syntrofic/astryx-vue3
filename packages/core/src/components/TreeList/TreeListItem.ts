// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/TreeList/TreeListItem.tsx（806 行，逐条照抄）

/**
 * @file TreeListItem.ts
 * @input item 数据 + 位置参数（nestedLevel/isLast/ancestorsIsLast/posInSet/setSize）
 *   + 展开集合 + density/variant + onToggle
 * @output `<li role="treeitem">` 行：连接线、上下文化内容、隐形 button/anchor、
 *   展开/收起 chevron；子树用同一组件递归渲染（等价官方由 TreeList.renderItems 预渲染）
 * @position TreeList 内部行实现（官方不公开导出）。
 *
 * 为什么是 render 函数（.ts）而不是 SFC 模板：官方 TreeListItem 是 JSX 组件，
 * label / description / startContent / endContent 是 ReactNode（数据里可能是 VNode），
 * render 函数对 VNode 内容的处理与 JSX 等价；样式声明集中在 TreeList.vue 的
 * `<style>`（parity:css 按组件目录聚合，见 README）。
 *
 * DOM / 内联样式契约（parity:dom 逐字符比较）：
 * - contentWrapper（主题目标 `.astryx-tree-list-item`）携带 **内联** `--_tree-indent`
 *   （官方 `{...indentStyle, ...style}`）；调用方 `item.xstyle/style` 合并顺序 =
 *   xstyle → indent → item.style；
 * - 主题反射：contentWrapper 上 `data-density` / `data-selected` / `data-disabled`；
 *   label 上 `.astryx-tree-list-item-label` + `data-selected`；chevron 上
 *   `.astryx-tree-list-chevron` + `data-state`；
 * - li 语义属性：role / aria-labelledby / aria-describedby / aria-expanded /
 *   aria-selected / aria-disabled / aria-level / aria-posinset / aria-setsize /
 *   roving tabindex / data-tree-id / data-tree-level / data-tree-disabled；
 * - 行内不可见动作：href → `<a>`（禁用时 `role="link" aria-disabled` 且无 href）、
 *   onClick → `<button>`，都没有 → 纯 `<span>`；全部 tabindex="-1"（roving 在行上）。
 *
 * 行表面使用共享 `usePressFeedback`；粗主指针的按压和释放由 treeList.css
 * 的独立合成层绘制，细主指针使用背景叠层。Chevron 文案使用共享翻译目录。
 *
 * 指示器接入：开合 glyph 已改由 `components/Indicator` 的 `type="arrow"` 渲染
 * （官方 `tree-disclosure` 没有内置实现，主题条目经 `useThemeIndicator` 优先）；
 * 旋转/钉盒/过渡仍声明在 TreeList.vue（官方同属 TreeList 样式面）。
 */

import {computed, defineComponent, h, shallowRef, useId, type Component, type PropType, type VNode} from 'vue';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n/useComponentTranslator';
import english from '../../i18n/generated-english/TreeList/TreeListItem.generated';
import {cx, themeProps, toStyle, type XStyle} from '../../utils';
import {
  cancelNestedPress,
  hasInteractiveAncestor,
  isElement,
  proxySurfaceClick,
  useClickableContainer,
  useFocusAcrossSwap,
  usePressFeedback,
} from '../../composables';
import {resolveAnchor} from '../Layer';
import {useLinkComponent} from '../Link';
import {Indicator} from '../Indicator';
import {useThemeIndicatorComponent} from '../Indicator/indicatorRegistry';
import {TreeListBranches} from './TreeListBranches';
import type {
  TreeListDensity,
  TreeListItemData,
  TreeListVariant,
} from './TreeList.types';
import {isRenderable} from './treeListUtils';

export interface TreeListItemInternalProps {
  item: TreeListItemData;
  expandedIds: ReadonlySet<string>;
  visibleIds?: ReadonlySet<string>;
  exitingIds?: ReadonlySet<string>;
  density: TreeListDensity;
  variant: TreeListVariant;
  hasExpandableItems: boolean;
  initialTabbableId?: string;
  nestedLevel: number;
  isLast: boolean;
  ancestorsIsLast: ReadonlyArray<boolean>;
  posInSet: number;
  setSize: number;
  onToggle?: (id: string) => void;
}

/** 官方 `disabledInteractionProps()`：禁用控件保持可聚焦但惰性。 */
function preventDisabledClick(event: MouseEvent): void {
  event.preventDefault();
  event.stopPropagation();
}

function preventDisabledKeyActivation(event: KeyboardEvent): void {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
  }
}

registerEnglishFallback(english);

const TreeListItem = defineComponent({
  name: 'AstryxTreeListItem',
  props: {
    item: {
      type: Object as PropType<TreeListItemData>,
      required: true,
    },
    expandedIds: {
      type: Object as PropType<ReadonlySet<string>>,
      required: true,
    },
    visibleIds: Object as PropType<ReadonlySet<string>>,
    exitingIds: Object as PropType<ReadonlySet<string>>,
    density: {
      type: String as PropType<TreeListDensity>,
      required: true,
    },
    variant: {
      type: String as PropType<TreeListVariant>,
      required: true,
    },
    hasExpandableItems: {type: Boolean, required: true},
    initialTabbableId: {type: String, default: undefined},
    nestedLevel: {type: Number, required: true},
    isLast: {type: Boolean, required: true},
    ancestorsIsLast: {
      type: Array as PropType<ReadonlyArray<boolean>>,
      required: true,
    },
    posInSet: {type: Number, required: true},
    setSize: {type: Number, required: true},
    onToggle: {
      type: Function as PropType<(id: string) => void>,
      default: undefined,
    },
  },
  setup(props) {
    const t = useComponentTranslator();
    // 官方 usePressFeedback()：行表面在可交互时加入触摸按压控制器。
    const pressable = usePressFeedback();
    // 官方 `const ThemeDisclosure = useThemeIndicator('tree-disclosure')`：主题可提供
    // 自己的开合标记；没有主题条目时行自己画 chevron（内置 glyph 走 Indicator）。
    const themedDisclosure = useThemeIndicatorComponent('tree-disclosure');
    const labelId = useId();
    const descriptionId = useId();
    const LinkComponent = useLinkComponent();
    const linkEl = shallowRef<HTMLAnchorElement | null>(null);
    const rowEl = shallowRef<HTMLDivElement | null>(null);
    const hasChildItems = computed(() => (props.item.children?.length ?? 0) > 0);
    const hasRowAction = computed(() =>
      props.item.onClick != null || (hasChildItems.value && props.onToggle != null),
    );
    const linkRowEl = computed(() =>
      props.item.href != null && !hasRowAction.value ? rowEl.value : null,
    );
    const actionButton = shallowRef<HTMLButtonElement | null>(null);
    const chevronButton = shallowRef<HTMLButtonElement | null>(null);
    useFocusAcrossSwap(linkEl, () => props.item.isDisabled === true);
    const {onMouseUp: openLinkOnMiddleClick} = useClickableContainer(() => ({
      containerRef: linkRowEl,
      href: props.item.href,
      target: props.item.target,
      disabled: props.item.isDisabled === true,
    }));

    function setLinkEl(value: unknown): void {
      const element = resolveAnchor(value);
      linkEl.value = element?.localName === 'a' ? element as HTMLAnchorElement : null;
    }

    return (): VNode => {
      const item = props.item;
      const hasChildren = hasChildItems.value;
      const isExpanded = hasChildren && props.expandedIds.has(item.id);
      const isDisabled = item.isDisabled === true;
      const isSelected = item.isSelected === true;
      const isInteractive = item.onClick != null || item.href != null;
      // 官方：`isInteractive || (hasChildren && onClick == null)` → 行表面画按压/焦点环。
      const isSurface = isInteractive || (hasChildren && item.onClick == null);
      const hasDescription = item.description != null;
      const isTabbable = item.id === props.initialTabbableId;
      const handleClickAvailable = hasRowAction.value;
      const forwardsToLink = item.href != null && !handleClickAvailable;

      // ---- 行动作 ------------------------------------------------------------
      function toggle(event: Event): void {
        event.stopPropagation();
        props.onToggle?.(item.id);
      }

      function activateRow(event: MouseEvent): void {
        if (isDisabled) {
          return;
        }
        const root = event.currentTarget;
        if (isElement(root) && isElement(event.target) && hasInteractiveAncestor(event.target, root)) {
          return;
        }
        if (item.onClick != null) {
          item.onClick(event);
        } else if (hasChildren && props.onToggle != null) {
          props.onToggle(item.id);
        }
      }

      function activateLinkRow(event: MouseEvent): void {
        if (!isDisabled && !event.defaultPrevented) {
          proxySurfaceClick(event, linkRowEl.value, linkEl.value);
        }
      }

      function pressOnRow(event: PointerEvent): void {
        const root = event.currentTarget;
        if (isDisabled || !isElement(root)) return;
        const chevron = chevronButton.value;
        const ownAction =
          item.onClick == null &&
          handleClickAvailable &&
          isElement(event.target) &&
          chevron?.contains(event.target)
            ? chevron
            : linkEl.value ?? actionButton.value;
        cancelNestedPress(event, root, ownAction);
      }

      // ---- 行内容 ------------------------------------------------------------
      const labelTheme = themeProps('tree-list-item-label', {
        selected: isSelected ? 'selected' : null,
      });

      const labelAndDescription: VNode[] = [
        h(
          'span',
          {
            ...labelTheme,
            id: labelId,
          },
          item.label as VNode[] | string,
        ),
      ];
      if (hasDescription) {
        labelAndDescription.push(
          h(
            'span',
            {
              id: descriptionId,
              class: 'astryx-tree-list__description',
            },
            item.description,
          ),
        );
      }

      // ---- chevron ----------------------------------------------------------
      const chevronTheme = themeProps('tree-list-chevron', {
        state: isExpanded ? 'expanded' : 'collapsed',
      });
      // 官方 `<Icon icon="chevronRight" size="sm" color="inherit">` 经
      // `components/Indicator` 的 `type="arrow"` 渲染（同一 glyph / 同一稳定类）。
      // 旋转与钉盒属于 TreeList 自己的 `chevronSvg` / `chevronExpanded|Collapsed`
      // 声明（官方同样声明在 TreeList 的 stylex 里，见 TreeList.vue），因此内置
      // glyph 恒以 collapsed 渲染、由 `[data-state]` 祖先规则旋转 —— 镜像官方的
      // 「类驱动 transform」形态，SSR 不出现官方没有的内联 transform。
      // 主题自己的 disclosure 标记自己画每个状态，因此不旋转（官方同款）。
      const ThemeDisclosure = themedDisclosure.value;
      const chevronIcon =
        ThemeDisclosure != null
          ? h(ThemeDisclosure, {
              state: isExpanded ? 'expanded' : 'collapsed',
              class: 'astryx-tree-list__chevron-icon',
            })
          : h(Indicator, {
              type: 'arrow',
              state: 'collapsed',
              class: 'astryx-tree-list__chevron-icon',
            });
      let chevron: VNode | null = null;
      if (hasChildren) {
        if (props.onToggle != null) {
          chevron = h(
            'button',
            {
              ...chevronTheme,
              ref: chevronButton,
              class: cx(chevronTheme.class, 'astryx-tree-list__chevron-button'),
              type: 'button',
              'aria-expanded': isExpanded,
              'aria-label': t('@astryx.treeList.toggleChildren'),
              // 稳定功能标记：TreeList 的 activateItem 选择器依赖它（勿改）。
              'data-tree-toggle': '',
              // 禁用仍可聚焦（AST-085 FR1），但惰性（FR2）。
              'aria-disabled': isDisabled || undefined,
              // roving tabindex 在行上；chevron 不是独立 Tab stop。
              tabindex: -1,
              onClick: isDisabled ? preventDisabledClick : toggle,
              onKeydown: isDisabled ? preventDisabledKeyActivation : undefined,
            },
            chevronIcon,
          );
        } else {
          chevron = h(
            'span',
            {
              ...chevronTheme,
              class: cx(
                chevronTheme.class,
                'astryx-tree-list__chevron-container',
              ),
            },
            chevronIcon,
          );
        }
      }

      // ---- 行内动作（隐形 button / anchor / 纯文本） ------------------------
      const describedBy = hasDescription ? descriptionId : undefined;
      let contentControl: VNode;
      if (item.href != null && isDisabled) {
        // 禁用项的 anchor 没有目的地，保留 link role 与 tabindex=-1，不写 href。
        contentControl = h(
          'a',
          {
            ref: setLinkEl,
            role: 'link',
            'aria-disabled': true,
            'aria-labelledby': labelId,
            'aria-describedby': describedBy,
            tabindex: -1,
            class: 'astryx-tree-list__action-link',
          },
          labelAndDescription,
        );
      } else if (item.href != null) {
        contentControl = h(
          LinkComponent.value as Component,
          {
            ref: setLinkEl,
            href: item.href,
            target: item.target,
            'aria-labelledby': labelId,
            'aria-describedby': describedBy,
            // roving tabindex 在行上；行内动作不是独立 Tab stop。
            tabindex: -1,
            class: 'astryx-tree-list__action-link',
          },
          {default: () => labelAndDescription},
        );
      } else if (item.onClick != null) {
        contentControl = h(
          'button',
          {
            type: 'button',
            ref: actionButton,
            // 官方：`onClick={onClick}` 后展开 disabledInteractionProps()（禁用时覆盖）。
            onClick: isDisabled ? preventDisabledClick : item.onClick,
            onKeydown: isDisabled ? preventDisabledKeyActivation : undefined,
            'aria-disabled': isDisabled || undefined,
            'aria-labelledby': labelId,
            'aria-describedby': describedBy,
            tabindex: -1,
            class: 'astryx-tree-list__action-button',
          },
          labelAndDescription,
        );
      } else {
        contentControl = h(
          'span',
          {class: 'astryx-tree-list__text'},
          labelAndDescription,
        );
      }

      const indentDistance = !hasChildren && props.hasExpandableItems
        ? `calc(${props.nestedLevel} * var(--tree-list-indent) + var(--spacing-4) + var(--spacing-2))`
        : `calc(${props.nestedLevel} * var(--tree-list-indent))`;
      const indentStyle = {'--_tree-indent': indentDistance} as Record<
        string,
        string
      >;
      const contentStyle = toStyle(
        item.xstyle as XStyle,
        indentStyle,
        item.style,
      );

      const contentWrapper = h(
        'div',
        {
          ...(isSurface ? pressable : {}),
          ...themeProps('tree-list-item', {
            density: props.density,
            selected: isSelected ? 'selected' : null,
            disabled: isDisabled ? 'disabled' : null,
          }),
          class: cx(
            'astryx-tree-list-item',
            isSurface
              ? 'astryx-tree-list-item--interactive'
              : 'astryx-tree-list-item--plain',
            isDisabled && 'astryx-tree-list-item--disabled',
            item.className,
          ),
          ...(contentStyle !== undefined ? {style: contentStyle} : {}),
          ref: rowEl,
          onMouseup: forwardsToLink ? openLinkOnMiddleClick : undefined,
          onPointerdown: forwardsToLink || handleClickAvailable ? pressOnRow : undefined,
          onClick: forwardsToLink
            ? activateLinkRow
            : handleClickAvailable
              ? activateRow
              : undefined,
        },
        [
          h('div', {class: 'astryx-tree-list__indent'}, [
            chevron,
            isRenderable(item.startContent)
              ? h(
                  'span',
                  {class: 'astryx-tree-list__start'},
                  item.startContent as VNode[] | string,
                )
              : null,
            contentControl,
            isRenderable(item.endContent)
              ? h(
                  'span',
                  {class: 'astryx-tree-list__end'},
                  item.endContent as VNode[] | string,
                )
              : null,
          ]),
        ],
      );

      const rowChildren: (VNode | null)[] = [
        h('div', {class: 'astryx-tree-list__row'}, [
          props.variant !== 'noGuides'
            ? h('div', {class: 'astryx-tree-list__branches'}, [
                h(TreeListBranches, {
                  ancestorsIsLast: props.ancestorsIsLast,
                  isLast: props.isLast,
                  nestedLevel: props.nestedLevel,
                }),
              ])
            : null,
          contentWrapper,
        ]),
      ];

      if (hasChildren && (props.visibleIds?.has(item.id) ?? isExpanded)) {
        const children = item.children ?? [];
        const ancestorsIsLast = [...props.ancestorsIsLast, props.isLast];
        rowChildren.push(
          h(
            'ul',
            {
              role: 'group', class: 'astryx-tree-list__group',
              'data-tree-exiting': props.exitingIds?.has(item.id) ? '' : undefined,
              'aria-hidden': props.exitingIds?.has(item.id) || undefined,
            },
            children.map((child, index) =>
              h(TreeListItem, {
                key: child.id,
                item: child,
                expandedIds: props.expandedIds,
                visibleIds: props.visibleIds,
                exitingIds: props.exitingIds,
                density: props.density,
                variant: props.variant,
                hasExpandableItems: props.hasExpandableItems,
                initialTabbableId: props.initialTabbableId,
                nestedLevel: props.nestedLevel + 1,
                isLast: index === children.length - 1,
                ancestorsIsLast,
                posInSet: index + 1,
                setSize: children.length,
                onToggle: props.onToggle,
              }),
            ),
          ),
        );
      }

      return h(
        'li',
        {
          role: 'treeitem',
          'aria-labelledby': labelId,
          'aria-describedby': describedBy,
          'aria-expanded': hasChildren ? isExpanded : undefined,
          'aria-selected': isSelected || undefined,
          'aria-disabled': isDisabled || undefined,
          'aria-level': props.nestedLevel + 1,
          'aria-posinset': props.posInSet,
          'aria-setsize': props.setSize,
          // roving tabindex：同一时刻只有一个可见 treeitem 可 Tab。
          // 禁用项被键盘模型跳过，但仍留在可访问树中。
          tabindex: isDisabled ? -1 : isTabbable ? 0 : -1,
          'data-tree-id': item.id,
          'data-tree-level': props.nestedLevel + 1,
          'data-tree-disabled': isDisabled || undefined,
          class: 'astryx-tree-list__item',
        },
        rowChildren,
      );
    };
  },
});

export default TreeListItem;
