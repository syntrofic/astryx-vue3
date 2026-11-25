// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/hooks/useListFocus.ts + useTypeahead.ts
// + src/utils/typeaheadMatch.ts（菜单所需的子集）

/**
 * @file useMenuKeyboard.ts
 * @input 菜单容器 ref + 行选择器 + Escape / Tab 回调
 * @output useMenuKeyboard：方向键 / Home / End / typeahead 前缀 / Enter / Space
 *   激活 / Escape / Tab 关闭的单一键盘路径，以及 focusFirst / focusLast / focusItem /
 *   getRows / ownsEvent
 * @position DropdownMenu / ContextMenu / 子菜单 flyout 共用（等价官方
 *   useInternalListFocus + useTypeahead 的组合，官方列表/网格的其余能力不在此处）。
 *
 * 语义差异（Vue ↔ React，逐条）：
 * - 官方 hook 是 React 事件处理器（合成事件）；Vue 版是 DOM `KeyboardEvent`，
 *   字段（key / ctrlKey / repeat / target）同名，判定逻辑逐行照抄。
 * - `onEscape` 只在有回调时 preventDefault（官方：无 dismissal 就留给宿主层）。
 * - Tab 不 preventDefault：关闭后浏览器自身从 trigger 继续（APG menu-button）。
 * - typeahead：750ms 缓冲区、去掉音调/变音、大小写不敏感、从当前项向后循环；
 *   空缓冲时 `' '` 视为激活而不是 typeahead（官方同）。
 */

import {onBeforeUnmount, watch, type Ref} from 'vue';
import {closestAlongFlatTree, containsAlongFlatTree, deepActiveElementFor} from '../../composables/flatTree';
import {isNode} from '../../composables/nodeType';
import {useInternalListFocus} from '../../composables/useListFocus';
import {activateMenuItem, MENU_ITEM_ROLES, MENU_ROW_SELECTOR} from './menuItemRoles';

/** typeahead 缓冲区过期时间（官方 useTypeahead 默认值）。 */
const TYPEAHEAD_RESET_MS = 750;

// 官方 typeaheadMatch.ts 的折叠规则子集：去组合音标、六组带斜线/横线拉丁字母
// 与土耳其无点 ı 映射到基础字母，再小写（locale 无关）。
const COMBINING_MARKS = /[\u0300-\u036f]/g;
const STROKED_CHARS = /[đĐłŁøØħĦŧŦƀɃı]/g;
const STROKED: Readonly<Record<string, string>> = {
  'đ': 'd',
  'Đ': 'd',
  'ł': 'l',
  'Ł': 'l',
  'ø': 'o',
  'Ø': 'o',
  'ħ': 'h',
  'Ħ': 'h',
  'ŧ': 't',
  'Ŧ': 't',
  'ƀ': 'b',
  'Ƀ': 'b',
  'ı': 'i',
};

/** 官方 foldForTypeahead：locale 无关的大小写/音标折叠。 */
function foldForTypeahead(text: string): string {
  return text
    .normalize('NFD')
    .replace(COMBINING_MARKS, '')
    .replace(STROKED_CHARS, char => STROKED[char] ?? char)
    .toLowerCase();
}

/** 标签折叠（保留 normalizeLabel 名称供匹配使用）。 */
function normalizeLabel(text: string): string {
  return foldForTypeahead(text);
}

/**
 * 官方 nextTypeaheadBuffer：再按同一个字母（折叠后）是循环而不是把缓冲变长；
 * 首个按键折叠后为空（孤立组合音标）时不开始缓冲，返回 null。
 */
function nextTypeaheadBuffer(buffer: string, key: string): string | null {
  if (buffer.length === 0 && key !== ' ' && foldForTypeahead(key).length === 0) {
    return null;
  }
  const foldedKey = foldForTypeahead(key);
  const isRepeatSameChar =
    buffer.length > 0 &&
    buffer.split('').every(char => foldForTypeahead(char) === foldedKey);
  return isRepeatSameChar ? key : buffer + key;
}

/** 事件是否是单个可打印字符（不是快捷键组合 / IME / 激活用的空格）。 */
function isPrintableCharacter(event: KeyboardEvent, hasBuffer: boolean): boolean {
  return (
    typeof event.key === 'string' &&
    event.key.length === 1 &&
    // 快捷键组合不参与 typeahead（Alt 单独不排除：macOS Option+letter 会组合出
    // 可打印字符，官方同）。
    !(event.ctrlKey || event.metaKey) &&
    // IME 组合中的按键属于输入法。
    !(event as {isComposing?: boolean}).isComposing &&
    // 空缓冲时的空格留给激活。
    (event.key !== ' ' || hasBuffer)
  );
}

export interface UseMenuKeyboardOptions {
  /** 本层菜单容器（`role="menu"` 元素）。 */
  container: Ref<HTMLElement | null>;
  /** 行选择器。@default MENU_ROW_SELECTOR（含禁用行） */
  rowSelector?: string;
  /** 方向键是否从末行绕回首行。@default true */
  wrap?: boolean;
  /** Disabled, focusable rows remain discoverable during keyboard navigation. */
  reachesDisabledItems?: boolean;
  /** PageUp and PageDown follow the menu's visible viewport. */
  hasPaging?: boolean;
  /** Preserve the input modality when moving focus to a row. */
  focusFollowsLastInput?: boolean;
  /** Escape：有关闭动作时调用并 preventDefault。 */
  onEscape?: () => void;
  /** Tab：菜单通常关闭（不 preventDefault）。 */
  onTab?: () => void;
}

export interface UseMenuKeyboardReturn {
  /** 容器 keydown 处理器。 */
  onKeyDown: (event: KeyboardEvent) => void;
  /** 本层的所有行（文档顺序，含禁用行）。 */
  getRows: () => HTMLElement[];
  /** 本层的可激活行（不含 `aria-disabled="true"`）。 */
  getEnabledRows: () => HTMLElement[];
  /** 事件是否属于本层（不是从内嵌子菜单冒泡上来的）。 */
  ownsEvent: (event: Event) => boolean;
  focusFirst: () => boolean;
  focusLast: () => boolean;
  focusItem: (index: number) => void;
}

export function useMenuKeyboard(options: UseMenuKeyboardOptions): UseMenuKeyboardReturn {
  const focus = useInternalListFocus({
    itemSelector: options.rowSelector ?? MENU_ROW_SELECTOR,
    boundarySelector: '[role="menu"], [popover]',
    wrap: options.wrap,
    hasPaging: options.hasPaging,
    reachesDisabledItems: options.reachesDisabledItems,
    focusFollowsLastInput: options.focusFollowsLastInput,
    onEscape: options.onEscape,
  });
  watch(() => options.container.value, element => { focus.listRef.value = element; }, {immediate: true, flush: 'sync'});
  const getRows = focus.getItems;

  let typeaheadBuffer = '';
  let typeaheadTimer: ReturnType<typeof setTimeout> | null = null;

  function resetTypeahead(): void {
    typeaheadBuffer = '';
    if (typeaheadTimer != null) {
      clearTimeout(typeaheadTimer);
      typeaheadTimer = null;
    }
  }

  onBeforeUnmount(resetTypeahead);

  function getEnabledRows(): HTMLElement[] {
    return getRows().filter(row => !row.matches(':disabled, [disabled], [aria-disabled="true"]'));
  }

  function ownsEvent(event: Event): boolean {
    const container = options.container.value;
    const target = event.composedPath()[0] ?? event.target;
    return container != null && isNode(target) &&
      closestAlongFlatTree(target, '[role="menu"], [popover]') === container;
  }

  function currentIndex(): number {
    const active = deepActiveElementFor(options.container.value);
    return getRows().findIndex(row => containsAlongFlatTree(row, active));
  }

  function focusItem(index: number): void {
    if (getRows()[index] != null) focus.focusItem(index);
  }

  /** typeahead：当前项之后开始找标签前缀匹配的行（含禁用行，官方同）。 */
  function typeaheadMatch(buffer: string): number {
    const rows = getRows();
    if (rows.length === 0) return -1;
    const current = currentIndex();
    const wanted = normalizeLabel(buffer);
    const start = current === -1 ? 0 : (current + 1) % rows.length;
    for (let offset = 0; offset < rows.length; offset++) {
      const index = (start + offset) % rows.length;
      const row = rows[index];
      if (row == null) continue;
      const label = normalizeLabel(row.textContent ?? '');
      if (label.startsWith(wanted)) return index;
    }
    return -1;
  }

  function onKeyDown(event: KeyboardEvent): void {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || !ownsEvent(event)) return;

    const key = event.key;

    if (key === 'Tab' && !event.altKey) {
      // 不 preventDefault：关闭后浏览器默认 Tab 从 trigger 继续。
      options.onTab?.();
      return;
    }

    if (!event.altKey && (key === 'Enter' || (key === ' ' && !typeaheadBuffer))) {
      event.preventDefault();
      // 打开菜单的键被按住会自动重复；重复不是一次激活。
      if (event.repeat) return;
      const active = getRows()[currentIndex()];
      if (active && MENU_ITEM_ROLES.has(active.getAttribute('role') ?? '')) activateMenuItem(active, event);
      return;
    }

    // typeahead 先于导航：消费掉可打印字符。
    if (isPrintableCharacter(event, typeaheadBuffer !== '')) {
      const nextBuffer = nextTypeaheadBuffer(typeaheadBuffer, event.key);
      if (nextBuffer == null) return;
      typeaheadBuffer = nextBuffer;
      if (typeaheadTimer != null) clearTimeout(typeaheadTimer);
      typeaheadTimer = setTimeout(resetTypeahead, TYPEAHEAD_RESET_MS);
      const match = typeaheadMatch(typeaheadBuffer);
      if (match !== -1) {
        event.preventDefault();
        focusItem(match);
        return;
      }
      event.preventDefault();
      return;
    }

    focus.handleKeyDown(event);
  }

  return {
    onKeyDown,
    getRows,
    getEnabledRows,
    ownsEvent,
    focusFirst: focus.focusFirst,
    focusLast: focus.focusLast,
    focusItem,
  };
}

