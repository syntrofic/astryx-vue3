// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Icon/globalIconRegistry.tsx（595 行）

/**
 * @file registry.ts
 * @input 主题图标条目（对象或已注册主题名）、进程级注册表、内置兜底图标
 * @output registerIcons / getIconRegistry / getIcon / getExtendedIcon / resetIcons /
 *   resolveIcon / resolveComponentIcon（内部），以及 IconName / IconEntry / IconRequest 等类型；
 *   Vue 版上下文：provideIconThemeSource / useIconThemeSource（等价官方 Theme 的图标面）
 * @position 全局与主题级图标注册表、组件图标槽解析。与官方一样 SSR 安全（无 DOM 访问）。
 *
 * 解析语义（与官方逐条对齐）：
 * - 条目的唯一来源顺序：主题条目 → 进程级注册 → 内置兜底 → 调用方 fallback。
 * - 静态 null/undefined 条目会「穿透」到下一来源；函数条目的返回值是最终结果
 *   （返回 null/undefined 表示不画图标，不再回退）。
 * - `Icon` 以解析后的 size 与「可接收的 variant」调用函数条目；公开读取（getIcon 等）
 *   固定以 `{size: 'md'}` 读取。
 * - `resolveComponentIcon` 是主题 `componentIcons` 槽函数的唯一调用者。
 *
 * Vue 版差异：
 * - 官方 `useThemeDefinition()` context → Vue `provideIconThemeSource()` / `inject`；
 *   未提供时等价于官方无 Theme（只用全局注册 + 内置兜底）。
 * - 同一 Vue 运行时加载的 Core 副本共享图标注册表。
 * - 最近的主题通过 `defineTheme({icons, iconVariants, componentIcons})` 提供图标。
 */

import {computed, createVNode, inject, provide, toValue, type ComputedRef, type InjectionKey, type MaybeRefOrGetter} from 'vue';
import {defaultIconGlyphs, type IconRenderable} from '../../icons';
import type {DefinedTheme} from '../../theme/defineTheme';
import {getRegisteredTheme} from '../../theme/themeRegistry';
import {sharedWeakMap} from '../../utils/sharedRealm';
import type {IconSize, IconVariant} from './Icon.types';
import {ICON_SIZES} from './Icon.types';

// =============================================================================
// 类型
// =============================================================================

/**
 * Astryx 组件内部使用的语义图标名。
 *
 * 代表图标的「功能用途」而非具体视觉；实际视觉由主题提供。
 * 官方 30 个（`numberInput:stepperDown` 是 namespaced 兜底键，不属于该联合）。
 * `drag` 在本发行中可从完整注册表省略，0.8.0 起将改为必填（DEP-0018）。
 */
// SYNC: 官方 packages/cli/assets/docs/icons.doc.mjs —— 新增名称时同步 USAGE_HINTS
export type IconName =
  | 'close'
  | 'chevronDown'
  | 'chevronLeft'
  | 'chevronRight'
  | 'chevronsLeft'
  | 'chevronsRight'
  | 'check'
  | 'success'
  | 'error'
  | 'warning'
  | 'info'
  | 'calendar'
  | 'clock'
  | 'externalLink'
  | 'menu'
  | 'moreHorizontal'
  | 'search'
  | 'upload'
  | 'arrowUp'
  | 'arrowDown'
  | 'arrowsUpDown'
  | 'funnel'
  | 'eyeSlash'
  | 'viewColumns'
  | 'copy'
  | 'checkDouble'
  | 'wrench'
  | 'stop'
  | 'microphone'
  | 'drag';

/**
 * namespaced 扩展键：`'<namespace>:<name>'`。
 *
 * 属于某个组件或库而非系统的图标走该层级（`'richtext:bold'`、`'numberInput:stepperDown'`），
 * 主题可用 `iconVariants` 之外的图标覆盖机制按键替换；核心 IconName 联合保持只含全系统共享图标的语义名。
 */
export type NamespacedIconName = `${string}:${string}`;

/**
 * 语义图标名：内置 IconName 或任意库/应用注册的字符串键。
 * `(string & {})` 保留内置名的自动补全，同时允许任意字符串（下游库可注册自己的键）。
 */
export type ExtendedIconName = IconName | (string & {});

/** 可渲染的图标值（官方 ReactNode 的 Vue 等价物）。 */
export type IconNodeValue = IconRenderable;

/** 完整的图标注册表：每个语义名映射一个可渲染值。 */
/**
 * 完整图标注册表：每个语义名映射一个可渲染值。
 *
 * `drag` 是本发行中唯一可从完整注册表省略的名字。现在要求它会打断
 * 在它加入之前写好的注册表，所以到 0.8.0 才改为必填。省略的 `drag`
 * 解析为内置兜底图稿，因此解析后的快照始终是完整的。
 */
export type IconRegistry = Record<Exclude<IconName, 'drag'>, IconNodeValue> &
  Partial<Record<'drag', IconNodeValue>>;

/** 可注入图标条目的组件/库键注册表。 */
export type ExtendedIconRegistry = Record<string, IconNodeValue>;

/**
 * `Icon` 向函数图标条目请求的内容：最终 Icon 尺寸（显式 → 组件默认 → 'md'）与可接收的变体名。
 *
 * 在 `defineTheme` / `provideIconThemeSource` 中，`Variant` 是主题列出的 iconVariants；
 * 进程级注册收到 {@link IconVariant}。
 */
export type IconRequest<Variant extends string = IconVariant> = Readonly<{
  size: IconSize;
  variant?: Variant;
}>;

/**
 * 主题或进程级图标条目：可渲染值，或 `IconRequest` 的纯同步函数。
 *
 * 函数只能从 request 计算（禁 hooks / DOM 测量 / 浏览器全局 / 网络 / 可变模块状态 / 副作用）；
 * 一旦选中，返回值即最终结果：返回 null/undefined 表示不画图标，而不是回退到其它来源。
 *
 * Vue 版：条目为组件时请直接传 `icon` prop；注册表条目里的函数按官方语义解释为
 * 「request → 可渲染值」的纯函数（Vue 函数式组件与此重名，故不作为注册表条目支持）。
 */
export type IconEntry<Variant extends string = IconVariant> =
  | IconNodeValue
  | ((request: IconRequest<Variant>) => IconNodeValue);

/** 官方内部存储类型：任意变体名的条目都能接收「无变体」请求。 */
type StoredIconEntry = IconEntry<never>;

/**
 * 主题来源：主题定义对象、已注册主题名，或 null/undefined。
 *
 * 对象只要求结构字段，便于把 `defineTheme()` 产物或独立图标主题对象直接传入。
 */
export interface IconThemeSource {
  /** 主题的静态图标条目（无函数条目时即全部条目）。 */
  readonly icons?: Readonly<Record<string, StoredIconEntry>> | null;
  /** defineTheme 在有函数条目时的完整条目表（内部字段，官方命名原样保留）。 */
  readonly __icons?: Readonly<Record<string, StoredIconEntry>> | null;
  /** 主题列出的图标变体名。 */
  readonly iconVariants?: readonly string[] | null;
  /** 继承条目「定义它的主题」列出的变体名（内部字段）。 */
  readonly __iconEntryVariants?: Readonly<Record<string, readonly string[] | undefined>> | null;
  /** 主题的组件图标槽（静态视图）。 */
  readonly componentIcons?: Readonly<Record<string, StoredComponentIconValue | undefined>> | null;
  /** defineTheme 在有函数槽值时的完整槽表（内部字段）。 */
  readonly __componentIcons?: Readonly<Record<string, StoredComponentIconValue | undefined>> | null;
}

/** 官方 `IconRegistrySource = DefinedTheme | string | null | undefined`。 */
export type IconRegistrySource = DefinedTheme | IconThemeSource | string | null | undefined;

/** 公开单参数读取使用的固定请求。 */
const PUBLIC_READ_REQUEST: IconRequest<never> = {size: 'md'};

// =============================================================================
// 开发期告警
// =============================================================================

const warnedKeys = new Set<string>();

declare const process: {readonly env?: {readonly NODE_ENV?: string}} | undefined;

function isProduction(): boolean {
  try {
    return (
      typeof process !== 'undefined' &&
      process != null &&
      process.env != null &&
      process.env.NODE_ENV === 'production'
    );
  } catch {
    return false;
  }
}

/** 官方 `warnOnce(key, component, message)` 的 Vue 等价物。 */
export function warnOnce(key: string, message: string): void {
  if (isProduction() || warnedKeys.has(key)) return;
  warnedKeys.add(key);
  console.warn(`[Astryx Icon] ${message}`);
}

/** 清空 devWarning 去重表（测试用）。 */
export function resetWarnings(): void {
  warnedKeys.clear();
}

// =============================================================================
// Vue 上下文：主题图标来源
// =============================================================================

/**
 * 主题图标来源的 provide/inject key。
 *
 * 官方 `useThemeDefinition()` 从最近的 `<Theme>` 读取主题定义；Vue 版由 Theme 组件
 * （或应用根组件）通过 `provideIconThemeSource(thunk)` 提供，支持响应式切换。
 */
export const IconThemeSourceKey: InjectionKey<MaybeRefOrGetter<IconRegistrySource>> = Symbol.for(
  'astryx.iconThemeSource',
);

/** 向子树提供主题图标来源（等价官方 `<Theme>` 的 icons 面）。 */
export function provideIconThemeSource(source: MaybeRefOrGetter<IconRegistrySource>): void {
  provide(IconThemeSourceKey, source);
}

/**
 * 读取最近的 {@link provideIconThemeSource} 值；未提供时为 `fallback`（默认 null）。
 * 返回 computed ref，主题切换时自动更新。
 */
export function useIconThemeSource(
  fallback: IconRegistrySource = null,
): ComputedRef<IconRegistrySource> {
  const injected = inject(IconThemeSourceKey, undefined);
  return computed(() => (injected === undefined ? fallback : toValue(injected)));
}

// =============================================================================
// 全局注册表
// =============================================================================

// Vue nodes belong to the runtime that creates them.
type IconRegistryState = {entries: Record<string, StoredIconEntry>};
const registries = sharedWeakMap<typeof createVNode, IconRegistryState>(
  'vue/icon/global-icon-registry/state',
  1,
);
const registry: IconRegistryState = registries.get(createVNode) ?? {entries: {}};
registries.set(createVNode, registry);

/** 官方 `isNamespacedKey`：运行时的 `<namespace>:` 前缀判定。 */
function isNamespacedKey(name: string): boolean {
  return name.includes(':');
}

function getTheme(source: IconRegistrySource): IconThemeSource | null {
  return typeof source === 'string'
    ? (getRegisteredTheme(source) as IconThemeSource | null)
    : (source ?? null);
}

/**
 * 主题的图标条目（含函数）。defineTheme 在存在函数条目时把完整表放 `__icons`；
 * 否则 `icons` 已是全部条目 —— 与官方一致。
 */
function getThemeIconEntries(
  theme: IconThemeSource | null,
): Readonly<Record<string, StoredIconEntry>> | null {
  if (theme == null) return null;
  return theme.__icons ?? theme.icons ?? null;
}

/** 选中的条目，以及「请求的变体必须同时属于哪些列表」。 */
interface IconSelection {
  entry: StoredIconEntry;
  variantLists: ReadonlyArray<readonly string[] | undefined>;
}

/**
 * 选出一个来源响应 `name`：主题条目 → 进程级注册 → 内置兜底 → fallback。
 * 静态 nullish 条目穿透；函数条目原样返回（其返回值是最终结果）。
 */
function selectIconEntry(
  name: string,
  source: IconRegistrySource,
  fallback?: IconNodeValue,
): IconSelection {
  const theme = getTheme(source);
  const activeVariants = theme?.iconVariants ?? undefined;
  const themeEntry = getThemeIconEntries(theme)?.[name];
  if (theme != null && themeEntry != null) {
    const definingVariants =
      theme.__iconEntryVariants != null && Object.hasOwn(theme.__iconEntryVariants, name)
        ? theme.__iconEntryVariants[name]
        : activeVariants;
    return {entry: themeEntry, variantLists: [activeVariants, definingVariants]};
  }
  const globalEntry = registry.entries[name];
  if (globalEntry != null) {
    return {entry: globalEntry, variantLists: [activeVariants]};
  }
  return {
    entry: (defaultIconGlyphs[name] ?? fallback) as StoredIconEntry,
    variantLists: [],
  };
}

/**
 * 读取选中条目：函数按 request 调用，静态值原样返回。
 * 仅当选择的每个变体列表都包含请求的变体时，函数才收到 variant；否则收到 undefined。
 */
function readIconEntry(
  {entry, variantLists}: IconSelection,
  {size, variant}: IconRequest<string>,
): IconNodeValue {
  if (typeof entry !== 'function') return entry;
  const receivable =
    variant !== undefined &&
    variantLists.length > 0 &&
    variantLists.every((list) => list?.includes(variant) === true);
  return entry((receivable ? {size, variant} : {size}) as IconRequest<never>);
}

/**
 * 为 Icon 请求解析一个键：`Icon` 传入它解析出的 size 与请求的 variant；
 * 公开读取请用 {@link getIcon}。
 * @internal
 */
export function resolveIcon(
  name: ExtendedIconName,
  source: IconRegistrySource,
  request: IconRequest<string>,
): IconNodeValue {
  return readIconEntry(selectIconEntry(name, source), request);
}

/**
 * 模块级注册图标（服务端与客户端均可用）。在应用初始化时调用一次。
 *
 * 这里注册的图标对所有组件可见 —— 包括无法访问 Vue context 的服务端渲染组件。
 *
 * @example
 * ```
 * import {registerIcons} from '@syntrofic/core/Icon';
 * import {neutralIconRegistry} from '@syntrofic/core/Icon';
 * registerIcons(neutralIconRegistry);
 * ```
 *
 * 库也可以注册自己的扩展键（任意字符串），主题可用同样方式覆盖：
 * `registerIcons({'richtext:bold': glyph})`。
 *
 * 条目也可以是 `{size, variant}` 的纯同步函数（{@link IconEntry}）；`Icon` 会传入它渲染的尺寸。
 */
export function registerIcons(icons: Partial<Record<ExtendedIconName, IconEntry>>): void {
  warnOnce(
    'icon-registry:global-register-icons',
    '`registerIcons()` applies icon overrides globally. Prefer `defineTheme({ icons })` for theme-scoped icon overrides.',
  );
  registry.entries = {...registry.entries, ...icons};
}

/**
 * 获取完整图标注册表快照（注册的图标覆盖内置兜底）。
 *
 * 与官方一致：只暴露内置 IconName 键（+ 主题/注册表中非 namespaced 的键），
 * namespaced 键（无论库注册还是组件自带默认）不经该快照暴露，而由 getIcon/getExtendedIcon 解析。
 * 每个值都是可渲染值：函数条目以 `{size: 'md'}` 读取，与 {@link getIcon} 一致。
 */
export function getIconRegistry(source?: IconRegistrySource): Readonly<Record<IconName, IconNodeValue>> {
  const result: Record<string, IconNodeValue> = {};
  const names = new Set(Object.keys(defaultIconGlyphs));
  for (const name of Object.keys(getThemeIconEntries(getTheme(source ?? null)) ?? {})) {
    names.add(name);
  }
  for (const name of names) {
    if (isNamespacedKey(name)) continue;
    result[name] = readIconEntry(selectIconEntry(name, source), PUBLIC_READ_REQUEST);
  }
  return result as Readonly<Record<IconName, IconNodeValue>>;
}

/**
 * 按名取图标，回退内置兜底。接受扩展键（任意字符串），不存在的键返回 undefined。
 * 函数条目以 `{size: 'md'}` 读取；渲染其它尺寸请用 `<Icon icon={name} />`。
 */
export function getIcon(name: ExtendedIconName, source?: IconRegistrySource): IconNodeValue {
  return readIconEntry(selectIconEntry(name, source), PUBLIC_READ_REQUEST);
}

/**
 * 按任意字符串键解析扩展图标，未注册时回退到调用方给的默认值。
 *
 * 这是库让自己的图标可被主题覆盖的接缝：内置 SVG 作为 fallback，主题用
 * `provideIconThemeSource({icons})` / `registerIcons` 注册同名键即可覆盖。
 * 函数条目以 `{size: 'md'}` 读取，其返回值是最终结果（nullish 不回退）。
 */
export function getExtendedIcon(
  name: ExtendedIconName,
  fallback?: IconNodeValue,
  source?: IconRegistrySource,
): IconNodeValue {
  return readIconEntry(selectIconEntry(name, source, fallback), PUBLIC_READ_REQUEST);
}

/**
 * 清空全局注册表。仅测试用。
 * @internal
 */
export function resetIcons(): void {
  registry.entries = {};
}

// =============================================================================
// 组件图标槽（ComponentIconRequest / 主题 componentIcons）
// =============================================================================

/** 主题的槽值（含函数）。函数按所属槽的 state 类型书写；解析只传该槽 state。 */
export type StoredComponentIconValue =
  | IconName
  | null
  | ComponentIconRequest<string>
  | ((state: never) => ComponentIconRequest<string> | null | undefined);

/** 组件的可主题化图标槽，按槽位名索引。槽名表达「为什么该组件有图标」而非图稿。 */
export interface ComponentIconSlotMap {
  /** Chat composer send action, independent of the stop glyph. */
  'chat-send-button-send': true;
  /** List row reorder grip. */
  'list-reorder-handle': true;
  /** CodeBlock 的复制按钮。`copied` 在复制反馈显示期间为 true。 */
  'code-block-copy': {readonly copied: boolean};
  /** Timestamp hover card 行的复制按钮。`copied` 在复制反馈显示期间为 true。 */
  'timestamp-copy': {readonly copied: boolean};
  /** 可排序 Table 列的排序指示器，按列的排序方向。 */
  'table-sort-indicator': {readonly direction: 'ascending' | 'descending' | 'none'};
  /** Table 行的展开开关（`useTableRowExpansion`），按行是否展开。 */
  'table-row-expand': {readonly expanded: boolean};
}

/** 可增强 {@link ComponentIconSlotMap} 的槽位名。 */
export type ComponentIconSlotName = keyof ComponentIconSlotMap & string;

/**
 * 对槽图标的部分请求。缺失字段保留组件原本的值：组件自己的图标名、variant、size。
 * `icon: null` 隐藏图标；`size` 只改图标，不改控件本身。
 */
export type ComponentIconRequest<Variant extends string = IconVariant> = Readonly<{
  icon?: IconName | null;
  variant?: Variant;
  size?: IconSize;
}>;

/**
 * 主题对槽位的取值：共享图标名、`null`（隐藏）、部分请求，或（有状态槽的）
 * 返回部分请求的纯同步函数。函数返回 null 隐藏图标，返回 undefined 表示不改动。
 */
export type ComponentIconValue<State, Variant extends string = IconVariant> =
  | IconName
  | null
  | ComponentIconRequest<Variant>
  | ((state: Readonly<State>) => ComponentIconRequest<Variant> | null | undefined);

/** 主题的 `componentIcons`：按槽位名的取值表。 */
export type ComponentIconMap<Variant extends string = IconVariant> = {
  [Slot in ComponentIconSlotName]?: ComponentIconSlotMap[Slot] extends true
    ? IconName | null | ComponentIconRequest<Variant>
    : ComponentIconValue<ComponentIconSlotMap[Slot], Variant>;
};

/** 主题 `componentIcons` 的静态视图（函数槽位不出现）。 */
export type ComponentIconStaticMap = Partial<
  Record<ComponentIconSlotName, IconName | null | ComponentIconRequest<string>>
>;

/** 槽的组件传入的 state：无状态槽为 undefined。 */
export type ComponentIconSlotState<Slot extends ComponentIconSlotName> =
  ComponentIconSlotMap[Slot] extends true ? undefined : Readonly<ComponentIconSlotMap[Slot]>;

/** 组件在主题未映射槽时自己渲染的值：图标名（或 null），可选自己的 variant/size。 */
export type ComponentIconFallback =
  | IconName
  | null
  | Readonly<{icon: IconName | null; variant?: IconVariant; size?: IconSize}>;

/** 槽解析结果为组件通过 `Icon` 渲染的内容。 */
export type ResolvedComponentIcon = Readonly<{
  icon: IconName | null;
  variant?: string;
  size?: IconSize;
}>;

function isIconName(value: unknown): value is IconName {
  return (
    typeof value === 'string' &&
    !isNamespacedKey(value) &&
    Object.hasOwn(defaultIconGlyphs, value)
  );
}

/** 主题的槽值（含函数）：defineTheme 存在函数值时在 `__componentIcons`，否则 `componentIcons`。 */
function getThemeComponentIcons(
  theme: IconThemeSource | null,
): Readonly<Record<string, StoredComponentIconValue | undefined>> | null {
  if (theme == null) return null;
  return theme.__componentIcons ?? theme.componentIcons ?? null;
}

function warnMalformedRequest(
  slot: string,
  prefix: string,
  value: unknown,
  suffix = '',
): void {
  if (isProduction()) return;
  let formatted: string | undefined;
  try {
    formatted = JSON.stringify(value);
  } catch {
    formatted = '[unserializable value]';
  }
  const problem = `${prefix} ${formatted}${suffix}`;
  warnOnce(
    `component-icons:${slot}:${problem}`,
    `componentIcons["${slot}"] ${problem}. The component keeps its own value for that field.`,
  );
}

/**
 * 把主题请求逐字段应用到组件的 fallback：缺失字段保留 fallback；
 * 未知图标、主题未列出的 variant、不支持的 size 会被忽略并给一次开发期告警。
 */
function applyComponentIconRequest(
  slot: string,
  fallback: ResolvedComponentIcon,
  request: unknown,
  theme: IconThemeSource | null,
): ResolvedComponentIcon {
  if (request === undefined) return fallback;
  if (request === null) return {...fallback, icon: null};
  if (typeof request !== 'object' || Array.isArray(request)) {
    warnMalformedRequest(slot, 'returned', request, ', which is not a request');
    return fallback;
  }
  const {icon, variant, size} = request as Record<string, unknown>;
  let resolved = fallback;
  if (icon === null || isIconName(icon)) {
    resolved = {...resolved, icon};
  } else if (icon !== undefined) {
    warnMalformedRequest(slot, 'requests the unknown icon', icon);
  }
  if (typeof variant === 'string' && theme?.iconVariants?.includes(variant) === true) {
    resolved = {...resolved, variant};
  } else if (variant !== undefined) {
    warnMalformedRequest(
      slot,
      'requests the variant',
      variant,
      ', which the theme does not list',
    );
  }
  if (ICON_SIZES.has(size as IconSize)) {
    resolved = {...resolved, size: size as IconSize};
  } else if (size !== undefined) {
    warnMalformedRequest(slot, 'requests the unsupported size', size);
  }
  return resolved;
}

/**
 * 解析组件的图标槽。组件传入自己的槽 state 与 fallback；当前主题的
 * `componentIcons[slot]` 调整 fallback。共享图标名替换 fallback 图标，`null` 隐藏图标，
 * 请求逐字段应用，槽函数收到 state 并返回最终结果（null 隐藏、undefined 不改动）。
 *
 * 这是主题槽函数的唯一调用者。调用方传入的图标内容在解析前优先，因此
 * 组件在调用方提供内容时不应解析槽。
 * @internal
 */
export function resolveComponentIcon<Slot extends ComponentIconSlotName>(
  slot: Slot,
  state: ComponentIconSlotState<Slot>,
  fallback: ComponentIconFallback,
  source: IconRegistrySource,
): ResolvedComponentIcon {
  const own: ResolvedComponentIcon =
    fallback === null || typeof fallback === 'string' ? {icon: fallback} : fallback;
  const theme = getTheme(source);
  const value = getThemeComponentIcons(theme)?.[slot];
  if (value === undefined) return own;
  if (typeof value === 'function') {
    const result: unknown = (value as (state: unknown) => unknown)(state);
    if (typeof result === 'string') {
      warnMalformedRequest(slot, 'returned', result, ', which is not a request');
      return own;
    }
    return applyComponentIconRequest(slot, own, result, theme);
  }
  if (typeof value === 'string') {
    return applyComponentIconRequest(slot, own, {icon: value}, theme);
  }
  return applyComponentIconRequest(slot, own, value, theme);
}
