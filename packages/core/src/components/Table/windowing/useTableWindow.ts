// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17：
//   src/Table/plugins/virtualization/useTableWindow.ts（593 行的行窗口部分）
//   src/virtualization/useListWindow.ts（290 行，窗口 + 锚定 + 焦点岛）

/**
 * @file useTableWindow.ts
 * @input Table 数据 / 规范行 key / 行窗口能力配置 / 共享几何快照
 * @output 行窗口 segment（含 gap 高度）、渲染计划、聚焦行保留、数据重排锚定
 * @position Table 在私有 list-window 数学之上的**行**适配层。
 *
 * 与官方语义一致：
 * - 只有「数据模式 + flat 行模型 + 显式唯一 idKey + 单行内容准入 + 几何合法」
 *   才窗口化；否则 Table 全量渲染。
 * - segment 的 gap 高度 = 未挂载行数 × pitch，渲染为 `aria-hidden` 的 spacer 行；
 * - 聚焦行不在窗口内时作为独立保留区间挂载（焦点岛）；
 * - 数据 / pitch 变化后按首可见 key 重算 `scrollTop`（锚定），scroll 本身不锚定。
 *
 * 与官方差异（登记于 docs/parity/Table.md）：
 * - 首帧使用 `initialViewportHeight`，挂载后测不到可用高度时退回全量渲染。
 * - 尺寸实测与诊断由 Table 的共享几何提交驱动，不另设观察器。
 */

import {
  computed,
  onMounted,
  shallowRef,
  watch,
  type ComputedRef,
  type Ref,
} from 'vue';
import {
  calculateListWindow,
  createListWindowSegments,
  reconcileListAnchor,
  type ListWindowPlan,
  type ListWindowSegment,
} from './listWindow';
import {hasValidRowWindowGeometry} from './tableVirtualization';
import type {UseTableRowsVirtualizationConfig} from './tableVirtualization';
import type {TableGeometrySnapshot} from './tableGeometry';
import {closestAlongFlatTree} from '../../../composables/flatTree';
import {useDevWarningPerMessage} from '../../../composables/useDevWarning';
import {checkTableRowGeometry, TABLE_ROW_PITCH_EPSILON} from './tableRowGeometry';
import {useWindowFocusIsland} from './windowFocus';

export interface UseTableWindowOptions {
  /** 已解析的行能力配置（未提供能力时为 undefined）。 */
  config: ComputedRef<Readonly<UseTableRowsVirtualizationConfig> | undefined>;
  /** 两轴共享的准入（data 模式 / flat / 显式唯一身份 / 非 wrap / 列准入）。 */
  isAdmitted: ComputedRef<boolean>;
  data: ComputedRef<readonly Record<string, unknown>[]>;
  /** 规范行 key，长度与 data 相同（窗口化时）。 */
  keys: ComputedRef<readonly (string | number)[]>;
  geometry: Ref<TableGeometrySnapshot>;
  viewport: Ref<HTMLElement | null>;
  body: Ref<HTMLTableSectionElement | null>;
  table: Ref<HTMLTableElement | null>;
}

function sameSegments(
  a: readonly ListWindowSegment[],
  b: readonly ListWindowSegment[],
): boolean {
  if (a.length !== b.length) {
    return false;
  }
  for (let index = 0; index < a.length; index++) {
    const left = a[index];
    const right = b[index];
    if (left === undefined || right === undefined) {
      return false;
    }
    if (left.type !== right.type) {
      return false;
    }
    if (
      left.start !== right.start ||
      left.end !== right.end ||
      (left.type === 'gap' && left.height !== (right as {height: number}).height)
    ) {
      return false;
    }
  }
  return true;
}

export interface UseTableWindowResult {
  segments: ComputedRef<ListWindowSegment[]>;
  plan: ComputedRef<ListWindowPlan | null>;
  /** 当前是否真的在窗口化（已测得 viewport 且计划有效）。 */
  isWindowed: ComputedRef<boolean>;
  /** 窗口化时每行的固定高度（px）。 */
  rowHeight: ComputedRef<number | undefined>;
  /** 聚焦行逻辑索引（窗口外时保留挂载）。 */
  focusedIndex: ComputedRef<number | undefined>;
  validate: (logicalPositionColumns: ReadonlySet<number>, positionWidths: ReadonlyMap<number, number>) => void;
}

export function useTableWindow({
  config: declaredConfig,
  isAdmitted,
  data,
  keys,
  geometry,
  viewport,
  body,
  table,
}: UseTableWindowOptions): UseTableWindowResult {
  const hasNoLayoutAtMount = shallowRef(false);
  const measuredPitch = shallowRef<{declared: Readonly<UseTableRowsVirtualizationConfig>; rowHeight: number}>();
  const config = computed(() => {
    const declared = declaredConfig.value;
    const measured = measuredPitch.value;
    return declared && measured && measured.declared === declared ? {...declared, rowHeight: measured.rowHeight} : declared;
  });
  const violation = shallowRef<{
    data: readonly Record<string, unknown>[];
    keys: readonly (string | number)[];
    declared: Readonly<UseTableRowsVirtualizationConfig>;
    reason: string;
  }>();
  const rejectedReason = computed(() => {
    const previous = violation.value;
    return previous && previous.data === data.value && previous.keys === keys.value && previous.declared === declaredConfig.value
      ? previous.reason : undefined;
  });
  useDevWarningPerMessage('Table', () => `${rejectedReason.value} Rendering all rows without fixed constraints.`,
    () => rejectedReason.value !== undefined);
  useDevWarningPerMessage('Table', () => {
    const measured = Math.round((config.value?.rowHeight ?? 0) * 100) / 100;
    const declared = Math.round((declaredConfig.value?.rowHeight ?? 0) * 100) / 100;
    return `Rows measure ${measured}px, not rowHeight ${declared}px. Windowing uses the measured height.`;
  }, () => config.value !== declaredConfig.value);
  onMounted(() => {
    hasNoLayoutAtMount.value = (viewport.value?.clientHeight ?? 0) <= 0;
  });
  const rowCount = computed(() => data.value.length);
  const rowHeight = computed(() => config.value?.rowHeight);

  /** 声明的几何 + 逻辑输入是否允许窗口化（服务端可判定的部分）。 */
  const canWindow = computed(
    () =>
      isAdmitted.value &&
      rejectedReason.value === undefined &&
      config.value != null &&
      hasValidRowWindowGeometry(config.value) &&
      rowCount.value > 0 &&
      keys.value.length === rowCount.value,
  );

  const focusedIndex = useWindowFocusIsland({
    active: canWindow,
    keys,
    container: body,
    viewport,
    resolve(target, section, {inside, owner}) {
      // 容器内按目标本身解析；焦点在 Layer 里时按打开它的行内元素解析。
      const rowTarget = inside ? target : owner;
      if (!rowTarget) return undefined;
      const row = closestAlongFlatTree(rowTarget, 'tr[data-table-logical-index]');
      if (!row || row.parentElement !== section) return undefined;
      return keys.value[Number(row.getAttribute('data-table-logical-index'))];
    },
  });

  const pendingAnchor = shallowRef<{from: number; to: number}>();

  const plan = computed<ListWindowPlan | null>(() => {
    const current = config.value;
    const snapshot = geometry.value;
    if (!canWindow.value || current == null || (!snapshot.isMeasured && hasNoLayoutAtMount.value)) {
      return null;
    }
    const pending = pendingAnchor.value;
    return calculateListWindow({
      rowCount: rowCount.value,
      rowHeight: current.rowHeight,
      viewportHeight: snapshot.isMeasured ? snapshot.viewportHeight : current.initialViewportHeight,
      scrollTop: pending?.from === snapshot.scrollTop ? pending.to : snapshot.scrollTop,
      scrollHeight: snapshot.isMeasured ? snapshot.scrollHeight : undefined,
      startOffset: snapshot.startOffset,
      isMeasured: snapshot.isMeasured,
      focusIndex: focusedIndex.value,
    });
  });

  const isWindowed = computed(() => plan.value != null);

  let validation: {
    body: HTMLTableSectionElement;
    data: readonly Record<string, unknown>[];
    keys: readonly (string | number)[];
    config: Readonly<UseTableRowsVirtualizationConfig>;
    columns: ReadonlySet<number>;
    positionWidths: ReadonlyMap<number, number>;
    layoutRevision: number;
    totalHeight: number;
    checkedRows: WeakSet<HTMLTableRowElement>;
  } | undefined;

  function validate(logicalPositionColumns: ReadonlySet<number>, positionWidths: ReadonlyMap<number, number>): void {
    const current = config.value;
    const declared = declaredConfig.value;
    const currentPlan = plan.value;
    const section = body.value;
    const scroller = viewport.value;
    const element = table.value;
    if (!current || !declared || !currentPlan || !section || !scroller || !element) {
      validation = undefined;
      return;
    }
    const items = data.value;
    const rowKeys = keys.value;
    const {layoutRevision} = geometry.value;
    const previous = validation;
    const changed = !previous || previous.body !== section || previous.data !== items || previous.keys !== rowKeys ||
      previous.config !== current || previous.columns !== logicalPositionColumns ||
      previous.positionWidths !== positionWidths || previous.layoutRevision !== layoutRevision;
    const totalHeight = currentPlan.totalHeight;
    const checkedRows = changed ? new WeakSet<HTMLTableRowElement>() : previous!.checkedRows;
    validation = {body: section, data: items, keys: rowKeys, config: current, columns: logicalPositionColumns,
      positionWidths, layoutRevision, totalHeight, checkedRows};
    const check = checkTableRowGeometry(section, scroller, element, current.rowHeight, totalHeight,
      logicalPositionColumns, checkedRows, changed || previous?.totalHeight !== totalHeight);
    if (!check) return;
    if ('reason' in check) {
      violation.value = {data: items, keys: rowKeys, declared, reason: check.reason};
    } else if (Math.abs(check.pitch - current.rowHeight) >= TABLE_ROW_PITCH_EPSILON) {
      measuredPitch.value = Math.abs(check.pitch - declared.rowHeight) < TABLE_ROW_PITCH_EPSILON
        ? undefined : {declared, rowHeight: check.pitch};
    }
  }

  // segment 数组按**值**稳定：几何 revison 变化会重算 plan，但同一窗口不应
  // 触发重新渲染（否则挂载行变化 → 几何失效 → 再渲染会形成循环）。
  let cachedSegments: ListWindowSegment[] = [];
  const segments = computed<ListWindowSegment[]>(() => {
    const current = config.value;
    const currentPlan = plan.value;
    const next: ListWindowSegment[] =
      currentPlan == null || current == null
        ? rowCount.value === 0
          ? []
          : [{type: 'rows', start: 0, end: rowCount.value}]
        : createListWindowSegments(
            rowCount.value,
            current.rowHeight,
            currentPlan.start,
            currentPlan.end,
            focusedIndex.value,
          );
    if (sameSegments(cachedSegments, next)) {
      return cachedSegments;
    }
    cachedSegments = next;
    return next;
  });

  // ---- 数据 / pitch 变化后的锚定（官方 reconcileListAnchor） ----
  interface LastWindow {
    keys: readonly (string | number)[];
    pitch: number;
    plan: ListWindowPlan;
    geometry: TableGeometrySnapshot;
  }
  let lastWindow: LastWindow | undefined;

  watch([plan, keys, config], ([nextPlan, nextKeys, current]) => {
    const snapshot = geometry.value;
    const previous = lastWindow;
    if (!nextPlan || !current || !snapshot.isMeasured) {
      lastWindow = undefined;
      pendingAnchor.value = undefined;
      return;
    }
    const pitch = current.rowHeight;
    lastWindow = {keys: nextKeys, pitch, plan: nextPlan, geometry: snapshot};
    if (!previous || (previous.keys === nextKeys && previous.pitch === pitch)) return;
    const to = reconcileListAnchor({
      previousKeys: previous.keys,
      keys: nextKeys,
      firstVisibleIndex: previous.plan.firstVisibleIndex,
      // An offset in leading content is independent of the row pitch.
      offset: previous.plan.offset < 0 ? previous.plan.offset : previous.plan.offset / previous.pitch * pitch,
      rowHeight: pitch,
      viewportHeight: snapshot.viewportHeight,
      startOffset: snapshot.startOffset,
      trailingContentHeight: Math.max(0, previous.geometry.scrollHeight - previous.geometry.startOffset - previous.plan.totalHeight),
    });
    pendingAnchor.value = to === snapshot.scrollTop ? undefined : {from: snapshot.scrollTop, to};
  });

  watch(pendingAnchor, pending => {
    const target = viewport.value;
    if (!pending || !target || pending.from !== geometry.value.scrollTop) return;
    if (Math.abs(target.scrollTop - pending.to) > 0.5) target.scrollTop = pending.to;
    if (Math.abs(target.scrollTop - pending.to) > 0.5) pendingAnchor.value = undefined;
  }, {flush: 'post'});
  watch(() => geometry.value.scrollTop, value => {
    if (pendingAnchor.value && pendingAnchor.value.from !== value) pendingAnchor.value = undefined;
  });

  return {segments, plan, isWindowed, rowHeight, focusedIndex, validate};
}
