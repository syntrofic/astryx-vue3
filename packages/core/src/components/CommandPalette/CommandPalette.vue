<template>
  <Dialog
    ref="dialogRef"
    :is-open="props.isOpen"
    :is-inline="props.isInline"
    :width="props.width"
    :max-height="props.maxHeight"
    purpose="info"
    :aria-label="resolvedLabel"
    v-bind="dialogAttrs"
    :class="dialogClass"
    :style="dialogStyle"
    :xstyle="props.xstyle"
    @open-change="handleDialogOpenChange">
    <Layout :default-has-dividers="true">
        <template #header>
          <LayoutHeader :has-divider="true" :padding="0">
            <slot name="input">
              <NodeContent v-if="isRenderable(props.input)" :node="props.input" />
              <CommandPaletteInput v-else />
            </slot>
          </LayoutHeader>
        </template>

        <template #content>
          <LayoutContent :padding="0">
            <CommandPaletteList ref="listRef" @mouseover="handleListMouseOver">
              <CommandPaletteEmpty
                v-if="listMode === 'bootstrap'"
                ref="emptyStateRef">
                <NodeContent :node="resolvedEmptyBootstrapText" />
              </CommandPaletteEmpty>
              <CommandPaletteEmpty
                v-else-if="listMode === 'search'"
                ref="emptyStateRef">
                <NodeContent :node="resolvedEmptySearchText" />
              </CommandPaletteEmpty>
              <CommandPaletteEmpty v-else-if="listMode === 'placeholder'" aria-hidden="true">
                {{ '\u00a0' }}
              </CommandPaletteEmpty>
              <template v-else>
                <template v-if="!hasGroups">
                  <CommandPaletteItem
                    v-for="item in optimisticResults"
                    :key="item.id"
                    :value="item.id">
                    <NodeContent :node="renderItemNode(item)" />
                  </CommandPaletteItem>
                </template>
                <template v-else>
                  <CommandPaletteGroup
                    v-for="group in groupedResults"
                    :key="group.heading"
                    :heading="group.heading">
                    <CommandPaletteItem
                      v-for="item in group.items"
                      :key="item.id"
                      :value="item.id">
                      <NodeContent :node="renderItemNode(item)" />
                    </CommandPaletteItem>
                  </CommandPaletteGroup>
                  <CommandPaletteItem
                    v-for="item in ungroupedResults"
                    :key="item.id"
                    :value="item.id">
                    <NodeContent :node="renderItemNode(item)" />
                  </CommandPaletteItem>
                </template>
              </template>
            </CommandPaletteList>
          </LayoutContent>
        </template>

        <template #footer>
          <LayoutFooter :has-divider="true" :padding="0">
            <slot name="footer">
              <NodeContent v-if="isRenderable(props.footer)" :node="props.footer" />
              <CommandPaletteFooter v-else />
            </slot>
          </LayoutFooter>
        </template>
      </Layout>
  </Dialog>
</template>

<script setup lang="ts" generic="T extends SearchableItem = SearchableItem">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/CommandPalette/CommandPalette.tsx（747 行）

/**
 * @file CommandPalette.vue
 * @input isOpen / isInline / searchSource / input / footer / renderItem /
 *   emptySearchText / emptyBootstrapText / value / onValueChange / label /
 *   width / maxHeight / xstyle / className / style + 默认插槽与透传 attrs
 * @output 命令面板外壳：Dialog（模态/内联）+ Layout（header/content/footer）+
 *   搜索输入 + 结果 listbox + 默认键盘提示 footer
 * @position 组件族根；子组件通过 context 协作（CommandPalette.context.ts）。
 *
 * 关键行为（逐条对齐官方）：
 * - Dialog 负责模态、Escape 关闭栈、焦点包含与返回；内联预览（isInline）不进入
 *   关闭栈，Escape 由本组件的输入委托处理；
 * - 搜索：按键立即更新乐观搜索词；异步结果经版本号校验后与 `search` 一起提交；
 *   非 bootstrap 查询在结果到达前用上一批结果做客户端收窄；
 * - 键盘：方向键/PageUp/PageDown/Tab 委托 useCombobox（Selector 已移植）；
 *   Enter = 选中高亮项并关闭；Home/End/Space 保持原生输入行为（光标移动/输入空格）；
 * - 分组：`auxiliaryData.group` 存在时按组插入顺序渲染，未分组条目排在最后；
 *   扁平可选列表与渲染顺序严格一致（useCombobox 按索引导航）；
 * - hover 高亮：列表容器上的单个委托 mouseover（`data-value` → 索引查表），
 *   不滚动；键盘高亮滚动由本组件负责（官方 #6077 的单一 scroll owner）；
 * - a11y：结果数走共享 polite 播报；空态文本按渲染内容播报；忙碌开始由输入框
 *   播报，结果提交前调用 settle 丢弃尚未播报的忙碌开始（spec:AST-086 FR8）。
 *
 * TEMP-PENDING / 已登记偏差（docs/parity/CommandPalette.md）：
 * - React 并发特性（useTransition / useOptimistic）以「乐观 ref + 版本号」等价
 *   实现，语义一致但无 React 的 pending 优先级调度；
 */

import {
  computed,
  defineComponent,
  h,
  isVNode,
  onBeforeUnmount,
  onMounted,
  provide,
  ref,
  useAttrs,
  useId,
  watch,
  type Component,
  type CSSProperties,
} from 'vue';
import {useAnnounceAt} from '../../composables/useAnnounce';
import {useAnnounceRenderedText} from '../../composables/useAnnounceRenderedText';
import {cx, toStyle} from '../../utils';
import {Dialog} from '../Dialog';
import {
  Layout,
  LayoutContent,
  LayoutFooter,
  LayoutHeader,
} from '../Layout';
import {useCombobox} from '../Selector';
import type {SearchableItem, SearchSource} from '../Typeahead';
import {
  BusyStartSettleContext,
  CommandPaletteContext,
  CommandPaletteSurfaceContext,
} from './CommandPalette.context';
import CommandPaletteEmpty from './CommandPaletteEmpty.vue';
import CommandPaletteFooter from './CommandPaletteFooter.vue';
import CommandPaletteGroup from './CommandPaletteGroup.vue';
import CommandPaletteInput from './CommandPaletteInput.vue';
import CommandPaletteItem from './CommandPaletteItem.vue';
import CommandPaletteList from './CommandPaletteList.vue';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import english from '../../i18n/generated-english/CommandPalette/CommandPalette.generated';
import type {
  CommandPaletteContextValue,
  CommandPaletteProps,
  CommandPaletteSelectableItem,
} from './CommandPalette.types';

registerEnglishFallback(english);

defineOptions({name: 'AstryxCommandPalette', inheritAttrs: false});

const t = useComponentTranslator();

const props = withDefaults(defineProps<CommandPaletteProps<T>>(), {
  isInline: false,
  width: 640,
  maxHeight: 480,
});

const emit = defineEmits<{
  'update:isOpen': [isOpen: boolean];
  openChange: [isOpen: boolean];
  'update:value': [value: string];
  valueChange: [value: string];
}>();

const attrs = useAttrs();
// slots 类型镜像官方结构插槽：item 与 props.renderItem 同构。
// 官方 `<Dialog {...rest}>…</Dialog>` 的显式 JSX children 覆盖 rest.children，
// 因此调用方传给 CommandPalette 的 children 不渲染；Vue 默认插槽按同一严格语义忽略。
const slots = defineSlots<{
  input?: () => unknown;
  footer?: () => unknown;
  item?: (props: {item: T; isSelected: boolean}) => unknown;
}>();

// 官方把 `{...rest}`（BaseProps 的 className / style / id / data-* / aria-* 等）
// 透传给 Dialog：class/style 显式绑定，其余原样透传；xstyle 走 Dialog 的 xstyle prop。
const dialogAttrs = computed<Record<string, unknown>>(() => {
  const {class: _class, style: _style, ...rest} = attrs as Record<string, unknown>;
  return rest;
});
const dialogClass = computed(() =>
  cx(attrs.class as string | undefined, props.className),
);
const dialogStyle = computed(() =>
  toStyle(props.style, attrs.style as CSSProperties | undefined),
);

const dialogRef = ref<{el?: HTMLDialogElement | null} | null>(null);
const listRef = ref<{el?: HTMLDivElement | null} | null>(null);
const emptyStateRef = ref<{el?: HTMLDivElement | null} | null>(null);

// ---- i18n 默认文案（官方 useComponentTranslator 的 en fallback） ----
const resolvedLabel = computed(() => props.label ?? t('@astryx.commandPalette.label'));
// 官方 `emptySearchText ?? t(...)`：VNodeChild prop 缺省时被 Vue 布尔转型为
// false（而非 undefined），用 isRenderable 判空对齐官方 nullish 语义。
const resolvedEmptySearchText = computed(
  () => isRenderable(props.emptySearchText) ? props.emptySearchText : t('@astryx.commandPalette.emptySearch'),
);
const resolvedEmptyBootstrapText = computed(
  () => isRenderable(props.emptyBootstrapText) ? props.emptyBootstrapText : t('@astryx.commandPalette.emptyBootstrap'),
);

/** 官方 `isRenderable`：null/undefined/boolean/'' 视为空。 */
function isRenderable(value: unknown): boolean {
  return value != null && typeof value !== 'boolean' && value !== '';
}

/**
 * 渲染任意内容节点：字符串/数字直接文本，VNode/数组原样，组件用 h()。
 * 官方这里是 ReactNode；Vue 侧覆盖「字符串 prop / VNode / 组件」三种输入。
 */
const NodeContent = defineComponent({
  name: 'CommandPaletteNodeContent',
  props: {node: {type: null, default: undefined}},
  setup(nodeProps) {
    return () => {
      const node = nodeProps.node;
      if (node == null || typeof node === 'boolean') return null;
      if (isVNode(node)) return node;
      if (Array.isArray(node)) return node;
      if (typeof node === 'object') return h(node as Component);
      return String(node);
    };
  },
});

// ---- 搜索状态（官方 useState + useOptimistic 的等价实现） ----------------
/** 已提交查询：只在异步结果到达时前进。 */
const search = ref('');
/** 乐观查询：按键立即更新，驱动输入框与空态。 */
const optimisticSearch = ref('');
interface CommandPaletteResult {
  id: string;
  label: string;
  element?: unknown;
  action?: unknown;
  auxiliaryData?: unknown;
}

const searchResults = ref<CommandPaletteResult[]>([]);
const optimisticResults = ref<CommandPaletteResult[]>([]);
const isBusy = ref(false);
const listId = useId();
const announce = useAnnounceAt(() => dialogRef.value?.el ?? listRef.value?.el ?? null);

// ---- 选中值（官方 controlled ?? internal） ----
const internalValue = ref('');
const value = computed(() => props.value ?? internalValue.value);

const setValue = (next: string): void => {
  if (props.value === undefined) internalValue.value = next;
  emit('valueChange', next);
  emit('update:value', next);
};

const selectItem = (itemValue: string): void => {
  setValue(itemValue);
};

// ---- 扁平可选列表（与 ItemRenderer 的渲染顺序严格一致） -------------------
function getGroup(item: CommandPaletteResult): string | undefined {
  const aux = item.auxiliaryData as Record<string, unknown> | undefined;
  return typeof aux?.group === 'string' ? aux.group : undefined;
}

function buildSelectableItems(items: CommandPaletteResult[]): CommandPaletteSelectableItem[] {
  const hasGroups = items.some(item => getGroup(item) != null);
  if (!hasGroups) {
    return items.map(item => ({value: item.id, label: item.label}));
  }
  const groupOrder: string[] = [];
  const groups = new Map<string, CommandPaletteResult[]>();
  const ungrouped: CommandPaletteResult[] = [];
  for (const item of items) {
    const group = getGroup(item);
    if (group != null) {
      if (!groups.has(group)) {
        groupOrder.push(group);
        groups.set(group, []);
      }
      groups.get(group)?.push(item);
    } else {
      ungrouped.push(item);
    }
  }
  const result: CommandPaletteSelectableItem[] = [];
  for (const heading of groupOrder) {
    for (const item of groups.get(heading) ?? []) {
      result.push({value: item.id, label: item.label});
    }
  }
  for (const item of ungrouped) {
    result.push({value: item.id, label: item.label});
  }
  return result;
}

const selectableItems = computed<CommandPaletteSelectableItem[]>(() => buildSelectableItems(optimisticResults.value));

/** O(1) value → index（保留首个重复值，与官方 findIndex 行为一致）。 */
const valueLookup = computed(() => {
  const indexByValue = new Map<string, number>();
  selectableItems.value.forEach((item, index) => {
    if (!indexByValue.has(item.value)) indexByValue.set(item.value, index);
  });
  return indexByValue;
});

const hasGroups = computed(() =>
  optimisticResults.value.some(item => getGroup(item) != null),
);

const groupedResults = computed(() => {
  if (!hasGroups.value) return [];
  const order: string[] = [];
  const groups = new Map<string, CommandPaletteResult[]>();
  for (const item of optimisticResults.value) {
    const group = getGroup(item);
    if (group == null) continue;
    if (!groups.has(group)) {
      order.push(group);
      groups.set(group, []);
    }
    groups.get(group)?.push(item);
  }
  return order.map(heading => ({heading, items: groups.get(heading) ?? []}));
});

const ungroupedResults = computed(() =>
  optimisticResults.value.filter(item => getGroup(item) == null),
);

// ---- useCombobox（Selector 已移植；面板视角「永远打开」） ------------------
const combobox = useCombobox({
  getSelectableItems: () => selectableItems.value,
  getValue: () => value.value,
  getIsOpen: () => true,
  onOpen: () => {},
  onClose: () => {},
  onSelect: (itemValue: string) => {
    selectItem(itemValue);
    handleClose();
  },
  listboxId: listId,
});

// The dialog owns visibility, while the combobox owns scrolling and hover.
watch(
  () => props.isOpen || props.isInline ? listRef.value?.el ?? null : null,
  element => combobox.getListboxProps().ref(element),
  {flush: 'post'},
);

// ---- 搜索执行（官方 runSearch 的逐条等价实现） ----------------------------
let searchVersion = 0;
let settleBusyAnnouncement: (() => void) | null = null;
const registerBusyAnnouncementSettle = (settle: (() => void) | null): void => {
  settleBusyAnnouncement = settle;
};

let sourceRef: SearchSource | null = null;

function runSearch(query: string): void {
  props.searchSource.cancel?.();
  const version = ++searchVersion;
  // 高亮属于创造它的查询：乐观收窄前先清空，避免 aria-activedescendant
  // 在下一批结果加载时指向同索引的其它命令。
  combobox.setHighlightedIndex(-1);
  isBusy.value = true;

  const isBootstrap = query === '';
  if (!isBootstrap && searchResults.value.length > 0) {
    const lower = query.toLowerCase().trim();
    optimisticResults.value = searchResults.value.filter(item =>
      item.label.toLowerCase().includes(lower),
    );
  }

  void (async () => {
    let items: CommandPaletteResult[] = [];
    try {
      const result = isBootstrap
        ? props.searchSource.bootstrap()
        : props.searchSource.search(query);
      items = (await Promise.resolve(result)) ?? [];
    } catch {
      // 请求失败按空结果 settle（官方同）。
      items = [];
    }
    if (searchVersion !== version) return;
    isBusy.value = false;
    if (!isBootstrap) {
      // 这次查询的结果（数量或渲染空态）即将播报：丢弃尚未播报的 busy start。
      settleBusyAnnouncement?.();
    }
    search.value = query;
    optimisticResults.value = items;
    searchResults.value = items;

    if (isBootstrap) {
      announce('');
    } else if (items.length > 0) {
      announce(t('@astryx.commandPalette.resultCount', {count: items.length}));
    }

    // 打开时带预选值：bootstrap 结果到达后高亮它（内联预览走 hover 路径，
    // 避免初始高亮滚动文档页面，#6077）。
    if (isBootstrap && value.value !== '') {
      const index = items.findIndex(item => item.id === value.value);
      if (index >= 0) {
        if (props.isInline) {
          const option = selectableItems.value[index];
          if (option) combobox.onItemMouseEnter(option, index);
        } else {
          combobox.setHighlightedIndex(index);
        }
      }
    }
  })();
}

/** 仅供测试/调试：当前是否在搜索中。 */
defineExpose({
  /** Dialog 根元素（官方 ref 转发）。 */
  el: computed(() => dialogRef.value?.el ?? null),
  /** 当前扁平可选中条目。 */
  selectableItems,
  /** 当前乐观搜索词。 */
  search: computed(() => optimisticSearch.value),
});

// ---- 关闭（逐条对齐官方 handleClose） ------------------------------------
function handleClose(): void {
  // 让在途搜索失效：响应晚于关闭到达时不得回写已关闭面板。
  searchVersion++;
  search.value = '';
  optimisticSearch.value = '';
  searchResults.value = [];
  optimisticResults.value = [];
  isBusy.value = false;
  if (props.value === undefined) internalValue.value = '';
  props.searchSource.cancel?.();
  announce('');
  emit('openChange', false);
  emit('update:isOpen', false);
}

function handleDialogOpenChange(open: boolean): void {
  if (!open) {
    handleClose();
    return;
  }
  emit('openChange', true);
  emit('update:isOpen', true);
}

// ---- 打开/搜索源同步（官方 useEffect [isOpen, searchSource]） -------------
onMounted(() => {
  if (!props.isOpen) return;
  sourceRef = props.searchSource;
  runSearch('');
});

watch(
  [() => props.isOpen, () => props.searchSource],
  ([isOpen], previous) => {
    const previousOpen = previous?.[0] ?? false;
    if (!isOpen) {
      if (previousOpen) props.searchSource.cancel?.();
      sourceRef = null;
      return;
    }
    const isNewSourceWhileOpen =
      sourceRef !== null && sourceRef !== props.searchSource;
    sourceRef = props.searchSource;
    runSearch(isNewSourceWhileOpen ? optimisticSearch.value : '');
  },
  {flush: 'post'},
);

onBeforeUnmount(() => {
  props.searchSource.cancel?.();
});

// ---- 键盘（官方 handleKeyDown 逐条等价） ---------------------------------
function handleKeyDown(event: KeyboardEvent): void {
  if (event.key === 'Escape') {
    // 模态面板把 Escape 交给 Dialog 的共享关闭栈（嵌套层先处理）；
    // 内联预览不进入关闭栈，保留本地关闭。
    if (props.isInline) {
      event.preventDefault();
      handleClose();
    }
    return;
  }
  if (event.key === 'Enter') {
    event.preventDefault();
    const index = combobox.highlightedIndex.value;
    if (index >= 0 && index < selectableItems.value.length) {
      const item = selectableItems.value[index];
      if (item && !item.disabled) {
        selectItem(item.value);
        handleClose();
      }
    }
    return;
  }
  // Home/End 保持原生光标移动；PageUp/PageDown 提供首/末结果导航。
  if (event.key === 'Home' || event.key === 'End') return;
  // 空格在输入框里是输入字符，不是选中。
  if (event.key === ' ') return;
  combobox.onKeyDown(event);
}

// ---- 列表容器上的委托 hover 高亮（官方 #6077） ---------------------------
function handleListMouseOver(event: MouseEvent): void {
  const target = event.target as HTMLElement | null;
  const option = target?.closest?.('[role="option"]') as HTMLElement | null;
  if (!option || option.getAttribute('aria-disabled') === 'true') return;
  const itemValue = option.getAttribute('data-value');
  if (itemValue == null) return;
  const index = valueLookup.value.get(itemValue);
  if (index === undefined) return;
  const item = selectableItems.value[index];
  if (item) combobox.onItemMouseEnter(item, index);
}

// ---- 逐项渲染（官方 ItemRenderer / renderItem） --------------------------
function renderItemNode(item: CommandPaletteResult): unknown {
  const isSelected = item.id === value.value;
  if (props.renderItem != null) return props.renderItem(item as T, isSelected);
  const scoped = slots.item;
  if (scoped != null) return scoped({item: item as T, isSelected});
  return item.label;
}

// ---- 空态模式（官方 listContent 三分支） ---------------------------------
const hasQuery = computed(() => optimisticSearch.value !== '');
const showEmptyBootstrap = computed(
  () => !hasQuery.value && optimisticResults.value.length === 0,
);
const showEmptySearch = computed(
  () => hasQuery.value && search.value !== '' && optimisticResults.value.length === 0,
);

const listMode = computed<'bootstrap' | 'search' | 'placeholder' | 'results'>(() => {
  if (showEmptyBootstrap.value) return 'bootstrap';
  if (showEmptySearch.value) return 'search';
  if (optimisticResults.value.length === 0) return 'placeholder';
  return 'results';
});

useAnnounceRenderedText(
  () => emptyStateRef.value?.el ?? null,
  () => props.isOpen && showEmptySearch.value && !isBusy.value,
  search,
  {announce, observeChanges: true},
);

// ---- context --------------------------------------------------------------
const contextValue: CommandPaletteContextValue = {
  get search() {
    return optimisticSearch.value;
  },
  setSearch(query: string) {
    optimisticSearch.value = query;
    runSearch(query);
  },
  get value() {
    return value.value;
  },
  setValue,
  listId,
  get highlightedIndex() {
    return combobox.highlightedIndex.value;
  },
  setHighlightedIndex: combobox.setHighlightedIndex,
  getItemId: combobox.getItemId,
  get selectableItems() {
    return selectableItems.value;
  },
  get searchResults() {
    return optimisticResults.value as SearchableItem[];
  },
  selectItem,
  onKeyDown: handleKeyDown,
  onClose: handleClose,
  get isOpen() {
    return props.isOpen;
  },
  get isBusy() {
    return isBusy.value;
  },
};

provide(CommandPaletteContext, contextValue);
provide(BusyStartSettleContext, registerBusyAnnouncementSettle);
provide(CommandPaletteSurfaceContext, {
  get isInline() {
    return props.isInline === true;
  },
});

// 官方 CommandPalette 根组件没有自己的 stylex.create（外壳完全由 Dialog +
// Layout 承担）；xstyle/className/style 随 attrs 一起透传给 Dialog 合并到其
// 根元素（与官方 `{...rest}` 的落点一致）。
</script>
