// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from @astryxdesign/core@0.7.17 src/hooks/useTreeFocus.ts.

/**
 * @file useTreeFocus.ts
 * @input Options and a tree container bound to the returned Vue `treeRef`.
 * @output Public keyboard and focus helpers, plus internal TreeList tab-stop management.
 * @position WAI-ARIA tree navigation and roving tabindex.
 *
 * 行为逐条对齐官方：
 * - ArrowDown / ArrowUp：可见 treeitem 线性移动（跳过 disabled，不循环）；
 * - ArrowRight：折叠父 → 展开；展开父 → 第一个子；叶子 → 无操作；
 * - ArrowLeft：展开父 → 收起；否则 → 最近的上层 treeitem；
 * - Home / End：第一个 / 最后一个可见 treeitem；
 * - Enter / Space：先 onActivate（行内原生链接/按钮），未处理则父项切换展开；
 * - 可打印字符：typeahead（`matchLabelledBy` 时匹配 aria-labelledby 文本，即 label）；
 * - RTL：水平方向键交换逻辑（读 computed direction）；
 * - hasRovingTabIndex：恰好一个可见、启用的 treeitem 带 tabindex="0"；挂载时保留已有的
 *   `tabindex="0"` 种子，之后由键盘移动 / focus 同步接管；`takeTabStop` 供 TreeList
 *   在收起父项、焦点回退到该行时手动移交 tab stop。
 *
 * TEMP-PENDING：官方 TreeList 还叠了 `useInteractionModalityTracking` /
 *   `useFocusLeavingChange` / `useAnimatedLayout` 等子系统；键盘/roving 部分与本文件
 *   等价，其余见 README 的 TEMP-PENDING 表。
 */

import {getCurrentInstance, getCurrentScope, onScopeDispose, onUpdated, shallowRef, toValue, watch,
  type MaybeRefOrGetter, type Ref} from 'vue';
import {isRtlElement} from '../../composables/isRtlElement';
import {activeElementFor} from '../../composables/nodeType';
import {
  findTypeaheadMatch,
  isShortcutChord,
  nextTypeaheadBuffer,
} from './typeaheadMatch';

/** Keys handled by the tree keyboard model (used to gate typeahead). */
const NAVIGATION_KEYS = new Set([
  'ArrowDown',
  'ArrowUp',
  'ArrowRight',
  'ArrowLeft',
  'Home',
  'End',
  'Enter',
  ' ',
]);

/** Default reset delay for the typeahead buffer. */
const DEFAULT_TYPEAHEAD_RESET_MS = 500;

export interface UseTreeFocusOptions {
  /** Selector for treeitems within the tree. @default '[role="treeitem"]' */
  itemSelector?: string;
  /** A treeitem matched by `itemSelector` is disabled（默认读 data-tree-disabled / aria-disabled）。 */
  isItemDisabled?: (item: HTMLElement) => boolean;
  /** 读取 1-based 嵌套层级。@default 读 aria-level（缺省 1） */
  getLevel?: (item: HTMLElement) => number;
  /** 是否展开的父项。@default `aria-expanded === 'true'` */
  isExpanded?: (item: HTMLElement) => boolean;
  /** 是否收起的父项。@default `aria-expanded === 'false'` */
  isCollapsed?: (item: HTMLElement) => boolean;
  /** 读取 treeitem 的稳定 id。@default 读 data-tree-id */
  getItemId?: (item: HTMLElement) => string | undefined;
  /** 展开/收起（ArrowRight 折叠父项、ArrowLeft 展开父项、Enter/Space 父项回退）。 */
  onToggleExpand?: (id: string) => void;
  /** Enter/Space 激活；返回 true 表示已处理（如点击了行内链接/按钮）。 */
  onActivate?: (
    item: HTMLElement,
    id: string | undefined,
  ) => boolean | undefined;
  /** 是否启用 typeahead。@default true */
  typeahead?: boolean;
  /** typeahead buffer 重置延迟 ms。@default 500 */
  typeaheadResetMs?: number;
  /** 通知焦点移动（官方 onActiveChange）。 */
  onActiveChange?: (id: string | undefined) => void;
  /** roving tabindex 所有权。@default false */
  hasRovingTabIndex?: boolean;
}

export interface UseTreeFocusReturn<T extends HTMLElement = HTMLElement> {
  treeRef: Ref<T | null>;
  handleKeyDown: (e: KeyboardEvent) => void;
  handleFocus: (e?: FocusEvent) => void;
  focusFirst: () => void;
  focusLast: () => void;
}

type InternalTreeOptions = UseTreeFocusOptions & {
  /** Match the text referenced by `aria-labelledby` for TreeList rows. */
  matchLabelledBy?: boolean;
};

type ExternalTreeRefOptions<T extends HTMLElement> = InternalTreeOptions & {treeEl: Ref<T | null>};
type InternalTreeFocus<T extends HTMLElement> = UseTreeFocusReturn<T> & {takeTabStop: (item: HTMLElement) => void};

/**
 * The text typeahead matches against. With `matchLabelledBy`, the row's
 * `aria-labelledby` text (the label alone) when it has one.
 */
function itemLabelText(item: HTMLElement, matchLabelledBy: boolean): string {
  const labelledBy = matchLabelledBy
    ? item.getAttribute('aria-labelledby')
    : null;
  if (labelledBy != null) {
    const label = labelledBy
      .split(/\s+/)
      .map(id => item.ownerDocument.getElementById(id)?.textContent ?? '')
      .join(' ')
      .trim();
    if (label !== '') {
      return label;
    }
  }
  return (item.textContent ?? '').trim();
}

export function useTreeFocus<T extends HTMLElement = HTMLElement>(options: ExternalTreeRefOptions<T>): InternalTreeFocus<T>;
export function useTreeFocus<T extends HTMLElement = HTMLElement>(options?: MaybeRefOrGetter<UseTreeFocusOptions>): UseTreeFocusReturn<T>;
export function useTreeFocus<T extends HTMLElement = HTMLElement>(
  options: MaybeRefOrGetter<InternalTreeOptions & {treeEl?: Ref<T | null>}> = {},
): UseTreeFocusReturn<T> {
  const {treeEl} = toValue(options);
  if (treeEl) return useTreeFocusInternal(options, treeEl);
  const {takeTabStop: _takeTabStop, ...result} = useTreeFocusInternal<T>(
    () => ({...toValue(options), matchLabelledBy: false}),
  );
  return result;
}

export function useTreeFocusInternal<T extends HTMLElement>(
  options: MaybeRefOrGetter<InternalTreeOptions>,
  treeRef: Ref<T | null> = shallowRef<T | null>(null),
): InternalTreeFocus<T> {
  const readOptions = () => toValue(options);
  const itemSelector = () => readOptions().itemSelector ?? '[role="treeitem"]';

  const typeaheadState: {buffer: string; timer: ReturnType<typeof setTimeout> | null} = {
    buffer: '',
    timer: null,
  };

  /** Visible treeitems in DOM order (collapsed subtrees are not rendered). */
  function getItems(): HTMLElement[] {
    const root = treeRef.value;
    if (root == null) {
      return [];
    }
    return Array.from(root.querySelectorAll<HTMLElement>(itemSelector()));
  }

  function itemDisabled(el: HTMLElement): boolean {
    const {isItemDisabled} = readOptions();
    return isItemDisabled
      ? isItemDisabled(el)
      : el.dataset.treeDisabled != null ||
          el.getAttribute('aria-disabled') === 'true';
  }

  function levelOf(el: HTMLElement): number {
    const {getLevel} = readOptions();
    return getLevel
      ? getLevel(el)
      : Number(el.getAttribute('aria-level') ?? '1');
  }

  function expandedOf(el: HTMLElement): boolean {
    const {isExpanded} = readOptions();
    return isExpanded
      ? isExpanded(el)
      : el.getAttribute('aria-expanded') === 'true';
  }

  function collapsedOf(el: HTMLElement): boolean {
    const {isCollapsed} = readOptions();
    return isCollapsed
      ? isCollapsed(el)
      : el.getAttribute('aria-expanded') === 'false';
  }

  function idOf(el: HTMLElement): string | undefined {
    const {getItemId} = readOptions();
    return getItemId ? getItemId(el) : el.dataset.treeId;
  }

  // --- Roving tabindex ownership (opt-in via `hasRovingTabIndex`) -------------

  /** Set `tabindex` on a treeitem, but only when it differs (avoids redundant DOM writes). */
  function setTabIndex(el: HTMLElement, value: 0 | -1): void {
    if (el.getAttribute('tabindex') !== String(value)) {
      el.setAttribute('tabindex', String(value));
    }
  }

  /** Make `target` the sole tabbable treeitem: 0 on it, -1 on every other visible treeitem. */
  function moveTabStop(items: HTMLElement[], target: HTMLElement): void {
    for (const el of items) {
      setTabIndex(el, el === target ? 0 : -1);
    }
  }

  /**
   * Repair the roving tab stop: exactly one enabled treeitem is tabbable (0),
   * the rest are -1. Prefer an existing `tabindex="0"` treeitem (so a consumer
   * can seed the active item in its render); otherwise promote the first enabled.
   */
  function syncTabStops(): void {
    const items = getItems();
    const enabled = items.filter(el => !itemDisabled(el));
    if (enabled.length === 0) {
      return;
    }
    const current = enabled.find(el => el.getAttribute('tabindex') === '0');
    moveTabStop(items, current ?? enabled[0]!);
  }

  /** Move focus to a treeitem and notify the active-change listener. */
  function focusItem(el: HTMLElement | undefined): void {
    if (el == null) {
      return;
    }
    const {hasRovingTabIndex, onActiveChange} = readOptions();
    if (hasRovingTabIndex) {
      moveTabStop(getItems(), el);
    }
    onActiveChange?.(idOf(el));
    el.focus();
  }

  /** Focus the first enabled treeitem from `start`, moving by `dir`. No wrap. */
  function focusEnabledFrom(
    items: HTMLElement[],
    start: number,
    dir: 1 | -1,
  ): void {
    for (let i = start; i >= 0 && i < items.length; i += dir) {
      const candidate = items[i];
      if (candidate != null && !itemDisabled(candidate)) {
        focusItem(candidate);
        return;
      }
    }
  }

  function focusFirst(): void {
    focusEnabledFrom(getItems(), 0, 1);
  }

  function focusLast(): void {
    const items = getItems();
    focusEnabledFrom(items, items.length - 1, -1);
  }

  function runTypeahead(
    e: KeyboardEvent,
    items: HTMLElement[],
    currentIndex: number,
  ): void {
    const {typeaheadResetMs = DEFAULT_TYPEAHEAD_RESET_MS, matchLabelledBy = false} = readOptions();
    // The same buffer step as useTypeahead: a repeat means "next match", and
    // a lone combining mark typed first is not a letter to jump to.
    const nextBuffer = nextTypeaheadBuffer(typeaheadState.buffer, e.key);
    if (nextBuffer == null) {
      return;
    }
    if (typeaheadState.timer != null) {
      clearTimeout(typeaheadState.timer);
    }
    typeaheadState.buffer = nextBuffer;
    typeaheadState.timer = setTimeout(() => {
      typeaheadState.buffer = '';
    }, typeaheadResetMs);

    const query = typeaheadState.buffer;
    // A longer query is refining, so the current item may still be the match.
    const hasCurrent = currentIndex >= 0;
    const start = hasCurrent ? currentIndex : 0;
    const offset = hasCurrent && query.length === 1 ? 1 : 0;
    const ordered = [
      ...items.slice(start + offset),
      ...items.slice(0, start + offset),
    ];
    const enabled = ordered.filter(item => !itemDisabled(item));
    // Case, accents, stroked letters and Turkish i fold away.
    const matchIndex = findTypeaheadMatch(
      enabled.map((_, i) => i),
      i => itemLabelText(enabled[i]!, matchLabelledBy),
      query,
    );
    const match = matchIndex >= 0 ? enabled[matchIndex] : undefined;
    if (match != null) {
      e.preventDefault();
      focusItem(match);
    }
  }

  function handleKeyDown(e: KeyboardEvent): void {
    const items = getItems();
    if (items.length === 0) {
      return;
    }

    const {typeahead = true, onToggleExpand, onActivate} = readOptions();
    const activeElement = activeElementFor(treeRef.value);
    // Resolve the treeitem that owns focus: the nearest treeitem ancestor of
    // the active element (never an outer treeitem that merely contains it).
    const activeItem = activeElement?.closest('[role="treeitem"]') ?? activeElement?.closest(itemSelector());
    const currentIndex = items.findIndex(item => item === activeItem);
    const current = currentIndex >= 0 ? items[currentIndex] : undefined;

    // Typeahead: printable single characters jump to the next matching item.
    if (
      typeahead &&
      e.key.length === 1 &&
      !isShortcutChord(e) &&
      // AltGr reports Alt too; the letter it types still jumps.
      (!e.altKey || e.getModifierState('AltGraph')) &&
      NAVIGATION_KEYS.has(e.key) === false
    ) {
      runTypeahead(e, items, currentIndex);
      return;
    }

    if (!NAVIGATION_KEYS.has(e.key)) {
      return;
    }

    // Under RTL, swap the horizontal arrows to a logical key so the
    // expand/collapse case bodies (written LTR-first) stay unchanged.
    let key = e.key;
    if (key === 'ArrowLeft' || key === 'ArrowRight') {
      const rtl = isRtlElement(treeRef.value);
      if (rtl) {
        key = key === 'ArrowLeft' ? 'ArrowRight' : 'ArrowLeft';
      }
    }

    switch (key) {
      case 'ArrowDown': {
        e.preventDefault();
        focusEnabledFrom(items, currentIndex < 0 ? 0 : currentIndex + 1, 1);
        break;
      }
      case 'ArrowUp': {
        e.preventDefault();
        focusEnabledFrom(
          items,
          currentIndex < 0 ? items.length - 1 : currentIndex - 1,
          -1,
        );
        break;
      }
      case 'ArrowRight': {
        if (current == null) {
          break;
        }
        e.preventDefault();
        if (collapsedOf(current)) {
          // Collapsed parent → expand.
          const id = idOf(current);
          if (id != null) {
            onToggleExpand?.(id);
          }
        } else if (expandedOf(current)) {
          // Expanded parent → move to first child.
          const next = items[currentIndex + 1];
          if (next != null && levelOf(next) > levelOf(current)) {
            focusItem(next);
          }
        }
        // Leaf → no-op.
        break;
      }
      case 'ArrowLeft': {
        if (current == null) {
          break;
        }
        e.preventDefault();
        if (expandedOf(current)) {
          // Expanded parent → collapse.
          const id = idOf(current);
          if (id != null) {
            onToggleExpand?.(id);
          }
        } else {
          // Otherwise → move to parent treeitem (nearest shallower item).
          const currentLevel = levelOf(current);
          for (let i = currentIndex - 1; i >= 0; i--) {
            const candidate = items[i];
            if (candidate != null && levelOf(candidate) < currentLevel) {
              focusItem(candidate);
              break;
            }
          }
        }
        break;
      }
      case 'Home': {
        e.preventDefault();
        focusEnabledFrom(items, 0, 1);
        break;
      }
      case 'End': {
        e.preventDefault();
        focusEnabledFrom(items, items.length - 1, -1);
        break;
      }
      case 'Enter':
      case ' ': {
        if (current == null || itemDisabled(current)) {
          break;
        }
        e.preventDefault();
        const id = idOf(current);
        // Activate the item: prefer the consumer's onActivate (e.g. click an
        // inner link/button). Fall back to toggling expansion for a parent
        // without its own action.
        const handled = onActivate ? onActivate(current, id) === true : false;
        if (!handled && current.getAttribute('aria-expanded') != null) {
          if (id != null) {
            onToggleExpand?.(id);
          }
        }
        break;
      }
      default:
        break;
    }
  }

  /**
   * Keep the roving stop pointing at whatever ended up focused (e.g. a click
   * or programmatic focus) so the next Tab behaves correctly.
   */
  function handleFocus(): void {
    if (readOptions().hasRovingTabIndex) {
      syncTabStops();
    }
  }

  function takeTabStop(item: HTMLElement): void {
    if (!readOptions().hasRovingTabIndex || itemDisabled(item)) {
      return;
    }
    const items = getItems();
    if (items.includes(item)) {
      moveTabStop(items, item);
    }
  }

  watch([treeRef, () => readOptions().hasRovingTabIndex], ([tree, enabled], _previous, cleanup) => {
    if (!tree || !enabled) return;
    syncTabStops();
    // Descendants can update independently of the component that owns the composable.
    const Observer = tree.ownerDocument.defaultView?.MutationObserver;
    if (!Observer) return;
    const observer = new Observer(syncTabStops);
    observer.observe(tree, {
      childList: true, subtree: true, attributes: true,
      attributeFilter: ['role', 'tabindex', 'aria-disabled', 'data-tree-disabled', 'data-tree-exiting'],
    });
    cleanup(() => observer.disconnect());
  }, {immediate: true, flush: 'post'});
  if (getCurrentInstance()) onUpdated(handleFocus);
  if (getCurrentScope()) onScopeDispose(() => {
    if (typeaheadState.timer != null) clearTimeout(typeaheadState.timer);
  });

  return {treeRef, handleKeyDown, handleFocus, focusFirst, focusLast, takeTabStop};
}
