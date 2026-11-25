// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/theme/useTheme.ts（Vue 3 版）

/**
 * @file useTheme.ts
 * @input Theme.vue 通过 provide 提供的（响应式）主题上下文
 * @output useTheme / useThemeName / useThemeDefinition，以及 Theme.vue 使用的上下文 key
 * @position 主题 hook；供数据可视化、canvas 与非 CSS 消费者读取令牌。
 *
 * 语义与官方一致：
 * - `mode` 永远解析为 'light' | 'dark'。
 * - 无 ThemeContext 时，回退到 Theme 同步到 `<html>` 的
 *   `data-theme` / `data-astryx-theme`（客户端 MutationObserver 订阅），再回退到
 *   页面根配色。页面同时支持深浅色时跟随 prefers-color-scheme。
 * - 令牌决议复用服务端安全的 tokens.ts（resolveThemeTokens）。
 *
 * Vue 语义差异（见 docs/parity/Theme.md）：
 * - hook 返回值是 Vue 响应式对象（getter）或 Ref；`useTheme()` 返回带 getter 的
 *   普通对象，与 React 版「读取当前值」的用法一致（`theme.mode` / `theme.token(...)`）。
 */

import {
  computed,
  inject,
  onBeforeUnmount,
  onMounted,
  ref,
  toValue,
  watch,
  type ComputedRef,
  type InjectionKey,
  type MaybeRefOrGetter,
  type Ref,
} from 'vue';
import {dataAttr} from '../utils/naming';
import {watchMediaQuery} from '../composables/mediaQuery';
import {isElement} from '../composables/nodeType';
import {observeMutations} from '../composables/sharedMutationObserver';
import {sharedKey, sharedWeakMap} from '../utils/sharedRealm';
import type {DefinedTheme} from './defineTheme';
import {compactDefinition, DEFAULT_COMPACT_DEFINITION, type CompactDefinition} from './themeAdaptations';
import {getRegisteredTheme} from './themeRegistry';
import {resolveThemeTokens} from './tokens';
import type {ThemeMode} from './types';

// =============================================================================
// Context
// =============================================================================

/**
 * Internal context value — carries the theme + mode from Theme.
 * @internal
 */
export interface ThemeContextValue {
  /** The defined theme object */
  theme: DefinedTheme;
  /** The color mode prop passed to Theme */
  mode: ThemeMode;
}

/**
 * Vue injection key for the nearest Theme provider.
 * `null` when no provider is present (`inject(key, null)`).
 * @internal
 */
export const ThemeContextKey: InjectionKey<
  ComputedRef<ThemeContextValue | null>
> = sharedKey('vue-context/ThemeContext', 1);

/**
 * The nearest Theme's mode. It is also set when no theme applies there and
 * ThemeContext is null. `themeless` is true when no theme applies anywhere up
 * to the page's root Theme.
 * @internal Not exported from the theme barrel.
 */
export interface ThemeModeValue {
  mode: ThemeMode;
  themeless: boolean;
}

/** @internal Not exported from the theme barrel. */
export const ThemeModeContextKey: InjectionKey<
  ComputedRef<ThemeModeValue | null>
> = sharedKey('vue-context/ThemeModeContext', 1);

/**
 * What a `system` mode follows here: the page root's scheme, or the OS
 * preference below a Theme that forces light or dark. Theme provides it.
 * @internal Not exported from the theme barrel.
 */
export const SystemSchemeContextKey: InjectionKey<
  ComputedRef<'root' | 'preference'>
> = sharedKey('vue-context/SystemSchemeContext', 1);

/**
 * True below a Theme; the root Theme (no parent context) syncs data-theme
 * to <html>.
 * @internal Not exported from the theme barrel.
 */
export const ThemeNestingContextKey: InjectionKey<boolean> = sharedKey('vue-context/ThemeNestingContext', 1);

// =============================================================================
// Root `<html>` attributes (no-provider fallback)
// =============================================================================

interface RootAttrState {
  mode: 'light' | 'dark' | null;
  name: string | null;
}

const rootAttrState: RootAttrState = {mode: null, name: null};
const rootAttrListeners = new Set<() => void>();
let rootAttrObserver: MutationObserver | null = null;

function readRootAttrs(): void {
  if (typeof document === 'undefined') {
    return;
  }
  const mode = document.documentElement.getAttribute('data-theme');
  rootAttrState.mode = mode === 'light' || mode === 'dark' ? mode : null;
  rootAttrState.name = document.documentElement.getAttribute(dataAttr('theme'));
}

function notifyRootAttrListeners(): void {
  readRootAttrs();
  for (const listener of rootAttrListeners) {
    listener();
  }
}

function subscribeRootAttrs(onStoreChange: () => void): () => void {
  rootAttrListeners.add(onStoreChange);

  if (
    rootAttrListeners.size === 1 &&
    typeof MutationObserver !== 'undefined' &&
    typeof document !== 'undefined'
  ) {
    readRootAttrs();
    rootAttrObserver = new MutationObserver(notifyRootAttrListeners);
    rootAttrObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', dataAttr('theme')],
    });
  }

  return () => {
    rootAttrListeners.delete(onStoreChange);
    if (rootAttrListeners.size === 0 && rootAttrObserver) {
      rootAttrObserver.disconnect();
      rootAttrObserver = null;
    }
  };
}

/** A reactive version counter for the shared root `<html>` attribute state. */
function useRootAttrsVersion(enabled: () => boolean) {
  const version = ref(0);
  let unsubscribe: (() => void) | null = null;

  function sync(): void {
    const shouldSubscribe = enabled();
    if (!shouldSubscribe) {
      unsubscribe?.();
      unsubscribe = null;
      return;
    }
    if (unsubscribe != null) return;
    unsubscribe = subscribeRootAttrs(() => {
      version.value += 1;
    });
    version.value += 1;
  }

  // The subscription is client-only — server rendering reads null and
  // subscribes to nothing, as the official store does — so the watcher is
  // created inside onMounted, which never runs during SSR. It also uses the
  // default (pre) flush rather than 'sync': Vue routes sync-flush watchers
  // created while its SSR-setup flag is set through useSSRContext(), which
  // throws outside a server render. That flag is module-global and outlives
  // an aborted SSR pass in the same process, so a sync-flush watcher here
  // can crash unrelated client mounts with a TypeError reading
  // `__watcherHandles`. Pre-flush still re-syncs before the next render.
  onMounted(() => {
    sync();
    watch(enabled, sync);
  });
  onBeforeUnmount(() => unsubscribe?.());

  return {
    mode: computed(() => {
      if (!enabled()) return null;
      void version.value;
      return rootAttrState.mode;
    }),
    name: computed(() => {
      if (!enabled()) return null;
      void version.value;
      return rootAttrState.name;
    }),
  };
}

// =============================================================================
// Media queries
// =============================================================================

/** SSR-safe `matchMedia` subscription. Server and first client frame: false. */
function useMediaQuery(query: string): Ref<boolean> {
  const matches = ref(false);
  let mql: MediaQueryList | null = null;
  const onChange = (event: MediaQueryListEvent): void => {
    matches.value = event.matches;
  };

  onMounted(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    mql = window.matchMedia(query);
    matches.value = mql.matches;
    if (typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', onChange);
    } else if (typeof mql.addListener === 'function') {
      mql.addListener(onChange);
    }
  });

  onBeforeUnmount(() => {
    if (mql == null) {
      return;
    }
    if (typeof mql.removeEventListener === 'function') {
      mql.removeEventListener('change', onChange);
    } else if (typeof mql.removeListener === 'function') {
      mql.removeListener(onChange);
    }
    mql = null;
  });

  return matches;
}

type PageScheme = 'light' | 'dark' | null;
const SCHEME_META = 'meta[name="color-scheme" i]';
const SCHEME_SOURCES = `style, link[rel~="stylesheet"], ${SCHEME_META}`;
const schemeObservers = sharedWeakMap<Document, {
  readers: Set<() => void>;
  stop: () => void;
}>('theme/vue-root-scheme/observers', 1);

function singleScheme(value: string): PageScheme | undefined {
  const names = value.toLowerCase().split(/\s+/);
  const light = names.includes('light');
  const dark = names.includes('dark');
  if (light && dark) return null;
  if (light || dark) return dark ? 'dark' : 'light';
  return undefined;
}

function readPageScheme(doc: Document): PageScheme {
  const declared = doc.defaultView?.getComputedStyle(doc.documentElement).colorScheme;
  if (!declared) return null;
  if (declared !== 'normal') return singleScheme(declared) ?? null;
  for (const meta of doc.querySelectorAll(SCHEME_META)) {
    const content = meta.getAttribute('content') ?? '';
    const scheme = singleScheme(content);
    if (scheme !== undefined) return scheme;
    if (/(^|\s)normal(\s|$)/i.test(content)) return 'light';
  }
  return 'light';
}

function observePageScheme(doc: Document, read: () => void): () => void {
  let observer = schemeObservers.get(doc);
  if (!observer) {
    const readers = new Set<() => void>();
    const notify = () => { for (const reader of readers) reader(); };
    const root = observeMutations(doc.documentElement, {attributes: true}, notify);
    const head = doc.head && observeMutations(doc.head, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['href', 'media', 'disabled', 'rel', 'name', 'content'],
    }, records => {
      const change = records.some(record => {
        const node = record.target;
        const element = isElement(node) ? node : node.parentElement;
        if (element?.closest('style')) return true;
        if (record.type === 'attributes') return element?.matches('link, style, meta') === true;
        return [...record.addedNodes, ...record.removedNodes].some(node =>
          isElement(node) && (node.matches(SCHEME_SOURCES) || node.querySelector(SCHEME_SOURCES) != null),
        );
      });
      if (change) notify();
    });
    const load = (event: Event) => {
      if (isElement(event.target) && event.target.matches('link[rel~="stylesheet"]')) notify();
    };
    doc.addEventListener('load', load, true);
    const media = watchMediaQuery(doc.defaultView, '(prefers-color-scheme: dark)', notify);
    observer = {readers, stop: () => {
      root();
      if (head) head();
      media();
      doc.removeEventListener('load', load, true);
    }};
    schemeObservers.set(doc, observer);
  }
  const owner = observer;
  owner.readers.add(read);
  read();
  return () => {
    if (owner.readers.delete(read) && owner.readers.size === 0) {
      owner.stop();
      schemeObservers.delete(doc);
    }
  };
}

/** Follow the root CSS and meta color schemes while the consumer draws them. @internal */
export function useRootScheme(enabled: MaybeRefOrGetter<boolean>): ComputedRef<PageScheme> {
  const scheme = ref<PageScheme>(null);
  let mounted = false;
  let stop: (() => void) | undefined;
  function sync(): void {
    stop?.();
    stop = undefined;
    if (!mounted || typeof document === 'undefined' || !toValue(enabled)) {
      scheme.value = null;
      return;
    }
    const doc = document;
    stop = observePageScheme(doc, () => { scheme.value = readPageScheme(doc); });
  }
  watch(() => toValue(enabled), sync);
  onMounted(() => { mounted = true; sync(); });
  onBeforeUnmount(() => stop?.());
  return computed(() => scheme.value);
}

// =============================================================================
// Return type
// =============================================================================

/**
 * Resolved theme data returned by useTheme.
 */
export interface UseThemeReturn {
  /** Theme name */
  name: string;
  /** Resolved effective mode ('light' | 'dark') — never 'system' */
  mode: 'light' | 'dark';
  /**
   * Resolve a token to its raw CSS value for the current color mode.
   *
   * @example
   * ```
   * const accent = theme.token('--color-accent'); // "#0064E0" in light mode
   * ```
   */
  token: (name: string) => string;
  /**
   * All tokens resolved for the current color mode.
   *
   * Memoized — stable reference unless theme or mode changes.
   */
  tokens: Record<string, string>;
}

// =============================================================================
// Hooks
// =============================================================================

/**
 * Return the nearest active Astryx theme name.
 *
 * Uses ThemeContext when present and otherwise follows the root Theme's
 * `<html data-astryx-theme>` attribute.
 */
export function useThemeName(): ComputedRef<string | null> {
  const ctx = inject(ThemeContextKey, null);
  const nearest = inject(ThemeModeContextKey, null);
  const root = useRootAttrsVersion(() => ctx?.value == null && !nearest?.value?.themeless);
  return computed(() => {
    const value = ctx?.value;
    return value?.theme.name ?? (nearest?.value?.themeless ? null : root.name.value);
  });
}

/**
 * Return the nearest theme object, falling back to the registered root theme
 * only when no provider context is available.
 * @internal
 */
export function useThemeDefinition(
  enabled: MaybeRefOrGetter<boolean> = true,
): ComputedRef<DefinedTheme | undefined> {
  const ctx = inject(ThemeContextKey, null);
  const nearest = inject(ThemeModeContextKey, null);
  const root = useRootAttrsVersion(() =>
    toValue(enabled) && ctx?.value == null && !nearest?.value?.themeless,
  );
  return computed(() => {
    if (!toValue(enabled)) {
      return undefined;
    }
    const name = nearest?.value?.themeless ? null : root.name.value;
    return ctx?.value?.theme ?? getRegisteredTheme(name) ?? undefined;
  });
}

/** The nearest theme's viewport definition for adaptive presentation. */
export function useCompactDefinition(
  enabled: MaybeRefOrGetter<boolean> = true,
): ComputedRef<CompactDefinition> {
  const theme = useThemeDefinition(enabled);
  return computed(() => {
    const points = theme.value?.__adaptations?.widthBreakpoints;
    return points ? compactDefinition(points) : DEFAULT_COMPACT_DEFINITION;
  });
}

/**
 * Access the current Astryx theme's token values, resolved for the active color mode.
 *
 * Returns raw CSS values (hex colors, px values, etc.) suitable for
 * non-CSS consumers like canvas, SVG, or data visualization libraries.
 *
 * In Vue, use it in `setup()` (or `useI18n`-style composable context):
 * the returned object is reactive (shallowRef-backed), so template access
 * reads live values, as React's hook returns live values per render.
 *
 * @example
 * ```
 * const theme = useTheme();
 * theme.mode;              // 'light' | 'dark'
 * theme.token('--color-accent');
 * theme.tokens;
 * ```
 */
export function useTheme(): UseThemeReturn {
  const ctx = inject(ThemeContextKey, null);
  const nearest = inject(ThemeModeContextKey, null);
  const systemScheme = inject(SystemSchemeContextKey, null);
  const root = useRootAttrsVersion(() =>
    ctx?.value == null && (nearest?.value?.mode == null || !nearest.value.themeless),
  );
  const prefersDark = useMediaQuery('(prefers-color-scheme: dark)');

  // Anything outside light|dark (a stale persisted preference cast to
  // ThemeMode, say) resolves like 'system', the way the root Theme's <html>
  // sync already treats it, so the declared return type holds.
  const mode = computed<ThemeMode>(() => {
    const live = ctx?.value?.mode ?? nearest?.value?.mode;
    if (live === 'light' || live === 'dark' || live === 'system') {
      return live;
    }
    return root.mode.value ?? 'system';
  });

  const theme = computed<DefinedTheme | null>(() => {
    return ctx?.value?.theme ?? (nearest?.value?.themeless ? null : getRegisteredTheme(root.name.value));
  });
  const rootScheme = useRootScheme(() =>
    mode.value === 'system' && systemScheme?.value !== 'preference',
  );

  const effectiveMode = computed<'light' | 'dark'>(() => {
    const current = mode.value;
    if (current === 'light' || current === 'dark') {
      return current;
    }
    return rootScheme.value ?? (prefersDark.value ? 'dark' : 'light');
  });

  const tokens = computed<Record<string, string>>(() =>
    resolveThemeTokens(theme.value, {mode: effectiveMode.value}),
  );

  const name = computed(() => theme.value?.name ?? 'default');

  const token = (tokenName: string): string => tokens.value[tokenName] ?? '';

  // Getters keep the React-like plain-value shape (`theme.mode`) while
  // tracking reactivity wherever they are read (模板 or render function).
  return {
    get name(): string {
      return name.value;
    },
    get mode(): 'light' | 'dark' {
      return effectiveMode.value;
    },
    get tokens(): Record<string, string> {
      return tokens.value;
    },
    token,
  };
}
