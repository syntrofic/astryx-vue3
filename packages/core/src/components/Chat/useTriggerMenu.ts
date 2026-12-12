// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue port of the caret-anchored composer menu in @astryxdesign/core@0.7.17.

import {cutTextProps} from '../../utils/textDirection';
import {computed, h, onMounted, onBeforeUnmount, ref, shallowRef, useId, watch, type Ref} from 'vue';
import {useHighlightedOptionScroll} from '../../composables/useHighlightedOptionScroll';
import {isImeKeyEvent, useBusyAnnouncement} from '../../composables';
import {groupItems, themeProps} from '../../utils';
import {Popover} from '../Popover';
import type {SearchableItem} from '../Typeahead';
import {ChatContentNode} from './ChatContentNode';
import type {ChatComposerTrigger} from './ChatComposerInput.types';
import type {ChatComposerToken} from './chatComposerToken';
import {useChatTranslate} from './i18n';

interface TriggerQuery {
  trigger: ChatComposerTrigger;
  query: string;
  triggerStart: number;
}

interface CaretQuery extends TriggerQuery {
  textNode: Text;
  offset: number;
}

interface Options {
  readonly editable: Readonly<Ref<HTMLElement | null>>;
  readonly disabled: () => boolean;
  readonly triggers: () => ChatComposerTrigger[] | undefined;
  readonly debounceMs: () => number;
  readonly onInsertToken: (token: ChatComposerToken) => void;
  readonly onInsertText: (text: string) => void;
  readonly onEmitChange: () => void;
}
const MAX_MULTI_WORD_QUERY_LENGTH = 64;

function isTriggerBoundary(char: string | null): boolean {
  return char === null || char === ' ' || char === '\t' || char === '\n';
}

/**
 * Finds the trigger query the caret is in (component:ChatComposerInput FR10,
 * FR11). A trigger character activates at the start of the text or after a
 * space, tab, or line break. A single-token query ends at whitespace. A
 * multi-word query ends at a line break, past the length bound, or where the
 * same trigger's character starts a new query; another trigger's character
 * inside it is ordinary text.
 */
function findActiveTrigger(
  textBeforeCursor: string,
  triggers: ChatComposerTrigger[],
): {
  trigger: ChatComposerTrigger;
  query: string;
  triggerStart: number;
} | null {
  let active: {trigger: ChatComposerTrigger; triggerStart: number} | null =
    null;

  for (let i = 0; i < textBeforeCursor.length; i++) {
    const char = textBeforeCursor[i];

    if (char === '\n') {
      active = null;
      continue;
    }
    if (active && !active.trigger.hasMultiWordQuery) {
      if (char === ' ' || char === '\t') {
        active = null;
      }
      continue;
    }
    if (active && i - active.triggerStart > MAX_MULTI_WORD_QUERY_LENGTH) {
      active = null;
    }

    if (!isTriggerBoundary(i > 0 ? textBeforeCursor[i - 1]! : null)) {
      continue;
    }
    const trigger = triggers.find(t => t.character === char);
    if (!trigger) {
      continue;
    }
    if (active && trigger.character !== active.trigger.character) {
      continue;
    }
    active = {trigger, triggerStart: i};
  }

  if (!active) {
    return null;
  }
  const query = textBeforeCursor.slice(active.triggerStart + 1);
  if (
    active.trigger.hasMultiWordQuery &&
    query.length > MAX_MULTI_WORD_QUERY_LENGTH
  ) {
    return null;
  }
  return {trigger: active.trigger, query, triggerStart: active.triggerStart};
}

export function useTriggerMenu(options: Options) {
  const t = useChatTranslate();
  const active = shallowRef<CaretQuery | null>(null);
  const anchor = shallowRef<HTMLElement | null>(null);
  const listbox = shallowRef<HTMLElement | null>(null);
  const items = shallowRef<SearchableItem[]>([]);
  const loading = ref(false);
  const hidden = ref(false);
  const highlighted = ref(-1);
  const id = useId();
  const groups = computed(() => groupItems(items.value));
  const ordered = computed(() => groups.value.flatMap(group => group.items));
  const visible = computed(() => active.value != null && !hidden.value && !options.disabled());
  const loadingText = computed(() =>
    active.value?.trigger.loadingText ?? t('@astryx.chatTriggerMenu.searching'),
  );
  const settleBusy = useBusyAnnouncement(() => visible.value && loading.value, () => loadingText.value, options.editable);
  const optionId = (index: number) => `${id}-option-${index}`;
  const {highlightFromHover} = useHighlightedOptionScroll({
    getIsOpen: () => visible.value && !loading.value,
    getOptionId: optionId,
    highlightedIndex: highlighted,
    setHighlightedIndex: index => { highlighted.value = index; },
    listboxRef: listbox,
  });
  let anchorSpan: HTMLSpanElement | null = null;
  let revision = 0;
  let searchTimer: ReturnType<typeof setTimeout> | undefined;
  let dismissed: CaretQuery | null = null;

  function readCaret(): CaretQuery | null {
    const editable = options.editable.value;
    if (editable == null || options.disabled()) return null;
    const selection = editable.ownerDocument.getSelection();
    if (selection == null || selection.rangeCount === 0 || !selection.isCollapsed) return null;
    const range = selection.getRangeAt(0);
    const node = range.startContainer;
    if (node.nodeType !== Node.TEXT_NODE || !editable.contains(node)) return null;
    const text = node as Text;
    const found = findActiveTrigger(text.data.slice(0, range.startOffset), options.triggers() ?? []);
    return found == null ? null : {...found, textNode: text, offset: range.startOffset};
  }

  function sameTrigger(a: CaretQuery, b: CaretQuery): boolean {
    return a.trigger.character === b.trigger.character &&
      a.textNode === b.textNode && a.triggerStart === b.triggerStart;
  }

  function setAnchor(): void {
    const editable = options.editable.value;
    if (editable == null) return;
    const selection = editable.ownerDocument.getSelection();
    const range = selection?.rangeCount ? selection.getRangeAt(0).cloneRange() : undefined;
    range?.collapse(true);
    const rect = range?.getBoundingClientRect?.();
    if (rect == null || !(rect.width || rect.height || rect.top || rect.left)) {
      anchorSpan?.remove();
      anchorSpan = null;
      anchor.value = editable;
      return;
    }
    if (anchorSpan == null) {
      anchorSpan = editable.ownerDocument.createElement('span');
      anchorSpan.setAttribute('aria-hidden', 'true');
      anchorSpan.setAttribute('data-astryx-trigger-anchor', '');
      Object.assign(anchorSpan.style, {position: 'fixed', pointerEvents: 'none', opacity: '0'});
      editable.ownerDocument.body.append(anchorSpan);
    }
    Object.assign(anchorSpan.style, {
      left: `${rect.left}px`,
      top: `${rect.top}px`,
      width: `${Math.max(rect.width, 1)}px`,
      height: `${rect.height}px`,
    });
    anchor.value = anchorSpan;
  }

  function reset(): void {
    revision += 1;
    clearTimeout(searchTimer);
    searchTimer = undefined;
    active.value?.trigger.searchSource.cancel?.();
    active.value = null;
    dismissed = null;
    anchorSpan?.remove();
    anchorSpan = null;
    anchor.value = null;
    items.value = [];
    settleBusy();
    loading.value = false;
    hidden.value = false;
    highlighted.value = -1;
  }

  const asyncSources = new WeakMap<ChatComposerTrigger['searchSource'], boolean>();
  function search(query: CaretQuery): void {
    clearTimeout(searchTimer);
    const request = ++revision;
    const source = query.trigger.searchSource;
    const current = (): boolean => {
      if (request !== revision) return false;
      const caret = readCaret();
      if (caret == null || !sameTrigger(caret, query) || caret.query !== query.query) {
        reset();
        return false;
      }
      return true;
    };

    function settle(result: SearchableItem[]): void {
      if (!current()) return;
      settleBusy();
      items.value = result;
      loading.value = false;
      highlighted.value = result.length > 0 ? 0 : -1;
      hidden.value = query.trigger.hasMultiWordQuery === true &&
        query.trigger.emptySearchText == null && result.length === 0;
      if (!hidden.value) setAnchor();
    }

    function run(): void {
      if (!current()) return;
      source.cancel?.();
      try {
        const result = source.search(query.query);
        if (Array.isArray(result)) {
          settle(result);
        } else {
          loading.value = true;
          void result.then(settle, () => settle([]));
        }
      } catch {
        settle([]);
      }
    }

    // The source shape has no synchronous capability flag. Probe once per
    // source, then debounce asynchronous queries without re-running the probe.
    let isAsync = asyncSources.get(source);
    if (isAsync == null) {
      try {
        const probe = source.search('');
        isAsync = !Array.isArray(probe);
        asyncSources.set(source, isAsync);
        if (Array.isArray(probe) && query.query === '') {
          settle(probe);
          return;
        }
        if (!Array.isArray(probe)) void probe.catch(() => {});
      } catch {
        settle([]);
        return;
      }
    }
    const debounce = options.debounceMs();
    if (isAsync && debounce > 0) {
      source.cancel?.();
      loading.value = true;
      searchTimer = setTimeout(run, debounce);
    } else {
      run();
    }
  }

  function handleInput(): void {
    const caret = readCaret();
    if (caret == null) {
      reset();
      return;
    }
    if (dismissed != null && sameTrigger(caret, dismissed) && caret.query.startsWith(dismissed.query)) return;
    dismissed = null;
    const previous = active.value;
    if (previous != null && sameTrigger(caret, previous) && caret.trigger === previous.trigger) {
      setAnchor();
      if (previous.query === caret.query) return;
    } else {
      previous?.trigger.searchSource.cancel?.();
      hidden.value = false;
      items.value = [];
      highlighted.value = -1;
    }
    active.value = caret;
    setAnchor();
    search(caret);
  }

  function select(item: SearchableItem): void {
    const query = active.value;
    const caret = readCaret();
    const editable = options.editable.value;
    if (query == null || caret == null || editable == null || !sameTrigger(query, caret)) return;
    const range = editable.ownerDocument.createRange();
    range.setStart(caret.textNode, caret.triggerStart);
    range.setEnd(caret.textNode, caret.offset);
    range.deleteContents();
    range.collapse(true);
    const selection = editable.ownerDocument.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
    const value = query.trigger.onSelect(item);
    if (typeof value === 'string') options.onInsertText(value);
    else options.onInsertToken(value);
    options.onEmitChange();
    reset();
  }

  function handleKeyDown(event: KeyboardEvent): boolean {
    if (!visible.value || event.defaultPrevented || isImeKeyEvent(event)) return false;
    if (event.key === 'Escape') {
      event.preventDefault();
      const caret = active.value;
      reset();
      dismissed = caret;
      return true;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const count = ordered.value.length;
      if (count > 0 && !loading.value) {
        const index = highlighted.value;
        highlighted.value = event.key === 'ArrowDown'
          ? (index < count - 1 ? index + 1 : 0)
          : (index > 0 ? index - 1 : count - 1);
      }
      return true;
    }
    const item = ordered.value[highlighted.value];
    if ((event.key === 'Enter' || event.key === 'Tab') && !loading.value && item != null) {
      event.preventDefault();
      select(item);
      return true;
    }
    return false;
  }

  function handleOutside(event: PointerEvent): void {
    if (!visible.value) return;
    const path = event.composedPath();
    if (path.includes(options.editable.value as HTMLElement) || path.includes(listbox.value as HTMLElement)) return;
    reset();
  }

  function updateAnchor(): void {
    if (visible.value) setAnchor();
  }

  let ownerDocument: Document | undefined;
  onMounted(() => {
    ownerDocument = options.editable.value?.ownerDocument;
    ownerDocument?.addEventListener('pointerdown', handleOutside, true);
    ownerDocument?.addEventListener('scroll', updateAnchor, true);
    ownerDocument?.defaultView?.addEventListener('resize', updateAnchor);
  });
  onBeforeUnmount(() => {
    ownerDocument?.removeEventListener('pointerdown', handleOutside, true);
    ownerDocument?.removeEventListener('scroll', updateAnchor, true);
    ownerDocument?.defaultView?.removeEventListener('resize', updateAnchor);
    reset();
  });
  watch([options.disabled, options.triggers], reset);

  const editorAria = computed(() => {
    if (!(options.triggers()?.length ?? 0)) return {role: 'textbox', 'aria-multiline': 'true' as const};
    return {
      role: 'combobox',
      'aria-expanded': visible.value,
      'aria-haspopup': 'listbox' as const,
      'aria-controls': visible.value ? id : undefined,
      'aria-activedescendant': visible.value && !loading.value && highlighted.value >= 0
        ? optionId(highlighted.value)
        : undefined,
    };
  });

  function TriggerMenu() {
    const trigger = active.value?.trigger;
    if (!visible.value || trigger == null || anchor.value == null) return null;
    let index = 0;
    const rows = groups.value.map(group => {
      const groupRows = group.items.map(item => {
        const position = index++;
        return h('div', {
          key: item.id,
          id: optionId(position),
          role: 'option',
          tabindex: -1,
          'aria-selected': highlighted.value === position,
          class: ['astryx-chat-composer-input__menu-item', highlighted.value === position && 'astryx-chat-composer-input__menu-item--highlighted'],
          onMousedown: (event: MouseEvent) => {
            event.preventDefault();
            select(item);
          },
          onMouseenter: () => highlightFromHover(position),
        }, trigger.renderItem == null
          ? [h('span', {class: ['astryx-chat-composer-input__menu-item-label', cutTextProps(item.label).class], dir: cutTextProps(item.label).dir}, item.label)]
          : [h(ChatContentNode, {content: trigger.renderItem(item)})]);
      });
      return group.heading == null
        ? groupRows
        : h('div', {key: group.heading, role: 'group', 'aria-label': group.heading}, [
            h('div', {'aria-hidden': 'true', class: 'astryx-chat-composer-input__menu-group-heading'}, group.heading),
            ...groupRows,
          ]);
    });

    return h(Popover, {
      anchor: anchor.value,
      isOpen: true,
      isModal: false,
      hasAutoFocus: false,
      hasCloseButton: false,
      hasEscapeDismiss: false,
      hasLightDismiss: false,
      role: 'none',
      placement: 'above',
      alignment: 'start',
      width: 'max-content',
      padding: 0,
      className: 'astryx-chat-composer-input__menu-surface',
    }, {
      content: () => h('div', {
        id,
        ref: listbox,
        role: 'listbox',
        'aria-label': trigger.menuLabel ?? t('@astryx.chatTriggerMenu.suggestions'),
        class: [themeProps('trigger-menu').class, 'astryx-chat-composer-input__menu-dropdown'],
      }, loading.value
        ? [h('div', {class: 'astryx-chat-composer-input__menu-loading'}, loadingText.value)]
        : items.value.length === 0
          ? [h('div', {class: 'astryx-chat-composer-input__menu-empty'}, [
              h(ChatContentNode, {content: trigger.emptySearchText ?? t('@astryx.chatTriggerMenu.noResults')}),
            ])]
          : rows),
    });
  }

  return {active, editorAria, handleInput, handleKeyDown, reset, TriggerMenu};
}
