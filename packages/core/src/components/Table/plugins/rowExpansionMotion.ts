import {defineComponent, inject, onBeforeUnmount, watch, type InjectionKey, type PropType} from 'vue';
import {
  applyLayoutChangeTransition, layoutGlideOf, playLayoutChange, readAnimatedLayoutArea, reportLayoutChange,
  type AnimatedLayout, type LayoutChange,
} from '../../../motion/animatedLayout';
import {reducedMotionFade} from '../../../motion/reducedMotion';
import {useTableContextRef} from '../table-context';
import {markGlidingDivider, measureGlidingDivider} from './glidingRowDivider';

export const TableExpansionElements: InjectionKey<{
  viewport: () => HTMLElement | null;
  table: () => HTMLTableElement | null;
}> = Symbol('TableExpansionElements');

const PANEL = 'data-expansion-panel';
const CHEVRON = '[data-expansion-toggle] > .astryx-table__disclosure-chevron';

interface PendingExpansion {
  key: string;
  opening: boolean;
  change: LayoutChange;
}

function detailPanel(row: HTMLElement | undefined): HTMLElement | null {
  const key = row?.dataset.expansionKey;
  if (key == null) return null;
  for (let next = row?.nextElementSibling; next; next = next.nextElementSibling) {
    if (next.classList.contains('astryx-table-row')) break;
    if (next.hasAttribute(PANEL)) return next as HTMLElement;
  }
  return null;
}

function ownRows(table: HTMLTableElement | null): HTMLElement[] {
  return table ? Array.from(table.tBodies).flatMap(section => Array.from(section.rows)) : [];
}

function saveStyle(element: HTMLElement, name: string) {
  const value = element.style.getPropertyValue(name);
  const priority = element.style.getPropertyPriority(name);
  return () => {
    if (value) element.style.setProperty(name, value, priority);
    else element.style.removeProperty(name);
  };
}

export const TableExpansionMotion = defineComponent({
  name: 'TableExpansionMotion',
  props: {
    expanded: {type: Object as PropType<ReadonlySet<string>>, required: true},
    handle: Object as PropType<AnimatedLayout>,
  },
  setup(props) {
    const context = useTableContextRef();
    const elements = inject(TableExpansionElements, null);
    const chevrons = new Set<HTMLElement>();
    const entries = new Map<HTMLElement, () => void>();
    const dividerCleanups = new Set<() => void>();
    let generation = 0;
    let pending: PendingExpansion[] = [];
    let batchHold: (() => void) | undefined;
    let heightHold: {wrapper: HTMLElement; height: number; padding: number; margin: number; restore: () => void} | undefined;

    function clearChevrons() {
      for (const glyph of chevrons) applyLayoutChangeTransition(null, glyph);
      chevrons.clear();
    }

    function holdHeight(wrapper: HTMLElement, height: number): () => void {
      if (heightHold?.wrapper !== wrapper) {
        heightHold?.restore();
        const style = wrapper.ownerDocument.defaultView?.getComputedStyle(wrapper);
        const restorePadding = saveStyle(wrapper, 'padding-block-end');
        const restoreMargin = saveStyle(wrapper, 'margin-block-end');
        heightHold = {
          wrapper, height: 0,
          padding: parseFloat(style?.paddingBlockEnd ?? '') || 0,
          margin: parseFloat(style?.marginBlockEnd ?? '') || 0,
          restore() { restorePadding(); restoreMargin(); },
        };
      }
      const hold = heightHold;
      function paint() {
        wrapper.style.paddingBlockEnd = `${hold.padding + hold.height}px`;
        wrapper.style.marginBlockEnd = `${hold.margin - hold.height}px`;
      }
      hold.height += height;
      paint();
      return () => {
        if (heightHold !== hold) return;
        hold.height = Math.max(0, hold.height - height);
        if (hold.height <= 0.5) {
          hold.restore();
          heightHold = undefined;
        } else {
          paint();
        }
      };
    }

    function enabled() {
      const dividers = context.value?.dividers;
      return props.handle != null && dividers !== 'columns' && dividers !== 'grid';
    }
    function reset() {
      generation++;
      pending = [];
      batchHold = undefined;
      heightHold?.restore();
      heightHold = undefined;
      for (const cancel of entries.values()) cancel();
      entries.clear();
      for (const cleanup of dividerCleanups) cleanup();
      dividerCleanups.clear();
      clearChevrons();
    }

    watch(enabled, on => { if (!on) reset(); }, {flush: 'post'});
    watch(() => [...props.expanded], (keys, previous) => {
      const wrapper = elements?.viewport();
      const handle = props.handle;
      if (!wrapper || !handle || !enabled()) return;
      const table = elements?.table() ?? null;
      if (!table || !readAnimatedLayoutArea(handle)?.contains(table)) return;
      const next = new Set(keys);
      const before = new Set(previous);
      const changed = [...previous.filter(key => !next.has(key)), ...keys.filter(key => !before.has(key))];
      if (!changed.length) return;
      const rows = ownRows(table);
      const byKey = new Map(rows.flatMap(row => row.dataset.expansionKey !== undefined
        ? [[row.dataset.expansionKey, row] as const] : []));
      const reduce = reducedMotionFade(wrapper);
      let height = 0;
      for (const key of changed) {
        const row = byKey.get(key);
        if (!row) continue;
        const opening = next.has(key);
        const panel = !opening ? detailPanel(row) : null;
        const change = reportLayoutChange(handle, () => row.isConnected ? row : null);
        change.measureBefore();
        if (panel) {
          entries.get(panel)?.();
          entries.delete(panel);
          if (!reduce) height += panel.getBoundingClientRect().height;
        }
        pending.push({key, opening, change});
      }
      for (const key of changed) {
        const glyph = byKey.get(key)?.querySelector<HTMLElement>(CHEVRON);
        if (glyph) {
          applyLayoutChangeTransition(handle, glyph);
          chevrons.add(glyph);
        }
      }
      if (height > 0.5) batchHold = holdHeight(wrapper, height);
    }, {flush: 'pre'});

    watch(() => [...props.expanded], () => {
      const wrapper = elements?.viewport();
      const handle = props.handle;
      const changes = pending;
      const releaseHeight = batchHold;
      pending = [];
      batchHold = undefined;
      if (!changes.length || !wrapper || !handle || !enabled()) {
        releaseHeight?.();
        return;
      }
      const table = elements?.table() ?? null;
      const rows = ownRows(table);
      const byKey = new Map(rows.flatMap(row => row.dataset.expansionKey !== undefined
        ? [[row.dataset.expansionKey, row] as const] : []));
      const reduce = reducedMotionFade(wrapper);
      const batch = ++generation;
      const dividers = new Map<HTMLElement, ReturnType<typeof measureGlidingDivider>>();
      const entrances = new Map<HTMLElement, Animation>();
      for (const {key, opening, change} of changes) {
        const panel = opening ? detailPanel(byKey.get(key)) : null;
        change.animate(candidates => {
          if (batch !== generation || !enabled()) return;
          if (!reduce) {
            for (const candidate of candidates) {
              if (candidate.localName !== 'tr' || candidate.parentElement?.parentElement !== table) continue;
              const row = candidate as HTMLElement;
              if (!dividers.has(row)) dividers.set(row, measureGlidingDivider(row));
            }
            if (panel && !dividers.has(panel)) dividers.set(panel, measureGlidingDivider(panel));
          }
          if (!panel) return;
          const animation = playLayoutChange(handle, panel);
          if (animation) entrances.set(panel, animation);
        });
      }
      queueMicrotask(() => {
        if (batch !== generation || !enabled()) {
          releaseHeight?.();
          return;
        }
        const animations: Promise<unknown>[] = [];
        for (const [panel, animation] of entrances) {
          const cleanup = markGlidingDivider(panel, dividers.get(panel));
          const cancel = () => { animation.cancel(); cleanup(); };
          entries.set(panel, cancel);
          animations.push(Promise.allSettled([animation.finished]).then(() => {
            cleanup();
            if (entries.get(panel) === cancel) entries.delete(panel);
          }));
        }
        for (const [row, divider] of dividers) {
          if (entrances.has(row)) continue;
          const glide = layoutGlideOf(row);
          if (!glide) continue;
          const cleanup = markGlidingDivider(row, divider);
          dividerCleanups.add(cleanup);
          animations.push(glide.finished.then(() => {
            cleanup();
            dividerCleanups.delete(cleanup);
          }));
        }
        for (const glyph of chevrons) {
          for (const animation of glyph.getAnimations?.() ?? []) animations.push(animation.finished);
        }
        void Promise.allSettled(animations).then(() => {
          releaseHeight?.();
          if (batch === generation) clearChevrons();
        });
      });
    }, {flush: 'post'});

    onBeforeUnmount(reset);
    return () => null;
  },
});
