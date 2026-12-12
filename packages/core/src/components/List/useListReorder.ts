// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, nextTick, onMounted, onScopeDispose, onUpdated, shallowRef, toRaw, watch,
  type ComputedRef, type Ref, type ShallowRef} from 'vue';
import {useAnnounce} from '../../composables/useAnnounce';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n/useComponentTranslator';
import english from '../../i18n/generated-english/List/listReorderEngine.generated';
import {inertClone, paintedBackground} from '../../motion/inertClone';
import {reorder} from '../../motion/uikit/reorder';
import {lockSelection, locksSelectionFor} from '../../composables/gestures/selectionLock';
import {isHTMLElement, isShownAsPopover} from '../../composables/nodeType';
import {armClickGuard} from '../../utils/clickGuard';
import {devWarn} from '../../composables/devWarning';
import {edgeAutoscroll} from '../../utils/edgeAutoscroll';
import type {Reorderable, ReorderHandleOptions, ReorderKey} from '../../reorderable/createReorderable';
import {
  REORDER_ENGINE,
  type ListReorderBinding,
  type ListReorderEngine,
  type ListReorderOptions,
  type ReorderableInternals,
} from './listReorderContext';
import {autoscrollStep, clampTop, dropPosition, movableRange} from './reorderModel';

registerEnglishFallback(english);

export interface ListReorderRow {
  element: HTMLElement;
  key: ReorderKey | undefined;
  label(): string;
  disabled(): boolean;
}

export interface ListReorder {
  instructionsId: string;
  instructions: ComputedRef<string>;
  enabled: ComputedRef<boolean>;
  handle: ComputedRef<ReorderHandleOptions | undefined>;
  activeKey: ShallowRef<ReorderKey | null>;
  activeHandle: ComputedRef<HTMLButtonElement | null>;
  hints: ComputedRef<{up: string; down: string; done: string}>;
  register(row: ListReorderRow): () => void;
  positionOf(element: Element | null): number;
  canReorder(key: ReorderKey | undefined): boolean;
  toggle(key: ReorderKey): void;
  move(key: ReorderKey, direction: -1 | 1): void;
  finish(): void;
  onKey(event: KeyboardEvent, key: ReorderKey): void;
  onFocusOut(event: FocusEvent): void;
  pointerDown(event: PointerEvent, key: ReorderKey): void;
  isDragging: ComputedRef<boolean>;
  commit(): void;
  ownsCommit(): boolean;
}

interface Drag {
  stop: () => void;
  source: HTMLElement;
  preview: HTMLElement;
  line: HTMLElement;
  height: number;
  grab: number;
  pointerY: number;
  destination: number;
}

/**
 * The sessions each reorderable object (by its options) is mounted on, in the
 * order they mounted: `start` uses the last. This map intentionally remains
 * inside the engine's own module copy, as upstream's does. Cross-copy identity
 * comes from travelling through the engine carried on the reorderable object,
 * never from looking the object up in a second copy's map.
 */
const sessionsByOptions = new WeakMap<ListReorderOptions, ListReorderBinding[]>();

/** Records `binding` as mounted with `options`; returns the removal. */
function mountSession(
  options: ListReorderOptions,
  binding: ListReorderBinding,
): () => void {
  const sessions = sessionsByOptions.get(options) ?? [];
  sessionsByOptions.set(options, [
    ...sessions.filter(session => session !== binding),
    binding,
  ]);
  return () => {
    const rest = (sessionsByOptions.get(options) ?? []).filter(session => session !== binding);
    if (rest.length > 0) sessionsByOptions.set(options, rest);
    else sessionsByOptions.delete(options);
  };
}

/**
 * The machinery a reorderable object carries. Vue session construction stays in
 * the consuming component's composable lifecycle, but registration and start go
 * through this object-carried engine, so a cross-copy object and collection use
 * the creator copy's single registry.
 */
export const listReorderEngine: ListReorderEngine = {
  attach: (options, binding) => mountSession(options.startedBy ?? options, binding),
  start: (options, key) => {
    const sessions = sessionsByOptions.get(options) ?? [];
    if (sessions.length > 1) {
      devWarn(
        'createReorderable',
        '`start` was called on an object passed to more than one ' +
          'collection: it starts reorder mode in the one mounted last.',
      );
    }
    const session = sessions.at(-1);
    if (session == null || !session.start(key)) {
      devWarn(
        'createReorderable',
        `\`start(${String(key)})\` found no mounted item with ` +
          'that key that can be reordered, so it did nothing.',
      );
    }
  },
};

function internalsOf(reorderable: Reorderable | undefined): ReorderableInternals | undefined {
  if (reorderable == null) return undefined;
  const internals = toRaw(reorderable) as unknown as ReorderableInternals | undefined;
  return internals?.options != null && internals?.[REORDER_ENGINE] != null ? internals : undefined;
}

export function useListReorder(
  list: Readonly<Ref<HTMLElement | null>>,
  getReorderable: () => Reorderable | undefined,
  instructionsId: string,
  allowsNonListRows = false,
): ListReorder {
  const rows = new WeakMap<Element, ListReorderRow>();
  const activeKey = shallowRef<ReorderKey | null>(null);
  const drag = shallowRef<Drag | null>(null);
  let cancelPress: (() => void) | undefined;
  let committing = false;
  const order = shallowRef<HTMLElement[]>([]);
  const options = computed(() => internalsOf(getReorderable())?.options);
  const t = useComponentTranslator();
  const announce = useAnnounce({hasReplace: true});
  const selector = 'button[data-astryx-list-reorder]';

  function readRows(): ListReorderRow[] {
    const element = list.value;
    if (!element) return [];
    return Array.from(element.children).flatMap(child => {
      if (!isHTMLElement(child) || !allowsNonListRows && child.tagName !== 'LI' ||
          child.hasAttribute('data-astryx-leaving')) return [];
      const registered = rows.get(child);
      if (registered) return [registered];
      return [{element: child, key: undefined, label: () => child.textContent?.trim() ?? '', disabled: () => true}];
    });
  }

  function canReorder(key: ReorderKey | undefined): boolean {
    return key != null && options.value != null && (options.value.isReorderable?.(key) ?? true);
  }

  function label(row: ListReorderRow | undefined, index: number): string {
    return row?.label() || t('@astryx.list.reorderItemAt', {position: index + 1});
  }

  function findHandle(key: ReorderKey): HTMLButtonElement | undefined {
    const row = readRows().find(row => row.key === key)?.element;
    return row == null ? undefined : Array.from(row.querySelectorAll<HTMLButtonElement>(selector))
      .find(button => allowsNonListRows
        ? button.closest('[data-astryx-reorder-scope-row], li') === row
        : button.closest('li') === row);
  }

  function start(key: ReorderKey): boolean {
    if (!canReorder(key)) return false;
    const itemRows = readRows();
    const position = itemRows.findIndex(row => row.key === key && !row.disabled());
    const handle = findHandle(key);
    if (position < 0 || !handle || handle.getAttribute('aria-disabled') === 'true') return false;
    activeKey.value = key;
    handle.focus();
    handle.scrollIntoView?.({block: 'nearest'});
    announce(t('@astryx.list.reorderPickedUp', {position: position + 1, total: itemRows.length}));
    return true;
  }

  function finish() {
    const key = activeKey.value;
    activeKey.value = null;
    if (key == null) return;
    const itemRows = readRows();
    const position = itemRows.findIndex(row => row.key === key);
    if (position >= 0) {
      announce(t('@astryx.list.reorderModeDone', {
        label: label(itemRows[position], position), position: position + 1, total: itemRows.length,
      }));
    }
  }

  function toggle(key: ReorderKey) {
    if (activeKey.value === key) finish();
    else start(key);
  }

  async function commit(key: ReorderKey, to: number, isDrop = false) {
    const before = readRows();
    const from = before.findIndex(row => row.key === key);
    const currentOptions = options.value;
    if (from < 0 || from === to || committing || !currentOptions || !canReorder(key)) return;
    const origin = before[from]!.element;
    const restoreFocus = origin.contains(origin.ownerDocument.activeElement);
    committing = true;
    try {
      currentOptions.onReorder({key, to});
      await nextTick();
      const after = readRows();
      const position = after.findIndex(row => row.key === key);
      if (position < 0 || position === from) return;
      const handle = findHandle(key);
      if (restoreFocus && handle) {
        if (!after[position]!.element.contains(handle.ownerDocument.activeElement)) handle.focus();
        handle.scrollIntoView?.({block: 'nearest'});
      }
      const values = {
        label: label(after[position], position),
        position: position + 1,
        total: after.length,
        previous: label(after[position - 1], position - 1),
        next: label(after[position + 1], position + 1),
      };
      const keyName = isDrop ? 'reorderDropped' : position === 0
        ? 'reorderPlaceTop' : position === after.length - 1 ? 'reorderPlaceEnd' : 'reorderPlace';
      announce(t(`@astryx.list.${keyName}`, values));
    } finally {
      committing = false;
    }
  }

  function geometry() {
    const itemRows = readRows();
    const sizes = itemRows.map(row => {
      const rect = row.element.getBoundingClientRect();
      return {top: rect.top, height: rect.height, isFixed: row.disabled() || !canReorder(row.key)};
    });
    const gap = sizes.length > 1 ? Math.max(0, sizes[1]!.top - sizes[0]!.top - sizes[0]!.height) : 0;
    return {itemRows, sizes, gap};
  }

  function move(key: ReorderKey, direction: -1 | 1) {
    if (activeKey.value !== key) return;
    const {itemRows, sizes} = geometry();
    const from = itemRows.findIndex(row => row.key === key);
    if (from < 0) return;
    const range = movableRange(sizes, from);
    let to = from + direction;
    while (to >= range.start && to <= range.end && sizes[to]!.isFixed) to += direction;
    if (to < range.start || to > range.end) {
      const boundary = Math.max(0, Math.min(itemRows.length - 1, from + direction));
      announce(t('@astryx.list.reorderRefused', {label: label(itemRows[boundary], boundary)}));
      return;
    }
    void commit(key, to);
  }

  function onKey(event: KeyboardEvent, key: ReorderKey) {
    if (activeKey.value !== key) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      finish();
      return;
    }
    const direction = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0;
    if (direction) {
      event.preventDefault();
      event.stopPropagation();
      move(key, direction);
    }
  }

  function scrollerFor(element: HTMLElement): HTMLElement {
    for (let parent = element.parentElement; parent; parent = parent.parentElement) {
      const overflow = parent.ownerDocument.defaultView?.getComputedStyle(parent).overflowY;
      if ((overflow === 'auto' || overflow === 'scroll') && parent.clientHeight < parent.scrollHeight) return parent;
    }
    return (element.ownerDocument.scrollingElement ?? element.ownerDocument.documentElement) as HTMLElement;
  }

  function pointerDown(event: PointerEvent, key: ReorderKey) {
    if (event.button !== 0 || event.ctrlKey || !canReorder(key)) return;
    const handle = findHandle(key);
    const source = readRows().find(row => row.key === key)?.element;
    const owner = source?.ownerDocument;
    const view = owner?.defaultView;
    if (!handle || !source || !owner || !view || handle.getAttribute('aria-disabled') === 'true') return;
    cancelPress?.();
    const scroller = scrollerFor(source);
    let pending: ReturnType<typeof setTimeout> | undefined;
    const releaseSelection = locksSelectionFor(event.pointerType)
      ? lockSelection([source], event.target) : undefined;
    let last = event;
    const from = readRows().findIndex(row => row.key === key);
    const scrollerEdges = () => scroller === owner.scrollingElement || scroller === owner.documentElement
      ? {top: 0, bottom: view.innerHeight} : scroller.getBoundingClientRect();
    const scroll = edgeAutoscroll({
      intervalMs: reorder.autoscroll.tickMs,
      step: () => {
        const session = drag.value;
        if (!session) return 0;
        const edge = scrollerEdges();
        const top = session.pointerY - session.grab;
        return autoscrollStep(top + session.height - edge.bottom) - autoscrollStep(edge.top - top);
      },
      apply: delta => {
        const before = scroller.scrollTop;
        scroller.scrollTop += delta;
        draw();
        return scroller.scrollTop - before;
      },
    });

    function draw() {
      const session = drag.value;
      if (!session) return;
      const {itemRows, sizes, gap} = geometry();
      const index = itemRows.findIndex(row => row.element === source);
      if (index < 0 || sizes.length === 0) return;
      const edges = scrollerEdges();
      const lastIndex = sizes.length - 1;
      const top = clampTop(session.pointerY - session.grab, session.height, {
        scrollTop: edges.top, scrollBottom: edges.bottom,
        listTop: sizes[0]!.top, listBottom: sizes[lastIndex]!.top + sizes[lastIndex]!.height,
      });
      session.preview.style.top = `${top}px`;
      session.destination = dropPosition({rows: sizes, gap}, index, top + session.height / 2);
      const next = sizes[session.destination]!;
      const lineY = session.destination > index ? next.top + next.height : next.top;
      session.line.style.top = `${lineY}px`;
      session.line.hidden = session.destination === index;
    }

    function begin() {
      clearTimeout(pending);
      pending = undefined;
      if (drag.value || !source?.isConnected || !owner) return;
      const rect = source.getBoundingClientRect();
      const preview = inertClone(source) ?? owner.createElement('li');
      preview.setAttribute('aria-hidden', 'true');
      preview.setAttribute('inert', '');
      const background = view?.getComputedStyle(source).backgroundColor;
      preview.style.backgroundColor = background && background !== 'transparent' && background !== 'rgba(0, 0, 0, 0)'
        ? background : paintedBackground(list.value ?? source);
      finish();
      const line = owner.createElement('div');
      preview.classList.add('astryx-list__reorder-preview');
      preview.setAttribute('data-astryx-reorder-preview', '');
      line.className = 'astryx-list__reorder-line';
      line.setAttribute('aria-hidden', 'true');
      line.setAttribute('data-astryx-reorder-line', '');
      let host = source.parentElement;
      while (host && !host.matches('dialog[open]') && !isShownAsPopover(host)) host = host.parentElement;
      for (const element of [preview, line]) {
        element.style.left = `${rect.left}px`;
        element.style.width = `${rect.width}px`;
        element.style.position = 'fixed';
        element.style.insetInlineStart = 'auto';
        element.style.inlineSize = `${rect.width}px`;
        (host ?? owner.body).append(element);
      }
      source.setAttribute('data-astryx-reorder-source', '');
      list.value?.setAttribute('data-astryx-reordering', '');
      drag.value = {
        stop: cleanup, source, preview, line, height: rect.height,
        grab: event.clientY - rect.top, pointerY: last.clientY, destination: from,
      };
      if (handle?.isConnected) {
        try { handle.setPointerCapture?.(event.pointerId); } catch { /* the pointer finished */ }
      }
      announce(t('@astryx.list.reorderPickedUp', {position: from + 1, total: readRows().length}));
      draw();
      scroll.update();
    }

    function cleanup() {
      clearTimeout(pending);
      scroll.stop();
      releaseSelection?.();
      view?.removeEventListener('pointermove', onMove, true);
      view?.removeEventListener('pointerup', onUp, true);
      view?.removeEventListener('pointercancel', onCancel, true);
      view?.removeEventListener('blur', onBlur);
      view?.removeEventListener('keydown', onEscape, true);
      view?.removeEventListener('touchmove', preventTouchScroll, true);
      const session = drag.value;
      if (session?.stop === cleanup) {
        session.source.removeAttribute('data-astryx-reorder-source');
        list.value?.removeAttribute('data-astryx-reordering');
        session.preview.remove();
        session.line.remove();
        drag.value = null;
      }
      if (handle?.hasPointerCapture?.(event.pointerId)) handle.releasePointerCapture(event.pointerId);
      if (cancelPress === cleanup) cancelPress = undefined;
    }

    function onMove(move: PointerEvent) {
      if (move.pointerId !== event.pointerId) return;
      last = move;
      if (!drag.value) {
        const distance = Math.hypot(move.clientX - event.clientX, move.clientY - event.clientY);
        if (event.pointerType === 'mouse' && distance >= 4) begin();
        else if (event.pointerType !== 'mouse' && distance > reorder.claim.allowableMovement) cleanup();
      }
      if (drag.value) {
        move.preventDefault();
        drag.value.pointerY = move.clientY;
        draw();
        scroll.update();
      }
    }

    function onUp(up: PointerEvent) {
      if (up.pointerId !== event.pointerId) return;
      const destination = drag.value?.destination;
      cleanup();
      if (destination != null && owner) {
        armClickGuard(owner, {cancelsTouchEnd: event.pointerType !== 'mouse'});
        if (destination !== from) void commit(key, destination, true);
        else announce(t('@astryx.list.reorderDropped', {position: from + 1, total: readRows().length}));
      }
    }

    function onCancel(cancel: PointerEvent) {
      if (cancel.pointerId === event.pointerId) onBlur();
    }

    function onBlur() {
      const wasDragging = drag.value != null;
      cleanup();
      if (wasDragging) {
        announce(t('@astryx.list.reorderCancelled', {position: from + 1, total: readRows().length}));
      }
    }

    function onEscape(keydown: KeyboardEvent) {
      if (keydown.key === 'Escape' && drag.value) {
        keydown.preventDefault();
        keydown.stopPropagation();
        onBlur();
      }
    }

    function preventTouchScroll(move: TouchEvent) {
      if (drag.value && move.cancelable) move.preventDefault();
    }

    cancelPress = cleanup;
    view.addEventListener('pointermove', onMove, {capture: true, passive: false});
    view.addEventListener('pointerup', onUp, true);
    view.addEventListener('pointercancel', onCancel, true);
    view.addEventListener('blur', onBlur);
    view.addEventListener('keydown', onEscape, true);
    view.addEventListener('touchmove', preventTouchScroll, {capture: true, passive: false});
    if (event.pointerType !== 'mouse') {
      pending = setTimeout(begin, reorder.claim.delayMs);
    }
  }

  watch(getReorderable, (value, _previous, onCleanup) => {
    cancelPress?.();
    finish();
    const internals = internalsOf(value);
    if (internals) {
      onCleanup(internals[REORDER_ENGINE]!.attach(internals.options, {start}));
    }
  }, {immediate: true});
  onScopeDispose(() => cancelPress?.());

  function onFocusOut(event: FocusEvent) {
    // Moving a keyed row can blur its focused handle until the commit restores it.
    if (committing && event.relatedTarget == null) return;
    const target = isHTMLElement(event.relatedTarget) ? event.relatedTarget : null;
    if (!target?.closest('.astryx-list__reorder-hint') && !list.value?.contains(target)) finish();
  }

  function refreshOrder() {
    const next = readRows().map(row => row.element);
    if (next.length !== order.value.length || next.some((row, index) => row !== order.value[index])) {
      order.value = next;
    }
    const key = activeKey.value;
    const handle = key == null ? null : findHandle(key);
    if (key != null && (!handle || handle.getAttribute('aria-disabled') === 'true')) finish();
    if (drag.value && !drag.value.source.isConnected) cancelPress?.();
  }

  onMounted(refreshOrder);
  onUpdated(refreshOrder);

  return {
    instructionsId,
    instructions: computed(() => t('@astryx.list.reorderHint')),
    enabled: computed(() => options.value != null),
    handle: computed(() => options.value?.handle),
    activeKey,
    activeHandle: computed(() => {
      // A Vue patch can replace the handle while keeping its item key.
      if (!order.value.length || activeKey.value == null) return null;
      return findHandle(activeKey.value) ?? null;
    }),
    hints: computed(() => ({
      up: t('@astryx.list.reorderMoveUp'),
      down: t('@astryx.list.reorderMoveDown'),
      done: t('@astryx.list.reorderDone'),
    })),
    register(row: ListReorderRow) {
      rows.set(row.element, row);
      refreshOrder();
      return () => {
        if (rows.get(row.element) === row) rows.delete(row.element);
        void nextTick(refreshOrder);
      };
    },
    positionOf(element: Element | null) {
      return element == null ? 0 : order.value.indexOf(element as HTMLElement) + 1;
    },
    canReorder,
    toggle,
    move,
    finish,
    onKey,
    onFocusOut,
    pointerDown,
    commit: refreshOrder,
    ownsCommit: () => committing || drag.value != null || activeKey.value != null,
    isDragging: computed(() => drag.value != null),
  };
}
