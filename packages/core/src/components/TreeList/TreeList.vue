<template>
  <div v-bind="rootProps" @keydown="handleRootKeyDown">
    <div v-if="hasHeader" :id="headerId" class="astryx-tree-list__header">
      <slot v-if="hasHeaderSlot" name="header" />
      <RenderContent v-else :content="header" />
    </div>
    <ul
      ref="treeEl"
      role="tree"
      :aria-label="treeAriaLabel"
      :aria-labelledby="treeAriaLabelledBy"
      :class="listClass"
      @focusin="handleFocus">
      <TreeListItem
        v-for="(item, index) in items"
        :key="item.id"
        :item="item"
        :expanded-ids="expandedIds"
        :visible-ids="motion.visible.value"
        :exiting-ids="motion.exiting.value"
        :density="density"
        :variant="variant"
        :has-expandable-items="hasExpandableItems"
        :initial-tabbable-id="initialTabbableId"
        :nested-level="0"
        :is-last="index === items.length - 1"
        :ancestors-is-last="EMPTY_ANCESTORS"
        :pos-in-set="index + 1"
        :set-size="items.length"
        :onToggle="handleToggle" />
    </ul>
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/TreeList/TreeList.tsx（769 行）

/**
 * @file TreeList.vue
 * @input props：items / density / variant / header / animatedLayout / xstyle /
 *   className / style / data-testid / aria-label / aria-labelledby / onKeyDown；
 *   slots：header（优先于 header prop）
 * @output 根 `<div class="astryx-tree-list" data-density data-variant>` +
 *   可选 header 包裹（aria-labelledby 关联）+ `<ul role="tree">` 递归行
 * @position TreeList 家族入口；行/TreeListBranches/useTreeFocus 见同目录文件。
 *
 * DOM / 主题契约（逐字符对齐官方，parity:dom 为判据）：
 * - 根：`themeProps('tree-list', {density, variant})`（class + data-density/data-variant
 *   **默认值也输出**）；`isolation: isolate` 与两个公开 CSS 变量在样式层；
 * - header：`div.id` 关联 `ul[aria-labelledby]`；无 header 时回退 `aria-label`/`aria-labelledby`；
 * - 展开状态：`items[].isExpanded` 为种子 + 用户覆盖 Map（受控语义 = 数据即受控，
 *   覆盖表为非受控交互层；官方同款），改变时重算 `expandedIds`，
 *   收起父项若焦点在其子树内，焦点回退到该行（官方 useFocusLeavingChange 的最小等价）；
 * - roving tabindex：`findInitialTabbableId` 种子 + useTreeFocus 接管（挂载后修复、键盘移动）；
 * - 键盘：官方 onKeyDown prop 先跑，`preventDefault` 可拦截树模型；否则 target 在树内时
 *   交给 useTreeFocus（上下/左右/Home/End/Enter/Space/typeahead，RTL 镜像）。
 *
 * TEMP-PENDING（详见 README / docs/parity/TreeList.md）：
 * - 共享布局句柄负责展收，触摸设备可使用局部句柄。
 * - `useInteractionModalityTracking`（焦点环模态）与 `useTouchPresentation` 判定未移植，
 *   按压反馈用共享 press 控制器的最小等价；
 * - chevron 的 aria-label 使用共享翻译。
 */

import {
  computed,
  Fragment,
  h,
  nextTick,
  ref,
  shallowRef,
  useAttrs,
  useId,
  useSlots,
  watch,
  type CSSProperties,
  type FunctionalComponent,
  type VNodeArrayChildren,
} from 'vue';
import {cx, themeProps, toStyle, type XStyle} from '../../utils';
import {activeElementFor} from '../../composables/nodeType';
import TreeListItem from './TreeListItem';
import {collectExpandedKeys, findInitialTabbableId, isRenderable} from './treeListUtils';
import {useTreeFocusInternal} from './useTreeFocus';
import {useTreeExpansionMotion} from './useTreeExpansionMotion';
import type {
  TreeListContent,
  TreeListItemData,
  TreeListProps,
} from './TreeList.types';

defineOptions({name: 'AstryxTreeList', inheritAttrs: false});

const props = withDefaults(defineProps<TreeListProps>(), {
  density: 'balanced',
  variant: 'lineGuides',
  header: undefined,
  animatedLayout: undefined,
  xstyle: undefined,
  className: undefined,
  style: undefined,
  'data-testid': undefined,
  'aria-label': undefined,
  'aria-labelledby': undefined,
  onKeyDown: undefined,
});

const slots = useSlots();
const attrs = useAttrs() as Record<string, unknown>;

// 官方 devPropError：items 不是数组时在开发期报错（生产环境由类型保证）。
if (import.meta.env.DEV && !Array.isArray(props.items)) {
  throw new Error(
    'TreeList: `items` must be an array of items, for example ' +
      "[{id: 'docs', label: 'Docs'}]. TreeList does not read children.",
  );
}

const EMPTY_ANCESTORS: ReadonlyArray<boolean> = [];

// ---- header / aria 连线（官方 useId + isRenderable） ------------------------
const headerId = useId();
const hasHeaderSlot = computed(() => slots.header != null);
const hasHeader = computed(
  () => hasHeaderSlot.value || isRenderable(props.header),
);
// Vue 会把带连字符的 props 名归一化为 camelCase 键（`aria-label` → `ariaLabel`），
// 两类键都读，保证模板 `aria-label="…"` 与 `v-bind` 两种写法一致（同 Dialog 做法）。
function readHyphenatedProp(name: string): unknown {
  const raw = props as unknown as Record<string, unknown>;
  const camel = name.replace(/-(\w)/g, (_m, c: string) => c.toUpperCase());
  return raw[name] ?? raw[camel] ?? attrs[name] ?? attrs[camel];
}

const treeAriaLabel = computed(() =>
  hasHeader.value ? undefined : (readHyphenatedProp('aria-label') as string | undefined),
);
const treeAriaLabelledBy = computed(() =>
  hasHeader.value
    ? headerId
    : (readHyphenatedProp('aria-labelledby') as string | undefined),
);

// 官方 LayoutChangeSnapshot 的 header 内容渲染（ReactNode → Vue 内容）。
const RenderContent: FunctionalComponent<{content?: TreeListContent}> = (
  contentProps,
) => h(Fragment, null, [contentProps.content] as VNodeArrayChildren);

// ---- 展开状态（官方 expandedKeysFromProps + expandedKeysOverride） ----------
const expandedKeysFromProps = computed(
  () => new Set(collectExpandedKeys(props.items)),
);
const expandedKeysOverride = ref<Map<string, boolean>>(new Map());

const expandedIds = computed<Set<string>>(() => {
  const out = new Set<string>();
  const walk = (list: ReadonlyArray<TreeListItemData>): void => {
    for (const item of list) {
      if (item.children == null || item.children.length === 0) {
        continue;
      }
      const isExpanded = expandedKeysOverride.value.has(item.id)
        ? (expandedKeysOverride.value.get(item.id) ?? false)
        : expandedKeysFromProps.value.has(item.id);
      if (isExpanded) {
        out.add(item.id);
        walk(item.children);
      }
    }
  };
  walk(props.items);
  return out;
});

function handleToggle(id: string): void {
  const next = new Map(expandedKeysOverride.value);
  const isCurrentlyExpanded = next.has(id)
    ? (next.get(id) ?? false)
    : expandedKeysFromProps.value.has(id);
  next.set(id, !isCurrentlyExpanded);
  expandedKeysOverride.value = next;
}

const initialTabbableId = computed(() => findInitialTabbableId(props.items));
const hasExpandableItems = computed(() =>
  props.items.some(
    item => item.children != null && item.children.length > 0,
  ),
);

// ---- roving tabindex + APG 树键盘模型 --------------------------------------
const treeEl = shallowRef<HTMLElement | null>(null);
const motion = useTreeExpansionMotion(treeEl, expandedIds, () => props.animatedLayout);

// Enter/Space 激活：优先 treeitem 自己的行内动作（link/button），返回 true 表示已处理。
function activateItem(current: HTMLElement): boolean {
  // chevron 按钮带 `data-tree-toggle`，过滤它以免 Enter 变成切换展开。
  const candidates = current.querySelectorAll<HTMLElement>(
    'a[href], button:not([data-tree-toggle])',
  );
  for (const candidate of candidates) {
    if (candidate.closest('[role="treeitem"]') === current) {
      candidate.click();
      return true;
    }
  }
  return false;
}

const {handleKeyDown, handleFocus, takeTabStop} = useTreeFocusInternal({
  onToggleExpand: handleToggle,
  onActivate: (item: HTMLElement): boolean => activateItem(item),
  hasRovingTabIndex: true,
  // 行由 label 命名（AR1）；typeahead 匹配 label，而不是 chevron/start/description。
  matchLabelledBy: true,
  // 官方：正在收起（退场）的组里的行已不在树的键盘顺序里。
  itemSelector: '[role="treeitem"]:not([data-tree-exiting] *)',
}, treeEl);

// 收起父项时，若焦点在它的子树里，焦点回退到该行（官方 useFocusLeavingChange 的最小等价）。
watch(
  expandedIds,
  (next, previous) => {
    if (previous == null) {
      return;
    }
    const tree = treeEl.value;
    if (tree == null) {
      return;
    }
    const active = activeElementFor(tree);
    if (active == null || !tree.contains(active)) {
      return;
    }
    // 从焦点向上找「展开集合里有、刚刚被收起」的 role=group（由内向外收集）。
    const collapsing: string[] = [];
    for (
      let element = active.parentElement;
      element != null && element !== tree;
      element = element.parentElement
    ) {
      const id = element.parentElement?.dataset.treeId;
      if (
        element.getAttribute('role') === 'group' &&
        id != null &&
        previous.has(id)
      ) {
        collapsing.unshift(id);
      }
    }
    // 最外层收起的行：它里面更深的行随它一起走。
    const id = collapsing.find(candidate => !next.has(candidate));
    if (id == null) {
      return;
    }
    const focusBefore = active;
    void nextTick(() => {
      const root = treeEl.value;
      if (root == null) {
        return;
      }
      const current = activeElementFor(root);
      // 焦点已被用户移走（被收起的行卸载后焦点会落到 body，属正常）。
      if (
        current != null &&
        current !== focusBefore &&
        current !== root.ownerDocument.body &&
        !root.contains(current)
      ) {
        return;
      }
      const row = root.querySelector<HTMLElement>(
        `[data-tree-id="${CSS.escape(id)}"]`,
      );
      if (row == null) {
        return;
      }
      row.focus();
      // 焦点移入的行持有树的唯一 Tab stop（除非它禁用）。
      takeTabStop(row);
    });
  },
  {flush: 'pre'},
);

// ---- 根元素事件（官方 onKeyDown prop 先跑，可 preventDefault 拦截） ---------
function invokeCallerHandler(handler: unknown, event: KeyboardEvent): void {
  if (handler == null) {
    return;
  }
  if (Array.isArray(handler)) {
    for (const item of handler) {
      invokeCallerHandler(item, event);
    }
    return;
  }
  if (typeof handler === 'function') {
    (handler as (e: KeyboardEvent) => void)(event);
  }
}

function handleRootKeyDown(event: KeyboardEvent): void {
  // Vue 模板 `@keydown` → attrs.onKeydown；JSX 风格 `onKeyDown` 是声明 prop。
  invokeCallerHandler(props.onKeyDown, event);
  invokeCallerHandler(attrs.onKeyDown, event);
  invokeCallerHandler(attrs.onKeydown, event);
  if (event.defaultPrevented) {
    return;
  }
  const tree = treeEl.value;
  if (
    tree != null &&
    event.target instanceof Node &&
    tree.contains(event.target)
  ) {
    handleKeyDown(event);
  }
}

// ---- 根元素属性（官方 mergeProps 顺序：themeProps → stylex → className → style → restProps）
const rootEl = shallowRef<HTMLDivElement | null>(null);

const rootProps = computed<Record<string, unknown>>(() => {
  const themed = themeProps('tree-list', {
    density: props.density,
    variant: props.variant,
  });
  const {class: themedClass, ...themedData} = themed;
  const {
    class: callerClass,
    style: callerStyle,
    onKeyDown: _onKeyDown,
    onKeydown: _onKeydownLower,
    'aria-label': _ariaLabel,
    'aria-labelledby': _ariaLabelledBy,
    ariaLabel: _camelAriaLabel,
    ariaLabelledby: _camelAriaLabelledBy,
    dataTestid: _camelTestId,
    ...restAttrs
  } = attrs;
  const root: Record<string, unknown> = {};
  // 官方 restProps 最后展开（同名时覆盖 themeProps 反射；data-testid/className/style 除外）。
  Object.assign(root, themedData);
  Object.assign(root, restAttrs);
  const testId = readHyphenatedProp('data-testid');
  if (testId !== undefined) {
    root['data-testid'] = testId;
  }
  root.class = cx(themedClass, props.className, callerClass as string | undefined);
  const style = toStyle(
    props.xstyle as XStyle,
    props.style as XStyle,
    callerStyle as XStyle,
  );
  if (style !== undefined) {
    root.style = style as CSSProperties;
  }
  return root;
});

const listClass = 'astryx-tree-list__list';

defineExpose({el: rootEl});
</script>

<style>
@layer astryx-base {
  /* ==========================================================================
   * 官方 src/TreeList/TreeList.tsx styles（逐条转写）
   * ========================================================================== */
  .astryx-tree-list {
    position: relative;
    isolation: isolate;
    /* 每级缩进步长：公开、可主题化（theme 可在 tree-list 目标上改写）。
       TreeListItem 的行缩进与 TreeListBranches 的引导线都读它，保持对齐。 */
    --tree-list-indent: var(--spacing-4);
    /* 相邻行垂直间距：公开、可主题化（默认 2px）。 */
    --tree-list-row-gap: var(--spacing-0-5);
  }

  .astryx-tree-list__list {
    margin: 0;
    padding: 0;
    list-style-type: none;
  }

  .astryx-tree-list__header {
    margin-bottom: var(--spacing-2);
  }

  /* ==========================================================================
   * 官方 src/TreeList/TreeListBranches.tsx styles（逐条转写）
   * ========================================================================== */
  .astryx-tree-list__branch {
    height: 100%;
    top: 0;
    position: absolute;
    width: var(--spacing-5);
    z-index: 1;
    pointer-events: none;
  }

  .astryx-tree-list-guide {
    border-radius: 1px;
    inset-inline-start: 0;
    margin: auto;
    position: absolute;
    inset-inline-end: 0;
    width: 1px;
    background-color: var(--color-border-emphasized);
  }

  .astryx-tree-list-guide--full {
    height: calc(100% + 1px);
  }

  .astryx-tree-list-guide--last {
    height: calc(100% - var(--tree-list-row-gap, 0px) / 2);
  }

  /* ==========================================================================
   * 官方 src/TreeList/TreeListItem.tsx styles（逐条转写）
   * ========================================================================== */
  .astryx-tree-list__item {
    list-style-type: none;
    margin: 0;
    padding: 0;
    position: relative;
    width: 100%;
    /* 该 treeitem 有键盘焦点时的行 z-index（见 .astryx-tree-list-item）；
       每个嵌套 <li> 都重声明默认值，聚焦祖先不会抬起后代行。 */
    --_tree-focus-z: auto;
    /* treeitem 行是 roving-tabindex 的焦点持有者，原生焦点环由行内样式替代。 */
    outline: none;
  }

  .astryx-tree-list__item:focus-visible {
    --_tree-focus-z: 2;
  }

  .astryx-tree-list__group {
    margin: 0;
    padding: 0;
    list-style-type: none;
  }

  .astryx-tree-list__branches {
    padding-inline-start: var(--spacing-2);
  }

  .astryx-tree-list__row {
    position: relative;
    /* 行间距一半在上、一半在下；padding 不会塌陷，相邻行正好隔一个完整 gap。 */
    padding-block: calc(var(--tree-list-row-gap, 0px) / 2);
  }

  .astryx-tree-list-item {
    border-radius: var(--radius-element);
    display: flex;
    align-items: center;
    gap: var(--spacing-2);
    /* 行自己的 inline padding；每级缩进在内部 indentedContent 上，二者叠加。 */
    padding-inline: var(--spacing-2);
    overflow: hidden;
    position: relative;
    box-sizing: border-box;
    text-align: start;
    /* 焦点行抬到引导线之上（引导线 z-index:1），环不被线切过。 */
    z-index: var(--_tree-focus-z, auto);
    /* 共享焦点环（focusOutline.stylex.ts 的 published 形态，见 treeList.css）。 */
    outline: var(--_focus-outline, none);
    outline-offset: var(--_focus-outline-offset, 0);
  }

  /* 官方 focusWithinOrPublished：行内 treeitem（或其后代控件）键盘聚焦时
     直接以公开令牌画环（published 变量只覆盖非聚焦行/后代控件场景）。 */
  .astryx-tree-list-item:has(:focus-visible) {
    outline: var(--focus-outline-width) var(--focus-outline-style) var(--focus-outline-color);
    outline-offset: var(--focus-outline-offset);
  }

  .astryx-tree-list__item:focus-visible > .astryx-tree-list__row > .astryx-tree-list-item {
    z-index: 2;
  }

  /* densityStyles（行 padding + 正文排版） */
  .astryx-tree-list-item[data-density='compact'] {
    padding-block: var(--spacing-1);
    font-size: var(--text-body-size);
    line-height: var(--text-body-leading);
  }

  .astryx-tree-list-item[data-density='balanced'] {
    padding-block: var(--spacing-2);
    font-size: var(--text-body-size);
    line-height: var(--text-body-leading);
  }

  .astryx-tree-list-item[data-density='spacious'] {
    padding-block: var(--spacing-3);
    font-size: var(--text-body-size);
    line-height: var(--text-body-leading);
  }

  /* styles.interactive */
  .astryx-tree-list-item--interactive {
    cursor: pointer;
    transition-property: background-image;
    transition-duration: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
  }

  .astryx-tree-list-item[data-disabled='disabled'] {
    cursor: default;
    opacity: 0.5;
    pointer-events: none;
  }

  .astryx-tree-list-item[data-selected='selected'] {
    background-color: var(--color-accent-muted);
  }

  /* styles.indentedContent：每级缩进画在行盒内部（行仍是满宽）。 */
  .astryx-tree-list__indent {
    display: flex;
    flex: 1;
    min-width: 0;
    align-items: inherit;
    gap: inherit;
    padding-inline-start: var(--_tree-indent, 0px);
  }

  /* styles.invisibleButton / styles.invisibleAnchor（行内隐形动作） */
  .astryx-tree-list__action-button,
  .astryx-tree-list__action-link {
    cursor: inherit;
    font: inherit;
    color: inherit;
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
    text-align: start;
    outline: none;
  }

  .astryx-tree-list__action-link {
    text-decoration: none;
  }

  .astryx-tree-list__action-button:is(:disabled, [aria-disabled='true']),
  .astryx-tree-list__action-link:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }

  /* styles.content（无动作行的纯文本容器） */
  .astryx-tree-list__text {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
    text-align: start;
  }

  .astryx-tree-list-item-label {
    color: var(--color-text-primary);
  }

  .astryx-tree-list__description {
    color: var(--color-text-secondary);
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
  }

  .astryx-tree-list__start {
    flex-shrink: 0;
    display: flex;
    align-items: center;
  }

  .astryx-tree-list__end {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    margin-inline-start: auto;
  }

  /* styles.chevronContainer / styles.chevronButton（共同声明） */
  .astryx-tree-list-chevron {
    display: flex;
    align-items: center;
    justify-content: center;
    width: var(--spacing-4);
    height: var(--spacing-4);
    font-size: var(--spacing-4);
    cursor: pointer;
    color: var(--color-icon-secondary);
    border-radius: var(--radius-inner);
  }

  .astryx-tree-list-chevron:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }

  .astryx-tree-list__chevron-container {
    flex-shrink: 0;
    border-width: 0;
    border-style: none;
    background-color: transparent;
    padding: 0;
  }

  /* styles.chevronSvg：Icon 的 glyph 盒钉到 chevron 列（spacing-4），不跟随 Icon
     的 rem 尺寸；因此用更高特异度压过 Icon 自己的 [data-size] 尺寸规则。 */
  .astryx-tree-list-chevron
    .astryx-tree-list__chevron-icon.astryx-tree-list__chevron-icon {
    display: flex;
    width: var(--spacing-4);
    height: var(--spacing-4);
    font-size: var(--spacing-4);
    transition-property: transform;
    transition-duration: calc(var(--duration-fast) * (1 - var(--_astryx-reduced-motion, 0)));
    transition-timing-function: var(--ease-standard);
  }

  @media (prefers-reduced-motion: reduce) {
    .astryx-tree-list-chevron
      .astryx-tree-list__chevron-icon.astryx-tree-list__chevron-icon {
      transition-duration: 0s;
    }
  }

  /* styles.chevronExpanded / styles.chevronCollapsed（RTL 镜像折进同一 transform） */
  .astryx-tree-list-chevron[data-state='expanded']
    .astryx-tree-list__chevron-icon {
    transform: rotate(90deg);
  }

  .astryx-tree-list-chevron[data-state='collapsed']
    .astryx-tree-list__chevron-icon {
    transform: rotate(0deg);
  }

  :is([dir='rtl'] *)
    .astryx-tree-list-chevron[data-state='expanded']
    .astryx-tree-list__chevron-icon {
    transform: scaleX(-1) rotate(90deg);
  }

  :is([dir='rtl'] *)
    .astryx-tree-list-chevron[data-state='collapsed']
    .astryx-tree-list__chevron-icon {
    transform: scaleX(-1) rotate(0deg);
  }
}
</style>
