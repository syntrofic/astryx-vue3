// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Swipe/SwipeActionsLayer.tsx（438 行）

/**
 * @file SwipeActionsLayer.ts
 * @input 每侧 swipe 条目、行为；`useSwipeAction`；主题令牌
 * @output `SwipeActionsLayer`（默认导出即该组件）：行滑动操作的面板与揭开
 *   它们的手势
 * @position 由 `createSwipe.ts` 交给被服务行渲染；Item 的 deprecated 路径
 *   以异步组件加载。测试经 Item/Swipe 单测覆盖。
 *
 * 行的根仍是行的：它接收 swipe 带来的 root 样式，并把键盘事件转发进本层填充的
 * bridge。手势附着在根本身，层在行打开时按住根的按压。本层渲染两个脱离文档流
 * 的面板作为根的子节点，因此行不因 swipe 增加元素。
 *
 * 面板 = 两个盒子 + 条目本身。三层 transform 都读手势写在根上的位移（见
 * `useSwipeAction`）。窗口盖住行的静止盒子、读位移的负值、裁剪到该盒子；轨道随
 * 行移动，把条目裁剪到行让出的空间；每个条目从该侧的 pin 反向平移，所以在行
 * 揭开全部条目之前一直贴住外边缘，之后随行移动。打开宽度之外，最外层条目画在
 * 旁边的颜色填满到外边缘。被覆盖的条目让轨道的::before 显示其颜色。
 *
 * SYNC：属性名常量与 useSwipeAction.ts 保持一致。
 */

import {
  defineComponent,
  h,
  onBeforeUnmount,
  onMounted,
  watch,
  type PropType,
  type VNode,
  type VNodeChild,
} from 'vue';
import {themeProps} from '../../utils';
import {useSwipeAction, isSwipeOpen, type SwipeSide} from './useSwipeAction';
import type {
  ItemSwipeActionVariant,
  ItemSwipeBehavior,
  SwipeBridge,
  SwipeEntry,
  SwipeLayerProps,
} from './Swipe.types';

/** 行的动作 id 并排：用来判断动作集合是否变化。 */
function idsKeyOf(
  leading: ReadonlyArray<SwipeEntry>,
  trailing: ReadonlyArray<SwipeEntry>,
): string {
  const ids = (entries: ReadonlyArray<SwipeEntry>) =>
    entries.map(entry => entry.id ?? '').join('\u0000');
  return `${ids(leading)}\u0001${ids(trailing)}`;
}

/** 轨道颜色类的后缀。 */
function fillClassOf(variant: ItemSwipeActionVariant): string {
  return `astryx-item-swipe-panel--fill-${variant}`;
}

/**
 * 一行带滑动操作的 swipe 半边：两个面板，渲染进行拥有的根，以及驱动该根的
 * 手势。锚点在 `data-swipe-panel`（CSS 与关闭逻辑都读它）。
 */
export const SwipeActionsLayer = defineComponent({
  name: 'AstryxSwipeActionsLayer',
  props: {
    onBridge: {
      type: Function as PropType<(bridge: SwipeBridge | null) => void>,
      default: undefined,
    },
    leading: {
      type: Array as PropType<ReadonlyArray<SwipeEntry>>,
      required: true,
    },
    trailing: {
      type: Array as PropType<ReadonlyArray<SwipeEntry>>,
      required: true,
    },
    behavior: {
      type: String as PropType<ItemSwipeBehavior>,
      required: true,
    },
    itemKey: {
      type: [String, Number] as PropType<string | number>,
      default: undefined,
    },
  },
  setup(props) {
    // 最外层条目：该侧决定能否确认全滑、以及触发谁。
    const outermostOf = (side: SwipeSide): SwipeEntry | undefined => {
      const entries = side === 'leading' ? props.leading : props.trailing;
      return entries[entries.length - 1];
    };

    const swipe = useSwipeAction(() => ({
      behavior: props.behavior,
      // 禁用的最外层条目不能触发，所以全滑永远不会朝它确认。
      canConfirm: side => {
        const entry = outermostOf(side);
        return entry != null && entry.isDisabled !== true;
      },
      fireOutermost: side => {
        const entry = outermostOf(side);
        if (entry == null || entry.isDisabled === true) {
          return false;
        }
        void entry.onActivate({id: entry.id ?? '', itemKey: props.itemKey});
        return entry.hasRemoval === true;
      },
      sides: {
        leading: props.leading.length,
        trailing: props.trailing.length,
      },
    }));
    const {onKeyDown} = swipe;

    // 层挂载时把 key handler 发布到行的 bridge，离开时清空。两者稳定，所以
    // 每个层只跑一次。
    onMounted(() => {
      props.onBridge?.({onKeyDown});
    });
    onBeforeUnmount(() => {
      props.onBridge?.(null);
    });

    // 相同 id 的新 swipe 值保持行原样；不同 id 显示其它动作，于是打开的行关闭。
    watch(
      () => idsKeyOf(props.leading, props.trailing),
      (next, previous) => {
        if (previous !== undefined && next !== previous) {
          swipe.close();
        }
      },
    );

    /**
     * 一侧的面板：`reveal` 下条目是真按钮，`commit` 下是表现性块。除行在
     * 该侧打开外，它在可访问性树与 tab 顺序之外，所以行保持一个 tab 停点，
     * 另一侧看不见的条目永远不可达。鼠标拖拽永远不会打开它。
     */
    const renderSwipePanel = (
      side: SwipeSide,
      entries: ReadonlyArray<SwipeEntry>,
    ): VNode | null => {
      if (entries.length === 0) {
        return null;
      }
      const outer = entries[entries.length - 1];
      const isCommit = props.behavior === 'commit';
      const current = swipe.state.value;
      const isLive = isSwipeOpen(current) && current.side === side && !isCommit;
      const refs = swipe.panelRefs[side];
      const cover = current.cover;
      const coverIndex =
        current.side === side && cover != null && cover < entries.length
          ? cover
          : null;

      const renderEntry = (entry: SwipeEntry, index: number): VNode => {
        const variant: ItemSwipeActionVariant = entry.variant ?? 'accent';
        const key = entry.id ?? entry.label;
        const isOuter = entry === outer;
        const entryRef = isOuter ? refs.outer : refs.entry(key);
        const classes = ['astryx-item-swipe-action'];
        if (entry.isDisabled === true) {
          classes.push('astryx-item-swipe-action--disabled');
        }
        if (coverIndex != null && index !== coverIndex) {
          classes.push('astryx-item-swipe-action--covered');
        }
        if (isOuter) {
          classes.push('astryx-item-swipe-action--outer');
          classes.push(
            side === 'leading'
              ? 'astryx-item-swipe-action--outer-leading'
              : 'astryx-item-swipe-action--outer-trailing',
          );
        }
        const themed = themeProps('item-swipe-action', {variant});
        const content: VNodeChild[] = [];
        if (entry.icon != null) {
          // 官方把 icon 作为标签的兄弟直接渲染，不额外包元素。
          content.push(entry.icon);
        }
        content.push(h('span', {}, entry.label));
        const bindings: Record<string, unknown> = {
          class: [themed.class, ...classes],
          'data-variant': themed['data-variant'],
          key,
          ref: entryRef,
        };
        if (isCommit) {
          return h('span', bindings, content);
        }
        bindings.type = 'button';
        bindings['aria-disabled'] = entry.isDisabled === true ? 'true' : undefined;
        if (entry.isDisabled === true) {
          // 禁用的条目在行静止打开时仍可聚焦，但惰性：不触发 onActivate，
          // 点击也不冒泡到行。
          bindings.onClick = (event: MouseEvent) => {
            event.preventDefault();
            event.stopPropagation();
          };
          bindings.onKeydown = (event: KeyboardEvent) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
            }
          };
        }
        return h('button', bindings, content);
      };

      const covered = coverIndex != null;
      const fillVariant: ItemSwipeActionVariant = covered
        ? (entries[coverIndex]?.variant ?? 'accent')
        : (outer?.variant ?? 'accent');
      const trackThemed = themeProps('item-swipe-panel', {side});
      const trackClasses = [trackThemed.class];
      if (side === 'leading') {
        trackClasses.push('astryx-item-swipe-panel--leading');
      } else {
        trackClasses.push('astryx-item-swipe-panel--trailing');
      }
      if (covered) {
        trackClasses.push('astryx-item-swipe-panel--covered');
      }
      trackClasses.push(fillClassOf(fillVariant));

      const panelProps: Record<string, unknown> = {
        ref: refs.panel,
        key: side,
        'data-swipe-panel': side,
        inert: isLive ? undefined : '',
        'aria-hidden': isCommit ? 'true' : undefined,
        class: 'astryx-swipe__panel',
      };
      return h(
        'div',
        panelProps,
        [
          h(
            'div',
            {
              class: trackClasses,
              'data-side': trackThemed['data-side'],
            },
            entries.map((entry, index) => renderEntry(entry, index)),
          ),
        ],
      );
    };

    return () =>
      [
        renderSwipePanel('leading', props.leading),
        renderSwipePanel('trailing', props.trailing),
      ] as unknown as VNode;
  },
});

export default SwipeActionsLayer;

export type {SwipeLayerProps};
