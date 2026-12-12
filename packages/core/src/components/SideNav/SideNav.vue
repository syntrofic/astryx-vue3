<template>
  <!-- topbar 形态（官方 `renderMode === 'topbar'`）：heading + footerIcons 横排 -->
  <div
    v-if="renderMode === 'topbar'"
    v-bind="topbarBind"
    :data-testid="getDataTestId(props)"
    :class="[topbarClass, className, attrs.class]"
    :style="[toStyle(props.xstyle), props.style]">
    <slot name="header">
      <SideNavNode :node="header" />
    </slot>
    <div :class="topbarIconsClass">
      <SizeProvider value="sm">
        <slot name="footerIcons">
          <SideNavNode :node="footerIcons" />
        </slot>
      </SizeProvider>
    </div>
  </div>

  <!-- drawer 形态（官方 `renderMode === 'drawer'`）：SideNav 自己渲染 MobileNav 抽屉 -->
  <MobileNav
    v-else-if="renderMode === 'drawer'"
    v-bind="attrs"
    :data-testid="getDataTestId(props)"
    :header="header"
    :class-name="className"
    :style="[toStyle(props.xstyle), props.style]">
    <template v-if="slots.header != null || isRenderableValue(header)" #header>
      <slot name="header">
        <SideNavNode :node="header" />
      </slot>
    </template>
    <slot name="topContent">
      <SideNavNode :node="topContent" />
    </slot>
    <slot><SideNavNode :node="children" /></slot>
    <div v-if="hasDrawerFooter" :class="drawerFooterClass">
      <slot name="footer">
        <SideNavNode :node="footer" />
      </slot>
      <div v-if="hasFooterIcons" :class="drawerFooterIconsClass">
        <SizeProvider value="sm">
          <slot name="footerIcons">
            <SideNavNode :node="footerIcons" />
          </slot>
        </SizeProvider>
      </div>
    </div>
  </MobileNav>

  <!-- drawer-content 形态（官方 `renderMode === 'drawer-content'`）：只渲染内容，
       不带 MobileNav 外壳；TopNav 拥有抽屉时 SideNav 条目嵌在抽屉里。 -->
  <template v-else-if="renderMode === 'drawer-content'">
    <slot name="topContent">
      <SideNavNode :node="topContent" />
    </slot>
    <slot><SideNavNode :node="children" /></slot>
    <div v-if="hasDrawerFooter" :class="drawerFooterClass">
      <slot name="footer">
        <SideNavNode :node="footer" />
      </slot>
      <div v-if="hasFooterIcons" :class="drawerFooterIconsClass">
        <SizeProvider value="sm">
          <slot name="footerIcons">
            <SideNavNode :node="footerIcons" />
          </slot>
        </SizeProvider>
      </div>
    </div>
  </template>

  <!-- 默认侧栏形态；`resizable` 时与官方一致：nav 外包一层可裁剪的容器 + 叠加手柄 -->
  <template v-else>
    <div v-if="isResizable" ref="resizeWrapper" :class="resizableContainerClass">
      <nav
        ref="navEl"
        v-bind="navBind"
        :data-testid="getDataTestId(props)"
        :class="[rootClasses, className, attrs.class]"
        :style="navStyle"
        role="navigation"
        :aria-label="navLabel"
        :id="navId">
        <div v-if="hasStickyTop" :class="stickyTopClasses">
          <slot name="header">
            <SideNavNode :node="header" />
          </slot>
          <div v-if="hasTopContent" :class="topContentClass">
            <slot name="topContent">
              <SideNavNode :node="topContent" />
            </slot>
          </div>
        </div>
        <div :class="scrollableClasses">
          <slot><SideNavNode :node="children" /></slot>
        </div>
        <div v-if="hasStickyBottom || showCollapseButton" :class="stickyBottomClasses">
          <slot name="footer">
            <SideNavNode :node="footer" />
          </slot>
          <div v-if="showCollapseButton || hasFooterIcons" :class="footerRowClasses">
            <SideNavCollapseButton v-if="showCollapseButton" />
            <SizeProvider value="sm">
              <slot name="footerIcons">
                <SideNavNode :node="footerIcons" />
              </slot>
            </SizeProvider>
          </div>
        </div>
      </nav>
      <ResizeHandle
        v-if="showResizeHandle"
        data-testid="astryx-sidenav-resize-handle"
        direction="horizontal"
        position="overlay"
        pill-placement="end"
        :is-always-visible="false"
        class="astryx-side-nav__resizable-handle"
        :resizable="region"
        :label="resizeLabel"
        :aria-controls="navId" />
    </div>
    <nav
      v-else
      ref="navEl"
      v-bind="navBind"
      :data-testid="getDataTestId(props)"
      :class="[rootClasses, className, attrs.class]"
      :style="[toStyle(props.xstyle), props.style]"
      role="navigation"
      :aria-label="navLabel"
      :id="navId">
      <div v-if="hasStickyTop" :class="stickyTopClasses">
        <slot name="header">
          <SideNavNode :node="header" />
        </slot>
        <div v-if="hasTopContent" :class="topContentClass">
          <slot name="topContent">
            <SideNavNode :node="topContent" />
          </slot>
        </div>
      </div>
      <div :class="scrollableClasses">
        <slot><SideNavNode :node="children" /></slot>
      </div>
      <div v-if="hasStickyBottom || showCollapseButton" :class="stickyBottomClasses">
        <slot name="footer">
          <SideNavNode :node="footer" />
        </slot>
        <div v-if="showCollapseButton || hasFooterIcons" :class="footerRowClasses">
          <SideNavCollapseButton v-if="showCollapseButton" />
          <SizeProvider value="sm">
            <slot name="footerIcons">
              <SideNavNode :node="footerIcons" />
            </slot>
          </SizeProvider>
        </div>
      </div>
    </nav>
  </template>
</template>

<script setup lang="ts">
import {getDataTestId} from '../../utils/getDataTestId';
import {SizeProvider} from '../SizeContext';
import {computed, defineComponent, mergeProps, nextTick, onBeforeUnmount, provide, useAttrs, useId, useSlots, useTemplateRef, watch, type VNodeChild} from 'vue';
import {isRenderableValue} from '../../utils/isRenderable';
import {themeProps, toStyle} from '../../utils';
import {getFocusableElements, useDevWarning} from '../../composables';
import {moveFocusLeftBehind, noteFocusWithin} from '../../utils/focusReturn';
import {useInteractionModalityTracking} from '../../utils/interactionModality';
import {railControlName} from './railControlName';
import {SideNavShellContext} from '../../utils/sideNavShellContext';
import {createRailLayout, playRail, snapshotRail, type RailMotion} from './railMotion';
import {isResizableRegion, ResizeHandle, useResizable} from '../Resizable';
import type {ResizableConfig, ResizableRegion} from '../Resizable';
import type {SideNavProps} from './SideNav.types';
import {sideNavStyleKey} from './sideNavStyles';
import SideNavCollapseButton from './SideNavCollapseButton.vue';
import MobileNav from '../MobileNav/MobileNav.vue';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import english from '../../i18n/generated-english/SideNav/SideNav.generated';
import {
  SideNavCollapseContext,
  useSideNavRenderMode,
  type SideNavCollapseState,
  type SideNavCollapsibleConfig,
  SideNavFocusTargetsContext,
} from './sideNavContexts';

registerEnglishFallback(english);

/**
 * SideNav — 侧边导航容器（header + topContent 吸顶、children 滚动、footer +
 * footerIcons 吸底）。
 *
 * 官方来源：`@astryxdesign/core@0.7.17 src/SideNav/SideNav.tsx`（1100 行）。
 * 已移植：默认侧栏模式（完整 DOM/aria/折叠上下文）+ 可折叠按钮；
 * AppShell 提供的四种渲染形态（default / topbar / drawer / drawer-content）；
 * `resizable`（`components/Resizable`）：宽度驱动、叠加 ResizeHandle、
 * autoSaveId 持久化与折叠阈值均接共享 Resizable 模块。
 * 独立 SideNav 使用共享边缘动画与焦点归还。
 */
defineOptions({name: 'SideNav', inheritAttrs: true});

const props = withDefaults(defineProps<SideNavProps>(), {
  collapsible: false,
  // VNodeChild prop 缺省会被 Vue 布尔转型为 false；显式 undefined 默认保持
  // 官方 `header != null` 等 nullish 判空语义。
  header: undefined,
  topContent: undefined,
  children: undefined,
  footer: undefined,
  footerIcons: undefined,
});

const attrs = useAttrs();
const slots = useSlots();
const navEl = useTemplateRef<HTMLElement>('navEl');
const resizeWrapper = useTemplateRef<HTMLElement>('resizeWrapper');
const interactionModality = useInteractionModalityTracking();
watch(navEl, (node, _previous, onCleanup) => onCleanup(interactionModality.ref(node)), {
  flush: 'post',
});
const generatedNavId = useId();
/** 官方 `props.id ?? generatedNavId`（手柄的 aria-controls 指向它）。 */
const navId = computed(() => (attrs.id as string | undefined) ?? generatedNavId);
/** 非 class/style 的落点属性（class/style 单独合并，顺序与官方 mergeProps 一致）。 */
const navRestAttrs = computed(() => {
  const rest: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(attrs)) {
    if (key === 'class' || key === 'style') continue;
    rest[key] = value;
  }
  return rest;
});

// ===== i18n（官方 generated-english/SideNav 同名 key） =====
const t = useComponentTranslator();
const navLabel = computed(() => t('@astryx.sideNav.label'));

/**
 * 官方 `{header}` / `{children}` 等 ReactNode 位置的 Vue 投影：
 * 渲染位直出，字符串/数字/VNode/数组都按 ReactNode 语义渲染；缺省（nullish）不渲染。
 */
const SideNavNode = defineComponent({
  name: 'SideNavNode',
  props: {node: {type: null, default: undefined}},
  setup: nodeProps => () => nodeProps.node as VNodeChild,
});
const hasHeader = computed(() => props.header != null || slots.header != null);
const hasTopContent = computed(() => props.topContent != null || slots.topContent != null);
const hasFooter = computed(() => props.footer != null || slots.footer != null);
const hasFooterIcons = computed(() => props.footerIcons != null || slots.footerIcons != null);
const hasStickyTop = computed(() => hasHeader.value || hasTopContent.value);
const hasStickyBottom = computed(() => hasFooter.value || hasFooterIcons.value);

// ===== 折叠配置解析（官方 resolveCollapseConfig / resolveRegionCollapseConfig 的等价物） =====
/**
 * `collapsible` 与 `resizable` 都能携带折叠状态，官方把它们归一成「一个所有者」
 * 的配置（同一布尔值两份初始化是 #4790 的根因）。`resizable` 是超集，其键优先。
 */
interface ResolvedCollapseConfig {
  isCollapsible: boolean;
  defaultIsCollapsed: boolean;
  isCollapsed: boolean | undefined;
  onCollapsedChange: ((isCollapsed: boolean) => void) | undefined;
  conflict: string | null;
}

function resolveCollapseConfig(
  collapsible: boolean | SideNavCollapsibleConfig,
  resizable: boolean | ResizableConfig,
): ResolvedCollapseConfig {
  const fromCollapsible = typeof collapsible === 'object' && collapsible != null ? collapsible : {};
  const fromResizable = typeof resizable === 'object' && resizable != null ? resizable : {};

  const resizableCarriesCollapse =
    fromResizable.defaultIsCollapsed !== undefined ||
    fromResizable.isCollapsed !== undefined ||
    fromResizable.onCollapseChange !== undefined;

  return {
    isCollapsible: Boolean(collapsible) || resizableCarriesCollapse,
    defaultIsCollapsed:
      (resizableCarriesCollapse
        ? fromResizable.defaultIsCollapsed
        : fromCollapsible.defaultIsCollapsed) ?? false,
    isCollapsed: resizableCarriesCollapse
      ? fromResizable.isCollapsed
      : fromCollapsible.isCollapsed,
    onCollapsedChange: resizableCarriesCollapse
      ? fromResizable.onCollapseChange
      : fromCollapsible.onCollapsedChange,
    conflict: describeCollapseConflict(fromCollapsible, fromResizable),
  };
}

/** 两个 prop 都改写同一折叠状态时，点名冲突键与胜出方（官方同文案）。 */
function describeCollapseConflict(
  collapsible: SideNavCollapsibleConfig,
  resizable: ResizableConfig,
): string | null {
  const collapsibleKeys = [
    collapsible.defaultIsCollapsed !== undefined && 'defaultIsCollapsed',
    collapsible.isCollapsed !== undefined && 'isCollapsed',
    collapsible.onCollapsedChange !== undefined && 'onCollapsedChange',
  ].filter((key): key is string => key !== false);
  const resizableKeys = [
    resizable.defaultIsCollapsed !== undefined && 'defaultIsCollapsed',
    resizable.isCollapsed !== undefined && 'isCollapsed',
    resizable.onCollapseChange !== undefined && 'onCollapseChange',
  ].filter((key): key is string => key !== false);

  if (collapsibleKeys.length === 0 || resizableKeys.length === 0) {
    return null;
  }

  return (
    `${collapsibleKeys.map(key => `collapsible.${key}`).join(', ')} and ` +
    `${resizableKeys.map(key => `resizable.${key}`).join(', ')} address the ` +
    `same collapse state. resizable wins; the collapsible ` +
    `${collapsibleKeys.length === 1 ? 'value is' : 'values are'} ignored.`
  );
}

/**
 * `resizable` 是 `useResizable()` 的输出时，区域拥有折叠状态并决定 rail 是否折叠；
 * 仍在设置状态的 `collapsible` 被忽略并在开发警告里点名。
 */
function resolveRegionCollapseConfig(
  collapsible: boolean | SideNavCollapsibleConfig | undefined,
  region: ResizableRegion,
): ResolvedCollapseConfig {
  const fromCollapsible = typeof collapsible === 'object' && collapsible != null ? collapsible : {};
  const ignoredKeys = [
    fromCollapsible.defaultIsCollapsed !== undefined && 'defaultIsCollapsed',
    fromCollapsible.isCollapsed !== undefined && 'isCollapsed',
    fromCollapsible.onCollapsedChange !== undefined && 'onCollapsedChange',
  ].filter((key): key is string => key !== false);
  const isRegionCollapsible = region.props._collapsible ?? false;
  const conflicts: string[] = [];
  if (ignoredKeys.length > 0) {
    conflicts.push(
      `\`collapsible\` sets ${ignoredKeys.map(key => `\`${key}\``).join(', ')}, ` +
        'which the rail ignores: it follows the region.',
    );
  }
  if (collapsible !== undefined && Boolean(collapsible) !== isRegionCollapsible) {
    conflicts.push(
      isRegionCollapsible
        ? '`collapsible` is false, but the region is collapsible, so the rail still collapses.'
        : '`collapsible` turns collapse on, but the region is not collapsible, so the rail never collapses.',
    );
  }
  return {
    isCollapsible: isRegionCollapsible,
    defaultIsCollapsed: region.isCollapsed,
    isCollapsed: undefined,
    onCollapsedChange: undefined,
    conflict:
      conflicts.length === 0
        ? null
        : "`resizable` is useResizable's output, which owns the collapse " +
          `state and decides whether the rail collapses. ${conflicts.join(' ')}`,
  };
}

/** 官方 `COLLAPSE_THRESHOLD`：低于它时抬升/按键步进折叠 rail。 */
const COLLAPSE_THRESHOLD = 160;

const collapsibleProp = computed(() =>
  props.collapsible === undefined ? false : props.collapsible,
);
/** `resizable` 是 `useResizable()` 的输出时，调用方的区域拥有宽度与折叠。 */
const ownerRegion = computed<ResizableRegion | null>(() =>
  isResizableRegion(props.resizable) ? (props.resizable as ResizableRegion) : null,
);
/** `resizable` 的配置形态（region 输出与布尔不贡献配置键）。 */
const resizableConfig = computed<ResizableConfig>(() => {
  const raw = props.resizable;
  return typeof raw === 'object' && raw != null && !isResizableRegion(raw)
    ? (raw as ResizableConfig)
    : {};
});
const isResizable = computed(() => Boolean(props.resizable));

const collapseConfig = computed<ResolvedCollapseConfig>(() =>
  ownerRegion.value == null
    ? resolveCollapseConfig(
        collapsibleProp.value,
        isResizableRegion(props.resizable) ? false : (props.resizable as boolean | ResizableConfig),
      )
    : resolveRegionCollapseConfig(props.collapsible, ownerRegion.value),
);
useDevWarning(
  'SideNav',
  () => collapseConfig.value.conflict ?? '',
  () => collapseConfig.value.conflict != null,
);

/**
 * `useResizable` 是每一种 SideNav 形态下唯一的折叠所有者（官方注释）：
 * 即使 `resizable` 关闭也挂载，尺寸/折叠状态在开关 `resizable` 时得以保留。
 * 传入调用方的 region 时，这个 hook 空闲。配置用 getter 暴露给 hook 的
 * `watchEffect`，受控 `isCollapsed` 等随 props 更新。
 */
const resizableHook = useResizable({
  get defaultSize() {
    return resizableConfig.value.defaultWidth ?? 260;
  },
  get minSize() {
    return resizableConfig.value.minWidth ?? 180;
  },
  get maxSize() {
    return resizableConfig.value.maxWidth ?? 480;
  },
  get collapsible() {
    return collapseConfig.value.isCollapsible;
  },
  collapsedSize: COLLAPSE_THRESHOLD,
  get autoSaveId() {
    return resizableConfig.value.autoSaveId;
  },
  get defaultIsCollapsed() {
    return collapseConfig.value.defaultIsCollapsed;
  },
  get isCollapsed() {
    return collapseConfig.value.isCollapsed;
  },
  get onSizeChange() {
    return resizableConfig.value.onWidthChange;
  },
  get onCollapseChange() {
    return collapseConfig.value.onCollapsedChange;
  },
});

const region = computed<ResizableRegion>(() => ownerRegion.value ?? resizableHook);
const isCollapsed = computed(() => region.value.isCollapsed);
const ownRail = () => resizeWrapper.value ?? navEl.value;
const ownRailLayout = createRailLayout(ownRail);
const shellMotion = SideNavShellContext.inject();
const detachShellMotion = shellMotion?.attachSideNav();
let railMotion: RailMotion | null = null;
let endContent: (() => void) | null = null;
let ownToggle = false;
let mountFrame: number | null = null;

function railFrame(nav: HTMLElement | null): number | null {
  const time = nav?.ownerDocument.timeline?.currentTime;
  return time == null ? null : Number(time);
}

watch(navEl, nav => {
  mountFrame = railFrame(nav);
}, {flush: 'post'});

watch(isCollapsed, (collapsed, wasCollapsed, onCleanup) => {
  const rail = shellMotion?.rail() ?? ownRail();
  const layout = shellMotion?.animatedLayout ?? ownRailLayout;
  const shown = railMotion?.shown() ?? null;
  railMotion?.end();
  endContent?.();
  railMotion = null;
  endContent = null;
  const triggeredByToggle = ownToggle;
  ownToggle = false;
  const frame = railFrame(navEl.value);
  if (!triggeredByToggle && (frame == null || frame === mountFrame)) {
    shellMotion?.landContent();
    return;
  }
  const before = snapshotRail(rail, layout, shown, wasCollapsed);
  if (!before) return;
  if (before.swap == null && !wasCollapsed) shellMotion?.landContent();
  else shellMotion?.beforeRailChange();

  let active = true;
  onCleanup(() => { active = false; });
  void nextTick(() => {
    const current = shellMotion?.rail() ?? ownRail();
    if (!active || isCollapsed.value !== collapsed || current !== rail) return;
    // Start the content before the rail asks the shared layout for its ride.
    endContent = shellMotion?.afterRailChange() ?? null;
    railMotion = playRail(before, current, layout, shellMotion?.column() ?? null);
  });
});

onBeforeUnmount(() => {
  railMotion?.end();
  endContent?.();
  detachShellMotion?.();
});

const railRowRegistry = new Map<HTMLElement, boolean>();
const collapseToggles = new Set<HTMLElement>();
provide(SideNavFocusTargetsContext, {
  get railId() { return navId.value; },
  registerRow(element, isKeptInRail) {
    railRowRegistry.set(element, isKeptInRail);
    return () => { railRowRegistry.delete(element); };
  },
  registerToggle(element) {
    collapseToggles.add(element);
    return () => { collapseToggles.delete(element); };
  },
});

function railRows(nav: HTMLElement): HTMLElement[] {
  return [...railRowRegistry.keys()]
    .filter(row => nav.contains(row) && !row.closest('[popover]'))
    .sort((a, b) => a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);
}

function controlsOutsideRows(nav: HTMLElement, rows: HTMLElement[]): HTMLElement[] {
  return getFocusableElements(nav).filter(control => !rows.some(row => row.contains(control)));
}

// Capture old controls before Vue patches the expanded rail, then match the
// surviving controls after the new item and toggle refs have registered.
watch(isCollapsed, (collapsed, wasCollapsed, onCleanup) => {
  const nav = navEl.value;
  if (nav == null || !collapsed || wasCollapsed) return;
  const focus = noteFocusWithin(nav) ?? noteFocusWithin(resizeWrapper.value);
  if (focus == null) return;

  const rows = railRows(nav);
  let index = -1;
  rows.forEach((row, at) => {
    if (row.contains(focus.element)) index = at;
  });
  const row = rows[index];
  const isRowKept = row != null && railRowRegistry.get(row) === true;
  const keptBefore = rows.slice(0, Math.max(index, 0))
    .filter(candidate => railRowRegistry.get(candidate) === true).length;
  const wasOnToggle = [...collapseToggles].some(toggle => toggle.contains(focus.element));
  const outside = index < 0
    ? controlsOutsideRows(nav, rows).find(control => control.contains(focus.element))
    : undefined;
  const outsideName = outside ? railControlName(outside) ?? '' : null;

  let active = true;
  onCleanup(() => { active = false; });
  void nextTick(() => {
    if (!active || !nav.isConnected || !isCollapsed.value || navEl.value !== nav) return;
    const kept = railRows(nav);
    const controlOf = (candidate: HTMLElement | undefined) =>
      candidate ? getFocusableElements(candidate)[0] : undefined;
    const toggle = [...collapseToggles].find(element => nav.contains(element));
    const sameOutside = wasOnToggle ? toggle : outsideName == null ? undefined
      : controlsOutsideRows(nav, kept).find(control => (railControlName(control) ?? '') === outsideName);
    const target = isRowKept ? controlOf(kept[keptBefore])
      : sameOutside ?? toggle ?? controlOf(kept[keptBefore - 1]) ?? controlOf(kept[keptBefore]);
    moveFocusLeftBehind(focus, target);
  });
});

const isCollapsible = computed(() => collapseConfig.value.isCollapsible);
/** 官方 `hasCollapseButton`：`collapsible.hasButton ?? true`（resizable 只贡献是否可折叠）。 */
const hasCollapseButton = computed(() => {
  const raw = props.collapsible;
  return (typeof raw === 'object' && raw != null ? raw.hasButton : undefined) ?? true;
});
function toggle() {
  ownToggle = true;
  if (isCollapsed.value) {
    region.value.expand();
  } else {
    region.value.collapse();
  }
}
const collapseState = computed<SideNavCollapseState>(() => ({
  isCollapsed: isCollapsed.value,
  toggle,
  isCollapsible: isCollapsible.value,
}));
provide(SideNavCollapseContext, collapseState);
const collapseHandle = {getCollapseState: () => ({...collapseState.value, railId: navId.value})};
watch(() => props.handleRef, (target, _previous, onCleanup) => {
  if (!target) return;
  const assign = (value: typeof collapseHandle | null) => {
    if (typeof target === 'function') target(value);
    else if ('value' in target) target.value = value;
    else target.current = value;
  };
  assign(collapseHandle);
  onCleanup(() => assign(null));
}, {immediate: true, flush: 'post'});

/** 官方 `useSideNavRenderMode()`：AppShell 移动上下文决定渲染哪一形态。 */
const renderMode = useSideNavRenderMode();

const showCollapseButton = computed(() => isCollapsible.value && hasCollapseButton.value);
const showResizeHandle = computed(() => isResizable.value && !isCollapsed.value);
const resizeLabel = computed(() => t('@astryx.sideNav.resizeSidebar'));
const topContentClass = sideNavStyleKey('topContent');
const theme = computed(() => themeProps('side-nav'));
const topbarTheme = computed(() => themeProps('side-nav', {mode: 'topbar'}));
const topbarBind = computed(() => mergeProps(topbarTheme.value, navRestAttrs.value));
const navBind = computed(() => mergeProps(theme.value, navRestAttrs.value));
const topbarClass = sideNavStyleKey('topbar');
const topbarIconsClass = sideNavStyleKey('topbarIcons');
const drawerFooterClass = sideNavStyleKey('drawerFooter');
const drawerFooterIconsClass = sideNavStyleKey('drawerFooterIcons');
const resizableContainerClass = sideNavStyleKey('resizableContainer');
const hasDrawerFooter = computed(() => hasFooter.value || hasFooterIcons.value);
/** 官方 `resizableNavStyle`：可拖拽时宽度由 region 驱动（折叠时不写 inline width）。 */
const navStyle = computed(() => {
  const caller = [toStyle(props.xstyle), props.style];
  if (!isResizable.value) {
    return caller;
  }
  return [caller, {width: isCollapsed.value ? undefined : `${region.value.size}px`}];
});
const rootClasses = computed(() =>
  [
    sideNavStyleKey('SideNav.styles.root'),
    isCollapsed.value && sideNavStyleKey('SideNav.styles.rootCollapsed'),
  ]
    .filter(Boolean)
    .join(' '),
);
const stickyTopClasses = computed(() =>
  [sideNavStyleKey('stickyTop'), isCollapsed.value && sideNavStyleKey('stickyTopCollapsed')]
    .filter(Boolean)
    .join(' '),
);
const scrollableClasses = computed(() =>
  [
    sideNavStyleKey('scrollable'),
    isCollapsed.value && sideNavStyleKey('scrollableCollapsed'),
    hasStickyTop.value ? sideNavStyleKey('scrollableWithTop') : sideNavStyleKey('scrollableNoTop'),
    hasStickyBottom.value
      ? sideNavStyleKey('scrollableWithBottom')
      : sideNavStyleKey('scrollableNoBottom'),
  ]
    .filter(Boolean)
    .join(' '),
);
const stickyBottomClasses = computed(() =>
  [sideNavStyleKey('stickyBottom'), isCollapsed.value && sideNavStyleKey('stickyBottomCollapsed')]
    .filter(Boolean)
    .join(' '),
);
const footerRowClasses = computed(() =>
  [sideNavStyleKey('footerRow'), isCollapsed.value && sideNavStyleKey('footerRowCollapsed')]
    .filter(Boolean)
    .join(' '),
);

defineExpose({el: navEl});
</script>

<style>
@layer astryx-base {
  /* src/SideNav/SideNav.tsx :: SideNav.styles.root */
  .astryx-side-nav__side-nav-styles-root {
    display: flex;
    flex-direction: column;
    height: 100%;
    width: 260px;
    background-color: inherit;
    box-sizing: border-box;
    overflow: hidden;
  }

  /* src/SideNav/SideNav.tsx :: SideNav.styles.rootCollapsed */
  .astryx-side-nav__side-nav-styles-root-collapsed {
    width: var(--spacing-12);
  }

  /* src/SideNav/SideNav.tsx :: stickyTop */
  .astryx-side-nav__sticky-top {
    display: flex;
    flex-direction: column;
    flex-shrink: 0;
    position: sticky;
    top: 0;
    z-index: 1;
    background-color: inherit;
    padding-top: var(--spacing-2);
    padding-bottom: var(--spacing-2);
    padding-inline: var(--spacing-2);
    gap: var(--spacing-2);
  }

  /* src/SideNav/SideNav.tsx :: stickyTopCollapsed */
  .astryx-side-nav__sticky-top-collapsed {
    align-items: center;
  }

  /* src/SideNav/SideNav.tsx :: topContent */
  .astryx-side-nav__top-content {

  }

  /* src/SideNav/SideNav.tsx :: scrollable */
  .astryx-side-nav__scrollable {
    flex: 1;
    overflow-y: auto;
    overflow-x: hidden;
    padding-inline: var(--spacing-2);
  }

  /* src/SideNav/SideNav.tsx :: scrollableCollapsed */
  .astryx-side-nav__scrollable-collapsed {
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  /* src/SideNav/SideNav.tsx :: scrollableNoTop */
  .astryx-side-nav__scrollable-no-top {
    padding-top: var(--spacing-2);
  }

  /* src/SideNav/SideNav.tsx :: scrollableWithTop */
  .astryx-side-nav__scrollable-with-top {
    padding-top: var(--spacing-1);
  }

  /* src/SideNav/SideNav.tsx :: scrollableNoBottom */
  .astryx-side-nav__scrollable-no-bottom {
    padding-bottom: var(--spacing-2);
  }

  /* src/SideNav/SideNav.tsx :: scrollableWithBottom */
  .astryx-side-nav__scrollable-with-bottom {
    padding-bottom: var(--spacing-1);
  }

  /* src/SideNav/SideNav.tsx :: stickyBottom */
  .astryx-side-nav__sticky-bottom {
    display: flex;
    flex-direction: column;
    flex-shrink: 0;
    margin-top: auto;
    position: sticky;
    bottom: 0;
    background-color: inherit;
    gap: var(--spacing-2);
    padding-inline: var(--spacing-2);
    padding-top: var(--spacing-1);
    padding-bottom: var(--spacing-2);
  }

  /* src/SideNav/SideNav.tsx :: footerRow */
  .astryx-side-nav__footer-row {
    display: flex;
    align-items: center;
    gap: var(--spacing-1);
  }

  /* src/SideNav/SideNav.tsx :: footerRowCollapsed */
  .astryx-side-nav__footer-row-collapsed {
    flex-direction: column-reverse;
  }

  /* src/SideNav/SideNav.tsx :: footerIcons */
  .astryx-side-nav__footer-icons {
    display: flex;
    align-items: center;
    gap: var(--spacing-1);
  }

  /* src/SideNav/SideNav.tsx :: footerIconsCollapsed */
  .astryx-side-nav__footer-icons-collapsed {
    flex-direction: column;
    align-items: center;
  }

  /* src/SideNav/SideNav.tsx :: stickyBottomCollapsed */
  .astryx-side-nav__sticky-bottom-collapsed {
    padding-top: 0;
    align-items: center;
  }

  /* src/SideNav/SideNav.tsx :: drawerFooter */
  .astryx-side-nav__drawer-footer {
    display: flex;
    flex-direction: column;
    margin-top: auto;
    gap: var(--spacing-2);
    padding-top: var(--spacing-2);
  }

  /* src/SideNav/SideNav.tsx :: drawerFooterIcons */
  .astryx-side-nav__drawer-footer-icons {
    display: flex;
    align-items: center;
    gap: var(--spacing-1);
  }

  /* src/SideNav/SideNav.tsx :: resizableContainer */
  .astryx-side-nav__resizable-container {
    position: relative;
    display: flex;
    flex-shrink: 0;
    height: 100%;
    overflow: clip;
  }

  /* src/SideNav/SideNav.tsx :: resizableHandle */
  .astryx-side-nav__resizable-handle {
    outline-offset: 0;
  }

  /* src/SideNav/SideNav.tsx :: topbar */
  .astryx-side-nav__topbar {
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    height: 48px;
    width: 100%;
    background-color: inherit;
    box-sizing: border-box;
    overflow: hidden;
  }

  /* src/SideNav/SideNav.tsx :: topbarIcons */
  .astryx-side-nav__topbar-icons {
    display: flex;
    align-items: center;
    gap: var(--spacing-1);
    margin-inline-start: auto;
  }

  /* src/SideNav/SideNavCollapseButton.tsx :: chevronMirror */
  .astryx-side-nav__chevron-mirror {
    display: flex;
    align-items: center;
    justify-content: center;
  }

  /* src/utils/rtlStyles.ts :: mirror（官方 chevron 外层 span 上的 rtlStyles.mirror） */
  .astryx-side-nav__chevron-mirror:is([dir='rtl'] *) {
    transform: scaleX(-1);
  }

  /* src/SideNav/SideNavCollapseButton.tsx :: SideNavCollapseButton.styles.chevron */
  .astryx-side-nav__side-nav-collapse-button-styles-chevron {
    display: inline-flex;
    align-items: center;
    transition-property: transform;
    transition-duration: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
  }

  /* src/SideNav/SideNavCollapseButton.tsx :: chevronCollapsed */
  .astryx-side-nav__chevron-collapsed {
    transform: rotate(180deg);
  }

  /* src/SideNav/SideNavHeading.tsx :: SideNavHeading.styles.root */
  .astryx-side-nav__side-nav-heading-styles-root {
    display: flex;
    align-items: center;
    gap: var(--spacing-2);
    min-height: var(--spacing-8);
    padding-inline-start: var(--spacing-2);
    padding-inline-end: var(--spacing-2);
    padding-block: 0;
    box-sizing: border-box;
    text-decoration: none;
    color: inherit;
    cursor: default;
  }

  /* src/SideNav/SideNavHeading.tsx :: SideNavHeading.styles.rootCollapsed */
  .astryx-side-nav__side-nav-heading-styles-root-collapsed {
    justify-content: center;
    padding-inline: 0;
  }

  /* src/SideNav/SideNavHeading.tsx :: rootCollapsedCentered */
  .astryx-side-nav__root-collapsed-centered {
    justify-content: center;
  }

  /* src/SideNav/SideNavHeading.tsx :: interactive */
  .astryx-side-nav__interactive {
    cursor: pointer;
    border-radius: var(--radius-element);
    border-width: 0;
    border-style: none;
    background-color: transparent;
    font-family: inherit;
    font-size: inherit;
    font-weight: var(--font-weight-normal);
    text-align: start;
  }
  .astryx-side-nav__interactive:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }
  @media (hover: hover) {
    .astryx-side-nav__interactive:hover:where(:not(:disabled, [aria-disabled='true'])) {
      background-color: var(--color-overlay-hover);
    }
  }

  /* src/SideNav/SideNavHeading.tsx :: menuTrigger */
  .astryx-side-nav__menu-trigger {
    cursor: pointer;
    border-radius: var(--radius-element);
    border-width: 0;
    border-style: none;
    background-color: transparent;
    font-family: inherit;
    font-size: inherit;
    font-weight: var(--font-weight-normal);
    text-align: start;
  }

  /* src/SideNav/SideNavHeading.tsx :: interactiveCollapsed */
  .astryx-side-nav__interactive-collapsed {
    background-color: transparent;
  }

  /* src/SideNav/SideNavHeading.tsx :: icon */
  .astryx-side-nav__icon {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  /* src/SideNav/SideNavHeading.tsx :: textContainer */
  .astryx-side-nav__text-container {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
  }

  /* src/SideNav/SideNavHeading.tsx :: superheading */
  .astryx-side-nav__superheading {
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    color: var(--color-text-secondary);
    text-decoration: none;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* src/SideNav/SideNavHeading.tsx :: heading */
  .astryx-side-nav__heading {
    font-size: var(--text-large-size);
    font-weight: var(--font-weight-semibold);
    line-height: var(--text-large-leading);
    color: var(--color-text-primary);
    text-decoration: none;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* src/SideNav/SideNavHeading.tsx :: headingCompact */
  .astryx-side-nav__heading-compact {
    font-weight: var(--font-weight-semibold);
  }

  /* src/SideNav/SideNavHeading.tsx :: subheading */
  .astryx-side-nav__subheading {
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    color: var(--color-text-secondary);
    text-decoration: none;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* src/SideNav/SideNavHeading.tsx :: headingRow */
  .astryx-side-nav__heading-row {
    display: flex;
    align-items: center;
    gap: var(--spacing-1);
  }

  /* src/SideNav/SideNavHeading.tsx :: headingLink */
  .astryx-side-nav__heading-link {
    text-decoration: none;
    color: inherit;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* src/SideNav/SideNavHeading.tsx :: SideNavHeading.styles.chevron */
  .astryx-side-nav__side-nav-heading-styles-chevron {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    min-width: var(--spacing-7);
    min-height: var(--spacing-7);
    color: var(--color-icon-secondary);
    font-size: inherit;
  }

  /* src/SideNav/SideNavHeading.tsx :: linkBesideEndContent */
  .astryx-side-nav__link-beside-end-content {
    display: flex;
    align-items: center;
    align-self: stretch;
    gap: var(--spacing-2);
    flex-grow: 1;
    min-width: 0;
    text-decoration: none;
    color: inherit;
  }

  /* src/SideNav/SideNavHeading.tsx :: headerEndContent */
  .astryx-side-nav__header-end-content {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    margin-inline-start: auto;
  }

  /* src/SideNav/SideNavHeading.tsx :: popoverContent */
  .astryx-side-nav__popover-content {
    padding: var(--spacing-1);
    overflow: hidden;
  }

  /* src/SideNav/SideNavHeading.tsx :: popoverHeading */
  .astryx-side-nav__popover-heading {
    display: flex;
    align-items: center;
    gap: var(--spacing-2);
    width: 100%;
    border-width: 0;
    border-style: none;
    background-color: transparent;
    font-family: inherit;
    font-size: inherit;
    color: inherit;
    text-align: start;
    min-height: var(--spacing-8);
    padding-inline-start: var(--spacing-2);
    padding-inline-end: var(--spacing-2);
    padding-block: 0;
    margin-top: var(--spacing-1);
    margin-bottom: var(--spacing-2);
    margin-inline: var(--spacing-1);
    cursor: pointer;
  }

  /* src/SideNav/SideNavHeading.tsx :: popoverChevron */
  .astryx-side-nav__popover-chevron {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    min-width: var(--spacing-7);
    min-height: var(--spacing-7);
    color: var(--color-icon-secondary);
    font-size: inherit;
    transform: rotate(180deg);
  }

  /* src/SideNav/SideNavHeading.tsx :: chevronGlyph */
  .astryx-side-nav__chevron-glyph {
    font-size: inherit;
  }

  /* src/SideNav/SideNavHeading.tsx :: popover */
  .astryx-side-nav__popover {
    min-width: anchor-size(width);
    margin-top: var(--spacing-1);
  }

  /* src/SideNav/SideNavHeading.tsx :: popoverOverlap */
  .astryx-side-nav__popover-overlap {
    min-width: calc(anchor-size(width) + 16px);
    margin-top: calc(-1 * anchor-size(height) - 8px);
    margin-inline-start: -8px;
  }

  /* src/SideNav/SideNavItem.tsx :: SideNavItem.styles.root */
  .astryx-side-nav__side-nav-item-styles-root {
    display: flex;
    flex-direction: column;
    width: 100%;
  }

  /* src/SideNav/SideNavItem.tsx :: itemCollapsed */
  .astryx-side-nav__item-collapsed {
    justify-content: center;
    width: var(--size-element-md);
    height: var(--size-element-md);
    padding-inline: 0;
  }

  /* src/SideNav/SideNavItem.tsx :: itemCollapsedSm */
  .astryx-side-nav__item-collapsed-sm {
    width: var(--size-element-sm);
    height: var(--size-element-sm);
  }

  /* src/SideNav/SideNavItem.tsx :: itemCollapsedLg */
  .astryx-side-nav__item-collapsed-lg {
    width: var(--size-element-lg);
    height: var(--size-element-lg);
  }

  /* src/SideNav/SideNavItem.tsx :: label */
  .astryx-side-nav__label {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* src/SideNav/SideNavItem.tsx :: SideNavItem.styles.endContent */
  .astryx-side-nav__side-nav-item-styles-end-content {
    flex-shrink: 0;
    display: flex;
    align-items: center;
  }

  /* src/SideNav/SideNavItem.tsx :: actions */
  .astryx-side-nav__actions {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    gap: var(--spacing-1);
    pointer-events: auto;
  }

  /* src/SideNav/SideNavItem.tsx :: childrenCollapsible */
  .astryx-side-nav__children-collapsible {
    display: grid;
    grid-template-rows: 1fr;
    overflow: visible;
    transition-property: grid-template-rows, overflow;
    transition-behavior: allow-discrete;
    transition-duration: var(--duration-medium), 0s;
    transition-delay: 0s, var(--duration-medium);
    transition-timing-function: var(--ease-standard);
  }

  /* src/SideNav/SideNavItem.tsx :: childrenCollapsed */
  .astryx-side-nav__children-collapsed {
    grid-template-rows: 0fr;
    overflow: hidden;
    transition-delay: 0s, 0s;
  }

  /* src/SideNav/SideNavItem.tsx :: childrenInner */
  .astryx-side-nav__children-inner {
    min-height: 0;
  }

  /* src/SideNav/SideNavItem.tsx :: expandChevron。官方 xstyle 组合在 Icon
   * 尺寸原子之后生效；重复类只补足 Vue 属性选择器的 specificity，匹配集不变。 */
  .astryx-side-nav__expand-chevron.astryx-side-nav__expand-chevron.astryx-side-nav__expand-chevron {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: var(--spacing-6);
    height: var(--spacing-6);
    font-size: inherit;
    transition-property: transform;
    transition-duration: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
    flex-shrink: 0;
  }

  /* src/SideNav/SideNavItem.tsx :: expandChevronInRow */
  .astryx-side-nav__expand-chevron-in-row {
    height: auto;
  }

  /* src/SideNav/SideNavItem.tsx :: expandChevronExpanded */
  .astryx-side-nav__expand-chevron-expanded {
    transform: rotate(180deg);
  }

  /* src/SideNav/SideNavItem.tsx :: expandToggle */
  .astryx-side-nav__expand-toggle {
    width: var(--size-element-sm);
    height: var(--size-element-sm);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    padding: 0;
    margin: 0;
    border-width: 0;
    border-style: none;
    background-color: transparent;
    color: inherit;
    cursor: pointer;
    border-radius: var(--radius-element);
  }

  /* src/SideNav/SideNavItem.tsx :: splitAction */
  .astryx-side-nav__split-action {
    display: flex;
    align-items: center;
    align-self: stretch;
    gap: var(--spacing-2);
    flex: 1;
    min-width: 0;
    color: inherit;
    text-decoration: none;
    padding: 0;
    margin: 0;
    border-width: 0;
    border-style: none;
    background-color: transparent;
    font-family: inherit;
    font-size: inherit;
    font-weight: inherit;
    line-height: inherit;
    text-align: start;
    cursor: pointer;
  }

  /* src/SideNav/SideNavItem.tsx :: popoverSurface */
  .astryx-side-nav__popover-surface {
    border-radius: var(--radius-container);
    padding-block: var(--spacing-1);
    padding-inline: var(--spacing-1);
    min-width: 180px;
  }

  /* src/SideNav/SideNavItem.tsx :: popoverGap */
  .astryx-side-nav__popover-gap {
    margin-inline-start: var(--spacing-1);
    margin-inline-end: var(--spacing-1);
  }

  /* src/SideNav/SideNavItem.tsx :: popoverHeader */
  .astryx-side-nav__popover-header {
    padding-inline: var(--spacing-2);
    padding-block: var(--spacing-1);
    font-size: var(--text-supporting-size);
    font-weight: var(--font-weight-semibold);
    color: var(--color-text-secondary);
    line-height: var(--text-supporting-leading);
  }

  /* src/SideNav/SideNavItem.tsx :: indentStyles（sm / md / primary）——三个动态
     样式函数编译为同一条原子规则 `padding-inline-start: var(--x-paddingInlineStart)`；
     各元素内联自己的 `--x-paddingInlineStart` 计算式（depth>0 时才组合该类）。
     官方原子类带 `:not(#\#)` 提权，压过行的 padding-inline 基础类；这里同样提权，
     否则 sideNavItemStyles.css 中后声明的 `__item` / `__item-md` 会把缩进覆盖成 8px。 */
  .astryx-side-nav__indent:not(#\#) {
    padding-inline-start: var(--x-paddingInlineStart);
  }

  /* src/SideNav/SideNavSection.tsx :: SideNavSection.styles.root */
  .astryx-side-nav__side-nav-section-styles-root {
    display: flex;
    flex-direction: column;
    padding-block: var(--spacing-1);
  }

  /* src/SideNav/SideNavSection.tsx :: header */
  .astryx-side-nav__header {
    display: flex;
    align-items: center;
    gap: var(--spacing-2);
    padding-inline: var(--spacing-2);
    padding-block: var(--spacing-1);
    cursor: default;
    user-select: none;
  }

  /* src/SideNav/SideNavSection.tsx :: titleContainer */
  .astryx-side-nav__title-container {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
  }

  /* src/SideNav/SideNavSection.tsx :: title */
  .astryx-side-nav__title {
    font-size: var(--text-supporting-size);
    font-weight: var(--font-weight-semibold);
    line-height: var(--text-supporting-leading);
    color: var(--color-text-secondary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* src/SideNav/SideNavSection.tsx :: subtitle */
  .astryx-side-nav__subtitle {
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    color: var(--color-text-secondary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* src/SideNav/SideNavSection.tsx :: SideNavSection.styles.endContent */
  .astryx-side-nav__side-nav-section-styles-end-content {
    flex-shrink: 0;
    display: flex;
    align-items: center;
  }

  /* src/SideNav/SideNavSection.tsx :: items */
  .astryx-side-nav__items {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-0-5);
  }

  .astryx-side-nav__menu-trigger:is(:disabled, [aria-disabled='true']),
  .astryx-side-nav__popover-heading:is(:disabled, [aria-disabled='true']),
  .astryx-side-nav__split-action:is(:disabled, [aria-disabled='true']),
  .astryx-side-nav__expand-toggle:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }

  .astryx-side-nav__popover-heading {
    padding-inline-start: var(--spacing-2);
  }
  .astryx-side-nav__popover-heading--collapsed {
    padding-inline-start: 0;
  }
  .astryx-side-nav__side-nav-heading-styles-root {
    padding-inline-start: var(--spacing-2);
  }
  .astryx-side-nav__side-nav-heading-styles-root--collapsed {
    padding-inline-start: 0;
  }

  .astryx-side-nav__children-collapsible {
    transition-duration: var(--duration-medium), 0s;
    transition-delay: 0s, var(--duration-medium);
  }
  @media (prefers-reduced-motion: reduce) {
    .astryx-side-nav__children-collapsible {
      transition-duration: 0s, 0s;
      transition-delay: 0s, 0s;
    }
  }
  .astryx-side-nav__expand-chevron {
    transition-duration: var(--duration-fast);
  }
  @media (prefers-reduced-motion: reduce) {
    .astryx-side-nav__expand-chevron {
      transition-duration: 0s;
    }
  }
  .astryx-side-nav__side-nav-collapse-button-styles-chevron {
    transition-duration: var(--duration-fast);
  }
  @media (prefers-reduced-motion: reduce) {
    .astryx-side-nav__side-nav-collapse-button-styles-chevron {
      transition-duration: 0s;
    }
  }
  .astryx-side-nav__resizable-handle {
    outline-offset: 0;
  }
  .astryx-side-nav__resizable-handle:focus-visible {
    outline-offset: calc(0px - var(--focus-outline-width));
  }

}
</style>
