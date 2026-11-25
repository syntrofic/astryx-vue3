import {computed, onBeforeUnmount, shallowRef, watch, type Ref} from 'vue';
import {useTouchPresentation} from '../../composables/useTouchPresentation';
import {
  applyLayoutChangeTransition, createAnimatedLayout, holdLayoutExit, playLayoutChange,
  releaseLayoutExit, reportLayoutChange, type AnimatedLayout, type LayoutChange,
} from '../../motion/animatedLayout';

// Keep the focus outline visible at the bottom and allow overflow on both inline sides.
const MOVING_CLIP = 'inset(-100vmax -100vmax calc(-1 * (var(--focus-outline-width) + var(--focus-outline-offset))) -100vmax)';

export function useTreeExpansionMotion(
  tree: Ref<HTMLElement | null>,
  expanded: Readonly<Ref<ReadonlySet<string>>>,
  handle: () => AnimatedLayout | undefined,
) {
  const touch = useTouchPresentation();
  const local = createAnimatedLayout(() => tree.value);
  const layout = computed(() => handle() ?? (touch.value.isTouch ? local : undefined));
  const exiting = shallowRef(new Set<string>());
  const retained = shallowRef(new Set<string>());
  const visible = computed(() => new Set([...expanded.value, ...retained.value]));
  const groups = new Map<string, HTMLElement>();
  const chevrons = new Set<HTMLElement>();
  let clip: {tree: HTMLElement; generation: number; restore: () => void} | undefined;
  let pending: {id: string; opening: boolean; change: LayoutChange; descendants: string[]}[] = [];

  function rowFor(id: string): HTMLElement | undefined {
    return Array.from(tree.value?.querySelectorAll<HTMLElement>('[data-tree-id]') ?? [])
      .find(row => row.dataset.treeId === id);
  }
  function groupOf(row: HTMLElement | undefined): HTMLElement | undefined {
    return Array.from(row?.children ?? []).find(child => child.getAttribute('role') === 'group') as HTMLElement | undefined;
  }
  function end(id: string, descendants: readonly string[]) {
    groups.delete(id);
    exiting.value = new Set([...exiting.value].filter(key => key !== id));
    const removed = new Set([id, ...descendants]);
    retained.value = new Set([...retained.value].filter(key => !removed.has(key)));
  }
  function clearClip() {
    clip?.restore();
    clip = undefined;
  }

  function clipWhileMoving(element: HTMLElement) {
    const moving = (element.getAnimations?.({subtree: true}) ?? []).filter(animation =>
      animation.playState === 'running' &&
      Number.isFinite(animation.effect?.getComputedTiming().endTime ?? Infinity),
    );
    if (moving.length === 0) return;
    if (clip?.tree !== element) {
      clearClip();
      const previous = element.style.getPropertyValue('clip-path');
      const priority = element.style.getPropertyPriority('clip-path');
      clip = {
        tree: element,
        generation: 0,
        restore() {
          if (previous) element.style.setProperty('clip-path', previous, priority);
          else element.style.removeProperty('clip-path');
        },
      };
    }
    const current = clip;
    const generation = ++current.generation;
    element.style.setProperty('clip-path', MOVING_CLIP);
    void Promise.allSettled(moving.map(animation => animation.finished)).then(() => {
      if (clip === current && current.generation === generation) clearClip();
    });
  }

  function reset() {
    clearClip();
    pending = [];
    for (const group of groups.values()) releaseLayoutExit(group);
    groups.clear();
    for (const glyph of chevrons) applyLayoutChangeTransition(null, glyph);
    chevrons.clear();
    exiting.value = new Set();
    retained.value = new Set();
  }

  watch(layout, current => {
    if (!current) reset();
    else if (current !== local) clearClip();
  });
  watch(tree, clearClip, {flush: 'post'});
  watch(expanded, (next, previous) => {
    const current = layout.value;
    if (!current || !tree.value) return;
    const changed = [...previous].filter(id => !next.has(id)).concat([...next].filter(id => !previous.has(id)));
    const rows = changed.flatMap(id => {
      const row = rowFor(id);
      return row ? [{id, row}] : [];
    });
    for (const {id, row} of rows) {
      if (rows.some(other => other.row !== row && other.row.contains(row))) continue;
      const opening = next.has(id);
      const descendants = rows.filter(other => other.row !== row && row.contains(other.row)).map(other => other.id);
      const group = groupOf(row);
      const change = reportLayoutChange(current, () => rowFor(id) ?? null);
      change.measureBefore();
      if (opening) {
        if (groups.has(id) && group) releaseLayoutExit(group);
        end(id, descendants);
      } else if (group) {
        reportLayoutChange(current, () => group).measureBefore();
        exiting.value = new Set([...exiting.value, id]);
        retained.value = new Set([...retained.value, id, ...descendants]);
      }
      const glyph = row.querySelector<HTMLElement>('[data-tree-toggle] > .astryx-icon');
      if (glyph) {
        applyLayoutChangeTransition(current, glyph);
        chevrons.add(glyph);
      }
      pending.push({id, opening, change, descendants});
    }
  }, {flush: 'pre'});

  watch(expanded, () => {
    const current = layout.value;
    const changes = pending;
    pending = [];
    if (!current) return;
    for (const {id, opening, change, descendants} of changes) {
      const group = groupOf(rowFor(id));
      const measured = change.animate();
      if (opening && group && measured) playLayoutChange(current, group);
      if (!opening) {
        if (!group || !measured) {
          end(id, descendants);
          continue;
        }
        groups.set(id, group);
        if (!holdLayoutExit(current, group, () => {
          if (groups.get(id) === group) {
            releaseLayoutExit(group);
            end(id, descendants);
          }
        })) end(id, descendants);
      }
    }
    const element = tree.value;
    if (changes.length > 0 && current === local && element) {
      queueMicrotask(() => {
        if (tree.value === element && layout.value === current) clipWhileMoving(element);
      });
    }
  }, {flush: 'post'});

  onBeforeUnmount(reset);
  return {visible, exiting};
}
