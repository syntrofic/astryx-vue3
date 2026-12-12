<template>
  <nav
    v-if="isVisible"
    ref="rootEl"
    v-bind="theme"
    :class="[rootClasses, props.className]"
    :style="toStyle(props.xstyle)"
    :aria-label="label"
    :data-testid="testId">
    <div v-if="hasPageSizeOptions" :class="pageSizeSelectorClass">
      <Selector
        :label="itemsPerPageLabel"
        is-label-hidden
        :options="pageSizeOptionStrings"
        :value="String(pageSize)"
        :size="buttonSize"
        :is-disabled="isDisabled"
        :width="PAGE_SIZE_SELECTOR_WIDTH"
        @change="handlePageSizeChange" />
    </div>
    <div
      v-bind="listTheme"
      :class="controlsClass"
      @pointerdown.capture="clearClickedFromPage"
      @keydown.capture="clearClickedFromPage">
      <PaginationButton
        v-if="showFirstLast"
        v-bind="{...itemTheme({first: 'first'}), ...controlProps(1, hasPrevious)}"
        :class="variant === 'compact' && 'astryx-pagination__compact-first'"
        :label="firstLabel"
        :aria-label="firstLabel"
        :tooltip="isDisabled || !hasPrevious ? undefined : firstLabel"
        variant="ghost"
        :size="buttonSize"
        :icon="iconNode('chevronsLeft')"
        is-icon-only
        :is-disabled="isDisabled || !hasPrevious" />
      <PaginationButton
        v-bind="{...itemTheme({first: showFirstLast ? undefined : 'first'}), ...controlProps(clampPage(linkPage - step), hasPrevious)}"
        :label="previousLabel"
        :aria-label="previousLabel"
        :tooltip="isDisabled || !hasPrevious ? undefined : previousLabel"
        variant="ghost"
        :size="buttonSize"
        :icon="iconNode('chevronLeft')"
        is-icon-only
        :is-disabled="isDisabled || !hasPrevious" />

      <template v-if="variant === 'pages' && totalPagesValue != null">
        <template v-for="(item, index) in pageRange" :key="item === '...' ? `ellipsis-${pageRange[index - 1]}-${pageRange[index + 1]}` : item">
          <span
            v-if="item === '...'"
            aria-hidden="true"
            :class="['astryx-pagination-ellipsis', ellipsisClasses]">…</span>
          <PaginationButton
            v-else
            v-bind="{...itemTheme({selected: item === currentPage ? 'selected' : null}), ...controlProps(item, true)}"
            :class="item === currentPage && 'astryx-pagination__active-page'"
            :label="goToPageLabel(item)"
            :aria-label="goToPageLabel(item)"
            :aria-current="item === currentPage ? 'page' : undefined"
            variant="ghost"
            :size="buttonSize"
            :is-disabled="isDisabled">{{ item }}</PaginationButton>
        </template>
      </template>

      <span v-else-if="variant === 'count' && totalItemsValue != null" :class="infoTextClass">
        <Text type="body" size="sm" color="secondary">{{ countLabel }}</Text>
      </span>

      <span v-else-if="variant === 'compact' && totalPagesValue != null" :class="infoTextClass">
        <Text type="body" size="sm" color="secondary">{{ compactLabel }}</Text>
      </span>

      <div
        v-else-if="variant === 'dots' && totalPagesValue != null"
        ref="dotsList"
        :class="dotsContainerClass"
        role="radiogroup"
        :aria-label="pageIndicatorsLabel"
        @keydown="handleDotsKeyDown"
        @focusin="handleDotsFocus">
        <button
          v-for="dot in totalPagesValue"
          :key="dot"
          type="button"
          role="radio"
          :data-page="dot"
          :aria-label="pageAnnounceLabel(dot)"
          :aria-checked="dot === currentPage"
          :tabindex="dot === currentPage ? 0 : -1"
          :aria-disabled="isDisabled || undefined"
          v-bind="dotTheme(dot === currentPage)"
          :class="dotClasses(dot === currentPage)"
          @mousedown.prevent
          @click="focusDot(dot, $event)" />
      </div>

      <span v-else-if="variant === 'input'" :class="inputGroupClass">
        <span
          aria-hidden="true"
          v-bind="inputLabelTheme"
          :class="inputLabelClasses">{{ inputLabelText }}</span>
        <NumberInput
          :label="goToPageInputLabel"
          is-label-hidden
          entry-error-behavior="complete"
          :value="inputCommittedValue"
          :onChange="handleInputCommit"
          :min="1"
          :max="totalPagesValue ?? undefined"
          is-integer-only
          :size="size"
          status-variant="tooltip"
          :onEntryErrorChange="handleEntryErrorChange"
          :width="inputWidth"
          :is-disabled="isInputDisabled"
          :data-testid="testId != null ? `${testId}-input` : undefined" />
        <span
          v-if="totalPagesValue != null"
          v-bind="inputTotalTheme"
          :class="inputTotalClasses">{{ ofTotalLabel }}</span>
      </span>

      <PaginationButton
        v-bind="{...itemTheme({last: showFirstLast ? undefined : 'last'}), ...controlProps(clampPage(linkPage + step), hasNext)}"
        :label="nextLabel"
        :aria-label="nextLabel"
        :tooltip="isDisabled || !hasNext ? undefined : nextLabel"
        variant="ghost"
        :size="buttonSize"
        :icon="iconNode('chevronRight')"
        is-icon-only
        :is-disabled="isDisabled || !hasNext" />
      <PaginationButton
        v-if="showFirstLast"
        v-bind="{...itemTheme({last: 'last'}), ...controlProps(totalPagesValue ?? currentPage, hasNext)}"
        :class="variant === 'compact' && 'astryx-pagination__compact-last'"
        :label="lastLabel"
        :aria-label="lastLabel"
        :tooltip="isDisabled || !hasNext ? undefined : lastLabel"
        variant="ghost"
        :size="buttonSize"
        :icon="iconNode('chevronsRight')"
        is-icon-only
        :is-disabled="isDisabled || !hasNext" />
    </div>
  </nav>
</template>

<script setup lang="ts">
import {getDataTestId} from '../../utils/getDataTestId';
import {focusOutlineStyles} from '../../utils/focusOutline';
import {computed, h, nextTick, onBeforeUnmount, ref, useTemplateRef, watch} from 'vue';
import {themeProps, toStyle} from '../../utils';
import {useAnnounce} from '../../composables/useAnnounce';
import {isHTMLElement} from '../../composables/nodeType';
import {focusForLastInput} from '../../utils/focusReturn';
import {useInteractionModalityTracking} from '../../utils/interactionModality';
import {useInternalListFocus} from '../../composables/useListFocus';
import {PaginationButton} from './PaginationButton';
import {Icon} from '../Icon';
import {NumberInput} from '../NumberInput';
import type {NumberInputEntryError} from '../NumberInput';
import {Selector} from '../Selector';
import {Text} from '../Text';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import english from '../../i18n/generated-english/Pagination/Pagination.generated';
import type {PaginationProps} from './Pagination.types';
import {generatePageRange, paginationStyleKey} from './paginationRange';

registerEnglishFallback(english);

/**
 * Pagination — 分页导航。
 *
 * 官方来源：`@astryxdesign/core@0.7.17 src/Pagination/Pagination.tsx`（1042 行）。
 * 已移植：`pages` / `count` / `compact` / `dots` / `input` / `none` 变体的 DOM、aria
 * （`aria-current="page"`、dots 的 `role=radiogroup`/`role=radio`/`aria-checked`）、
 * 键盘（按钮原生 + dots 的 roving tabindex 最小实现）、受控页码与 `getPageHref` 链接；
 * `input` 变体复用 `components/NumberInput`（隐藏 label + `statusVariant='tooltip'`
 * + 拒绝时加宽），`pageSizeOptions` 复用 `components/Selector`。
 */
defineOptions({name: 'Pagination', inheritAttrs: true});

const props = withDefaults(defineProps<PaginationProps>(), {
  // Vue 的布尔 prop 转型把「未传」变成 false；官方 `hasFirstLast ?? true`
  // 依赖 undefined，故显式保留 undefined（与 MoreMenu.isMenuOpen 同一处理）。
  hasFirstLast: undefined,
  variant: 'pages',
  siblingCount: 1,
  step: 1,
  size: 'md',
  isDisabled: false,
});

const testId = computed(() => getDataTestId(props) ?? props.testId);
const rootEl = useTemplateRef<HTMLElement>('rootEl');

// ===== i18n（官方 generated-english/Pagination 同名 key） =====
const t = useComponentTranslator();

const pageSize = computed(() =>
  props.pageSize != null && Number.isFinite(props.pageSize) ? Math.max(1, Math.floor(props.pageSize)) : 10,
);
const totalPagesValue = computed(() => {
  if (props.totalPages != null) return props.totalPages;
  if (props.totalItems != null) return Math.ceil(props.totalItems / pageSize.value);
  return undefined;
});
const totalItemsValue = computed(() => props.totalItems ?? null);
const controlledPage = computed(() => props.page ?? 1);
/** 官方 useOptimistic：点击后先乐观前进，受控页更新后收敛。 */
const optimisticPage = ref<number | null>(null);
const currentPage = computed(() => optimisticPage.value ?? controlledPage.value);
const clickedFromPage = ref<number | null>(null);
const linkPage = computed(() => clickedFromPage.value ?? currentPage.value);
let clickTimer: ReturnType<typeof setTimeout> | undefined;
let pageChange = 0;
const announce = useAnnounce();
const {listRef: dotsList, handleKeyDown: handleDotsKeyDown, handleFocus: updateDotsTabStop} = useInternalListFocus<HTMLDivElement>({
  itemSelector: 'button[data-page]',
  hasRovingTabIndex: true,
  reachesDisabledItems: true,
  orientation: 'horizontal',
  wrap: true,
});
const modality = useInteractionModalityTracking();
watch(dotsList, (node, _previous, onCleanup) => onCleanup(modality.ref(node)), {flush: 'post'});
function clearClickedFromPage(): void {
  if (clickTimer != null) clearTimeout(clickTimer);
  clickTimer = undefined;
  clickedFromPage.value = null;
}
onBeforeUnmount(() => {
  clearClickedFromPage();
  pageChange += 1;
});
const pageRange = computed(() =>
  totalPagesValue.value == null
    ? []
    : generatePageRange(currentPage.value, totalPagesValue.value, props.siblingCount),
);
const isVisible = computed(
  () =>
    !(totalItemsValue.value != null && totalItemsValue.value <= 0) &&
    !(totalPagesValue.value != null && totalPagesValue.value <= 0),
);
const hasPrevious = computed(() => currentPage.value > 1);
const hasNext = computed(() =>
  totalPagesValue.value != null
    ? currentPage.value < totalPagesValue.value
    : (props.hasMore ?? false),
);
const buttonSize = computed(() => (props.size === 'sm' ? 'sm' : 'md'));
const isSm = computed(() => props.size === 'sm');

const step = computed(() => (Number.isInteger(props.step) && props.step >= 1 ? props.step : 1));
const firstLabel = computed(() => t('@astryx.pagination.first'));
const lastLabel = computed(() => t('@astryx.pagination.last'));
const previousLabel = computed(() =>
  step.value > 1
    ? t('@astryx.pagination.previousBy', {step: step.value})
    : t('@astryx.pagination.previous'),
);
const nextLabel = computed(() =>
  step.value > 1
    ? t('@astryx.pagination.nextBy', {step: step.value})
    : t('@astryx.pagination.next'),
);
const label = computed(() => props.label ?? t('@astryx.pagination.label'));
const goToPageLabel = (pageNumber: number) =>
  t('@astryx.pagination.goToPage', {page: pageNumber});
const pageIndicatorsLabel = computed(() => t('@astryx.pagination.pageIndicators'));
const pageAnnounceLabel = (pageNumber: number) =>
  t('@astryx.pagination.pageAnnounce', {current: pageNumber});
const countLabel = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value + 1;
  const end = Math.min(currentPage.value * pageSize.value, totalItemsValue.value ?? 0);
  return t('@astryx.pagination.count', {
    from: start,
    to: end,
    total: totalItemsValue.value,
  });
});
const compactLabel = computed(() =>
  t('@astryx.pagination.pageOfTotal', {
    current: currentPage.value,
    total: totalPagesValue.value,
  }),
);

function clampPage(target: number): number {
  const lower = Math.max(target, 1);
  return totalPagesValue.value != null ? Math.min(lower, totalPagesValue.value) : lower;
}
function pageHref(pageNumber: number, isAvailable: boolean): string | undefined {
  const hrefPageSize = props.pageSize !== undefined || props.pageSizeOptions?.length ? pageSize.value : undefined;
  return isAvailable && !props.isDisabled ? props.getPageHref?.(pageNumber, hrefPageSize) : undefined;
}

const showFirstLast = computed(() => {
  const hasFirstLast =
    props.variant === 'input'
      ? (props.hasFirstLast ?? true)
      : props.variant === 'compact' && props.hasFirstLast === true;
  return hasFirstLast && totalPagesValue.value != null;
});

// ===== pageSizeOptions（官方 `hasPageSizeOptions` + Selector，宽 80px） =====
const PAGE_SIZE_SELECTOR_WIDTH = 80;
const hasPageSizeOptions = computed(
  () => props.pageSizeOptions != null && props.pageSizeOptions.length > 0,
);
const pageSizeOptionStrings = computed(() => (props.pageSizeOptions ?? []).map(opt => String(opt)));
const itemsPerPageLabel = computed(() => t('@astryx.pagination.itemsPerPage'));

// ===== input 变体（官方复用 NumberInput） =====
const inputLabelText = computed(() => props.pageLabel ?? t('@astryx.pagination.pageLabel'));
const goToPageInputLabel = computed(() => t('@astryx.pagination.goToPageInput'));
const ofTotalLabel = computed(() =>
  t('@astryx.pagination.ofTotalPages', {total: totalPagesValue.value}),
);
/** 官方 `inputCommittedValue = optimisticPage`：输入框展示已提交的页码。 */
const inputCommittedValue = computed(() => currentPage.value);
/** 无已知总页数（cursor/hasMore）时没有可夹取的范围，输入框禁用。 */
const isInputDisabled = computed(() => props.isDisabled || totalPagesValue.value == null);
/** 被拒绝的条目把页码框加宽以容纳状态图标。 */
const isPageEntryRejected = ref(false);
function handleEntryErrorChange(error: NumberInputEntryError | null): void {
  isPageEntryRejected.value = error != null;
}
const pageBoxWidth = computed(() =>
  isSm.value ? 'var(--size-element-sm)' : 'var(--size-element-md)',
);
const inputWidth = computed(() =>
  isPageEntryRejected.value
    ? `calc(${pageBoxWidth.value} + var(--spacing-10))`
    : pageBoxWidth.value,
);

const theme = computed(() => themeProps('pagination', {variant: props.variant, size: props.size}));
const listTheme = computed(() =>
  themeProps('pagination-list', {variant: props.variant, size: props.size}),
);
const rootClasses = paginationStyleKey('root');
const controlsClass = paginationStyleKey('controls');
const ellipsisClasses = computed(() =>
  [paginationStyleKey('ellipsis'), isSm.value && paginationStyleKey('ellipsisSm')]
    .filter(Boolean)
    .join(' '),
);
const infoTextClass = paginationStyleKey('infoText');
const dotsContainerClass = paginationStyleKey('dotsContainer');
const pageSizeSelectorClass = paginationStyleKey('pageSizeSelector');
const inputGroupClass = paginationStyleKey('inputGroup');
const inputLabelClasses = computed(() =>
  [paginationStyleKey('inputLabel'), isSm.value && paginationStyleKey('inputLabelSm')]
    .filter(Boolean)
    .join(' '),
);
const inputTotalClasses = computed(() =>
  [paginationStyleKey('inputTotal'), isSm.value && paginationStyleKey('inputTotalSm')]
    .filter(Boolean)
    .join(' '),
);
const inputLabelTheme = computed(() => themeProps('pagination-input-label', {size: props.size}));
const inputTotalTheme = computed(() => themeProps('pagination-input-total', {size: props.size}));

function itemTheme({selected, first, last}: {selected?: string | null; first?: string; last?: string}) {
  return themeProps('pagination-item', {selected: selected ?? null, first: first ?? null, last: last ?? null});
}
function dotTheme(isActive: boolean) {
  return themeProps('pagination-dot', {active: isActive ? 'active' : null, size: props.size});
}
function dotClasses(isActive: boolean) {
  return [
    // 官方 focusOutlineProps.focusVisible(styles.dot, …)。
    focusOutlineStyles.focusVisible,
    paginationStyleKey('dot'),
    isSm.value && paginationStyleKey('dotSm'),
    isActive && paginationStyleKey('dotActive'),
    props.isDisabled && paginationStyleKey('dotDisabled'),
  ]
    .filter(Boolean)
    .join(' ');
}

function iconNode(name: 'chevronLeft' | 'chevronRight' | 'chevronsLeft' | 'chevronsRight') {
  return h(Icon, {
    icon: name,
    size: isSm.value ? 'sm' : 'md',
    class: paginationStyleKey('rtlMirror'),
  });
}

async function handlePageChange(target: number): Promise<void> {
  if (props.isDisabled) return;
  const change = ++pageChange;
  optimisticPage.value = target;
  try {
    props.onChange?.(target);
    announce(totalPagesValue.value == null
      ? pageAnnounceLabel(target)
      : t('@astryx.pagination.pageOfTotal', {current: target, total: totalPagesValue.value}));
    await props.changeAction?.(target);
  } finally {
    await nextTick();
    if (change === pageChange) optimisticPage.value = null;
  }
}

function handlePageSizeChange(value: string | null) {
  props.onPageSizeChange?.(Number(value));
  return handlePageChange(1);
}

function handleInputCommit(nextPage: number | null) {
  if (nextPage == null || props.isDisabled || nextPage === currentPage.value) return;
  return handlePageChange(nextPage);
}

function selectDot(pageNumber: number) {
  if (Number.isFinite(pageNumber) && pageNumber !== currentPage.value) {
    return handlePageChange(pageNumber);
  }
}

function handleDotsFocus(event: FocusEvent) {
  updateDotsTabStop(event);
  const dot = isHTMLElement(event.target) ? event.target.closest<HTMLElement>('button[data-page]') : null;
  if (dot) return selectDot(Number(dot.dataset.page));
}

function focusDot(pageNumber: number, event: MouseEvent) {
  if (isHTMLElement(event.currentTarget)) focusForLastInput(event.currentTarget);
  return selectDot(pageNumber);
}

function controlProps(pageNumber: number, isAvailable: boolean) {
  const href = pageHref(pageNumber, isAvailable);
  return {
    as: props.as,
    href,
    onClick(event: MouseEvent) {
      if (!isAvailable || props.isDisabled) return;
      if (href != null) {
        const link = event.currentTarget;
        const target = isHTMLElement(link) ? link.getAttribute('target') : null;
        if ((isHTMLElement(link) && link.matches('a:not([href])')) ||
          event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
          (target && target.toLowerCase() !== '_self')) return;

        if (clickTimer != null) clearTimeout(clickTimer);
        // Keep the clicked URL stable until the browser follows it.
        clickedFromPage.value = linkPage.value;
        clickTimer = setTimeout(clearClickedFromPage, 0);
      }
      return handlePageChange(pageNumber);
    },
  };
}

defineExpose({el: rootEl});
</script>

<style>
@layer astryx-base {
  /* src/Pagination/Pagination.tsx :: root */
  .astryx-pagination__root {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--spacing-4);
  }

  /* src/Pagination/Pagination.tsx :: controls */
  .astryx-pagination__controls {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--spacing-1);
    min-width: 0;
  }

  /* src/Pagination/Pagination.tsx :: compactFirst */
  .astryx-pagination__compact-first {
    margin-inline-end: calc(-1 * var(--spacing-1));
  }

  /* src/Pagination/Pagination.tsx :: compactLast */
  .astryx-pagination__compact-last {
    margin-inline-start: calc(-1 * var(--spacing-1));
  }

  /* src/Pagination/Pagination.tsx :: ellipsis */
  .astryx-pagination__ellipsis {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: var(--size-element-md);
    min-height: var(--size-element-md);
    color: var(--color-text-secondary);
    font-size: var(--text-label-size);
    line-height: var(--text-label-leading);
    user-select: none;
  }

  /* src/Pagination/Pagination.tsx :: ellipsisSm */
  .astryx-pagination__ellipsis-sm {
    min-width: var(--size-element-sm);
    min-height: var(--size-element-sm);
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
  }

  /* src/Pagination/Pagination.tsx :: infoText */
  .astryx-pagination__info-text {
    display: flex;
    align-items: center;
    white-space: nowrap;
  }

  /* src/Pagination/Pagination.tsx :: dotsContainer */
  .astryx-pagination__dots-container {
    display: flex;
    align-items: center;
    gap: var(--spacing-1);
  }

  /* src/Pagination/Pagination.tsx :: dot */
  .astryx-pagination__dot {
    position: relative;
    cursor: pointer;
    width: var(--spacing-2);
    height: var(--spacing-2);
    border-width: 0;
    border-style: none;
    padding: 0;
    border-radius: 50%;
    background-color: var(--color-neutral);
    cursor: pointer;
    transition-property: background-color;
    transition-duration: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
  }

  @media (prefers-reduced-motion: reduce) {
    .astryx-pagination__dot {
      transition-duration: 0s;
    }
  }

  /* src/Pagination/Pagination.tsx :: dotSm */
  .astryx-pagination__dot-sm {
    width: var(--spacing-1-5);
    height: var(--spacing-1-5);
  }

  /* src/Pagination/Pagination.tsx :: dotActive */
  .astryx-pagination__dot-active {
    background-color: var(--color-accent);
  }

  /* src/Pagination/Pagination.tsx :: dotDisabled */
  .astryx-pagination__dot-disabled {
    cursor: default;
    opacity: 0.5;
  }

  /* src/Pagination/Pagination.tsx :: activePage
     官方用 xstyle 把 activePage 原子合并进 Button（原子注册在 Button 之后 → 胜出）。
     我们拼成普通类，但 Button 的 `.astryx-button[data-variant='ghost']`
     （0,2,0，transparent）会压过单类（0,1,0）。按 docs/02 §15「用复合选择器
     表达覆盖方向」，限定在 Button 稳定类上（0,2,0），显式声明「Button 上的
     activePage 覆盖 ghost 背景」，不依赖样式表拼接顺序。 */
  .astryx-button.astryx-pagination__active-page {
    background-color: var(--color-neutral);
    font-weight: var(--font-weight-medium);
  }

  /* src/Pagination/Pagination.tsx :: inputGroup */
  .astryx-pagination__input-group {
    display: inline-flex;
    align-items: center;
    gap: var(--spacing-1);
    white-space: nowrap;
  }

  /* src/Pagination/Pagination.tsx :: inputLabel */
  .astryx-pagination__input-label {
    color: var(--color-text-secondary);
    font-size: var(--text-label-size);
    line-height: var(--text-label-leading);
    user-select: none;
  }

  /* src/Pagination/Pagination.tsx :: inputLabelSm */
  .astryx-pagination__input-label-sm {
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
  }

  /* src/Pagination/Pagination.tsx :: inputTotal */
  .astryx-pagination__input-total {
    color: var(--color-text-secondary);
    font-size: var(--text-label-size);
    line-height: var(--text-label-leading);
    user-select: none;
  }

  /* src/Pagination/Pagination.tsx :: inputTotalSm */
  .astryx-pagination__input-total-sm {
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
  }

  /* src/Pagination/Pagination.tsx :: pageSizeSelector */
  .astryx-pagination__page-size-selector {
    display: flex;
    align-items: center;
    gap: var(--spacing-2);
  }

  /* src/Pagination/Pagination.tsx :: disabled */
  .astryx-pagination__disabled {
    opacity: 0.5;
    pointer-events: none;
  }

  .astryx-pagination__dot:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }

  /* src/utils/rtlStyles.ts :: mirror（Pagination.tsx 的首/前/后/末 4 个方向
     chevron 都带 rtlStyles.mirror，类由 iconNode() 统一加） */
  .astryx-pagination__rtl-mirror:is([dir='rtl'] *) {
    transform: scaleX(-1);
  }

}
</style>
