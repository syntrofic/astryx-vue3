// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Table/plugins/selection/{useTableSelection,
// useTableSelectionState}.tsx（241 + 474 行）

/**
 * @file plugins/selection.ts
 * @input 行数据 / 选择配置
 * @output useTableSelectionState（受控选择状态）+ useTableSelection（行为插件）
 * @position Table 选择插件；`TableSelectionToolbar` 消费 selectionState。
 *
 * 行渲染在独立 Vue effect 中订阅布尔快照，涉及未变更项的状态不会重新生成单元格。
 * 行属性仍在 SSR 首帧输出。通过稳定插件与响应式配置 getter 接收受控选择变化。
 */

import {computed, h, type ComputedRef, type VNodeChild} from 'vue';
import {CheckboxInput} from '../../CheckboxInput';
import {registerEnglishFallback} from '../../../i18n';
import english from '../../../i18n/generated-english/Table/plugins/selection/useTableSelection.generated';
import {pixel} from '../columnUtils';
import {usePluginTranslator} from './i18n';
import {registerFixedHeightColumn} from '../windowing/tableColumnAdmission';
import type {
  BodyRowRenderProps,
  TableColumn,
  TablePlugin,
} from '../Table.types';

registerEnglishFallback(english);

/** 合成选择列的 key（与官方 `__xds_selection` 一致）。 */
const SELECTION_COLUMN_KEY = '__xds_selection';
const SELECTION_COLUMN_WIDTH = pixel(36);

/** 选择状态（官方 `TableSelectionState`）。 */
export interface TableSelectionState {
  /** Complete controlled selection, including keys outside the current view. */
  readonly selectedKeys: ReadonlySet<string>;
  /** Number of keys in the complete controlled selection. */
  readonly selectedCount: number;
  /** Whether the complete controlled selection contains any keys. */
  readonly hasSelection: boolean;
  /** Clear every selected key, including keys outside the current view. */
  clearSelection: () => void;
}

/** 选择行为插件配置（官方 `UseTableSelectionConfig`）。 */
export interface UseTableSelectionConfig<
  T extends Record<string, unknown> = Record<string, unknown>,
> {
  /** Is this item currently selected? */
  getIsItemSelected: (item: T) => boolean;
  /** Called when a row checkbox is toggled. isSelected = new desired state. */
  onSelectItem: (event: {item: T; isSelected: boolean}) => void;
  /** Called when select-all checkbox is toggled. */
  onSelectAll: (event: {isAllSelected: boolean}) => void;
  /** Are all selectable items currently selected? */
  getIsAllSelected: () => boolean;
  /** Is the selection partial (some but not all)? */
  getIsIndeterminate?: () => boolean;
  /** Should this row show a checkbox? @default () => true */
  getIsItemSelectable?: (item: T) => boolean;
  /** Is this row's checkbox interactive? @default () => true */
  getIsItemEnabled?: (item: T) => boolean;
  /** Derive a human-readable identity for a row ("Select <label>"). */
  getRowLabel?: (item: T) => string;
  /** Paint checked rows with the accent wash. @default true */
  hasRowHighlight?: boolean;
}

/** 选择状态 hook 配置（官方 `UseTableSelectionStateConfig`）。 */
export interface UseTableSelectionStateConfig<
  T extends Record<string, unknown> = Record<string, unknown>,
> {
  /** The data array currently rendered (filtered/visible data). */
  data: T[];
  /** Key extractor — returns a unique string ID for each item. */
  idKey: (keyof T & string) | ((item: T) => string);
  /** Should this row show a checkbox? @default () => true */
  getIsItemSelectable?: (item: T) => boolean;
  /** Is this row's checkbox interactive? @default () => true */
  getIsItemEnabled?: (item: T) => boolean;
  /** Controlled selected keys. */
  selectedKeys: ReadonlySet<string>;
  /** Setter for the controlled selected keys（值或 updater 函数）。 */
  setSelectedKeys: (
    next:
      | ReadonlySet<string>
      | ((prev: ReadonlySet<string>) => ReadonlySet<string>),
  ) => void;
}

/** `useTableSelectionState` 的返回值。 */
export interface UseTableSelectionStateResult<
  T extends Record<string, unknown> = Record<string, unknown>,
> {
  /** Ready-to-use config for useTableSelection. */
  selectionConfig: UseTableSelectionConfig<T>;
  /** Shared state for selection-aware UI outside the behavior plugin. */
  selectionState: TableSelectionState;
}

const stableTrue = () => true;

/** 受控选择状态 + 正确的「全选 / 清空」语义（保留不可操作但已选中的行）。 */
export function useTableSelectionState<
  T extends Record<string, unknown> = Record<string, unknown>,
>(config: UseTableSelectionStateConfig<T>): UseTableSelectionStateResult<T> {
  const getId = (item: T): string => typeof config.idKey === 'function'
    ? config.idKey(item)
    : String(item[config.idKey]);
  const getIsItemSelectable = (item: T) => (config.getIsItemSelectable ?? stableTrue)(item);
  const getIsItemEnabled = (item: T) => (config.getIsItemEnabled ?? stableTrue)(item);
  const isActionable = (item: T) => getIsItemSelectable(item) && getIsItemEnabled(item);
  const actionableIDs = computed(() => new Set(config.data.filter(isActionable).map(getId)));
  const selectableIDs = () => actionableIDs.value;

  const frozenSelectedIDs = (ids: ReadonlySet<string>) => {
    const actionable = selectableIDs();
    const frozen = new Set<string>();
    for (const id of ids) if (!actionable.has(id)) frozen.add(id);
    return frozen;
  };

  const getAllSelected = () => {
    const actionable = selectableIDs();
    if (actionable.size === 0) return false;
    const union = new Set([...config.selectedKeys, ...actionable]);
    return union.size === config.selectedKeys.size;
  };

  const getIsIndeterminate = () => {
    const actionable = selectableIDs();
    let selectedActionableCount = 0;
    for (const item of config.data) {
      if (isActionable(item) && config.selectedKeys.has(getId(item))) {
        selectedActionableCount++;
      }
    }
    return selectedActionableCount > 0 && selectedActionableCount < actionable.size;
  };

  const selectionConfig: UseTableSelectionConfig<T> = {
    getIsItemSelected: item => config.selectedKeys.has(getId(item)),
    onSelectItem: ({item, isSelected}) => {
      const id = getId(item);
      config.setSelectedKeys(previous => {
        const next = new Set(previous);
        if (isSelected) next.add(id);
        else next.delete(id);
        return next;
      });
    },
    onSelectAll: ({isAllSelected}) => {
      const selected = config.selectedKeys;
      config.setSelectedKeys(isAllSelected
        ? new Set([...selected, ...selectableIDs()])
        : frozenSelectedIDs(selected));
    },
    getIsAllSelected: getAllSelected,
    getIsIndeterminate,
    getIsItemSelectable,
    getIsItemEnabled,
  };

  const selectionState: TableSelectionState = {
    get selectedKeys() { return config.selectedKeys; },
    get selectedCount() { return config.selectedKeys.size; },
    get hasSelection() { return config.selectedKeys.size > 0; },
    clearSelection: () => config.setSelectedKeys(new Set<string>()),
  };

  return {selectionConfig, selectionState};
}

/** 行选择背景（官方 `colorVars['--color-accent-muted']`）。 */
const SELECTED_BG = 'var(--color-accent-muted)';

/**
 * 行选择行为插件：注入复选框列、表头全选、行 `aria-selected` / `data-selected`。
 *
 * Each data row reads its own selection snapshot in its render effect.
 */
export function useTableSelection<
  T extends Record<string, unknown> = Record<string, unknown>,
>(config: UseTableSelectionConfig<T>): TablePlugin<T> {
  const t = usePluginTranslator();
  const snapshots = new WeakMap<T, ComputedRef<boolean>>();
  const getIsSelected = (item: T) => {
    let snapshot = snapshots.get(item);
    if (!snapshot) {
      snapshot = computed(() => config.getIsItemSelected(item));
      snapshots.set(item, snapshot);
    }
    return snapshot.value;
  };
  const isSelectable = (item: T) => config.getIsItemSelectable?.(item) ?? true;
  const isEnabled = (item: T) => config.getIsItemEnabled?.(item) ?? true;
  const hasHighlight = () => config.hasRowHighlight ?? true;
  /** 官方 `getRowLabel == null ? t(selectRow) : t(selectRowNamed, {label})`。 */
  const rowLabel = (item: T) => {
    const label = config.getRowLabel?.(item);
    return label == null
      ? t('@astryx.table.selection.selectRow')
      : t('@astryx.table.selection.selectRowNamed', {label});
  };

  const selectionColumn: TableColumn<T> = {
    key: SELECTION_COLUMN_KEY,
    header: {
      // 官方 header 是 <div class=…><SelectAllCheckbox/></div>；用组件对象表达
      // 「每次渲染重建」，Table.vue 的 normalizeContent 负责转 VNode。
      name: 'TableSelectionHeader',
      render: () =>
        h(
          'div',
          {class: 'astryx-table__selection-cell'},
          h(CheckboxInput, {
            label: t('@astryx.table.selection.selectAllRows'),
            isLabelHidden: true,
            size: 'sm',
            value: config.getIsAllSelected()
              ? true
              : (config.getIsIndeterminate?.() ?? false)
                ? ('indeterminate' as const)
                : false,
            onChange: () =>
              config.onSelectAll({isAllSelected: !config.getIsAllSelected()}),
          }),
        ),
      // 组件选项对象不是 VNodeChild，但 Table.vue 的 normalizeContent 按约定
      // 识别带 render 的对象并包成 VNode（见该函数注释）；此处仅为该内部契约断言。
    } as unknown as VNodeChild,
    width: SELECTION_COLUMN_WIDTH,
    resizable: false,
    renderCell: (item: T) =>
      !isSelectable(item)
        ? null
        : h(
            'div',
            {class: 'astryx-table__selection-cell'},
            h(CheckboxInput, {
              label: rowLabel(item),
              isLabelHidden: true,
              size: 'sm',
              value: getIsSelected(item),
              isDisabled: !isEnabled(item),
              onChange: () =>
                config.onSelectItem({item, isSelected: !getIsSelected(item)}),
            }),
          ),
  };

  // 选择列是固定高度的结构性渲染器（复选框）：允许行窗口化（官方同款注册）。
  registerFixedHeightColumn(selectionColumn);
  return {
    rowModel: 'flat',
    transformColumns(columns: TableColumn<T>[]) {
      return [selectionColumn, ...columns];
    },
    transformBodyRow(props: BodyRowRenderProps, item: T) {
      const isSelected = getIsSelected(item);
      const highlight = hasHighlight() && isSelected;
      const style = {
        ...((props.htmlProps.style as Record<string, unknown>) ?? {}),
        ...(highlight
          ? {backgroundColor: SELECTED_BG, '--table-row-overlay': SELECTED_BG}
          : {}),
      };
      return {
        ...props,
        htmlProps: {
          ...props.htmlProps,
          ...(isSelected
            ? {'aria-selected': 'true', 'data-selected': 'selected'}
            : {}),
          ...(Object.keys(style).length > 0 ? {style} : {}),
        },
      };
    },
  };
}
