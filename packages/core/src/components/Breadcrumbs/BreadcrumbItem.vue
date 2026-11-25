<template>
  <li :ref="setLiEl" v-bind="rootProps()">
    <!-- 官方每个 item 自带前导分隔符，第一个 item 由 CSS `:first-child` 隐藏。 -->
    <span aria-hidden="true" class="astryx-breadcrumb-item__separator">
      <SlotRenderer v-if="hasSeparatorSlot()" :render="renderSeparator" />
      <template v-else-if="separator === '/'">
        <span class="astryx-breadcrumb-item__separator-glyph">/</span>
      </template>
      <template v-else-if="typeof separator === 'string' || typeof separator === 'number'">{{ separator }}</template>
      <RenderNode v-else :node="separator" />
    </span>

    <!-- 菜单触发器（官方 hasMenu 优先于 isCurrent / href / onClick） -->
    <button
      v-if="hasMenu()"
      :id="triggerId"
      :ref="setTriggerEl"
      v-bind="triggerTheme"
      type="button"
      aria-haspopup="menu"
      :aria-expanded="isOpen ? 'true' : 'false'"
      :aria-controls="menuId"
      :aria-current="isCurrent ? 'page' : undefined"
      :class="[
        triggerTheme.class,
        'astryx-breadcrumb-item__link',
        'astryx-breadcrumb-item__button-reset',
      ]"
      @click="handleTriggerClick"
      @keydown="handleTriggerKeydown">
      <BreadcrumbItemContent
        :start-icon="startIcon"
        :has-start-icon-slot="hasStartIconSlot()">
        <template v-if="hasStartIconSlot()" #start-icon><slot name="start-icon" /></template>
        <slot />
      </BreadcrumbItemContent>
      <Icon
        icon="chevronDown"
        size="xsm"
        color="inherit"
        class="astryx-breadcrumb-item__chevron" />
    </button>

    <!-- 当前项 -->
    <span
      v-else-if="isCurrent"
      :ref="setContentEl"
      class="astryx-breadcrumb-item__content astryx-breadcrumb-item__content--strong"
      aria-current="page">
      <BreadcrumbItemContent
        :start-icon="startIcon"
        :has-start-icon-slot="hasStartIconSlot()">
        <template v-if="hasStartIconSlot()" #start-icon><slot name="start-icon" /></template>
        <slot />
      </BreadcrumbItemContent>
    </span>

    <!-- 有 href：链接 -->
    <component
      :is="linkComponent"
      v-else-if="href != null"
      :ref="setContentEl"
      :href="href"
      :class="['astryx-breadcrumb-item__link']"
      @click="handleActivate">
      <BreadcrumbItemContent
        :start-icon="startIcon"
        :has-start-icon-slot="hasStartIconSlot()">
        <template v-if="hasStartIconSlot()" #start-icon><slot name="start-icon" /></template>
        <slot />
      </BreadcrumbItemContent>
    </component>

    <!-- 只有 onClick：按钮（官方重置成链接外观） -->
    <button
      v-else-if="onClick != null"
      :ref="setContentEl"
      type="button"
      :class="[
        'astryx-breadcrumb-item__link',
        'astryx-breadcrumb-item__button-reset',
      ]"
      @click="handleActivate">
      <BreadcrumbItemContent
        :start-icon="startIcon"
        :has-start-icon-slot="hasStartIconSlot()">
        <template v-if="hasStartIconSlot()" #start-icon><slot name="start-icon" /></template>
        <slot />
      </BreadcrumbItemContent>
    </button>

    <!-- 纯文本（无 href / onClick 时官方同样用强调样式，只是不带当前项标记） -->
    <span
      v-else
      :ref="setContentEl"
      class="astryx-breadcrumb-item__content astryx-breadcrumb-item__content--strong">
      <BreadcrumbItemContent
        :start-icon="startIcon"
        :has-start-icon-slot="hasStartIconSlot()">
        <template v-if="hasStartIconSlot()" #start-icon><slot name="start-icon" /></template>
        <slot />
      </BreadcrumbItemContent>
    </span>

    <!-- 菜单弹层：关闭时官方只保留 Layer 的惰性 `<template>` 哨兵 -->
    <Layer
      v-if="hasMenu()"
      :open="isOpen"
      :anchor="triggerEl"
      placement="below"
      alignment="start"
      offset="var(--spacing-1)"
      :light-dismiss="true"
      :dismiss-on-escape="true"
      :dismiss-on-outside-press="true"
      :return-focus="true"
      :get-focus-trigger="() => triggerEl"
      class-name="astryx-breadcrumb-item__menu-popover"
      @presented="focusWhenPresented"
      @update:open="handleOpenChange">
      <MenuSurfaceProvider :context="menuContext" :root-open="isMenuOpen" :descendant-tab="closeMenu">
        <div
          :id="menuId"
          :ref="setMenuEl"
          role="menu"
          :aria-labelledby="triggerId"
          v-bind="{...menuTheme, ...menuPress.menuProps, onPointerDown: handleMenuPointerDown}"
          :class="[menuTheme.class, 'astryx-breadcrumb-item__menu', hasOverflow && 'astryx-breadcrumb-item__menu--scrollable']"
          @keydown="handleMenuKeydown">
          <BreadcrumbMenuContent v-if="menuItems" :items="menuItems" />
          <RenderNode v-else-if="menu != null" :node="menu" />
          <slot v-else name="menu" />
        </div>
      </MenuSurfaceProvider>
    </Layer>
  </li>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Breadcrumbs/BreadcrumbItem.tsx（768 行）

/**
 * @file BreadcrumbItem.vue
 * @input as / href / onClick / isCurrent / startIcon / menu / menuSize /
 *   xstyle / className / style + `#start-icon` / `#menu` 插槽
 * @output 单个面包屑项：`<li>` + 前导分隔符 + 内容（链接 / 按钮 / 当前项 span / 纯文本 span）；
 *   有 `menu` 时渲染链接样式触发器 + 尾部 chevron + 复用 DropdownMenu 行 API 的菜单弹层
 * @position Breadcrumbs 的子项；被 index.ts 导出。
 *
 * 官方实现要点（逐条对齐）：
 * - 每个 item 自带前导分隔符（`<span aria-hidden="true">`），首个 item 用
 *   `--separator-display:none` 隐藏；默认 `/` 包一层 RTL 镜像 span。
 * - `isCurrent` → `<span aria-current="page">`；`isCurrent` 省略时用「DOM 末尾检测」
 *   给最后一项的内容元素补 `aria-current="page"`（官方 useEffect，无 deps）。
 * - `isCurrent == null` 才是自动候选；显式 `false` 退出自动检测。
 * - 分支顺序：menu > isCurrent > href > onClick > 纯文本。
 * - 有菜单时：`button[aria-haspopup=menu][aria-expanded][aria-controls]` +
 *   `Icon chevronDown`，弹层是 `role="menu"` 容器（DropdownMenuContext + 键盘导航）。
 *
 * 与官方的差异（见 docs/parity/BreadcrumbItem.md）：
 * - `menu` 的 ReactNode 分支接受 Vue 节点值或 `#menu` 插槽；数据数组复用 DropdownMenu 行。
 * - i18n 未移植（本组件无文案，不受影响）。
 */

import {
  computed,
  nextTick,
  normalizeStyle,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  ref,
  useAttrs,
  useId,
  useSlots,
  isVNode,
  type ComponentPublicInstance,
  type StyleValue,
} from 'vue';
import {cx, themeProps} from '../../utils';
import {useDevWarning, useMenuPress} from '../../composables';
import {useLinkComponent} from '../Link';
import {Icon} from '../Icon';
import {Layer, resolveAnchor} from '../Layer';
import {isElement, isHTMLElement} from '../../composables/nodeType';
import {
  MENU_ITEM_SELECTOR,
  useMenuKeyboard,
  useMenuOverflow,
  type DropdownMenuOption,
} from '../DropdownMenu';
import MenuSurfaceProvider from '../DropdownMenu/MenuSurfaceProvider';
import {useCloseMobileDrawerOnActivate, useIsInAppShellMobileDrawer} from '../AppShell/useCloseMobileDrawerOnActivate';
import {useBreadcrumbContext} from './breadcrumbContext';
import {
  BreadcrumbItemContent,
  BreadcrumbMenuContent,
  RenderNode,
  SlotRenderer,
} from './internal';
import type {BreadcrumbItemProps} from './BreadcrumbItem.types';

defineOptions({name: 'AstryxBreadcrumbItem', inheritAttrs: false});

const props = withDefaults(defineProps<BreadcrumbItemProps>(), {
  // Boolean prop 缺省会被 Vue 转成 false；显式默认 undefined 保住官方的
  // 「undefined = 自动检测 / false = 退出自动检测」三分语义。
  isCurrent: undefined,
  menu: undefined,
  menuSize: undefined,
});

const slots = useSlots();
const attrs = useAttrs();
const ctx = useBreadcrumbContext();

const variant = computed(() => ctx.value.variant);
const separator = computed(() => ctx.value.separator);
const hasSeparatorSlot = () => ctx.value.separatorSlot != null;
const renderSeparator = () => ctx.value.separatorSlot?.() ?? [];

const isSupporting = computed(() => variant.value === 'supporting');
const isCurrent = computed(() => props.isCurrent === true);
const isAutoCandidate = computed(() => props.isCurrent == null);
const hasMenu = () => props.menu != null || slots.menu != null;
function isMenuData(menu: BreadcrumbItemProps['menu']): menu is DropdownMenuOption[] {
  return Array.isArray(menu) && menu.every(item => item == null ||
    typeof item === 'object' && !Array.isArray(item) && !isVNode(item));
}
const menuItems = computed(() => isMenuData(props.menu) ? props.menu : null);
const resolvedMenuSize = computed(() => props.menuSize ?? (isSupporting.value ? 'sm' : 'md'));
const hasStartIconSlot = () => slots['start-icon'] != null;

// ---------------------------------------------------------------------------
// 主题 / 类名 / 内联样式（官方 themeProps + mergeProps 顺序）
// ---------------------------------------------------------------------------
const itemTheme = computed(() => themeProps('breadcrumb-item', {variant: variant.value}));
const triggerTheme = computed(() =>
  themeProps('breadcrumb-item-menu-trigger', {variant: variant.value}),
);
const menuTheme = computed(() => themeProps('breadcrumb-menu'));

function rootProps(): Record<string, unknown> {
  const {class: callerClass, style: callerStyle, ...rest} = attrs;
  const style = normalizeStyle([props.xstyle, props.style, callerStyle as StyleValue]);
  return {
    ...itemTheme.value,
    ...rest,
    class: cx(itemTheme.value.class, props.className, callerClass as string | undefined),
    ...(style != null && Object.keys(style).length > 0 ? {style} : {}),
  };
}

const linkComponent = useLinkComponent(computed(() => props.as));

// ---------------------------------------------------------------------------
// 根 / 内容 / 菜单元素 refs
// ---------------------------------------------------------------------------
const liEl = ref<HTMLLIElement | null>(null);
const contentEl = ref<HTMLElement | null>(null);
const triggerEl = ref<HTMLButtonElement | null>(null);
const menuEl = ref<HTMLElement | null>(null);

function setLiEl(el: Element | ComponentPublicInstance | null): void {
  liEl.value = isHTMLElement(el) ? (el as HTMLLIElement) : null;
}

function setContentEl(el: Element | ComponentPublicInstance | null): void {
  contentEl.value = resolveAnchor(el);
}

function setTriggerEl(el: Element | ComponentPublicInstance | null): void {
  const element = isHTMLElement(el) ? (el as HTMLButtonElement) : null;
  triggerEl.value = element;
  contentEl.value = element;
}

function setMenuEl(el: Element | ComponentPublicInstance | null): void {
  menuEl.value = isHTMLElement(el) ? el : null;
}

defineExpose({el: liEl});

// ---------------------------------------------------------------------------
// 自动当前项检测（官方 useEffect 无 deps：每次提交后检查 DOM）
// ---------------------------------------------------------------------------
let autoCurrentTarget: HTMLElement | null = null;
let observer: MutationObserver | null = null;

function syncAutoCurrent(): void {
  if (!isAutoCandidate.value) {
    if (autoCurrentTarget != null) {
      if (!isCurrent.value || autoCurrentTarget !== contentEl.value) {
        autoCurrentTarget.removeAttribute('aria-current');
      }
      autoCurrentTarget = null;
    }
    return;
  }

  const li = liEl.value;
  if (li == null) return;
  const ol = li.parentElement;
  if (ol == null) return;

  const items = Array.from(ol.children) as HTMLElement[];
  const isLast = items.length > 0 && items[items.length - 1] === li;
  // 排除自己此前写入的自动标记，避免「清理前读到自己的旧值」（官方 effect 的
  // cleanup 先于 effect body 执行，效果相同）。
  const hasExplicit = Array.from(ol.querySelectorAll('[aria-current="page"]')).some(
    element => element !== autoCurrentTarget,
  );

  if (isLast && !hasExplicit) {
    const target = contentEl.value ?? li;
    if (autoCurrentTarget != null && autoCurrentTarget !== target) {
      autoCurrentTarget.removeAttribute('aria-current');
    }
    if (target.getAttribute('aria-current') !== 'page') {
      target.setAttribute('aria-current', 'page');
    }
    autoCurrentTarget = target;
    return;
  }

  if (autoCurrentTarget != null) {
    autoCurrentTarget.removeAttribute('aria-current');
    autoCurrentTarget = null;
  }
}

onMounted(() => {
  syncAutoCurrent();
  // 官方没有 observer；效果上 React 每次父级重渲染都会重跑 effect，而 Vue 的
  // 子组件在「仅兄弟节点变化」时不一定更新，因此观察列表补齐自动检测语义。
  const ol = liEl.value?.parentElement;
  const Observer = ol?.ownerDocument.defaultView?.MutationObserver;
  if (ol && Observer) {
    observer = new Observer(() => syncAutoCurrent());
    observer.observe(ol, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['aria-current'],
    });
  }
});

onUpdated(syncAutoCurrent);

onBeforeUnmount(() => {
  observer?.disconnect();
  observer = null;
  if (autoCurrentTarget != null) {
    autoCurrentTarget.removeAttribute('aria-current');
    autoCurrentTarget = null;
  }
});

// ---------------------------------------------------------------------------
// 激活（点击 / 按键）
// ---------------------------------------------------------------------------
const closeDrawerAfterActivation = useCloseMobileDrawerOnActivate(useIsInAppShellMobileDrawer());

function handleActivate(event: MouseEvent): void {
  props.onClick?.(event);
  closeDrawerAfterActivation(event);
}

// 官方开发期警告：menu 与 href / onClick 互斥。
useDevWarning(
  'BreadcrumbItem',
  '`menu` and `href` are mutually exclusive; `menu` takes precedence and `href` is ignored.',
  () => hasMenu() && props.href != null,
);
useDevWarning(
  'BreadcrumbItem',
  '`menu` and `onClick` are mutually exclusive; `menu` takes precedence and `onClick` is ignored.',
  () => hasMenu() && props.href == null && props.onClick != null,
);

// ---------------------------------------------------------------------------
// 菜单触发器（官方 BreadcrumbMenuTrigger）
// ---------------------------------------------------------------------------
const isOpen = ref(false);
const menuId = useId();
const triggerId = useId();

function closeMenu(): void {
  isOpen.value = false;
  menuPress.cancel();
}

const {
  onKeyDown: menuKeyboardOnKeyDown,
  focusFirst,
  ownsEvent,
} = useMenuKeyboard({
  container: menuEl,
  wrap: false,
  onEscape: closeMenu,
  onTab: closeMenu,
});

// 官方在 popover 内 provide DropdownMenuContext（closeMenu + menuSize），菜单行复用。
const isMenuOpen = () => isOpen.value;
const menuContext = {
  closeMenu,
  get menuSize() {
    return resolvedMenuSize.value;
  },
};

const menuPress = useMenuPress({
  menuRef: menuEl,
  itemSelector: MENU_ITEM_SELECTOR,
  onDismiss: closeMenu,
});
const hasOverflow = useMenuOverflow(menuEl, () => props.menu ?? slots.menu, () => isOpen.value);

function handleMenuPointerDown(event: PointerEvent): void {
  if (isElement(event.target) && event.target.closest(MENU_ITEM_SELECTOR)) {
    menuPress.menuProps.onPointerDown(event);
  }
}

function focusWhenPresented(): void {
  const view = triggerEl.value?.ownerDocument.defaultView;
  if (view) view.requestAnimationFrame(() => { if (isOpen.value) focusFirst(); });
  else void nextTick(() => { if (isOpen.value) focusFirst(); });
}

function openAndFocus(): void {
  isOpen.value = true;
}

function handleTriggerClick(): void {
  if (isOpen.value) {
    closeMenu();
  } else {
    void openAndFocus();
  }
}

function handleTriggerKeydown(event: KeyboardEvent): void {
  if (isOpen.value) return;
  if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    void openAndFocus();
  }
}

function handleOpenChange(open: boolean): void {
  if (open) isOpen.value = true;
  else closeMenu();
}

function handleMenuKeydown(event: KeyboardEvent): void {
  // 子菜单 flyout 的按键会冒泡到这里；本层只处理自己的（官方同）。
  if (!ownsEvent(event)) {
    if (event.key === 'Tab') closeMenu();
    return;
  }
  menuKeyboardOnKeyDown(event);
}
</script>

<style>
@layer astryx-base {
  /* ==========================================================================
   * 官方 BreadcrumbItem.tsx stylex.create 逐条翻译
   * ========================================================================== */

  /* ---- itemStyles.root ----------------------------------------------------- */
  .astryx-breadcrumb-item {
    display: flex;
    align-items: center;
    gap: var(--spacing-1);
    margin: 0;
    /* 每个 item 自带前导分隔符；第一个 item 不显示。 */
    --separator-display: flex;
    /* 官方 defaultSize */
    font-size: var(--text-body-size);
    line-height: var(--text-body-leading);
  }
  .astryx-breadcrumb-item:first-child {
    --separator-display: none;
  }

  /* ---- 官方 supportingSize（由 data-variant 反射） ------------------------- */
  .astryx-breadcrumb-item[data-variant='supporting'] {
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
  }

  /* ---- itemStyles.contentWrapper ------------------------------------------ */
  .astryx-breadcrumb-item__content {
    display: flex;
    align-items: center;
    gap: var(--spacing-1);
  }

  /* ---- itemStyles.link ----------------------------------------------------- */
  .astryx-breadcrumb-item__link {
    display: flex;
    align-items: center;
    gap: var(--spacing-1);
    padding-block: var(--spacing-1);
    text-decoration: none;
    cursor: pointer;
    /* 官方 focusOutlineStyles.focusVisible 的 default 分支 */
    outline-width: 0;
    outline-style: none;
    outline-offset: 0;
  }
  @media (hover: hover) {
    .astryx-breadcrumb-item__link:hover:where(:not(:disabled, [aria-disabled='true'])) {
      text-decoration: underline;
    }
  }
  .astryx-breadcrumb-item__link:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }
  .astryx-breadcrumb-item__link:focus-visible {
    outline-width: var(--focus-outline-width);
    outline-style: var(--focus-outline-style);
    outline-color: var(--focus-outline-color);
    outline-offset: var(--focus-outline-offset);
  }

  /* ---- itemStyles.buttonReset --------------------------------------------- */
  .astryx-breadcrumb-item__button-reset {
    background-color: transparent;
    border-width: 0;
    border-style: none;
    padding-inline: 0;
    margin: 0;
    font: inherit;
  }

  /* ---- itemStyles.defaultLink / supportingLink（两变体同值） ------------- */
  .astryx-breadcrumb-item__link {
    color: var(--color-text-secondary);
  }

  /* ---- itemStyles.current + defaultCurrent / supportingCurrent ------------ */
  .astryx-breadcrumb-item__content--strong {
    font-weight: var(--font-weight-semibold);
    color: var(--color-text-primary);
  }
  .astryx-breadcrumb-item[data-variant='supporting']
    .astryx-breadcrumb-item__content--strong {
    color: var(--color-text-secondary);
  }

  /* ---- itemStyles.icon ----------------------------------------------------- */
  .astryx-breadcrumb-item__icon {
    display: flex;
    align-items: center;
    flex-shrink: 0;
  }

  /* ---- itemStyles.chevron -------------------------------------------------- */
  .astryx-breadcrumb-item__chevron {
    display: flex;
    align-items: center;
    flex-shrink: 0;
    width: var(--text-supporting-size);
    height: var(--text-supporting-size);
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
  }

  /* ---- itemStyles.separator ----------------------------------------------- */
  .astryx-breadcrumb-item__separator {
    display: var(--separator-display);
    align-items: center;
    color: var(--color-text-secondary);
    padding-block: var(--spacing-1);
    user-select: none;
  }

  /* 官方 rtlStyles.mirror（仅 `[dir=rtl]` 后代）：默认斜杠自动镜像。 */
  [dir='rtl'] .astryx-breadcrumb-item__separator-glyph {
    transform: scaleX(-1);
  }

  /* ---- menuStyles.popover（官方 xstyle 落在层容器上） ---------------------- */
  .astryx-breadcrumb-item__menu-popover {
    min-width: 160px;
  }

  /* ---- menuStyles.menu ----------------------------------------------------- */
  .astryx-breadcrumb-menu {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    gap: var(--spacing-0-5);
    overflow-y: auto;
    touch-action: pinch-zoom;
    --_dropdown-menu-radius: var(--radius-container);
    --_dropdown-menu-radius-top-left: initial;
    --_dropdown-menu-radius-top-right: initial;
    --_dropdown-menu-radius-bottom-right: initial;
    --_dropdown-menu-radius-bottom-left: initial;
    --_dropdown-menu-radius-start-start: initial;
    --_dropdown-menu-radius-start-end: initial;
    --_dropdown-menu-radius-end-start: initial;
    --_dropdown-menu-radius-end-end: initial;
    --_dropdown-menu-padding: var(--spacing-1);
    padding: var(--spacing-1);
    border-radius: var(--_dropdown-menu-radius);
    user-select: none;
    /* 官方 stylex.firstThatWorks：vh 回退值 + dvb 分支（逐字符照抄官方编译产物）。 */
    max-height: min(300px, min(calc(100vh - var(--spacing-4) - var(--spacing-4) - var(--astryx-layer-inset-block-start, 0px) - var(--astryx-layer-inset-block-end, 0px)), var(--_layer-keyboard-max-block-size, 100vh)));
  }
  @supports (height: 100dvb) {
    .astryx-breadcrumb-menu {
      max-height: min(300px, min(calc(100dvb - calc(max(var(--spacing-4), env(safe-area-inset-top, 0px)) + var(--astryx-layer-inset-block-start, 0px)) - calc(max(var(--spacing-4), env(safe-area-inset-bottom, 0px)) + var(--astryx-layer-inset-block-end, 0px))), var(--_layer-keyboard-max-block-size, 100dvb)));
    }
  }
  .astryx-breadcrumb-item__menu--scrollable { touch-action: pan-y pinch-zoom; }
}
</style>
