// Copyright (c) Meta Platforms, Inc. and affiliates.
<!-- 移植自 @astryxdesign/core@0.7.17 src/theme/Theme.tsx -->

<script setup lang="ts">
import {
  computed,
  inject,
  onBeforeUnmount,
  onMounted,
  provide,
  useId,
  watch,
} from 'vue';
import {dataAttr} from '../utils';
import {provideIconThemeSource} from '../components/Icon/registry';
import {isDefinedTheme, type DefinedTheme} from './defineTheme';
import {registerTheme} from './themeRegistry';
import {injectThemeStyles, warnNotATheme} from './themeInjection';
import {
  reducedMotionMarkProps,
  setRootReducedMotionMark,
  setRootScheme,
} from './privateAttributes';
import {REDUCED_MOTION_PROPERTY, resolveMotionKnobs} from './themeMotion';
import {
  SystemSchemeContextKey,
  ThemeContextKey,
  ThemeModeContextKey,
  ThemeNestingContextKey,
  useRootScheme,
  type ThemeContextValue,
} from './useTheme';
import type {ThemeMode} from './types';
import type {ThemeProps} from './Theme.types';

import {syncReaderTextSize} from './dynamicType';

defineOptions({name: 'AstryxTheme'});

const props = withDefaults(defineProps<ThemeProps>(), {mode: 'system'});

// =============================================================================
// Nesting context — detect root vs nested Theme
// =============================================================================

const isNested = inject(ThemeNestingContextKey, false);
provide(ThemeNestingContextKey, true);

const parent = inject(ThemeContextKey, null);
const parentModeValue = inject(ThemeModeContextKey, null);
const aroundScheme = inject(SystemSchemeContextKey, null);

// The parent Theme's mode is reactive: a nested `system` Theme must follow a
// parent that switches between forced light/dark and system.
const parentForces = computed<boolean>(() => {
  const parentMode: ThemeMode | undefined = parentModeValue?.value?.mode;
  return parentMode === 'light' || parentMode === 'dark';
});
const systemScheme = computed<'root' | 'preference'>(() =>
  parentForces.value ? 'preference' : (aroundScheme?.value ?? 'root'),
);

// A value that is not a defined theme applies no theme of its own. The
// subtree keeps the theme around it, or Core's default tokens at the root,
// and still takes this Theme's mode. The server and the browser make the
// same choice, so the markup matches.
const ownTheme = computed<DefinedTheme | null>(() => {
  const value: unknown = props.theme;
  return isDefinedTheme(value) ? value : null;
});
const applied = computed<DefinedTheme | null>(
  () => ownTheme.value ?? parent?.value?.theme ?? null,
);

watch(
  ownTheme,
  theme => {
    if (theme == null) {
      if (typeof console !== 'undefined') {
        warnNotATheme(props.theme as unknown);
      }
      return;
    }
    registerTheme(theme);
  },
  {immediate: true},
);

// =============================================================================
// Style injection for unbuilt themes
// =============================================================================

const instance = {};
const id = useId();
let disposeInjection: (() => void) | null = null;
let isMounted = false;

function setupInjection(): void {
  disposeInjection?.();
  disposeInjection = null;
  disposeInjection = injectThemeStyles(ownTheme.value, instance, id);
}

onMounted(() => {
  isMounted = true;
  setupInjection();
});

watch(ownTheme, () => {
  if (isMounted) {
    setupInjection();
  }
});

onBeforeUnmount(() => {
  isMounted = false;
  disposeInjection?.();
  disposeInjection = null;
});

// =============================================================================
// Root color-scheme sync
// =============================================================================

let releaseTextSize: (() => void) | undefined;
onMounted(() => {
  if (!isNested && typeof document !== 'undefined') {
    releaseTextSize = syncReaderTextSize(document);
  }
});
onBeforeUnmount(() => releaseTextSize?.());

// resolveMotionKnobs resolves no public theme to 'always', so no theme
// marks its root.
const reducesMotion = computed(
  () =>
    resolveMotionKnobs(applied.value?.__axes?.motion).reducedMotion ===
    'always',
);

const forcesScheme = computed(
  () => props.mode === 'light' || props.mode === 'dark',
);
const pageScheme = useRootScheme(() => !isNested && !forcesScheme.value);

function syncRootAttrs(): void {
  if (isNested || typeof document === 'undefined') {
    return;
  }
  const root = document.documentElement;
  const mode = props.mode;
  const themeName = applied.value?.name ?? null;

  if (mode === 'light' || mode === 'dark') {
    root.setAttribute('data-theme', mode);
  } else {
    // system — remove attribute, let reset.css default apply
    root.removeAttribute('data-theme');
  }
  if (themeName == null) {
    root.removeAttribute(dataAttr('theme'));
  } else {
    root.setAttribute(dataAttr('theme'), themeName);
  }
  setRootScheme(
    root,
    forcesScheme.value ? (mode as 'light' | 'dark') : pageScheme.value,
  );
  setRootReducedMotionMark(root, reducesMotion.value);
  if (reducesMotion.value) {
    root.style.setProperty(REDUCED_MOTION_PROPERTY, '1');
  } else {
    root.style.removeProperty(REDUCED_MOTION_PROPERTY);
  }
}

function clearRootAttrs(): void {
  if (isNested || typeof document === 'undefined') {
    return;
  }
  const root = document.documentElement;
  root.removeAttribute('data-theme');
  root.removeAttribute(dataAttr('theme'));
  setRootScheme(root, null);
  setRootReducedMotionMark(root, false);
  root.style.removeProperty(REDUCED_MOTION_PROPERTY);
}

// Client-only (official useIsomorphicLayoutEffect): SSR renders no document
// access at all, so the server markup is the wrapper element alone.
let stopRootWatch: (() => void) | null = null;
onMounted(() => {
  syncRootAttrs();
  stopRootWatch = watch(
    [
      () => props.mode,
      () => applied.value?.name ?? null,
      pageScheme,
      reducesMotion,
    ],
    () => syncRootAttrs(),
  );
});
onBeforeUnmount(() => {
  stopRootWatch?.();
  stopRootWatch = null;
  clearRootAttrs();
});

// =============================================================================
// Contexts
// =============================================================================

const ctxValue = computed<ThemeContextValue | null>(() =>
  applied.value == null
    ? null
    : {theme: applied.value, mode: props.mode},
);
// No theme applies up to the page's root Theme: `<html>` names none.
const themeless = computed(
  () => applied.value == null && (parentModeValue?.value?.themeless ?? !isNested),
);
const modeValue = computed(() => ({mode: props.mode, themeless: themeless.value}));

provide(ThemeContextKey, ctxValue);
provide(ThemeModeContextKey, modeValue);
provide(SystemSchemeContextKey, systemScheme);
provideIconThemeSource(applied);

// =============================================================================
// Wrapper classes
// =============================================================================

// Matches official wrapperStyles: base (display: contents + inherited text
// defaults) and the color-scheme its mode draws. A `system` Theme under a
// forced Theme declares `light dark`; otherwise it inherits the root's scheme.
const schemeClass = computed<string | undefined>(() => {
  if (props.mode === 'dark') {
    return 'astryx-theme__scheme-dark';
  }
  if (props.mode === 'light') {
    return 'astryx-theme__scheme-light';
  }
  return parentForces.value ? 'astryx-theme__scheme-system' : undefined;
});

// Official `reducedMotionMarkProps` — the private mark on the theme root.
const reducedMotionAttrs = computed(() =>
  reducedMotionMarkProps(reducesMotion.value),
);
</script>

<template>
  <div
    class="astryx-theme__root"
    :class="[schemeClass, reducesMotion && 'astryx-theme__reduced-motion']"
    :data-astryx-theme="applied?.name"
    v-bind="reducedMotionAttrs"
    :data-theme="props.mode === 'system' ? undefined : props.mode"
  >
    <slot />
  </div>
</template>

<style>
/*
 * Theme 容器：官方用 StyleX 原子类表达（display:contents + 继承的文字默认值 +
 * color-scheme）。Vue 版用稳定内部类等价实现（类名不在 parity 比较范围）。
 */
@layer astryx-base {
  .astryx-theme__root {
    display: contents;
    color: var(--color-text-primary);
    font-family: var(--font-family-body);
    font-size: var(--text-body-size);
    line-height: var(--text-body-leading);
  }

  .astryx-theme__scheme-light {
    color-scheme: light;
  }

  .astryx-theme__scheme-dark {
    color-scheme: dark;
  }

  .astryx-theme__scheme-system {
    color-scheme: light dark;
  }

  /* The mark's custom property (REDUCED_MOTION_PROPERTY), which every element
     under the mark inherits. */
  .astryx-theme__reduced-motion {
    --_astryx-reduced-motion: 1;
  }
}
</style>
