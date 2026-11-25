import {computed, nextTick, onScopeDispose, shallowRef} from 'vue';
import {useAnnounce} from '@syntrofic/core/composables';
import {COLUMN_LABELS} from './jobData';

type Session = {
  key: string;
  originalKeys: string[];
  from: number;
} & (
  | {mode: 'keyboard'}
  | {
      mode: 'pointer';
      pointerId: number;
      startY: number;
      to: number;
      moved: boolean;
    }
);

export function useJobColumnReorder(
  getKeys: () => string[],
  commit: (keys: string[]) => void,
) {
  const announce = useAnnounce();
  const rows = new Map<string, HTMLElement>();
  const session = shallowRef<Session | null>(null);
  let suppressClick = false;
  let clickTimer: ReturnType<typeof setTimeout> | undefined;
  onScopeDispose(() => clearTimeout(clickTimer));

  function setRow(key: string, instance: unknown) {
    const element = (instance as {el?: HTMLElement} | null)?.el;
    if (element) rows.set(key, element);
    else rows.delete(key);
  }

  function commitWithFocus(keys: string[], key: string) {
    const grip = rows
      .get(key)
      ?.querySelector<HTMLElement>('[data-job-column-grip]');
    const root = grip?.getRootNode() as Document | ShadowRoot | undefined;
    const focused = grip && root?.activeElement === grip;
    commit(keys);
    if (focused)
      void nextTick(() => {
        // Vue may detach and reinsert the focused row during a keyed move.
        // Restore focus only when that move itself dropped it.
        if (
          grip.isConnected &&
          (root?.activeElement == null ||
            root.activeElement === grip.ownerDocument.body)
        ) {
          grip.focus({preventScroll: true});
        }
      });
  }

  function order(keys: string[], from: number, to: number) {
    const next = [...keys];
    const [key] = next.splice(from, 1);
    if (key !== undefined) next.splice(to, 0, key);
    return next;
  }

  function click(key: string) {
    if (suppressClick) {
      suppressClick = false;
      return;
    }
    const keys = getKeys();
    const from = keys.indexOf(key);
    if (from < 0) return;
    if (session.value?.key === key) {
      session.value = null;
      announce(
        `${COLUMN_LABELS[key]} dropped at position ${from + 1} of ${keys.length}.`,
      );
    } else {
      session.value = {key, mode: 'keyboard', originalKeys: [...keys], from};
      announce(
        `${COLUMN_LABELS[key]} picked up, position ${from + 1} of ${keys.length}. Use the arrow keys to move it, Space or Enter to drop, or Escape to cancel.`,
      );
    }
  }

  function keyDown(event: KeyboardEvent, key: string) {
    const current = session.value;
    const keys = getKeys();
    const from = keys.indexOf(key);
    if (event.key === 'Escape' && current?.key === key) {
      event.preventDefault();
      event.stopPropagation();
      if (from >= 0 && current.originalKeys.join() !== keys.join())
        commitWithFocus(current.originalKeys, key);
      session.value = null;
      announce(`${COLUMN_LABELS[key]} move cancelled.`);
      return;
    }
    const targets: Record<string, number> = {
      ArrowUp: from - 1,
      ArrowDown: from + 1,
      Home: 0,
      End: keys.length - 1,
    };
    const target = targets[event.key];
    if (target === undefined) return;
    event.preventDefault();
    const to = Math.max(0, Math.min(keys.length - 1, target));
    if (from < 0 || from === to) return;
    commitWithFocus(order(keys, from, to), key);
    announce(`${COLUMN_LABELS[key]}, position ${to + 1} of ${keys.length}.`);
  }

  function pointerDown(event: PointerEvent, key: string) {
    if (
      event.button !== 0 ||
      !rows.has(key) ||
      session.value?.mode === 'pointer'
    )
      return;
    const keys = getKeys();
    const from = keys.indexOf(key);
    if (from < 0) return;
    clearTimeout(clickTimer);
    suppressClick = true;
    (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
    session.value = {
      key,
      mode: 'pointer',
      originalKeys: [...keys],
      from,
      to: from,
      pointerId: event.pointerId,
      startY: event.clientY,
      moved: false,
    };
  }

  function pointerMove(event: PointerEvent) {
    const current = session.value;
    if (current?.mode !== 'pointer' || current.pointerId !== event.pointerId)
      return;
    if (!current.moved && Math.abs(event.clientY - current.startY) < 5) return;
    const remaining = current.originalKeys.filter((key) => key !== current.key);
    const index = remaining.findIndex((key) => {
      const bounds = rows.get(key)?.getBoundingClientRect();
      return bounds && event.clientY < bounds.top + bounds.height / 2;
    });
    const to = index < 0 ? remaining.length : index;
    if (!current.moved || current.to !== to)
      session.value = {...current, to, moved: true};
  }

  function pointerEnd(event: PointerEvent, canceled: boolean) {
    const current = session.value;
    if (current?.mode !== 'pointer' || current.pointerId !== event.pointerId)
      return;
    session.value = null;
    const target = event.currentTarget as HTMLElement;
    if (target.hasPointerCapture?.(event.pointerId))
      target.releasePointerCapture(event.pointerId);
    if (canceled || !current.moved) {
      suppressClick = false;
      return;
    }
    clickTimer = setTimeout(() => {
      suppressClick = false;
    }, 0);
    if (current.from === current.to) return;
    commitWithFocus(
      order(current.originalKeys, current.from, current.to),
      current.key,
    );
    announce(
      `${COLUMN_LABELS[current.key]} dropped at position ${current.to + 1} of ${current.originalKeys.length}.`,
    );
  }

  const drop = computed(() => {
    const current = session.value;
    if (
      current?.mode !== 'pointer' ||
      !current.moved ||
      current.to === current.from
    )
      return null;
    const remaining = current.originalKeys.filter((key) => key !== current.key);
    const before = remaining[current.to];
    return before
      ? {key: before, side: 'before'}
      : {key: remaining.at(-1), side: 'after'};
  });

  return {
    session,
    drop,
    setRow,
    click,
    keyDown,
    pointerDown,
    pointerMove,
    pointerEnd,
  };
}
