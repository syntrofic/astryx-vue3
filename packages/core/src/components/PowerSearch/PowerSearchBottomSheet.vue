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
          :width="showsClearAll ? undefined : '100%'"
          :class="
            showsClearAll
              ? 'astryx-power-search__bs-footer-equal-action'
              : 'astryx-power-search__bs-footer-sole-action astryx-power-search__sheet-touch-hit-area'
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
    <!-- 官方：value 步整片滚动（sheet 不带 with-fixed-footer，无 scroll viewport
         包裹）；sticky header 随滚动升到 sheet 顶部，footer sticky 在底。 -->
    <div class="astryx-power-search__bs-sheet">
      <div class="astryx-power-search__bs-header astryx-power-search__bs-header-scrolls-to-top">
        <div class="astryx-power-search__bs-header-row">
          <div class="astryx-power-search__bs-header-text">
            <Heading :level="3" :max-lines="1">{{ editorTitle }}</Heading>
          </div>
        </div>
      </div>
      <!-- 官方 `EditorOverride` 路径：Operator 组（controlSection 包裹）+ 覆盖编辑器
           构成整个 body；覆盖组件经 onSave/onCancel 自带动作，不渲染内建 footer。
           key 随 generation/field/operator 变化重挂载（官方：编辑器在挂载时读取
           filter）。 -->
      <div v-if="isSheetEditorOverrideActive" class="astryx-power-search__bs-body">
        <PowerSearchSheetValueLayout
          :shows-operator-group="showsOperatorGroup"
          :operator-group-label="operatorLabel"
          :value="draftFilter?.operator ?? ''"
          :is-disabled="!isInteractive"
          :items="operatorGroupItems"
          @operator-change="handleOperatorChange">
          <component
            :is="sheetEditorOverride"
            :key="`override-${valueDraftGeneration}-${draftFilter?.field ?? ''}-${draftFilter?.operator ?? ''}`"
            :config="sheetOverrideConfig"
            :filter="sheetOverrideFilter"
            :mode="draftFilter?.mode ?? 'create'"
            :onSave="handleSheetOverrideSave"
            :onCancel="cancelValue"
            :save-button-label="applyLabel"
            :is-read-only="!isInteractive"
            :timezone-i-d="timezoneID" />
        </PowerSearchSheetValueLayout>
      </div>
      <template v-else>
        <div class="astryx-power-search__bs-body">
          <!-- 官方 `valueEditor`：lone editor 直接坐在 sheet 表面上；有 Operator
               组时每个 section 各自是 muted 容器（controlSection，见
               PowerSearchSheetValueLayout）。编辑器 key 随 generation/field/
               operator 重挂载。 -->
          <PowerSearchSheetValueLayout
            v-if="isDraftRenderable"
            :shows-operator-group="showsOperatorGroup"
            :operator-group-label="operatorLabel"
            :value="draftFilter?.operator ?? ''"
            :is-disabled="!isInteractive"
            :items="operatorGroupItems"
            @operator-change="handleOperatorChange">
            <PowerSearchNestedEditor
              v-if="isDraftNested"
              :key="`${valueDraftGeneration}-${draftFilter?.field ?? ''}-${draftFilter?.operator ?? ''}`"
              :config="config"
              :partial-filter="sheetEditorPartialFilter"
              :operator-options="nestedOperatorOptions"
              :has-root-operator-picker="false"
              :max-menu-items="maxOperatorMenuItems ?? maxMenuItems"
              :timezone-i-d="timezoneID"
              :is-read-only="!isInteractive"
              class="astryx-power-search__bs-nested-editor-container"
              @partial-filter-change="handleNestedValueChange" />
            <div
              v-else-if="sheetInputOperatorValue != null"
              class="astryx-power-search__bs-editor-input">
              <PowerSearchValueEditor
                :key="`${valueDraftGeneration}-${draftFilter?.field ?? ''}-${draftFilter?.operator ?? ''}`"
                :operator-value="sheetInputOperatorValue"
                :filter-value="draftFilter?.value"
                :config="config"
                :max-menu-items="maxOperatorMenuItems ?? maxMenuItems"
                :is-disabled="!isInteractive"
                :onUnstage="handleValueUnstage"
                :timezone-i-d="timezoneID"
                :field-label="draftFieldLabel"
                :opening-query="draftFilter?.operator === draftFilter?.openingOperator ? draftFilter?.openingQuery : undefined"
                :presentation="'bottom-sheet'"
                @change="handleValueChange" />
            </div>
            <PowerSearchValueEditor
              v-else-if="draftOperatorValue != null"
              :key="`${valueDraftGeneration}-${draftFilter?.field ?? ''}-${draftFilter?.operator ?? ''}`"
              :operator-value="draftOperatorValue"
              :filter-value="draftFilter?.value"
              :config="config"
              :max-menu-items="maxOperatorMenuItems ?? maxMenuItems"
              :is-disabled="!isInteractive"
              :onUnstage="handleValueUnstage"
              :timezone-i-d="timezoneID"
              :field-label="draftFieldLabel"
              :opening-query="draftFilter?.operator === draftFilter?.openingOperator ? draftFilter?.openingQuery : undefined"
              :presentation="'bottom-sheet'"
              @change="handleValueChange" />
          </PowerSearchSheetValueLayout>
          <!-- 受控 config 更新移除了正在编辑的 field/operator：说明（渲染文本
               每个打开的 filter 播报一次）并保留出路。 -->
          <div
            v-else-if="draftFilter != null"
            ref="unavailableFilterEl"
            class="astryx-power-search__bs-empty-state">
            <Text type="supporting" color="secondary">{{ strings.t('@astryx.powersearch.sheet.filterUnavailable') }}</Text>
          </div>
        </div>
        <!-- 官方 value 步 footer：readOnly 时只有 solo Cancel（width 100% +
             footerSoleAction + touchHitArea）；否则 Cancel/Apply 双按钮
             （均 size lg + footerEqualAction），Apply 仅草稿可渲染时存在且
             按 `isSaveDisabled` 禁用。 -->
        <div class="astryx-power-search__bs-footer">
          <Button
            v-if="isReadOnly"
            ref="cancelButtonRef"
            :label="cancelLabel"
            variant="secondary"
            width="100%"
            class="astryx-power-search__bs-footer-sole-action astryx-power-search__sheet-touch-hit-area"
            @click="cancelValue" />
          <template v-else>
            <Button
              ref="cancelButtonRef"
              :label="cancelLabel"
              variant="secondary"
              size="lg"
              class="astryx-power-search__bs-footer-equal-action"
              @click="cancelValue" />
            <Button
              v-if="isDraftRenderable"
              :label="applyLabel"
              variant="primary"
              size="lg"
              :is-disabled="isSaveDisabled"
              class="astryx-power-search__bs-footer-equal-action"
              @click="applyValue" />
          </template>
        </div>
      </template>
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
 * - `components[type].Editor` 覆盖组件接入 value 步（官方 EditorOverride）：
 *   替换内建正文与 Apply/Cancel 页脚，经 onSave/onCancel 自带动作；
 *   onSave(null) 在 edit 模式删除、create 模式放弃；操作符组仍然渲染；
 * - 行删除/受控更新后的 nearest-editable-row 焦点恢复用官方
 *   `nearestEditableIndex` 数学（剩余行中最近的可编辑行，距离相同偏后）。
 *
 * TEMP-PENDING（docs/parity/PowerSearch.md）：
 * - 模态内播报路由（Vue `useAnnounce` 写页面级 region）；
 * - 官方 replace handoff（BottomSheet 栈的 replace 语义，属 BottomSheet 底座）。
 */

import {useCalendarSystem} from '../../i18n';
import {useIsHydrating} from '../../composables/useIsHydrating';
import {computed, nextTick, ref, shallowRef, unref, useId, watch, watchEffect} from 'vue';
import {BottomSheet} from '../BottomSheet';
import SheetConfirmation from '../BottomSheet/SheetConfirmation.vue';
import {Button} from '../Button';
import {EmptyState} from '../EmptyState';
import {Heading} from '../Heading';
import {Icon} from '../Icon';
import {List, ListItem} from '../List';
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
  PowerSearchComponents,
  PowerSearchConfig,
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
  nearestEditableIndex,
  resolveFilterIdentityIndex,
} from './powerSearchSheetUtils';
import PowerSearchPlusIcon from './PowerSearchPlusIcon.vue';
import PowerSearchValueEditor from './PowerSearchValueEditor.vue';
import PowerSearchSheetValueLayout from './PowerSearchSheetValueLayout.vue';
import {PowerSearchNestedEditor} from './PowerSearchNestedEditor';

const props = withDefaults(
  defineProps<{
    isOpen: boolean;
    finalFocusRef?: {current: HTMLElement | null} | null;
    config: InternalConfig;
    /** 调用方的 config（官方 `configProp`）：原样传给 Editor 覆盖组件。 */
    configProp?: PowerSearchConfig;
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
    /** 官方 `components`：按操作符值类型覆盖 token / editor 的渲染。 */
    components?: PowerSearchComponents;
  }>(),
  {
    finalFocusRef: null,
    configProp: undefined,
    placeholder: undefined,
    maxMenuItems: undefined,
    maxOperatorMenuItems: undefined,
    maxSearchResults: undefined,
    timezoneID: undefined,
    saveButtonLabel: undefined,
    resultCountText: undefined,
    components: undefined,
  },
);

const emit = defineEmits<{
  (e: 'openChange', isOpen: boolean): void;
  (e: 'save', edits: DraftEdit[]): void;
}>();

const announce = useAnnounce();

// 共享 i18n 文案门面（Provider 感知；无 Provider 回退英文）。
const strings = usePowerSearchStrings();
const isHydrating = useIsHydrating();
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
  openingQuery?: string;
  openingOperator?: string;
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
// 官方 `saveButtonLabel`：props 覆盖优先；否则 edit 草稿用 editor.apply
// （"Apply"），create 草稿用 sheet.addFilter（"Add filter"）。
const applyLabel = computed(
  () =>
    props.saveButtonLabel ??
    (draftFilter.value?.mode === 'edit'
      ? strings.editor.apply
      : strings.sheet.addFilter),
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

/**
 * 官方 `editorTitle`：dialog 的名字按 Filters 行的方式读 field 与 operator
 * ——用它们的 label；config 已没有的 field/operator 用行上显示的原始 key。
 * 标题只在 value 步不提供 Operator 组时（可见操作符只有一个，或当前操作符
 * 已不在可见列表中）带上该操作符自己的名字。
 */
const editorTitle = computed(() => {
  const pending = draftFilter.value;
  if (pending == null) return addFilterLabel;
  const field = draftField.value;
  const operator = draftOperator.value;
  const operatorLabelText = draftOperatorLabel.value;
  if (field == null || (operator == null && pending.operator != null)) {
    return strings.sheet
      .fieldOperator(
        field?.label ?? pending.field,
        operatorLabelText !== '' ? operatorLabelText : (pending.operator ?? ''),
      )
      .trim();
  }
  if (!showsOperatorGroup.value && operatorLabelText !== '') {
    return strings.sheet.fieldOperator(field.label, operatorLabelText);
  }
  return field.label;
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
          !isHydrating.value,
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

/**
 * 官方 `closeClearConfirmation` 的确认分支：确认清空后 Clear all 按钮自身
 * 随之卸载（再没有可编辑行），焦点移到 sheet 里剩下的第一个操作——
 * 只读行没有动作，所以是 Add filter（标题栏或空态中的同一个 data-sheet-add）。
 */
function focusManageAddButton(): void {
  const panel = managePanel.value;
  const target =
    panel?.querySelector<HTMLElement>('[data-sheet-add]') ??
    panel?.querySelector<HTMLElement>('button') ??
    null;
  target?.focus({preventScroll: true});
}

function confirmClearAll(): void {
  clearEditableFilters();
  isClearConfirmationOpen.value = false;
  void nextTick(focusManageAddButton);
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

// A source may publish partial updates before its final list. Drop stale
// updates when the text, config or sheet step changes, including on close.
const contentResults = shallowRef<PowerSearchItem[]>([]);
watchEffect(onCleanup => {
  if (!props.isOpen || step.value !== 'fields' || !hasContentSearch.value || !isInteractive.value) {
    contentResults.value = [];
    return;
  }
  const source = suggestionSource.value;
  let active = true;
  const update = (items: PowerSearchItem[]) => {
    if (active) contentResults.value = items.slice(0, MAX_BROWSE_MENU_ITEMS);
  };
  onCleanup(() => {
    active = false;
    source.cancel();
  });
  const query = contentQuery.value;
  const result = query.trim() === '' ? source.bootstrap() : source.search(query, {update});
  if (Array.isArray(result)) update(result);
  else void result.then(update, () => update([]));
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
  openingQuery?: string,
): void {
  returnTarget = null;
  valueDraftGeneration.value += 1;
  // 官方 `openCreateEditor`：empty 操作符的草稿值立刻就位
  // （`{type:'empty'}`），confirm 因此一开始就可点。
  const operator = props.config.getOperator(fieldKey, operatorKey);
  const isTextField = operator?.value.type === 'string' && !operator.value.searchSource;
  draftFilter.value = {
    openingQuery: isTextField ? undefined : openingQuery,
    openingOperator: operatorKey,
    mode: 'create',
    field: fieldKey,
    operator: operatorKey,
    value:
      operator?.value.type === 'empty'
        ? ({type: 'empty'} as FilterValue)
        : isTextField && openingQuery != null ? {type: 'string', value: openingQuery} : undefined,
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
  openCreateEditor(field.key, operator.key, 'content-search', aux.openingQuery);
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
/** 官方 `draftField`：受控 config 更新可能已移除该 field。 */
const draftField = computed(() => {
  const pending = draftFilter.value;
  if (pending == null) return undefined;
  return props.config.getField(pending.field);
});
const draftOperatorLabel = computed(() =>
  draftOperator.value == null
    ? ''
    : resolveOperatorLabel(draftOperator.value, strings.t),
);
/**
 * 官方 `isDraftRenderable`：field 与 operator 在 config 中都还存在时
 * value 步才有东西可编辑（受控更新可以移除任一）。
 */
const isDraftRenderable = computed(
  () =>
    draftFilter.value != null &&
    draftField.value != null &&
    draftOperator.value != null,
);
const isDraftUnavailable = computed(() => draftFilter.value != null && draftOperatorValue.value == null);
const unavailableFilterEl = ref<HTMLDivElement | null>(null);
useAnnounceRenderedText(
  unavailableFilterEl,
  () => props.isOpen && step.value === 'value' && isDraftUnavailable.value,
  () => String(valueDraftGeneration.value),
);

/**
 * 官方 `cancelButtonRef` 焦点接管：受控 config 更新移除正在编辑的 field 或
 * operator 时，正文控件卸载而不触发 blur；焦点若不在 sheet 的 dialog 内
 * （已随卸载丢失）则移到 Cancel——回到 Filters 行的出路，行的 remove 动作
 * 就是移除路径，焦点绝不落到页面 body。
 */
const cancelButtonRef = ref<{
  focus?: () => void;
  el?: HTMLElement | null;
} | null>(null);
const wasDraftRenderable = ref(isDraftRenderable.value);
watch(
  [isDraftRenderable, () => draftFilter.value, step],
  () => {
    const becameUnavailable =
      wasDraftRenderable.value &&
      !isDraftRenderable.value &&
      draftFilter.value != null;
    wasDraftRenderable.value = isDraftRenderable.value;
    if (!becameUnavailable || step.value !== 'value') return;
    void nextTick(() => {
      const button = cancelButtonRef.value;
      const buttonEl = unref(button?.el) as HTMLElement | null | undefined;
      const dialog = buttonEl?.closest?.('dialog');
      const active = document.activeElement;
      if (dialog != null && active != null && dialog.contains(active)) {
        return;
      }
      button?.focus?.();
    });
  },
  {flush: 'post'},
);

const draftOperators = computed<ReadonlyArray<PowerSearchOperator>>(() => {
  const pending = draftFilter.value;
  if (pending == null) return [];
  return props.config.getVisibleOperators(pending.field);
});


const draftFieldLabel = computed(() => {
  const pending = draftFilter.value;
  if (pending == null) return '';
  const field = props.config.getField(pending.field);
  return field?.label ?? pending.field;
});

/**
 * 官方 `showsOperatorGroup`：可见操作符多于一个、当前操作符可解析且仍在
 * 可见列表中时，value 步提供 Operator 组（RadioList）。
 */
const showsOperatorGroup = computed(() => {
  const operator = draftOperator.value;
  return (
    draftOperators.value.length > 1 &&
    operator != null &&
    draftOperators.value.some(candidate => candidate.key === operator.key)
  );
});

/**
 * 官方 `isSaveDisabled`：编辑器整体禁用，或草稿还没有操作符/值。
 * empty 操作符的草稿值在草稿初始化与操作符切换时同步为 `{type:'empty'}`，
 * 因此不需要特判。
 */
const isSaveDisabled = computed(() => {
  const pending = draftFilter.value;
  return (
    !isInteractive.value ||
    pending == null ||
    pending.operator == null ||
    pending.value == null
  );
});

/**
 * 官方 `nestedOperatorOptions`：Operator 组拥有操作符选择，内建 nested
 * 编辑器的根操作符 picker 隐藏，其根只显示当前选中操作符的 label——
 * 选项列表只含当前操作符一项。
 */
const nestedOperatorOptions = computed(() =>
  draftOperator.value == null
    ? []
    : [
        {
          value: draftOperator.value.key,
          label: resolveOperatorLabel(draftOperator.value, strings.t),
        },
      ],
);

/**
 * 官方 Operator 组的行 label：`fieldOperator(field.label, operatorLabel)`——
 * 与 Filters 行的读法一致。
 */
const operatorGroupItems = computed(() => {
  const field = draftField.value;
  if (field == null) return [];
  return draftOperators.value.map(operator => ({
    key: operator.key,
    label: strings.sheet.fieldOperator(
      field.label,
      resolveOperatorLabel(operator, strings.t),
    ),
  }));
});

/** 官方 `isDraftNested`：nested 操作符走 popover 的内建 NestedEditor。 */
const isDraftNested = computed(
  () => isDraftRenderable.value && draftOperatorValue.value?.type === 'nested',
);

/**
 * 官方 SheetValueEditor 的 editorInput 包裹：只有输入型值编辑器（string/
 * string_list/number/date/entity/custom）包在 `editorInput` 里；选项型
 * （enum/enum_list/date_relative 的 RadioList/CheckboxList）与 empty（无
 * 编辑器）不包。
 */
const sheetInputOperatorValue = computed(() => {
  const operatorValue = draftOperatorValue.value;
  const type = operatorValue?.type;
  if (
    operatorValue == null ||
    type === 'enum' ||
    type === 'enum_list' ||
    type === 'date_relative' ||
    type === 'empty' ||
    type === 'nested'
  ) {
    return undefined;
  }
  return operatorValue;
});

/** 官方 valueEditor 的 `partialFilter`：草稿的 field/operator/value 快照。 */
const sheetEditorPartialFilter = computed<PartialFilter>(() => {
  const pending = draftFilter.value;
  return {
    field: pending?.field ?? '',
    operator: pending?.operator,
    value: pending?.value,
  };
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

/**
 * 官方 `handleOperatorSelect`：Operator 组（RadioList）按 key 选出操作符。
 * 值只有在新操作符读取同一值类型时存活；`empty` 类型立刻写入
 * `{type:'empty'}`，否则无值可保留时清空（confirm 随之禁用）。
 */
function handleOperatorChange(nextOperator: string | null): void {
  const pending = draftFilter.value;
  if (pending == null || nextOperator == null) return;
  const operator = draftOperators.value.find(
    candidate => candidate.key === nextOperator,
  );
  if (operator == null) return;
  const keepsValue =
    pending.value != null && pending.value.type === operator.value.type;
  draftFilter.value = {
    ...pending,
    operator: operator.key,
    value:
      operator.value.type === 'empty'
        ? {type: 'empty'}
        : keepsValue
          ? pending.value
          : undefined,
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

/**
 * 官方 `commitSavedFilter`：保存 value 步的草稿——create 追加、edit 按身份
 * 解析原位替换（目标被移走/歧义/变只读时不写入，焦点回到它原本位置附近
 * 最近的可编辑行，否则 Add filter）。 Done 之前不向外上报。
 */
function commitSavedFilter(pending: PendingValue, filter: PowerSearchFilter): void {
  if (!isInteractive.value) {
    queueReturnTarget({kind: 'add'});
    draftFilter.value = null;
    step.value = 'manage';
    return;
  }
  if (pending.mode === 'create') {
    const next = [...draftFilters.value, filter];
    recordEdit(next, 'add', next.length - 1);
    announce(strings.sheet.tokenAdded(describePending(pending).full));
    queueReturnTarget({kind: 'add'});
  } else {
    const index = resolveDraftIndex(pending);
    if (index !== undefined && !draftFilters.value[index]?.isReadOnly) {
      const next = draftFilters.value.map((current, rowIndex) =>
        rowIndex === index ? filter : current,
      );
      recordEdit(next, 'edit', index);
      queueFilterFocus(filter, index);
    } else {
      queueDraftFocus(pending);
    }
  }
  draftFilter.value = null;
  step.value = 'manage';
}

/**
 * 官方 `handleSave`：草稿还没有值或操作符时不动作（按钮此时本就禁用）；
 * 草稿的 value 原样提交——empty 操作符的值在草稿维护中已是 `{type:'empty'}`。
 */
function applyValue(): void {
  const pending = draftFilter.value;
  if (pending?.value == null || pending.operator == null) {
    return;
  }
  commitSavedFilter(pending, {
    field: pending.field,
    operator: pending.operator,
    value: pending.value,
  });
}

// ---------------------------------------------------------------------------
// `components.*` Editor 覆盖（官方 EditorOverride）
// ---------------------------------------------------------------------------

/**
 * 官方 `EditorOverride`：当前草稿操作符值类型的 `components[type].Editor`
 * 覆盖组件；draft 的操作符在 config 中已不可解析时不存在（ unavailable 态
 * 优先）。
 */
const sheetEditorOverride = computed(() => {
  const operatorValue = draftOperatorValue.value;
  if (operatorValue == null) return null;
  return props.components?.[operatorValue.type]?.Editor ?? null;
});

/** 官方 `isDraftRenderable && EditorOverride != null`：覆盖替换正文与页脚。 */
const isSheetEditorOverrideActive = computed(
  () => sheetEditorOverride.value != null && isDraftRenderable.value,
);

/** 覆盖组件的 `config`：官方传调用方自己的 config prop（非 InternalConfig）。 */
const sheetOverrideConfig = computed(
  () => props.configProp ?? props.config.config,
);

/** 覆盖组件的 `filter`：草稿的 PartialFilter 快照（官方每次渲染新建字面量）。 */
const sheetOverrideFilter = computed<PartialFilter>(() => {
  const pending = draftFilter.value;
  return {
    field: pending?.field ?? '',
    operator: pending?.operator,
    value: pending?.value,
  };
});

/**
 * 官方 value 步的 `handleRemove`：覆盖编辑器在 edit 模式以 `onSave(null)`
 * 删除被编辑的 filter；目标已不可解析或变只读时不删，焦点回 Add filter。
 */
function handleSheetRemove(): void {
  const pending = draftFilter.value;
  if (pending?.mode !== 'edit') return;
  const index = resolveDraftIndex(pending);
  if (index === undefined || draftFilters.value[index]?.isReadOnly === true) {
    queueReturnTarget({kind: 'add'});
    draftFilter.value = null;
    step.value = 'manage';
    return;
  }
  removeFilter(index);
  draftFilter.value = null;
  step.value = 'manage';
}

/**
 * 官方覆盖编辑器的 `onSave`：`null` 在 edit 模式是删除、在 create 模式是
 * 放弃（回 Filters，什么都不写）；否则按草稿模式保存。
 */
function handleSheetOverrideSave(saved: PowerSearchFilter | null): void {
  const pending = draftFilter.value;
  if (pending == null) return;
  if (saved == null) {
    if (pending.mode === 'edit') {
      handleSheetRemove();
    } else {
      queueReturnTarget({kind: 'add'});
      draftFilter.value = null;
      step.value = 'manage';
    }
    return;
  }
  commitSavedFilter(pending, saved);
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
    // 官方：先按身份解析目标行；行已被受控更新移除或歧义时，回退到它原本
    // 位置附近最近的可编辑行（`nearestEditableIndex`），再不行回 Add filter。
    const index =
      resolveFilterIdentityIndex(draftFilters.value, target.filter, target.signature, target.index) ??
      nearestEditableIndex(
        draftFilters.value,
        target.index,
        filter => isInteractive.value && !filter.isReadOnly,
      );
    const rows = sheetRowButtons(panel);
    const exact = rows.find(button => button.closest<HTMLElement>('[data-sheet-row-index]')?.dataset.sheetRowIndex === String(index));
    if (exact) return exact;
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
    // 官方 `nearestEditableIndex`：剩余行中最近的可编辑行（偏后），焦点落在
    // 该行的 remove 动作上——连续删除不需要重新瞄准；没有可编辑行时回 Add filter。
    const position = nearestEditableIndex(
      draftFilters.value,
      removed,
      filter => isInteractive.value && !filter.isReadOnly,
    );
    if (position != null) {
      const row = Array.from(
        panel.querySelectorAll<HTMLElement>('[data-sheet-row-index]'),
      ).find(candidate => candidate.dataset.sheetRowIndex === String(position));
      target =
        row?.querySelector<HTMLElement>('[data-sheet-remove]') ??
        row?.querySelector<HTMLElement>('button') ??
        null;
    }
    target ??= panel.querySelector<HTMLElement>('[data-sheet-add]');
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
