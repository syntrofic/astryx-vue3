import {computed, onMounted, shallowRef, toValue, watchEffect, watchPostEffect, type MaybeRefOrGetter, type Ref} from 'vue';
import {
  calculateListWindow, createListWindowSegments, isPositiveFinite, reconcileListAnchor,
  type ListWindowPlan, type ListWindowSegment,
} from '../components/Table/windowing/listWindow';
import {moveFocusLeftBehind, noteFocusWithin, type FocusWithin} from '../utils/focusReturn';
import {useInteractionModalityTrackingFor} from '../utils/interactionModality';

export type ListWindowKey = string | number;
export interface ListWindowPitch {
  readonly rowHeight: number;
  readonly viewportHeight: number;
}
export interface ListWindowGeometry {
  viewportHeight: number;
  scrollTop: number;
  scrollHeight?: number;
  startOffset: number;
  isMeasured: boolean;
  revision?: number;
  layoutRevision?: number;
}
export interface ListWindowGeometrySource {
  subscribe: (onChange: () => void) => () => void;
  getSnapshot: () => ListWindowGeometry;
  getServerSnapshot: () => ListWindowGeometry;
}
export interface UseListWindowOptions {
  items: unknown;
  keys: readonly ListWindowKey[];
  rowCount: number;
  pitch: ListWindowPitch | undefined;
  isEligible: boolean;
  canWindow: boolean;
  geometry: ListWindowGeometrySource;
  viewport: Readonly<Ref<HTMLElement | null>>;
  focusContainer: Readonly<Ref<HTMLElement | null>>;
}
export interface ListWindowResult {
  readonly segments: ListWindowSegment[];
  readonly plan: ListWindowPlan | null;
  readonly isWindowed: boolean;
  readonly snapshot: ListWindowGeometry;
  onItemFocus: (key: ListWindowKey, focusTarget?: HTMLElement) => void;
  onItemBlur: () => void;
}
interface RenderedWindow {
  items: unknown;
  keys: readonly ListWindowKey[];
  pitch: ListWindowPitch;
  geometry: ListWindowGeometry;
  plan: ListWindowPlan;
}

interface PendingAnchor {
  snapshot: ListWindowGeometry;
  to: number;
}

interface WindowTracking {
  source: ListWindowGeometrySource;
  snapshot: ListWindowGeometry;
  rendered: RenderedWindow;
  pending: PendingAnchor | undefined;
}

const EMPTY_GEOMETRY: ListWindowGeometry = Object.freeze({viewportHeight: 0, scrollTop: 0, startOffset: 0, isMeasured: false});

export function useListWindow(source: MaybeRefOrGetter<UseListWindowOptions>): ListWindowResult {
  const options = computed(() => toValue(source));
  const mounted = shallowRef(false);
  onMounted(() => { mounted.value = true; });
  const snapshot = shallowRef(EMPTY_GEOMETRY);
  watchEffect(onCleanup => {
    const {canWindow, geometry} = options.value;
    if (!canWindow) {
      snapshot.value = EMPTY_GEOMETRY;
      return;
    }
    if (!mounted.value) {
      snapshot.value = geometry.getServerSnapshot();
      return;
    }
    const update = () => { snapshot.value = geometry.getSnapshot(); };
    onCleanup(geometry.subscribe(update));
    update();
  });

  const focusedKey = shallowRef<ListWindowKey>();
  let focusNote: FocusWithin | null = null;
  const isEligible = computed(() => options.value.isEligible);
  const canonicalKeys = computed(() => options.value.keys);
  const indices = computed(() => {
    const keyIndices = new Map<ListWindowKey, number>();
    if (isEligible.value) canonicalKeys.value.forEach((key, index) => keyIndices.set(key, index));
    return keyIndices;
  });
  const focusIndex = computed(() => focusedKey.value === undefined ? undefined : indices.value.get(focusedKey.value));
  useInteractionModalityTrackingFor(() => options.value.viewport.value, () => options.value.canWindow);
  watchPostEffect(() => {
    if (focusIndex.value !== undefined) return;
    if (focusedKey.value !== undefined) focusedKey.value = undefined;
    if (focusNote) {
      moveFocusLeftBehind(focusNote, options.value.viewport.value, null, {preventScroll: true});
      focusNote = null;
    }
  });

  const window = computed<{
    plan: ListWindowPlan | null;
    pendingScroll: number | undefined;
    tracking: WindowTracking | undefined;
  }>(previous => {
    const {items, keys, rowCount, pitch, canWindow, geometry: source} = options.value;
    const current = snapshot.value;
    const tracking = previous?.tracking;
    const last = tracking?.rendered;
    const measured = current.isMeasured && isPositiveFinite(current.viewportHeight) &&
      Number.isFinite(current.scrollTop) && Number.isFinite(current.startOffset) && current.startOffset >= 0;
    const geometry = measured ? current : last && last.pitch === pitch ? last.geometry
      : {...EMPTY_GEOMETRY, viewportHeight: pitch?.viewportHeight ?? 0};
    const changedInputs = last && (last.items !== items || last.keys !== keys ||
      last.pitch.rowHeight !== pitch?.rowHeight || last.pitch.viewportHeight !== pitch?.viewportHeight);
    const anchorScroll = canWindow && changedInputs && pitch && last ? reconcileListAnchor({
      previousKeys: last.keys,
      keys,
      keyIndices: indices.value,
      firstVisibleIndex: last.plan.firstVisibleIndex,
      offset: last.plan.offset < 0 ? last.plan.offset : last.plan.offset / last.pitch.rowHeight * pitch.rowHeight,
      rowHeight: pitch.rowHeight,
      viewportHeight: geometry.viewportHeight,
      startOffset: geometry.startOffset,
      trailingContentHeight: Math.max(0, (last.geometry.scrollHeight ?? 0) - last.geometry.startOffset - last.plan.totalHeight),
    }) : undefined;
    const pending = tracking?.pending;
    const awaiting = tracking?.source === source && pending && pending.snapshot.scrollTop === current.scrollTop &&
      (pending.to !== current.scrollTop || pending.snapshot === current);
    const pendingScroll = anchorScroll ?? (awaiting ? pending.to : undefined);
    const scrollTop = pendingScroll ?? geometry.scrollTop;
    const plan = canWindow && pitch ? calculateListWindow({
      ...geometry, rowCount, rowHeight: pitch.rowHeight, scrollTop, focusIndex: focusIndex.value,
    }) : null;
    if (!plan || !pitch) return {plan, pendingScroll, tracking: undefined};
    if (tracking?.source === source && tracking.snapshot === current && last?.items === items &&
      last?.keys === keys && last?.pitch === pitch) return {plan, pendingScroll, tracking};
    return {
      plan, pendingScroll,
      tracking: {
        source, snapshot: current,
        rendered: {items, keys, pitch, geometry: {...geometry, scrollTop}, plan},
        pending: anchorScroll !== undefined ? {snapshot: current, to: anchorScroll} : awaiting ? pending : undefined,
      },
    };
  });

  watchPostEffect(() => {
    const {plan, pendingScroll} = window.value;
    const viewport = options.value.viewport.value;
    if (plan && viewport && pendingScroll !== undefined && Math.abs(viewport.scrollTop - pendingScroll) > 0.5) {
      viewport.scrollTop = pendingScroll;
    }
  });

  const isWindowed = computed(() => window.value.plan !== null);
  const rowCount = computed(() => options.value.rowCount);
  const rowHeight = computed(() => options.value.pitch?.rowHeight ?? 0);
  const start = computed(() => window.value.plan?.start ?? 0);
  const end = computed(() => window.value.plan?.end ?? rowCount.value);
  const segments = computed<ListWindowSegment[]>(() => isWindowed.value
    ? createListWindowSegments(rowCount.value, rowHeight.value, start.value, end.value, focusIndex.value)
    : rowCount.value === 0 ? [] : [{type: 'rows', start: 0, end: rowCount.value}]);

  return {
    get segments() { return segments.value; },
    get plan() { return window.value.plan; },
    get isWindowed() { return isWindowed.value; },
    get snapshot() { return snapshot.value; },
    onItemFocus(key, focusTarget) {
      focusNote = noteFocusWithin(focusTarget ?? options.value.focusContainer.value) ?? focusNote;
      focusedKey.value = key;
    },
    onItemBlur() {
      focusNote = null;
      focusedKey.value = undefined;
    },
  };
}
