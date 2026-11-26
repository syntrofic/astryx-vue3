<template>
  <!-- 官方是三张可堆叠的独立 BottomSheet：Filters → Add filter → value。
       每张打开在上一张之上，关闭顶层露出下层，因此不需要 Back 按钮。 -->
  <BottomSheet
    :is-open="isManageSheetOpen"
    :label="titleLabel"
    height="tall"
    :padding="0"
    :final-focus-ref="finalFocusRef ?? null"
    @open-change="handleManageOpenChange">
    <div ref="managePanel" class="astryx-power-search__bs-sheet astryx-power-search__bs-sheet-with-fixed-footer"
      @focusin="noteSheetFocus('manage', $event)">
      <div class="astryx-power-search__bs-header">
        <div class="astryx-power-search__bs-header-row">
          <div class="astryx-power-search__bs-header-text">
            <Heading :level="3">{{ titleLabel }}</Heading>
          </div>
          <Button
            v-if="isInteractive && filterRows.length > 0"
            :label="addFilterLabel"
            data-sheet-add=""
            variant="secondary"
            size="md"
            is-icon-only
            class="astryx-power-search__bs-touch-hit-area"
            @click="openFieldsStep">
            <template #icon>
              <PowerSearchPlusIcon />
            </template>
          </Button>
        </div>
      </div>

      <div class="astryx-power-search__bs-scroll-viewport">
        <div class="astryx-power-search__bs-scroll-content astryx-power-search__bs-body">
          <template v-if="filterRows.length > 0">
            <div class="astryx-power-search__bs-filters">
              <div
                v-for="row in filterRows"
                :key="row.key"
                :data-sheet-row-index="row.index"
                class="astryx-power-search__bs-row">
                <button
                  v-if="row.canEdit"
                  type="button"
                  class="astryx-power-search__bs-row-main astryx-power-search__bs-touch-action"
                  @click="row.isOneTap ? removeFilter(row.index) : openValueStepForEdit(row.index)">
                  <span class="astryx-power-search__bs-row-text">
                    {{ row.label }}
                    <span
                      v-if="row.value != null"
                      class="astryx-power-search__bs-row-value">
                      {{ row.value }}
                    </span>
                  </span>
                </button>
                <div v-else class="astryx-power-search__bs-row-main">
                  <span class="astryx-power-search__bs-row-text">
                    {{ row.label }}
                    <span
                      v-if="row.value != null"
                      class="astryx-power-search__bs-row-value">
                      {{ row.value }}
                    </span>
                  </span>
                </div>
                <Button
                  v-if="row.canRemove"
                  data-sheet-remove=""
                  class="astryx-power-search__bs-row-remove astryx-power-search__bs-touch-action astryx-power-search__sheet-touch-hit-area"
                  :label="removeFilterLabel(row.fieldLabel)"
                  variant="ghost"
                  size="sm"
                  is-icon-only
                  @click="removeFilter(row.index)">
                  <template #icon>
                    <Icon icon="close" size="sm" color="secondary" />
                  </template>
                </Button>
              </div>
            </div>
          </template>
          <div
            v-else
            class="astryx-power-search__bs-empty astryx-power-search__bs-empty-state">
            <EmptyState
              :title="isDraftDirty ? noFiltersInDraftLabel : noFiltersLabel"
              :description="noFiltersDescription"
              :heading-level="4"
              is-compact>
              <template #icon>
                <Icon icon="funnel" size="lg" color="secondary" />
              </template>
              <template v-if="isInteractive" #actions>
                <Button
                  :label="addFilterLabel"
                  data-sheet-add=""
                  variant="primary"
                  size="lg"
                  class="astryx-power-search__bs-touch-action"
                  @click="openFieldsStep">
                  <template #icon>
                    <PowerSearchPlusIcon />
                  </template>
                </Button>
              </template>
            </EmptyState>
          </div>
        </div>
      </div>

      <div
        v-if="filterRows.length > 0 || isDraftDirty"
        class="astryx-power-search__bs-footer astryx-power-search__bs-fixed-footer">
        <Button
          v-if="showsClearAll"
          ref="clearAllButtonRef"
          :label="clearAllLabel"
          variant="secondary"
          size="lg"
          class="astryx-power-search__bs-footer-equal-action"
          @click="openClearConfirmation" />
        <Button
          :label="doneLabel"
          variant="primary"
          size="lg"
          :class="
            showsClearAll
              ? 'astryx-power-search__bs-footer-equal-action'
              : 'astryx-power-search__bs-footer-sole-action'
          "
          @click="handleDone" />
      </div>
    </div>
  </BottomSheet>

  <BottomSheet
    :is-open="isFieldsSheetOpen"
    :final-focus-ref="nestedFinalFocus"
    :label="addFilterLabel"
    height="tall"
    :padding="0"
    @open-change="handleFieldsOpenChange">
    <div ref="fieldsPanel" class="astryx-power-search__bs-sheet astryx-power-search__bs-sheet-with-fixed-footer"
      @focusin="noteSheetFocus('fields', $event)">
      <div class="astryx-power-search__bs-header">
        <div class="astryx-power-search__bs-header-row">
          <div class="astryx-power-search__bs-header-text">
            <Heading :level="3">{{ addFilterLabel }}</Heading>
          </div>
        </div>
        <div
          v-if="hasContentSearch"
          class="astryx-power-search__bs-content-search">
          <TextInput
            :label="searchLabel"
            is-label-hidden
            role="searchbox"
            :aria-controls="contentResultsId"
            :placeholder="contentPlaceholder"
            :value="contentQuery"
            has-clear
            size="lg"
            width="100%"
            :is-disabled="!isInteractive"
            @change="contentQuery = $event"
            @keydown="handleContentSearchKeyDown">
            <template #start-icon>
              <Icon icon="search" size="sm" color="secondary" />
            </template>
          </TextInput>
        </div>
        <TextInput
          v-else-if="showsFieldSearch"
          :label="searchFieldsLabel"
          is-label-hidden
          :placeholder="searchFieldsPlaceholder"
          :value="fieldQuery"
          size="lg"
          width="100%"
          :is-disabled="!isInteractive"
          @change="fieldQuery = $event">
          <template #start-icon>
            <Icon icon="search" size="sm" color="secondary" />
          </template>
        </TextInput>
      </div>

      <div class="astryx-power-search__bs-scroll-viewport">
        <div class="astryx-power-search__bs-scroll-content astryx-power-search__bs-body">
          <!-- content-search：字段 typeahead 的同步建议行 -->
          <template v-if="hasContentSearch">
            <List
              v-if="contentResults.length > 0"
              :id="contentResultsId"
              :aria-label="searchResultsLabel"
              has-dividers
              density="spacious"
              edge="bleed">
              <ListItem
                v-for="item in contentResults"
                :key="item.id"
                :label="item.label"
                :is-disabled="!isInteractive"
                @click="handleContentSuggestionSelect(item)" />
            </List>
            <div
              v-else-if="contentQuery.trim() !== ''"
              :id="contentResultsId"
              class="astryx-power-search__bs-empty-state">
              <EmptyState
                :key="contentQuery"
                :title="noResultsLabel"
                :description="tryDifferentSearchLabel"
                :heading-level="4"
                is-compact>
                <template #icon>
                  <Icon icon="search" size="lg" color="secondary" />
                </template>
              </EmptyState>
            </div>
            <div v-else :id="contentResultsId" />
          </template>
          <!-- field 浏览：按 group 分组渲染（ungrouped 在前，标题 General） -->
          <template v-else-if="groupedFields.length > 0">
            <div
              v-for="group in groupedFields"
              :key="group.heading"
              class="astryx-power-search__bs-field-group">
              <Heading :level="4" class="astryx-power-search__bs-field-group-title">
                {{ group.heading === '' ? ungroupedFieldsLabel : group.heading }}
              </Heading>
              <div class="astryx-power-search__bs-fields-list">
                <button
                  v-for="field in group.fields"
                  :key="field.key"
                  :data-sheet-field-key="field.key"
                  type="button"
                  class="astryx-power-search__bs-field-row astryx-power-search__bs-touch-action"
                  :aria-disabled="!isInteractive ? 'true' : undefined"
                  @click="chooseField(field.key)">
                  <span class="astryx-power-search__bs-row-text">
                    {{ field.label }}
                  </span>
                  <span
                    v-if="field.description != null"
                    class="astryx-power-search__bs-field-description">
                    {{ field.description }}
                  </span>
                  <Icon
                    :icon="isImmediateAddField(field.key) ? PowerSearchPlusIcon : 'chevronRight'"
                    size="sm"
                    color="secondary" />
                </button>
              </div>
            </div>
          </template>
          <div
            v-else-if="fieldQuery.trim() !== ''"
            class="astryx-power-search__bs-empty-state">
            <EmptyState
              :title="noMatchingFieldsLabel"
              :description="tryDifferentSearchLabel"
              :heading-level="4"
              is-compact>
              <template #icon>
                <Icon icon="search" size="lg" color="secondary" />
              </template>
            </EmptyState>
          </div>
        </div>
      </div>

      <div
        v-if="isFieldPickerDirectEntry"
        class="astryx-power-search__bs-footer astryx-power-search__bs-fixed-footer">
        <Button
          :label="doneLabel"
          variant="primary"
          width="100%"
          class="astryx-power-search__bs-touch-action"
          @click="handleDone" />
      </div>
    </div>
  </BottomSheet>

  <BottomSheet
    :is-open="step === 'value'"
    :final-focus-ref="nestedFinalFocus"
    :label="editorTitle"
    height="tall"
    :padding="0"
    purpose="info"
    @open-change="handleValueOpenChange">
    <div class="astryx-power-search__bs-sheet astryx-power-search__bs-sheet-with-fixed-footer">
      <div class="astryx-power-search__bs-header astryx-power-search__bs-header-scrolls-to-top">
        <div class="astryx-power-search__bs-header-row">
          <div class="astryx-power-search__bs-header-text">
            <Heading :level="3">{{ editorTitle }}</Heading>
          </div>
        </div>
      </div>
      <div class="astryx-power-search__bs-scroll-viewport">
        <div class="astryx-power-search__bs-scroll-content astryx-power-search__bs-body">
          <div v-if="draftFilter != null && !isDraftUnavailable" class="astryx-power-search__bs-control-section">
            <Text type="supporting" color="secondary">
              {{ draftFieldLabel }}
            </Text>
            <Selector
              v-if="draftOperators.length > 1"
              :label="operatorLabel"
              is-label-hidden
              :options="draftOperatorOptions"
              :value="draftFilter.operator"
              @change="handleOperatorChange" />
          </div>
          <div class="astryx-power-search__bs-editor-input">
            <PowerSearchNestedEditor
              v-if="draftFilter != null && draftOperatorValue?.type === 'nested'"
              :key="`${draftFilter.mode}-${draftFilter.index ?? ''}-${draftFilter.field}-${draftFilter.operator ?? ''}`"
              :config="config"
              :partial-filter="draftFilter"
              :operator-options="draftOperatorOptions"
              :has-root-operator-picker="false"
              :max-menu-items="maxOperatorMenuItems ?? maxMenuItems"
              :timezone-i-d="timezoneID"
              :is-read-only="!isInteractive"
              class="astryx-power-search__nested-sheet-container"
              @partial-filter-change="handleNestedValueChange" />
            <PowerSearchValueEditor
              v-else-if="draftOperatorValue != null"
              :operator-value="draftOperatorValue"
              :filter-value="draftFilter?.value"
              :config="config"
              :max-menu-items="maxMenuItems"
              :is-disabled="!isInteractive"
              :on-unstage="handleValueUnstage"
              :timezone-i-d="timezoneID"
              :field-label="draftFieldLabel"
              :presentation="'bottom-sheet'"
              @change="handleValueChange" />
            <div v-else-if="isDraftUnavailable" ref="unavailableFilterEl" class="astryx-power-search__bs-empty-state">
              <Text type="supporting" color="secondary">{{ strings.t('@astryx.powersearch.sheet.filterUnavailable') }}</Text>
            </div>
          </div>
        </div>
      </div>
      <div class="astryx-power-search__bs-footer astryx-power-search__bs-fixed-footer">
        <Button
          :label="cancelLabel"
          variant="secondary"
          size="lg"
          class="astryx-power-search__bs-footer-equal-action"
          @click="cancelValue" />
        <Button
          :label="applyLabel"
          variant="primary"
          size="lg"
          :is-disabled="!canApplyValue"
          class="astryx-power-search__bs-footer-equal-action"
          @click="applyValue" />
      </div>
    </div>
  </BottomSheet>

  <SheetConfirmation
    v-if="isClearConfirmationOpen"
    :is-open="true"
    :title="clearAllTitle"
    :description="clearAllDescription"
    :cancel-label="clearAllCancelLabel"
    :action-label="clearAllConfirmLabel"
    @open-change="handleClearConfirmationOpenChange"
    @action="confirmClearAll" />
  <SheetConfirmation
    v-if="isDiscardConfirmationOpen"
    :is-open="true"
    :title="discardTitle"
    :description="discardDescription"
    :cancel-label="keepEditingLabel"
    :action-label="discardConfirmLabel"
    @open-change="handleDiscardConfirmationOpenChange"
    @action="confirmDiscard" />
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/PowerSearch/PowerSearchBottomSheet.tsx（2572 行）

/**
 * @file PowerSearchBottomSheet.vue
 * @input isOpen / config / filters / 编辑与只读开关 / i18n 文案等
 * @output `presentation="bottom-sheet"` 的触摸表面：三张可堆叠的独立
 *   BottomSheet——Filters、Add filter、value——每张打开在上一张之上，关闭顶层
 *   露出下层（无 Back 按钮）。草稿 + Done 一次性回放编辑。
 * @position PowerSearch 内部呈现面（不公开导出），由 PowerSearch.vue 在
 *   isSheetOpen || isSheetPresented 时按需挂载。
 *
 * 对齐官方的语义：
 * - 一次打开的 flow 编辑一份 draft；Done 把编辑日志按顺序重放并上报
 *   （`replayDraftEdits`），受控父组件期间新增/删除的 filter 不会被覆盖；
 * - 空 filters 且可交互时直接从 Add filter 进入（`isFieldPickerDirectEntry`：
 *   没有下层 Filters sheet，Add filter 自己带 Done 页脚）；
 * - 三张 sheet 的打开条件与官方一致：`step` + draft 模式 + 进入来源；
 * - 行 = 字段 + 操作符 + 值文本（与 popover token 同一套格式化）；one-tap
 *   （empty 操作符）行点击即删除，其它可编辑行打开 value sheet；
 * - Add filter 里字段按 group 分组（ungrouped 在前，标题 General）；配置了
 *   `contentSearchFieldKey` 时用 content-search 搜索框 + 同步建议行；
 * - 字段浏览上限 1000 行（`MAX_BROWSE_MENU_ITEMS`），非空查询按
 *   `maxSearchResults` 截断；
 * - Clear all 与脏 draft 的关闭先 `SheetConfirmation` 二次确认；
 * - sheet 打开期间 EndLane 结果数变化在 sheet 内播报（官方时序）。
 *
 * TEMP-PENDING（docs/parity/PowerSearch.md）：
 * - value 步复用 popover 的 PowerSearchValueEditor 和 NestedEditor；
 * - `components.*` 覆盖组件未接入；
 * - 模态内播报路由（Vue `useAnnounce` 写页面级 region）。
 */

import {useCalendarSystem} from '../../i18n';
import {computed, nextTick, ref, useId, watch} from 'vue';
import {BottomSheet} from '../BottomSheet';
import SheetConfirmation from '../BottomSheet/SheetConfirmation.vue';
import {Button} from '../Button';
import {EmptyState} from '../EmptyState';
import {Heading} from '../Heading';
import {Icon} from '../Icon';
import {List, ListItem} from '../List';
import {Selector} from '../Selector';
import {Text} from '../Text';
import {TextInput} from '../TextInput';
import type {InternalConfig} from './internalConfig';
import {isElement, useAnnounce} from '../../composables';
import {useAnnounceRenderedText} from '../../composables/useAnnounceRenderedText';
import {usePowerSearchStrings} from './PowerSearch.strings';
import {formatTokenValueText} from './format';
import {resolveOperatorLabel} from './resolveOperatorLabel';
import type {SearchSource} from '../Typeahead';
import type {
  FilterValue,
  PowerSearchChangeType,
  PowerSearchField,
  PowerSearchFilter,
  PowerSearchItem,
  PowerSearchOperator,
  PartialFilter,
} from './PowerSearch.types';
import {filterSignature, hasSameFilters, type DraftEdit} from './powerSearchSheetDraft';
import {
  createFilterIdentities,
  createSheetSuggestionSource,
  fieldMatchesQuery,
  resolveFilterIdentityIndex,
} from './powerSearchSheetUtils';
import PowerSearchPlusIcon from './PowerSearchPlusIcon.vue';
import PowerSearchValueEditor from './PowerSearchValueEditor.vue';
import {PowerSearchNestedEditor} from './PowerSearchNestedEditor';

const props = withDefaults(
  defineProps<{
    isOpen: boolean;
    finalFocusRef?: {current: HTMLElement | null} | null;
    config: InternalConfig;
    filters: ReadonlyArray<PowerSearchFilter>;
    isReadOnly: boolean;
    isDisabled: boolean;
    hasClear: boolean;
    /** 字段 typeahead 的搜索源：content-search 的建议行来自它。 */
    searchSource: SearchSource<PowerSearchItem>;
    /** content-search 的输入 placeholder（官方 `placeholder`）。 */
    placeholder?: string;
    maxMenuItems?: number;
    maxOperatorMenuItems?: number;
    maxSearchResults?: number;
    timezoneID?: string;
    saveButtonLabel?: string;
    /** EndLane 的结果数文本：sheet 打开期间它的变化在 dialog 内播报。 */
    resultCountText?: string | null;
  }>(),
  {
    finalFocusRef: null,
    placeholder: undefined,
    maxMenuItems: undefined,
    maxOperatorMenuItems: undefined,
    maxSearchResults: undefined,
    timezoneID: undefined,
    saveButtonLabel: undefined,
    resultCountText: undefined,
  },
);

const emit = defineEmits<{
  (e: 'openChange', isOpen: boolean): void;
  (e: 'save', edits: DraftEdit[]): void;
}>();

const announce = useAnnounce();

// 共享 i18n 文案门面（Provider 感知；无 Provider 回退英文）。
const strings = usePowerSearchStrings();
const calendar = useCalendarSystem(undefined, 'PowerSearch');

type SheetStep = 'manage' | 'fields' | 'value';
type FieldPickerOrigin = 'manage' | 'trigger';
type PendingValue = {
  mode: 'create' | 'edit';
  /** edit 时是 draft 中的下标。 */
  index?: number;
  sourceFilter?: PowerSearchFilter;
  sourceSignature?: string;
  field: string;
  operator?: string;
  value?: FilterValue;
  /** create 时从 content-search 进来，Cancel 返回该搜索框。 */
  returnFocus?: 'field' | 'content-search';
};

/** 字段数低于此值时不显示字段搜索框（官方 SEARCHABLE_FIELD_COUNT）。 */
const SEARCHABLE_FIELD_COUNT = 8;
/** 空查询浏览的字段/建议上限（官方 MAX_BROWSE_MENU_ITEMS）。 */
const MAX_BROWSE_MENU_ITEMS = 1000;

const contentResultsId = useId();
const clearAllButtonRef = ref<{focus?: () => void} | null>(null);

const isInteractive = computed(() => !props.isReadOnly && !props.isDisabled);

// ---------------------------------------------------------------------------
// sheet 打开条件（官方：三张 sibling sheet 按 step + draft + 来源判断）
// ---------------------------------------------------------------------------
const isEntryAddFilter = computed(
  () => props.filters.length === 0 && isInteractive.value,
);
const step = ref<SheetStep>(isEntryAddFilter.value ? 'fields' : 'manage');
const fieldPickerOrigin = ref<FieldPickerOrigin>(
  isEntryAddFilter.value ? 'trigger' : 'manage',
);
const isFieldPickerDirectEntry = computed(
  () => fieldPickerOrigin.value === 'trigger',
);
const draftFilter = ref<PendingValue | null>(null);
const valueDraftGeneration = ref(0);

/** 官方 `isManageSheetOpen`：Filters（含被 Add filter / value 覆盖时）。 */
const isManageSheetOpen = computed(
  () =>
    step.value === 'manage' ||
    (step.value === 'fields' && !isFieldPickerDirectEntry.value) ||
    (step.value === 'value' &&
      (draftFilter.value?.mode === 'edit' || !isFieldPickerDirectEntry.value)),
);
/** 官方 `isFieldsSheetOpen`：Add filter（含被 create value 覆盖时）。 */
const isFieldsSheetOpen = computed(
  () =>
    step.value === 'fields' ||
    (step.value === 'value' && draftFilter.value?.mode === 'create'),
);
const managePanel = ref<HTMLDivElement | null>(null);
const fieldsPanel = ref<HTMLDivElement | null>(null);
let lastSheetFocus: {sheet: 'manage' | 'fields'; rowIndex: number | null} | null = null;
type ReturnTarget =
  | {kind: 'add'}
  | {kind: 'filter'; filter: PowerSearchFilter; signature: string; index: number}
  | {kind: 'search'}
  | {kind: 'field'; key: string};
let returnTarget: ReturnTarget | null = null;
let namedFocusPending = false;
const nestedFinalFocus = {get current() { return resolveReturnTarget(); }};
let removedRowIndex: number | null = null;
const fieldQuery = ref('');
const contentQuery = ref('');

// ---------------------------------------------------------------------------
// draft（编辑日志 + draft filters）
// ---------------------------------------------------------------------------
const draftFilters = ref<PowerSearchFilter[]>([...props.filters]);
/** 打开时的已提交 filters：脏 draft 判定与 discard 确认的基线。 */
const filtersAtOpen = ref<PowerSearchFilter[]>([...props.filters]);
let draftEdits: DraftEdit[] = [];

function recordEdit(
  next: PowerSearchFilter[],
  changeType: PowerSearchChangeType,
  index: number,
): void {
  draftEdits.push({
    before: draftFilters.value,
    after: next,
    changeType,
    index,
  });
  draftFilters.value = next;
}

function resetDraft(): void {
  lastSheetFocus = null;
  returnTarget = null;
  removedRowIndex = null;
  draftFilters.value = [...props.filters];
  filtersAtOpen.value = [...props.filters];
  draftEdits = [];
  draftFilter.value = null;
  fieldQuery.value = '';
  contentQuery.value = '';
  isClearConfirmationOpen.value = false;
  isDiscardConfirmationOpen.value = false;
  const direct = props.filters.length === 0 && isInteractive.value;
  fieldPickerOrigin.value = direct ? 'trigger' : 'manage';
  step.value = direct ? 'fields' : 'manage';
}

watch(
  () => props.isOpen,
  (open, wasOpen) => {
    if (open && !wasOpen) resetDraft();
  },
  {flush: 'post'},
);

const isDraftDirty = computed(
  () => !hasSameFilters(filtersAtOpen.value, draftFilters.value),
);

// ---------------------------------------------------------------------------
// 文案
// ---------------------------------------------------------------------------
const titleLabel = strings.sheet.filtersTitle;
const addFilterLabel = strings.sheet.addFilter;
const doneLabel = strings.sheet.done;
const clearAllLabel = strings.sheet.clearAll;
const cancelLabel = strings.sheet.cancel;
const applyLabel = computed(
  () => props.saveButtonLabel ?? strings.sheet.apply,
);
const noFiltersLabel = strings.sheet.noFilters;
const noFiltersInDraftLabel = strings.sheet.noFiltersInDraft;
const noFiltersDescription = strings.sheet.noFiltersDescription;
const noMatchingFieldsLabel = strings.sheet.noMatchingFields;
const searchFieldsLabel = strings.sheet.searchFields;
const searchFieldsPlaceholder = strings.sheet.searchFieldsPlaceholder;
const operatorLabel = strings.sheet.operator;
const searchLabel = strings.sheet.search;
const searchResultsLabel = strings.sheet.searchResults;
const noResultsLabel = strings.sheet.noResults;
const tryDifferentSearchLabel = strings.sheet.tryDifferentSearch;
const ungroupedFieldsLabel = strings.sheet.ungroupedFields;
const clearAllTitle = strings.sheet.clearAllTitle;
const clearAllDescription = strings.sheet.clearAllDescription;
const clearAllCancelLabel = strings.sheet.clearAllCancel;
const clearAllConfirmLabel = strings.sheet.clearAllConfirm;
const discardTitle = strings.sheet.discardTitle;
const discardDescription = strings.sheet.discardDescription;
const keepEditingLabel = strings.sheet.keepEditing;
const discardConfirmLabel = strings.sheet.discardConfirm;
const contentPlaceholder = computed(
  () => props.placeholder ?? strings.sheet.placeholder,
);

/** value sheet 的标题：编辑态用 filter 全文，创建态用 field+operator。 */
const editorTitle = computed(() => {
  const pending = draftFilter.value;
  return pending == null ? titleLabel : describePending(pending).full;
});

// ---------------------------------------------------------------------------
// filters 行
// ---------------------------------------------------------------------------
function describeFilterParts(filter: PowerSearchFilter): {
  label: string;
  value: string | null;
  full: string;
  fieldLabel: string;
} {
  const field = props.config.getField(filter.field);
  const operator = props.config.getOperator(filter.field, filter.operator);
  const fieldText = field?.label ?? filter.field;
  const operatorText =
    operator == null
      ? filter.operator
      : resolveOperatorLabel(operator, strings.t);
  const label =
    operatorText === ''
      ? fieldText
      : strings.sheet.fieldOperator(fieldText, operatorText);
  const value =
    operator == null
      ? null
      : formatTokenValueText(
          operator.value,
          filter.value,
          Number.MAX_SAFE_INTEGER,
          strings.format,
          strings.locale,
          props.timezoneID,
          calendar.value,
        );
  const full =
    value != null
      ? strings.sheet.labelValue(label, value)
      : label;
  return {label, value, full, fieldLabel: fieldText};
}

function describePending(pending: PendingValue): {full: string} {
  const field = props.config.getField(pending.field);
  const operator =
    pending.operator != null
      ? props.config.getOperator(pending.field, pending.operator)
      : undefined;
  const fieldText = field?.label ?? pending.field;
  const operatorText =
    operator == null
      ? (pending.operator ?? '')
      : resolveOperatorLabel(operator, strings.t);
  return {
    full:
      operatorText === ''
        ? fieldText
        : strings.sheet.fieldOperator(fieldText, operatorText),
  };
}

interface FilterRow {
  key: number;
  index: number;
  label: string;
  value: string | null;
  fieldLabel: string;
  canEdit: boolean;
  canRemove: boolean;
  isOneTap: boolean;
}

const identifyFilters = createFilterIdentities();
const filterKeys = computed(() => identifyFilters(draftFilters.value));
const filterRows = computed<FilterRow[]>(() =>
  draftFilters.value.map((filter, index) => {
    const parts = describeFilterParts(filter);
    const operator = props.config.getOperator(filter.field, filter.operator);
    return {
      key: filterKeys.value[index]!,
      index,
      label: parts.label,
      value: parts.value,
      fieldLabel: parts.fieldLabel,
      canEdit: isInteractive.value && !filter.isReadOnly,
      canRemove: isInteractive.value && !filter.isReadOnly,
      isOneTap: operator?.value.type === 'empty',
    };
  }),
);

const showsClearAll = computed(
  () =>
    props.hasClear &&
    isInteractive.value &&
    draftFilters.value.some(filter => !filter.isReadOnly),
);

function removeFilterLabel(fieldText: string): string {
  return strings.sheet.removeFilter(fieldText);
}

function removeFilter(index: number): void {
  const target = draftFilters.value[index];
  if (target == null || !isInteractive.value || target.isReadOnly) return;
  const row = filterRows.value[index];
  returnTarget = null;
  removedRowIndex = index;
  recordEdit(
    draftFilters.value.filter((_, i) => i !== index),
    'remove',
    index,
  );
  announce(
    strings.sheet.tokenRemoved(row?.label ?? target.field),
  );
}

// ---- Clear all 二次确认（官方 SheetConfirmation） ---------------------------
const isClearConfirmationOpen = ref(false);

function openClearConfirmation(): void {
  if (!showsClearAll.value) return;
  isClearConfirmationOpen.value = true;
}

function clearEditableFilters(): void {
  const removed = draftFilters.value.filter(filter => !filter.isReadOnly);
  if (removed.length === 0) return;
  recordEdit(
    draftFilters.value.filter(filter => filter.isReadOnly),
    'remove',
    draftFilters.value.findIndex(filter => !filter.isReadOnly),
  );
  announce(
    draftFilters.value.some(filter => filter.isReadOnly)
      ? strings.sheet.editableFiltersRemoved
      : strings.sheet.allFiltersRemoved,
  );
}

function confirmClearAll(): void {
  clearEditableFilters();
  isClearConfirmationOpen.value = false;
  void nextTick(() => clearAllButtonRef.value?.focus?.());
}

function handleClearConfirmationOpenChange(next: boolean): void {
  if (next) return;
  isClearConfirmationOpen.value = false;
  void nextTick(() => clearAllButtonRef.value?.focus?.());
}

// ---------------------------------------------------------------------------
// fields 步：字段浏览（分组）或 content-search（同步建议行）
// ---------------------------------------------------------------------------
const searchableFields = computed(() => props.config.getVisibleFields());
const showsFieldSearch = computed(
  () => searchableFields.value.length >= SEARCHABLE_FIELD_COUNT,
);

/**
 * content-search：config 声明 `contentSearchFieldKey` 且其默认操作符是
 * `string` 时，Add filter 用内容搜索框替代字段浏览（官方 `hasContentSearch`）。
 */
const contentSearchFieldKey = computed(
  () => props.config.config.contentSearchFieldKey,
);
const contentSearchOperator = computed(() =>
  contentSearchFieldKey.value == null
    ? undefined
    : props.config.getDefaultOperator(contentSearchFieldKey.value),
);
const hasContentSearch = computed(
  () => contentSearchOperator.value?.value.type === 'string',
);
const suggestionSource = computed(() =>
  createSheetSuggestionSource(props.config, props.searchSource),
);

/** 同步建议：空查询是 bootstrap 集，否则是搜索集；上限 1000 行（浏览安全上限）。 */
const contentResults = computed<PowerSearchItem[]>(() => {
  if (!hasContentSearch.value || !isInteractive.value) return [];
  const source = suggestionSource.value;
  const items =
    contentQuery.value.trim() === ''
      ? source.bootstrap()
      : source.search(contentQuery.value);
  return items.slice(0, MAX_BROWSE_MENU_ITEMS);
});

/** 字段搜索的匹配集：非空 query 按 maxSearchResults 截断（官方语义）。 */
const matchingFields = computed<ReadonlyArray<PowerSearchField>>(() => {
  const normalized = fieldQuery.value.trim().toLowerCase();
  const matches = searchableFields.value.filter(field =>
    fieldMatchesQuery(field, normalized),
  );
  const limit =
    normalized === '' ? MAX_BROWSE_MENU_ITEMS : (props.maxSearchResults ?? 10);
  return matches.slice(0, limit);
});

interface FieldGroup {
  heading: string;
  fields: PowerSearchField[];
}

/** 无 group 的字段在前（标题 General），其后按 group 首次出现顺序（官方 groupItems）。 */
const groupedFields = computed<FieldGroup[]>(() => {
  const ungrouped: PowerSearchField[] = [];
  const groups = new Map<string, PowerSearchField[]>();
  for (const field of matchingFields.value) {
    const group = field.group;
    if (group == null || group === '') {
      ungrouped.push(field);
      continue;
    }
    const list = groups.get(group);
    if (list == null) {
      groups.set(group, [field]);
    } else {
      list.push(field);
    }
  }
  const result: FieldGroup[] = [];
  if (ungrouped.length > 0) result.push({heading: '', fields: ungrouped});
  for (const [heading, fields] of groups) {
    result.push({heading, fields});
  }
  return result;
});

function openFieldsStep(): void {
  if (!isInteractive.value) return;
  fieldQuery.value = '';
  contentQuery.value = '';
  // 从 Filters 的 Add filter 进入：Filters sheet 留在下面。
  fieldPickerOrigin.value = 'manage';
  returnTarget = null;
  step.value = 'fields';
}

function isImmediateAddField(fieldKey: string): boolean {
  const operators = props.config.getVisibleOperators(fieldKey);
  return operators.length === 1 && operators[0]?.value.type === 'empty';
}

function addEmptyFilter(fieldKey: string, operatorKey: string): void {
  const next = [
    ...draftFilters.value,
    {
      field: fieldKey,
      operator: operatorKey,
      value: {type: 'empty'} as FilterValue,
    },
  ];
  recordEdit(next, 'add', next.length - 1);
  queueFilterFocus(next[next.length - 1]!, next.length - 1);
  announce(
    strings.sheet.tokenAdded(
      describePending({
        mode: 'create',
        field: fieldKey,
        operator: operatorKey,
      }).full,
    ),
  );
  step.value = 'manage';
}

function openCreateEditor(
  fieldKey: string,
  operatorKey: string,
  returnFocus: 'field' | 'content-search',
): void {
  returnTarget = null;
  valueDraftGeneration.value += 1;
  draftFilter.value = {
    mode: 'create',
    field: fieldKey,
    operator: operatorKey,
    value: undefined,
    returnFocus,
  };
  step.value = 'value';
}

function chooseField(fieldKey: string): void {
  if (!isInteractive.value) return;
  const operators = props.config.getVisibleOperators(fieldKey);
  const operator = props.config.getDefaultOperator(fieldKey) ?? operators[0];
  if (operator == null) return;
  if (isImmediateAddField(fieldKey)) {
    addEmptyFilter(fieldKey, operator.key);
    return;
  }
  openCreateEditor(fieldKey, operator.key, 'field');
}

/** 官方 `handleContentSuggestionSelect`：带值的建议直接加 filter，否则进 value 步。 */
function handleContentSuggestionSelect(item: PowerSearchItem): void {
  if (!isInteractive.value) return;
  const aux = item.auxiliaryData;
  if (aux == null) return;
  const field = props.config.getField(aux.fieldKey);
  const operator =
    aux.operatorKey == null
      ? props.config.getDefaultOperator(aux.fieldKey)
      : props.config.getOperator(aux.fieldKey, aux.operatorKey);
  if (field == null || operator == null) return;
  contentQuery.value = '';
  if (aux.filterValue != null) {
    const next = [
      ...draftFilters.value,
      {field: field.key, operator: operator.key, value: aux.filterValue},
    ];
    recordEdit(next, 'add', next.length - 1);
    queueFilterFocus(next[next.length - 1]!, next.length - 1);
    announce(strings.sheet.tokenAdded(item.label));
    step.value = 'manage';
    return;
  }
  if (operator.value.type === 'empty') {
    addEmptyFilter(field.key, operator.key);
    return;
  }
  openCreateEditor(field.key, operator.key, 'content-search');
}

/** content-search 搜索框的 Enter 选中第一条建议（官方同语义）。 */
function handleContentSearchKeyDown(event: KeyboardEvent): void {
  if (event.key !== 'Enter') return;
  const first = contentResults.value[0];
  if (first == null) return;
  event.preventDefault();
  handleContentSuggestionSelect(first);
}

// ---------------------------------------------------------------------------
// value 步
// ---------------------------------------------------------------------------
const draftOperator = computed<PowerSearchOperator | undefined>(() => {
  const pending = draftFilter.value;
  if (pending == null || pending.operator == null) return undefined;
  return props.config.getOperator(pending.field, pending.operator);
});
const draftOperatorValue = computed(() => draftOperator.value?.value);
const isDraftUnavailable = computed(() => draftFilter.value != null && draftOperatorValue.value == null);
const unavailableFilterEl = ref<HTMLDivElement | null>(null);
useAnnounceRenderedText(
  unavailableFilterEl,
  () => props.isOpen && step.value === 'value' && isDraftUnavailable.value,
  () => String(valueDraftGeneration.value),
);

const draftOperators = computed<ReadonlyArray<PowerSearchOperator>>(() => {
  const pending = draftFilter.value;
  if (pending == null) return [];
  return props.config.getVisibleOperators(pending.field);
});

const draftOperatorOptions = computed(() =>
  draftOperators.value.map(operator => ({
    value: operator.key,
    label: resolveOperatorLabel(operator, strings.t),
  })),
);

const draftFieldLabel = computed(() => {
  const pending = draftFilter.value;
  if (pending == null) return '';
  const field = props.config.getField(pending.field);
  return field?.label ?? pending.field;
});

const canApplyValue = computed(() => {
  const pending = draftFilter.value;
  const operatorValue = draftOperatorValue.value;
  if (pending == null || pending.operator == null || operatorValue == null) {
    return false;
  }
  if (operatorValue.type === 'empty') return true;
  return pending.value != null;
});

function openValueStepForEdit(index: number): void {
  const filter = draftFilters.value[index];
  if (filter == null || !isInteractive.value || filter.isReadOnly) return;
  returnTarget = null;
  valueDraftGeneration.value += 1;
  draftFilter.value = {
    mode: 'edit',
    index,
    sourceFilter: filter,
    sourceSignature: filterSignature(filter),
    field: filter.field,
    operator: filter.operator,
    value: filter.value,
  };
  step.value = 'value';
}

function handleOperatorChange(nextOperator: string | null): void {
  const pending = draftFilter.value;
  if (pending == null || nextOperator == null) return;
  const nextOperatorValue = props.config.getOperator(
    pending.field,
    nextOperator,
  );
  draftFilter.value = {
    ...pending,
    operator: nextOperator,
    value:
      nextOperatorValue?.value.type === 'empty' ? {type: 'empty'} : undefined,
  };
}

function handleNestedValueChange(filter: PartialFilter): void {
  const pending = draftFilter.value;
  if (pending != null) draftFilter.value = {...pending, value: filter.value};
}

function handleValueChange(value: FilterValue): void {
  const pending = draftFilter.value;
  if (pending != null) draftFilter.value = {...pending, value};
}

function handleValueUnstage(): void {
  const pending = draftFilter.value;
  if (pending != null) draftFilter.value = {...pending, value: undefined};
}

function applyValue(): void {
  const pending = draftFilter.value;
  if (pending == null || !canApplyValue.value || pending.operator == null) {
    return;
  }
  const operatorValue = draftOperatorValue.value;
  const filter: PowerSearchFilter = {
    field: pending.field,
    operator: pending.operator,
    value:
      operatorValue?.type === 'empty'
        ? {type: 'empty'}
        : (pending.value as FilterValue),
  };
  if (pending.mode === 'create') {
    if (isInteractive.value) {
      const next = [...draftFilters.value, filter];
      recordEdit(next, 'add', next.length - 1);
      announce(strings.sheet.tokenAdded(describePending(pending).full));
    }
    queueReturnTarget({kind: 'add'});
  } else {
    const index = resolveDraftIndex(pending);
    if (index !== undefined && isInteractive.value && !draftFilters.value[index]?.isReadOnly) {
      const next = draftFilters.value.map((current, rowIndex) => rowIndex === index ? filter : current);
      recordEdit(next, 'edit', index);
      queueFilterFocus(draftFilters.value[index]!, index);
    } else {
      queueDraftFocus(pending);
    }
  }
  draftFilter.value = null;
  step.value = 'manage';
}

function resolveDraftIndex(pending: PendingValue): number | undefined {
  if (!pending.sourceFilter || pending.sourceSignature == null || pending.index == null) return undefined;
  return resolveFilterIdentityIndex(draftFilters.value, pending.sourceFilter, pending.sourceSignature, pending.index);
}

function queueReturnTarget(target: ReturnTarget): void {
  returnTarget = target;
  namedFocusPending = true;
}

function queueFilterFocus(filter: PowerSearchFilter, index: number): void {
  queueReturnTarget({kind: 'filter', filter, index, signature: filterSignature(filter)});
}

function queueDraftFocus(pending: PendingValue): void {
  if (pending.sourceFilter && pending.index != null) {
    queueFilterFocus(pending.sourceFilter, resolveDraftIndex(pending) ?? pending.index);
  } else {
    queueReturnTarget({kind: 'add'});
  }
}

function cancelValue(): void {
  const pending = draftFilter.value;
  if (!pending) {
    queueReturnTarget({kind: 'add'});
    step.value = 'manage';
    return;
  }
  if (pending.mode === 'edit') queueDraftFocus(pending);
  else queueReturnTarget(pending.returnFocus === 'content-search'
    ? {kind: 'search'} : {kind: 'field', key: pending.field});
  draftFilter.value = null;
  step.value = pending.mode === 'edit' ? 'manage' : 'fields';
}

// ---------------------------------------------------------------------------
// 导航 / 关闭 / 脏 draft 二次确认
// ---------------------------------------------------------------------------
const isDiscardConfirmationOpen = ref(false);

function closeFlow(): void {
  emit('openChange', false);
}

/** 官方 `requestDismiss`：Filters 的 swipe / scrim / Escape 在脏 draft 时先确认。 */
function requestFlowDismiss(): void {
  if (isDraftDirty.value) {
    isDiscardConfirmationOpen.value = true;
    return;
  }
  closeFlow();
}

function handleManageOpenChange(next: boolean): void {
  if (next) return;
  requestFlowDismiss();
}

function handleFieldsOpenChange(next: boolean): void {
  if (next) return;
  if (isFieldPickerDirectEntry.value) {
    // 直接进入的 Add filter 是 flow 的入口：关闭它就结束 flow。
    closeFlow();
    return;
  }
  // 关闭顶层露出下面的 Filters（官方：无 Back 按钮）。
  queueReturnTarget({kind: 'add'});
  step.value = 'manage';
}

function handleValueOpenChange(next: boolean): void {
  if (next) return;
  cancelValue();
}

function handleDiscardConfirmationOpenChange(next: boolean): void {
  if (next) return;
  isDiscardConfirmationOpen.value = false;
}

function confirmDiscard(): void {
  isDiscardConfirmationOpen.value = false;
  closeFlow();
}

function handleDone(): void {
  // 草稿编辑交给父组件在字段最新的 filters 上重放（官方 replayDraftEdits 语义）。
  if (draftEdits.length > 0) {
    emit('save', draftEdits.slice());
  }
  closeFlow();
}

const SHEET_ROW = '[data-sheet-row-index], .astryx-power-search__bs-field-row, li';

function sheetRowButtons(panel: HTMLElement): HTMLElement[] {
  return Array.from(panel.querySelectorAll<HTMLElement>(SHEET_ROW))
    .flatMap(row => {
      const button = row.matches('button') ? row : row.querySelector<HTMLElement>('button');
      return button ? [button] : [];
    });
}

function noteSheetFocus(sheet: 'manage' | 'fields', event: FocusEvent): void {
  const panel = event.currentTarget as HTMLElement;
  const row = isElement(event.target) ? event.target.closest(SHEET_ROW) : null;
  const button = row?.matches('button') ? row : row?.querySelector('button');
  const rowIndex = button ? sheetRowButtons(panel).findIndex(node => node === button) : -1;
  lastSheetFocus = {sheet, rowIndex: rowIndex < 0 ? null : rowIndex};
  if (namedFocusPending && event.target === resolveReturnTarget()) namedFocusPending = false;
}

function resolveReturnTarget(): HTMLElement | null {
  if (!props.isOpen) return props.finalFocusRef?.current ?? null;
  const target = returnTarget;
  if (!target) return null;
  if (target.kind === 'field' || target.kind === 'search') {
    const panel = fieldsPanel.value;
    if (!panel) return null;
    if (target.kind === 'field') {
      const field = Array.from(panel.querySelectorAll<HTMLElement>('[data-sheet-field-key]'))
        .find(row => row.dataset.sheetFieldKey === target.key);
      if (field) return field;
    }
    return panel.querySelector<HTMLElement>('input') ??
      sheetRowButtons(panel)[0] ?? panel.querySelector<HTMLElement>('button');
  }

  const panel = managePanel.value;
  if (!panel) return null;
  if (target.kind === 'filter') {
    const index = resolveFilterIdentityIndex(draftFilters.value, target.filter, target.signature, target.index);
    const rows = sheetRowButtons(panel);
    const exact = rows.find(button => button.closest<HTMLElement>('[data-sheet-row-index]')?.dataset.sheetRowIndex === String(index));
    if (exact) return exact;
    const nearest = rows.map(button => ({button, index: Number(button.closest<HTMLElement>('[data-sheet-row-index]')?.dataset.sheetRowIndex)}))
      .filter(row => Number.isInteger(row.index))
      .sort((a, b) => Math.abs(a.index - target.index) - Math.abs(b.index - target.index) || b.index - a.index);
    if (nearest[0]) return nearest[0].button;
  }
  return panel.querySelector<HTMLElement>('[data-sheet-add]') ?? panel.querySelector<HTMLElement>('button');
}

function focusNamedTarget(): void {
  if (!returnTarget || !namedFocusPending || !props.isOpen) return;
  const target = resolveReturnTarget();
  target?.focus({preventScroll: true});
  if (target && target.ownerDocument.activeElement === target) namedFocusPending = false;
}

watch([step, managePanel, fieldsPanel], () => { void nextTick(focusNamedTarget); }, {flush: 'post'});

function restoreSheetFocus(): void {
  const sheet = step.value;
  if (!props.isOpen || (sheet !== 'manage' && sheet !== 'fields') ||
      isClearConfirmationOpen.value || isDiscardConfirmationOpen.value) return;
  const panel = sheet === 'manage' ? managePanel.value : fieldsPanel.value;
  const dialog = panel?.closest('dialog');
  if (!panel || !dialog?.open) return;

  const rowButtons = sheetRowButtons(panel);
  const removed = sheet === 'manage' ? removedRowIndex : null;
  removedRowIndex = null;
  let target: HTMLElement | undefined | null;
  if (removed == null && returnTarget && namedFocusPending) return;
  if (removed != null) {
    let nearest: HTMLElement | undefined;
    let distance = Infinity;
    for (const button of rowButtons) {
      const row = button.closest<HTMLElement>('[data-sheet-row-index]');
      if (!row) continue;
      const index = Number(row.dataset.sheetRowIndex);
      const difference = Math.abs(index - removed);
      if (difference < distance || (difference === distance && index >= removed)) {
        nearest = row.querySelector<HTMLElement>('[data-sheet-remove]') ?? button;
        distance = difference;
      }
    }
    target = nearest ?? panel.querySelector<HTMLElement>('[data-sheet-add]');
  } else {
    const last = lastSheetFocus;
    const doc = panel.ownerDocument;
    if (!last || last.sheet !== sheet ||
        (doc.activeElement !== doc.body && dialog.contains(doc.activeElement))) return;
    if (last.rowIndex != null) target = rowButtons[Math.min(last.rowIndex, rowButtons.length - 1)];
  }
  target ??= panel.querySelector<HTMLElement>('input') ?? rowButtons[0] ??
    panel.querySelector<HTMLElement>('button') ?? dialog.querySelector<HTMLElement>('[tabindex="-1"]') ?? dialog;
  target.focus({preventScroll: true});
}

watch([filterRows, groupedFields, contentResults, hasContentSearch, showsFieldSearch], () => {
  void nextTick(restoreSheetFocus);
}, {flush: 'post'});

// sheet 打开期间结果数变化在 sheet 内播报（官方「owner 的 effect 在 sheet 打开
// 时保持安静，由 sheet 自己播报」语义）。
const announcedResultCount = ref<string | null>(props.resultCountText ?? null);
watch(
  () => props.resultCountText,
  next => {
    const text = next ?? null;
    if (text === announcedResultCount.value) return;
    announcedResultCount.value = text;
    if (props.isOpen && text != null) announce(text);
  },
);
</script>
