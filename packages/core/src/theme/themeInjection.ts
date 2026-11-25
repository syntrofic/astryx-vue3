// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/theme/Theme.tsx（样式注入部分）

/**
 * @file themeInjection.ts
 * @input 未构建（运行时 defineTheme）主题
 * @output 把主题 CSS 注入文档 <head> 的共享实现
 * @position 模块级状态（注入表 + 警告去重）必须放在模块作用域：SFC `<script setup>`
 *   的顶层声明是「每个组件实例一份」，不能用来保存跨实例共享的注入表。
 *
 * 与官方 useInsertionEffect 的差异：Vue 无插入阶段 effect，Theme.vue 在
 * onMounted / theme 变化时调用本模块；同一主题的多个 Theme 实例共享一份 CSS。
 */

import {dataAttr} from '../utils';
import {warnOnce} from '../composables/devWarning';
import type {DefinedTheme} from './defineTheme';
import {generateThemeCSS, THEME_LAYER_ORDER} from './generateThemeRules';

/** The CSS is shared by the whole document. Remove it only when the last `Theme` that uses it unmounts. */
interface InjectedTheme {
  /**
   * Each mounted `Theme` that uses this name, with its theme and id. The key
   * is one object per `Theme` instance.
   */
  users: Map<object, {theme: DefinedTheme; id: string}>;
  /** The `Theme` whose theme is in the document. */
  owner: object;
  /**
   * The owner that last handed the CSS over. When the same `Theme` sets up
   * again in the same commit (its own theme changed), it takes the CSS back.
   */
  formerOwner: object | null;
  /** The theme whose CSS is in the document. */
  theme: DefinedTheme;
  styles: HTMLStyleElement[];
}

const injectedThemes = new Map<string, InjectedTheme>();

function writeThemeStyles(
  theme: DefinedTheme,
  id: string,
): HTMLStyleElement[] {
  const {prose, component} = generateThemeCSS(theme);
  const styles: HTMLStyleElement[] = [];

  // Prose defaults go into @layer reset — lowest priority, scoped to
  // the theme region. Any class-based style wins.
  if (prose) {
    const proseStyle = document.createElement('style');
    proseStyle.setAttribute(dataAttr('theme-prose'), theme.name);
    proseStyle.setAttribute(dataAttr('id'), id);
    proseStyle.textContent = `${THEME_LAYER_ORDER}\n@layer reset {\n${prose}\n}`;
    document.head.appendChild(proseStyle);
    styles.push(proseStyle);
  }

  // Component overrides go into @layer astryx-theme — above StyleX layers
  // so themes can intentionally restyle components.
  if (component) {
    const compStyle = document.createElement('style');
    compStyle.setAttribute(dataAttr('theme'), theme.name);
    compStyle.setAttribute(dataAttr('id'), id);
    compStyle.textContent = `${THEME_LAYER_ORDER}\n@layer astryx-theme {\n${component}\n}`;
    document.head.appendChild(compStyle);
    styles.push(compStyle);
  }
  return styles;
}

/** Replace an entry's CSS with `theme`'s. */
function rewriteThemeStyles(
  entry: InjectedTheme,
  theme: DefinedTheme,
  id: string,
): void {
  for (const style of entry.styles) {
    style.remove();
  }
  entry.theme = theme;
  entry.styles = writeThemeStyles(theme, id);
}

/**
 * Sync the document's stylesheets with a runtime theme's CSS.
 *
 * Built themes (from `astryx theme build`) skip injection — their CSS is in a
 * separate file imported by the consumer. Returns the disposer for this
 * instance.
 */
export function injectThemeStyles(
  theme: DefinedTheme | null,
  instance: object,
  id: string,
): () => void {
  // Built themes have their CSS in a separate file — skip injection
  if (theme == null || theme.__built || typeof document === 'undefined') {
    return () => {};
  }

  const themeKey = `astryx-theme-${theme.name}`;
  let entry = injectedThemes.get(themeKey);
  if (entry == null) {
    // A theme records no package or file, so the hint names neither.
    warnOnce(
      `theme-injection:${theme.name}`,
      'Theme',
      `"${theme.name}" is using runtime style injection. ` +
        `For better performance, build the theme:\n\n` +
        `  npx @astryxdesign/cli theme build <the file that defines it> --detail full\n\n` +
        `and use the import lines it prints for the built .js and .css. ` +
        `A theme from an Astryx theme package ships both built: its ` +
        `/built entry and its theme.css (see the package README).`,
    );
    entry = {
      users: new Map(),
      owner: instance,
      formerOwner: null,
      theme,
      styles: writeThemeStyles(theme, id),
    };
    injectedThemes.set(themeKey, entry);
  }
  // A later `Theme` does no generation. The CSS of the first `Theme` that
  // injected the name stays in the document.
  entry.users.set(instance, {theme, id});
  if (entry.formerOwner === instance) {
    // The owner's own theme changed: its new definition paints.
    entry.owner = instance;
    entry.formerOwner = null;
    if (entry.theme !== theme) {
      rewriteThemeStyles(entry, theme, id);
    }
  }
  const current = entry;

  return () => {
    current.users.delete(instance);
    if (current.users.size === 0) {
      for (const style of current.styles) {
        style.remove();
      }
      injectedThemes.delete(themeKey);
      return;
    }
    if (current.owner !== instance) {
      return;
    }
    // The earliest-mounted `Theme` that remains takes over the CSS. If its
    // theme differs, as after a redefinition under the same name, its CSS
    // replaces the old one.
    const [nextOwner, next] = [...current.users][0] as [
      object,
      {theme: DefinedTheme; id: string},
    ];
    current.owner = nextOwner;
    current.formerOwner = instance;
    if (next.theme !== current.theme) {
      rewriteThemeStyles(current, next.theme, next.id);
    }
  };
}

/** Test-only: drop every injected stylesheet. @internal */
export function resetInjectedThemeStyles(): void {
  for (const entry of injectedThemes.values()) {
    for (const style of entry.styles) {
      style.remove();
    }
  }
  injectedThemes.clear();
}

// =============================================================================
// A value that is not a theme
// =============================================================================

const MODE_NAMES: ReadonlySet<string> = new Set(['light', 'dark', 'system']);
const warnedKinds = new Set<string>();

/** Warns once for each kind of value that is not a defined theme. */
export function warnNotATheme(value: unknown): void {
  const kind =
    typeof value === 'string' ? value : value === null ? 'null' : typeof value;
  if (warnedKinds.has(kind)) {
    return;
  }
  warnedKinds.add(kind);
  const got =
    typeof value === 'string'
      ? `the string "${value}"`
      : value === null
        ? 'null'
        : typeof value === 'object'
          ? 'an object that defineTheme() did not make'
          : `a value of type ${typeof value}`;
  const fix =
    typeof value === 'string' && MODE_NAMES.has(value)
      ? `To set the color mode, use mode="${value}".`
      : 'Pass a theme from defineTheme() or a theme package.';
  // eslint-disable-next-line no-console
  console.warn(
    `[astryx] \`theme\` takes a theme from defineTheme(), but got ${got}. ${fix} ` +
      'Until then, this Theme applies no theme of its own.',
  );
}

/** Test-only: clear the warn-once cache. @internal */
export function resetNotAThemeWarnings(): void {
  warnedKinds.clear();
}
