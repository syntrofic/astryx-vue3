// Copyright (c) Meta Platforms, Inc. and affiliates.
// SelectorControl 的内部 props 契约（官方 Selector.tsx 中 selectorContent 片段的投影）

/**
 * @file SelectorControl.types.ts
 * @input Selector.vue 解析后的状态 + ids
 * @output SelectorControlProps / SelectorControlEmits
 * @position Selector 内部（非公开 API）：把 `<div class="astryx-selector">` 控件盒
 *   与浮层从 Field 外壳中拆出，使 InputGroup 分支可复用同一段 DOM。
 */

import type {CSSProperties, VNodeChild} from 'vue';
import type {IconName} from '../Icon';
import type {XStyle} from '../../utils';
import type {LayerPlacement} from '../Layer';
import type {SelectorIdSet} from './hooks';
import type {
  SelectorContent,
  SelectorIcon,
  SelectorOptionData,
  SelectorOptionType,
} from './SelectorOption.types';
import type {
  SelectorPresentation,
  SelectorSize,
  SelectorStatus,
  SelectorStatusType,
  SelectorVariant,
} from './Selector.types';

export interface SelectorControlProps {
  ids: SelectorIdSet;
  label: string;
  description?: string;
  variant: SelectorVariant;
  size: SelectorSize;
  status?: SelectorStatus;
  /** 官方 effectiveStatusVariant（attached/detached/tooltip）。 */
  statusVariant: 'attached' | 'detached' | 'tooltip';
  isDisabled: boolean;
  disabledMessage?: string;
  isReadOnly: boolean;
  /** 官方 isEffectivelyReadOnly = isReadOnly && !isDisabled。 */
  isEffectivelyReadOnly: boolean;
  hasSearch: boolean;
  placeholder: string;
  searchPlaceholder: string;
  emptyText: SelectorContent;
  emptySearchText: SelectorContent;
  /** Optimistic value shown in the trigger and used by keyboard navigation. */
  value: string | null | undefined;
  /** Controlled value submitted by the hidden form input and marked selected. */
  committedValue?: string | null;
  selectedItem: SelectorOptionData | undefined;
  hasClear: boolean;
  isLoading: boolean;
  htmlName?: string;
  /** 原始选项（含 section/divider，浮层渲染用）。 */
  options: readonly SelectorOptionType[];
  /** 扁平化的可选项（键盘/过滤用）。 */
  selectableItems: readonly SelectorOptionData[];
  indicatorPosition: 'start' | 'end';
  startIcon?: SelectorContent | SelectorIcon;
  renderOption?: (option: SelectorOptionData) => SelectorContent | VNodeChild;
  renderValue?: (option: SelectorOptionData) => SelectorContent | VNodeChild;
  presentation: SelectorPresentation;
  placement?: LayerPlacement;
  isDefaultOpen: boolean;
  isInInputGroup: boolean;
  /** 官方 isValueInTriggerName + triggerLabelledBy 的结果。 */
  triggerLabelledBy?: string;
  /** 由 Selector.vue 计算的 aria 连线。 */
  ariaDescribedBy?: string;
  ariaRequired?: string;
  hasRequiredDescription: boolean;
  isRequired: boolean;
  /** 官方 controlXstyle / controlStyle（作用于控件盒）。 */
  controlXstyle?: XStyle;
  controlClassName?: string;
  controlStyle?: CSSProperties;
  /** 调用方放在 trigger 上的剩余 attrs（aria-* 与 data-* 等）。 */
  triggerAttrs: Record<string, unknown>;
  /** 调用方 onClick / onFocus / onKeyDown（原生事件，attrs 透传形态）。 */
  callerOnClick?: (event: MouseEvent) => void;
  callerOnFocus?: (event: FocusEvent) => void;
  callerOnKeyDown?: (event: KeyboardEvent) => void;
}

export interface SelectorControlEmits {
  (e: 'select', value: string): void;
  (e: 'clear'): void;
  (e: 'openChange', open: boolean): void;
}

/** 官方 STATUS_ICON_MAP / STATUS_ICON_COLOR_MAP。 */
export const STATUS_ICON_MAP: Record<SelectorStatusType, IconName> = {
  warning: 'warning',
  error: 'error',
  success: 'success',
};

export const STATUS_ICON_COLOR_MAP: Record<
  SelectorStatusType,
  'warning' | 'error' | 'success'
> = {
  warning: 'warning',
  error: 'error',
  success: 'success',
};
