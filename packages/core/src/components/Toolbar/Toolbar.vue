<template>
  <Section
    ref="section"
    :variant="variant"
    :padding-block="2"
    :dividers="dividers"
    :xstyle="props.xstyle"
    :class="[props.className, $attrs.class]"
    :style="callerStyle">
    <div
      :ref="setToolbarEl"
      v-bind="toolbarAttrs"
      role="toolbar"
      :aria-label="label"
      :aria-orientation="orientation"
      :class="toolbarClass"
      :style="toolbarStyle"
      @keydown="handleToolbarKeyDown"
      @focusin="handleToolbarFocus"
      @focusout="handleToolbarBlur">
      <template v-if="hasCenterContent">
        <div :class="startLaneClass" :style="laneStyle">
          <slot name="start"><StartContent /></slot>
        </div>
        <div :class="centerLaneClass" :style="gapStyle">
          <slot name="center"><CenterContent /></slot>
        </div>
        <div :class="endSideLaneClass" :style="laneStyle">
          <slot name="end"><EndContent /></slot>
        </div>
      </template>
      <template v-else>
        <div v-if="hasStartContent" :class="startOnlyClass" :style="startLaneStyle">
          <slot name="start"><StartContent /></slot>
        </div>
        <div v-if="hasEndContent" :class="endOnlyClass" :style="endLaneStyle">
          <slot name="end"><EndContent /></slot>
        </div>
      </template>
      <component :is="hintElement" />
    </div>
  </Section>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Toolbar/Toolbar.tsx（534 行）

/**
 * @file Toolbar.vue
 * @input props: startContent / centerContent / endContent / label / size /
 *   gap / orientation / variant / dividers / xstyle；slots: start / center / end
 * @output Section（主题 variant + paddingBlock=2 + dividers）内的
 *   `<div role="toolbar" aria-label aria-orientation class="astryx-toolbar"
 *   data-size>`；2-lane / 3-lane 布局 + 各 lane 的 edge compensation 内联变量。
 * @position 工具栏容器；通过 useListFocus 提供 roving tabindex 键盘导航。
 *
 * 行为逐条对齐官方：
 * - 2-lane（无 center）：start/end 两 lane，end 自动靠右（margin-inline-start:auto），
 *   两端都右时按官方 twoLane/twoLaneStart 规则分配宽度；
 * - 3-lane（有 center）：左右 side lane 等分剩余宽度，center 保持居中；
 * - gap 用内联 CSS 变量 + 类规则（镜像官方 StyleX 动态样式）；
 * - 底部分隔线与工具栏的各列共用一行时把 Tab indicator 下拉到 rail；
 * - roving tabindex + 方向键/Home/End（boundary 排除嵌套 toolbar / popover 内容）。
 *
 * - 键盘导航提示由共享 useKeyboardHint 渲染。
 */

import {provideSize} from '../SizeContext';
import {computed, ref, useAttrs, useSlots, useTemplateRef, watch, type CSSProperties, type FunctionalComponent} from 'vue';
import {cx, observeResize, themeProps, toStyle, type SpacingStep, type XStyle} from '../../utils';
import {isHTMLElement} from '../../composables/nodeType';
import {useKeyboardHint} from '../../composables/useKeyboardHint';
import {oneTabStopAmong, useInternalListFocus} from '../../composables/useListFocus';
import {Section} from '../Section';
import type {ToolbarProps} from './Toolbar.types';

defineOptions({name: 'AstryxToolbar', inheritAttrs: false});

const props = withDefaults(defineProps<ToolbarProps>(), {
  startContent: null,
  centerContent: null,
  endContent: null,
  size: 'md',
  gap: 1,
  orientation: 'horizontal',
  variant: 'transparent',
  dividers: undefined,
  xstyle: undefined,
});

provideSize(computed(() => props.size));

const slots = useSlots();
const attrs = useAttrs();
const section = useTemplateRef<InstanceType<typeof Section>>('section');
const StartContent: FunctionalComponent = () => props.startContent;
const CenterContent: FunctionalComponent = () => props.centerContent;
const EndContent: FunctionalComponent = () => props.endContent;
const hasStartContent = computed(() => slots.start != null || props.startContent != null);
const hasCenterContent = computed(() => slots.center != null || props.centerContent != null);
const hasEndContent = computed(() => slots.end != null || props.endContent != null);
const hasBottomDivider = computed(() => props.dividers?.includes('bottom') ?? false);

defineExpose({el: computed(() => section.value?.el ?? null)});

// ---------------------------------------------------------------------------
// spacing step → token
// ---------------------------------------------------------------------------
const SPACING_TOKEN: Record<string, string> = {
  '0': 'var(--spacing-0)',
  '0.5': 'var(--spacing-0-5)',
  '1': 'var(--spacing-1)',
  '1.5': 'var(--spacing-1-5)',
  '2': 'var(--spacing-2)',
  '3': 'var(--spacing-3)',
  '4': 'var(--spacing-4)',
  '5': 'var(--spacing-5)',
  '6': 'var(--spacing-6)',
  '8': 'var(--spacing-8)',
  '10': 'var(--spacing-10)',
};
function gapToken(step: SpacingStep): string {
  return SPACING_TOKEN[String(step)] ?? 'var(--spacing-1)';
}
const gapValue = computed(() => gapToken(props.gap));

/** 官方 edgeCompInsetForSize（三档同值）。 */
const EDGE_INSET = 'calc(var(--container-padding-inline-start, var(--spacing-4)) - var(--spacing-2))';

const gapStyle = computed<CSSProperties>(
  () => ({'--astryx-toolbar-gap': gapValue.value}) as CSSProperties,
);

/** 官方 edgeCompSlot.inset + dynamicStyles.sideLaneBasis 的内联变量（5 个自定义属性）。 */
const laneStyle = computed<CSSProperties>(() => {
  const amount = EDGE_INSET;
  return {
    '--astryx-toolbar-gap': gapValue.value,
    '--astryx-toolbar-lane-basis': amount,
    '--astryx-toolbar-lane-basis-min': amount,
    '--astryx-toolbar-lane-basis-double': `calc(2 * ${amount})`,
    '--astryx-toolbar-edge-inset-start': `calc(-1 * ${amount})`,
    '--astryx-toolbar-edge-inset-end': `calc(-1 * ${amount})`,
  } as CSSProperties;
});
/** 2-lane 的 lane：官方只应用 edgeCompSlot.inset（2 个负 margin 变量）+ gap。 */
const edgeOnlyStyle = computed<CSSProperties>(() => {
  const amount = EDGE_INSET;
  return {
    '--astryx-toolbar-gap': gapValue.value,
    '--astryx-toolbar-edge-inset-start': `calc(-1 * ${amount})`,
    '--astryx-toolbar-edge-inset-end': `calc(-1 * ${amount})`,
  } as CSSProperties;
});
/** 官方 2-lane 的两个 lane 始终应用 edgeCompSlot.inset（2 个变量）+ gap。 */
const startLaneStyle = computed<CSSProperties>(() => edgeOnlyStyle.value);
const endLaneStyle = computed<CSSProperties>(() => edgeOnlyStyle.value);

// ---------------------------------------------------------------------------
// 键盘导航（官方 useInternalListFocus + oneTabStopAmong）
// ---------------------------------------------------------------------------
const TOOLBAR_ITEMS = 'button, input, a[href], [tabindex]';
const TOOLBAR_BOUNDARY = '[role="toolbar"], [popover]';

const {listRef, handleKeyDown, handleFocus} = useInternalListFocus<HTMLDivElement>({
  itemSelector: TOOLBAR_ITEMS,
  boundarySelector: TOOLBAR_BOUNDARY,
  get orientation() {
    return props.orientation;
  },
  hasRovingTabIndex: true,
  hasCaretGuard: true,
  tabStopOrder: oneTabStopAmong(TOOLBAR_ITEMS, TOOLBAR_BOUNDARY),
});

function setToolbarEl(el: unknown): void {
  listRef.value = isHTMLElement(el) ? (el as HTMLDivElement) : null;
}

const hint = useKeyboardHint(() => ({orientation: props.orientation}));
const {hintElement} = hint;

const watchesWrap = computed(() => hasBottomDivider.value && (
  hasCenterContent.value || (hasStartContent.value && hasEndContent.value && props.orientation !== 'vertical')
));
const wrapped = ref(false);

watch([listRef, watchesWrap], ([row, enabled], _previous, onCleanup) => {
  if (row == null || !enabled) {
    wrapped.value = false;
    return;
  }
  onCleanup(observeResize(row, () => {
    const lanes = Array.from(row.children).slice(0, 3)
      .map(lane => lane.getBoundingClientRect())
      .filter(box => box.height > 0);
    wrapped.value = lanes.length > 1 &&
      Math.max(...lanes.map(box => box.top)) >= Math.min(...lanes.map(box => box.bottom));
  }));
}, {flush: 'post'});

function callerHandler(...names: string[]): ((event: Event) => void) | undefined {
  const record = attrs as Record<string, unknown>;
  for (const name of names) {
    const handler = record[name];
    if (typeof handler === 'function') return handler as (event: Event) => void;
  }
  return undefined;
}
function handleToolbarKeyDown(event: KeyboardEvent): void {
  callerHandler('onKeydown', 'onKeyDown')?.(event);
  if (event.defaultPrevented) return;
  hint.onKeyDown(event);
  handleKeyDown(event);
}
function handleToolbarFocus(event: FocusEvent): void {
  callerHandler('onFocus')?.(event);
  if (event.defaultPrevented) return;
  hint.onFocus(event);
  handleFocus(event);
}
function handleToolbarBlur(event: FocusEvent): void {
  callerHandler('onBlur')?.(event);
  if (!event.defaultPrevented) hint.onBlur(event);
}

// ---------------------------------------------------------------------------
// 属性 / 类
// ---------------------------------------------------------------------------
const callerStyle = computed(() => attrs.style as XStyle);

const toolbarAttrs = computed(() => {
  const {
    class: _class,
    style: _style,
    onKeydown: _a,
    onKeyDown: _b,
    onFocus: _c,
    onBlur: _d,
    role: _e,
    'aria-label': _f,
    'aria-orientation': _g,
    ...rest
  } = attrs as Record<string, unknown> & {class?: unknown; style?: unknown};
  const {class: _themedClass, ...themedAttrs} = themedData.value;
  return {...themedAttrs, ...rest};
});

const themedData = computed(() => themeProps('toolbar', {size: props.size}));
const toolbarClass = computed(() =>
  cx(
    themedData.value.class,
    hasCenterContent.value ? 'astryx-toolbar--three-lane' : 'astryx-toolbar--flex',
    // 官方：只有 **非三栏** 的 vertical 才切换 `flex-direction: column`
    // （styles.vertical）；三栏 vertical 只叠加 verticalThreeLane（align-items:stretch），
    // 三条 lane 仍并排。旧实现无条件加 --vertical → 三栏被竖排（L5 800×84 vs 44）。
    props.orientation === 'vertical' && !hasCenterContent.value && 'astryx-toolbar--vertical',
    hasCenterContent.value && props.orientation === 'vertical' && 'astryx-toolbar--three-lane-vertical',
  ),
);
const toolbarStyle = computed<CSSProperties>(() => {
  const style: Record<string, string> = {
    '--astryx-toolbar-gap': gapValue.value,
  };
  if (hasBottomDivider.value && !(watchesWrap.value && wrapped.value)) {
    style['--astryx-toolbar-tab-indicator-bottom'] =
      'calc(-1 * (var(--spacing-2) + 1px))';
  }
  return toStyle(style as CSSProperties, callerStyle.value) as CSSProperties;
});

const startLaneClass = computed(() => 'astryx-toolbar__start astryx-toolbar__side');
const endSideLaneClass = computed(() => 'astryx-toolbar__end astryx-toolbar__side');
const centerLaneClass = computed(() => 'astryx-toolbar__center');
const startOnlyClass = computed(() =>
  cx(
    'astryx-toolbar__start',
    !hasEndContent.value && 'astryx-toolbar__start--only',
    hasEndContent.value && props.orientation !== 'vertical'
      ? 'astryx-toolbar__start--two-lane'
      : props.orientation === 'horizontal' && 'astryx-toolbar__start--folds',
  ),
);
const endOnlyClass = computed(() =>
  cx(
    'astryx-toolbar__end',
    hasStartContent.value && props.orientation !== 'vertical' && 'astryx-toolbar__end--two-lane',
    !hasStartContent.value && 'astryx-toolbar__end--only',
  ),
);

</script>

<style>
@layer astryx-base {
  /* ---- 根：2-lane / 3-lane / vertical ---- */
  .astryx-toolbar {
    min-height: var(--size-element-sm);
    gap: var(--astryx-toolbar-gap);
  }

  .astryx-toolbar--flex {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
  }

  .astryx-toolbar--three-lane {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
  }

  .astryx-toolbar--vertical {
    flex-direction: column;
    flex-wrap: nowrap;
    align-items: stretch;
  }

  .astryx-toolbar--three-lane-vertical {
    align-items: stretch;
  }

  /* ---- slots ---- */
  .astryx-toolbar__start {
    display: flex;
    align-items: center;
    /* 官方每个 lane 都叠加 dynamicStyles.gap(gapVar)（lane 自己的 gap，不是只靠根）。 */
    gap: var(--astryx-toolbar-gap);
  }

  .astryx-toolbar__center {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: var(--astryx-toolbar-gap);
    flex-grow: 1000;
    flex-shrink: 1;
    flex-basis: min-content;
    min-width: 0;
    max-width: max-content;
  }

  .astryx-toolbar__side {
    flex-grow: 1;
    flex-shrink: 1;
    flex-wrap: wrap;
    gap: var(--astryx-toolbar-gap);
    min-width: fit-content;
    min-width: -webkit-fit-content;
    /* 官方 dynamicStyles.sideLaneBasis：默认 0px；只有 lane 的首/末子带
       data-astryx-edge-comp 时才用 edgeCompInset 抵回负 margin 占掉的宽度。 */
    flex-basis: 0px;
  }

  .astryx-toolbar__side:has(> [data-astryx-edge-comp]:first-child) {
    flex-basis: var(--astryx-toolbar-lane-basis, 0px);
  }

  .astryx-toolbar__side:has(> [data-astryx-edge-comp]:last-child) {
    flex-basis: var(--astryx-toolbar-lane-basis, 0px);
  }

  .astryx-toolbar__side:has(> [data-astryx-edge-comp]:first-child):has(
      > [data-astryx-edge-comp]:last-child
    ) {
    flex-basis: var(--astryx-toolbar-lane-basis-double, 0px);
  }

  .astryx-toolbar__end {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: var(--astryx-toolbar-gap);
  }

  /* twoLane / twoLaneEnd / startOnly / startFolds / twoLaneStart / endOnly */
  .astryx-toolbar__end--two-lane {
    flex-wrap: wrap;
    min-width: fit-content;
    min-width: -webkit-fit-content;
    flex-grow: 1;
  }

  .astryx-toolbar__start--only {
    flex: 1 1 0%;
  }

  /* 官方 startFolds / twoLaneStart 的 flex 属性都只在
     `:has(> .astryx-overflow-list)` 条件下生效（默认 null），不能无条件写：
     无条件 flex-grow 会让 start lane 吃掉整行（L5：起始 lane 723px 而非 23px）。 */
  .astryx-toolbar__start--folds:has(> .astryx-overflow-list) {
    flex-grow: 1;
    flex-basis: 0%;
    min-width: 0;
  }

  .astryx-toolbar__start--two-lane {
    flex-wrap: wrap;
    min-width: fit-content;
    min-width: -webkit-fit-content;
  }

  .astryx-toolbar__start--two-lane:has(> .astryx-overflow-list) {
    flex-wrap: nowrap;
    min-width: 0;
    flex-grow: 1000000;
    flex-basis: 0%;
  }

  /* 官方 `endOnly`(margin-inline-start:auto) 总被后应用的 edgeCompSlot.inset
     覆盖（StyleX 同属性「后者整体胜出」：inset 的 marginInlineStart 是
     default:null + :has 条件），因此官方 DOM 上该声明实际不存在 →
     end-only 时 lane 仍在行首（space-between 单子项靠左）。这里不写 auto。 */

  /* ---- edge compensation（官方 edgeCompSlot.inset + :has 检测） ---- */
  .astryx-toolbar__start:has(> [data-astryx-edge-comp]:first-child),
  .astryx-toolbar__center:has(> [data-astryx-edge-comp]:first-child),
  .astryx-toolbar__side:has(> [data-astryx-edge-comp]:first-child) {
    margin-inline-start: var(--astryx-toolbar-edge-inset-start, 0px);
  }

  .astryx-toolbar__end:has(> [data-astryx-edge-comp]:last-child),
  .astryx-toolbar__center:has(> [data-astryx-edge-comp]:last-child),
  .astryx-toolbar__side:has(> [data-astryx-edge-comp]:last-child) {
    margin-inline-end: var(--astryx-toolbar-edge-inset-end, 0px);
  }

  /* ---- tabIndicatorBottom（底部分隔线时把 Tab indicator 下拉到 rail） ---- */
  .astryx-toolbar[style*='--astryx-toolbar-tab-indicator-bottom'] {
    --_tab-indicator-bottom: var(--astryx-toolbar-tab-indicator-bottom);
  }
}
</style>
