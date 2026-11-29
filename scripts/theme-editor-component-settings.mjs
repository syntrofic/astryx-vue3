// Copyright (c) Meta Platforms, Inc. and affiliates.
// Parts whose public token reads and variant attributes are shared by Astryx
// 0.7.17 and the Vue controls. Keep special editor rewrites outside this subset.
import {readFileSync} from 'node:fs';
import {THEME_EDITOR_HOW, THEME_EDITOR_PREFIX} from './theme-editor-command.mjs';
import {isColorValue, readColor, splitEditorColorModes, splitTop} from './theme-editor-css-color.mjs';
import {editorPropertyNoEffect, editorPropertyChecksInput, positionalCornerToken, variantsReading as censusVariantsReading, variantValues as censusVariantValues, partsOf as enginePartsOf, allReads as censusAllReads} from './theme-editor-property-checks.mjs';
import {componentCornerValue} from './theme-editor-corners-dial.mjs';
import {
  backgroundGradient,
  backgroundImageCoversColor,
  pageBackgroundEntries,
  setModeBackground,
} from './theme-editor-background.mjs';
const hues = ['blue', 'cyan', 'green', 'orange', 'pink', 'purple', 'red', 'teal', 'yellow'];
const semantic = Object.fromEntries(['info', 'success', 'warning', 'error'].map(color =>
  [color, [`--color-${color}`, `--color-on-${color}`]],
));
const hueTokenPairs = Object.fromEntries(hues.map(color =>
  [color, [`--color-background-${color}`, `--color-text-${color}`]],
));
const textScaleTokens = type => ['size', 'leading', 'weight'].map(property => `--text-${type}-${property}`);
const textColors = {
  'color:primary': ['--color-text-primary'],
  'color:secondary': ['--color-text-secondary'],
  'color:disabled': ['--color-text-disabled'],
  'color:placeholder': ['--color-text-secondary'],
  'color:accent': ['--color-text-accent'],
  'color:inherit': [],
};
const textWeights = ['normal', 'medium', 'semibold', 'bold'];
const typeProperties = ['color', 'font-family', 'font-size', 'font-weight', 'line-height', 'letter-spacing'];
const codeLanguageScope = {language: /^[^+\u0000-\u001f\u007f]+$/};
// A visual prop whose doc type the fixed editor cannot enumerate is accepted
// with an open-ended value. It still cannot hold the condition separator, a
// colon, or a control character.
const openVisualValue = /^[^+\u0000-\u001f\u007f:]+$/;
const panelPaintProperties = [
  'background-color', 'border-style', 'border-width', 'border-color', 'border-radius',
  'box-shadow', 'backdrop-filter',
];
const modalHeaders = ['dialog-header', 'drawer-header'];
const modalHeaderSlots = modalHeaders.flatMap(header => [`${header}-start-content`, `${header}-end-content`]);
const modalHeaderTitles = modalHeaders.map(header => `${header}-title-block`);
const modalHeaderCloseIcons = modalHeaders.map(header => `${header}-close-icon`);
const avatarSizeScopes = Object.fromEntries(
  ['xsm', 'sm', 'md', 'lg', 'xl', 16, 20, 24, 32, 36, 40, 48, 60, 64, 72, 96, 128, 144, 180].map(size => [`size:${size}`, []]),
);
const avatarShapeScopes = {
  'shape:circle': ['--radius-full'],
  'shape:rounded': ['--radius-element'],
  'shape:square': ['--radius-none'],
};
const bannerContainerScopes = {'container:card': ['--radius-container'], 'container:section': []};
const bannerStatusScopes = Object.fromEntries(['info', 'success', 'warning', 'error'].map(status =>
  [`status:${status}`, [`--color-${status}-muted`, `--color-on-${status}-muted`]],
));
const calendarRangeScopes = {'start:start': [], 'end:end': []};
const calendarRangeProperties = [
  'background-color', 'border-radius', 'border-start-start-radius', 'border-start-end-radius',
  'border-end-start-radius', 'border-end-end-radius',
];
const listDensityScopes = {'density:compact': [], 'density:balanced': [], 'density:spacious': []};
const selectorOptionScopes = {'size:sm': [], 'size:md': [], 'size:lg': []};
const indicatorStateScopes = {'state:collapsed': [], 'state:expanded': []};
const commandPaletteParts = [
  'command-palette-empty', 'command-palette-footer', 'command-palette-group',
  'command-palette-group-heading', 'command-palette-input', 'command-palette-item', 'command-palette-list',
];
const paginationSizeScopes = {'size:sm': [], 'size:md': []};
const paginationScopes = {
  ...paginationSizeScopes,
  ...Object.fromEntries(['pages', 'count', 'compact', 'dots', 'input', 'none'].map(variant => [`variant:${variant}`, []])),
};
const sliderOrientationScopes = {'orientation:horizontal': [], 'orientation:vertical': []};
const tableParts = [
  'table', 'table-scroll-wrapper', 'table-header', 'table-footer',
  'table-body', 'table-row', 'table-cell', 'table-header-cell',
];
const tableDensityScopes = {
  'density:compact': ['--spacing-1', '--spacing-2'],
  'density:balanced': ['--spacing-2', '--spacing-3'],
  'density:spacious': ['--spacing-3', '--spacing-4'],
};
const stepperParts = [
  'stepper', 'stepper-frame', 'stepper-summary', 'step', 'step-label', 'step-indicator',
  'step-description', 'step-bar', 'step-connector',
];
const stepProgressScopes = Object.fromEntries(['completed', 'in-progress', 'not-started'].map(progress =>
  [`progress:${progress}`, []],
));
const stepPaintScopes = {
  ...stepProgressScopes,
  ...Object.fromEntries(['accent', 'success', 'warning', 'error'].map(status => [`status:${status}`, []])),
};
const disclosureParts = ['collapsible', 'collapsible-trigger', 'collapsible-content', 'collapsible-group'];
const disclosureDensityScopes = {'density:compact': [], 'density:balanced': [], 'density:spacious': []};
const carouselSpacingSteps = ['0', '0.5', '1', '1.5', '2', '3', '4', '5', '6', '8', '10'];
const carouselSpacingTokens = carouselSpacingSteps.map(step => `--spacing-${step.replace('.', '-')}`);
const reflectedPartStates = {
  'calendar-nav': ['disabled'],
  collapsible: ['divided'],
  'collapsible-trigger': ['open', 'disabled'],
  'collapsible-content': ['open'],
  'table-row': ['striped', 'selected'],
  step: ['selected'],
  'tree-list-item': ['disabled', 'selected'],
  'tree-list-item-label': ['selected'],
  'selector-option-row': ['disabled', 'highlighted', 'selected'],
  'multi-selector-option': ['disabled', 'highlighted', 'selected', 'select-all'],
  'typeahead-option': ['highlighted', 'selected'],
  'command-palette-item': ['disabled', 'highlighted', 'selected'],
  'date-time-input': ['disabled'],
  'dropdown-menu-radio': ['checked', 'disabled'],
  'radio-list-item': ['disabled', 'selected'],
  'pagination-item': ['selected', 'first', 'last'],
  'pagination-dot': ['active'],
  slider: ['disabled'],
  'slider-control': ['disabled'],
  'slider-thumb': ['disabled'],
  'tab-bar-item': ['selected'],
  token: ['disabled'],
};
const topNavParts = [
  'top-nav', 'top-nav-item', 'top-nav-heading', 'top-nav-menu', 'top-nav-mega-menu',
  'top-nav-mega-menu-item', 'top-nav-mega-menu-featured-card',
];
const topNavDrawerScope = {'mode:drawer': []};
const navLabelTokens = ['--text-label-size', '--text-label-leading'];
const navSupportingTokens = ['--text-supporting-size', '--text-supporting-leading'];
const navTextTokens = ['--color-text-primary', '--color-text-secondary'];
const mediaSurfaceTextTokens = ['--color-on-dark', '--color-on-light'];
function writeTextColorTokens(style, tokens, value) {
  for (const token of tokens) {
    if (!new RegExp(`var\\(\\s*${token}\\s*[,)]`).test(value)) style[token] = value;
  }
}

const mediaControlButtons = [
  'media-play-button', 'media-seek-button', 'media-volume-button', 'media-captions-button',
  'media-fullscreen-button',
];
const mediaRevealTokens = ['--spacing-1', '--spacing-2', '--duration-fast', '--ease-standard'];
const sideNavParts = ['side-nav', 'side-nav-heading', 'side-nav-item', 'side-nav-section'];
const mobileNavSideScopes = {'side:start': [], 'side:end': []};
const tabParts = ['tab-list', 'tab-strip', 'tab-scroll-button', 'tab', 'tab-indicator',
  'tab-menu', 'tab-menu-dropdown', 'tab-menu-item'];
const tabSizes = ['sm', 'md', 'lg'];
const tabSizeTokens = tabSizes.map(size => `--size-element-${size}`);
const tabTypeTokens = ['--text-label-size', '--text-label-leading', '--font-weight-normal'];
const tabControlTokens = [
  ...tabTypeTokens, ...tabSizeTokens, '--spacing-1', '--spacing-3', '--radius-element',
  '--color-text-secondary', '--color-text-primary', '--font-weight-semibold',
  '--color-overlay-hover', '--duration-fast', '--ease-standard',
];
const metadataListParts = ['metadata-list', 'metadata-list-item'];
const breadcrumbParts = ['breadcrumbs', 'breadcrumb-item', 'breadcrumb-item-menu-trigger', 'breadcrumb-menu'];
const breadcrumbScopes = {
  'variant:default': ['--text-body-size', '--text-body-leading', '--color-text-primary'],
  'variant:supporting': ['--text-supporting-size', '--text-supporting-leading'],
};
const layoutParts = ['layout', 'layout-content', 'layout-header', 'layout-footer', 'layout-panel'];
const layoutSpacingTokens = ['0', '0-5', '1', '1-5', '2', '3', '4', '5', '6', '8', '10'].map(
  step => `--spacing-${step}`,
);
const layoutGapScopes = Object.fromEntries(layoutSpacingTokens.map(token =>
  [`gap:${token.slice('--spacing-'.length).replace('-', '.')}`, [token]],
));
const gridAlignmentScopes = Object.fromEntries(['align', 'justify'].flatMap(property =>
  ['start', 'center', 'end', 'stretch'].map(value => [`${property}:${value}`, []]),
));
const layoutContainerScopes = Object.fromEntries(['card', 'dialog', 'bottom-sheet'].map(container =>
  [`container:${container}`, []],
));
const layoutPaintProperties = ['background', 'background-color', 'background-image'];
const appShellScope = {
  tokens: ['--color-background-body', '--color-background-surface'],
  scopes: Object.fromEntries(['wash', 'surface', 'section', 'elevated'].map(variant =>
    [`variant:${variant}`, []],
  )),
  properties: layoutPaintProperties,
};
const pagePaintParts = ['app-shell', 'app-shell-header', 'app-shell-sidenav', 'layout-content'];
const modeBackgroundParts = [...pagePaintParts, 'layout-header', 'layout-footer', 'layout-panel'];
const layoutPaddingProperties = ['padding', 'padding-inline', 'padding-block'];
const boxPaddingSides = [
  'padding-block', 'padding-inline', 'padding-block-start', 'padding-block-end',
  'padding-inline-start', 'padding-inline-end',
];
const wholeBoxPaddingParts = new Set(['context-menu', 'dropdown-menu', 'segmented-control']);
// These directions compile to the padding variables read by container boxes.
const derivedContainerPaddingProperties = [
  ...layoutPaddingProperties, 'padding-block-start', 'padding-block-end',
  'padding-inline-start', 'padding-inline-end', 'padding-top', 'padding-bottom', 'padding-left', 'padding-right',
];
const derivedContainerPaddingTargets = new Set(['card', 'dialog', 'drawer', 'bottom-sheet', 'section', 'number-input']);

const layoutDividerProperties = (...sides) => sides.flatMap(side =>
  ['color', 'style', 'width'].map(property => `border-${side}-${property}`),
);
const layerTextTokens = [
  '--color-text-primary', '--font-family-body', '--text-body-size', '--text-body-weight', '--text-body-leading',
];
const fieldStatusTypes = ['warning', 'error', 'success'];
const supportingTypeTokens = ['--font-family-body', '--text-supporting-size', '--text-supporting-leading'];
const inputScopes = {
  ...Object.fromEntries(['sm', 'md', 'lg'].map(size =>
    [`size:${size}`, [`--size-element-${size}`]],
  )),
  ...Object.fromEntries(fieldStatusTypes.map(status =>
    [`status:${status}`, []],
  )),
};
const inputStatusScopes = Object.fromEntries(fieldStatusTypes.map(status =>
    [`status:${status}`, [`--color-border-${status}`, `--shadow-inset-${status}`]],
));
const inputWrapperTokens = [
  '--spacing-1', '--spacing-2', '--border-width', '--color-border-emphasized',
  '--radius-element', '--color-background-surface', '--color-accent', '--color-accent-muted',
  '--font-family-body', '--text-body-size', '--text-body-leading', '--color-text-primary',
  '--color-text-secondary',
];
const inputWrapperProperties = [...panelPaintProperties, 'gap', 'padding-block', 'padding-inline'];
const outlineRingInputParts = new Set(['text-input', 'text-area']);
const inputOutlineProperties = ['outline', 'outline-style', 'outline-color', 'outline-width', 'outline-offset'];
const dateInputParts = new Set(['date-input', 'date-range-input', 'time-input']);
const wrappedDisabledInputParts = new Set([
  'file-input', 'date-time-input-date-segment', 'date-time-input-time-segment', 'complex-selector', 'typeahead',
]);
const statefulInputParts = new Set([
  'text-input', 'text-area', 'number-input', 'selector', 'multi-selector', 'tokenizer',
  ...dateInputParts, ...wrappedDisabledInputParts,
]);
const dateWrapper = {
  tokens: inputWrapperTokens,
  scopes: {...inputScopes, ...inputStatusScopes},
  properties: inputWrapperProperties,
};
const dateToggleIcon = {
  tokens: ['--color-icon-secondary'],
  scopes: {'state:collapsed': [], 'state:expanded': []},
  properties: ['color', 'width', 'height'],
};
// Astryx 0.7.17 _tables.mjs lists these wrappers as the inputs family.
const inputFamily = [
  'text-input', 'text-area', 'number-input', 'date-input', 'time-input', 'date-time-input',
  'date-range-input', 'selector', 'multi-selector', 'complex-selector', 'typeahead', 'tokenizer',
];
const containerFamily = [
  'card', 'dialog', 'drawer', 'popover', 'hover-card', 'bottom-sheet', 'selectable-card', 'clickable-card',
];

/** The direct parts an exact control-size row's named group writes, for spacing inference. */
export function editorControlSizeTargets(on) {
  if (on === 'inputs') return [...inputFamily];
  if (on === 'menus') return [...menuFamily];
  if (on === 'containers') return [...containerFamily];
  return [on];
}
const containerPaintProperties = ['background-color', 'border-color', 'border-style', 'border-width', 'box-shadow'];
// Astryx Button.tsx reads different tokens for the four resting variants.
const buttonVariantPaint = {
  primary: {backgroundColor: 'var(--color-accent)', color: 'var(--color-on-accent)'},
  secondary: {backgroundColor: 'var(--color-neutral)', color: 'var(--color-text-primary)'},
  ghost: {backgroundColor: 'transparent', color: 'var(--color-text-primary)'},
  destructive: {backgroundColor: 'var(--color-error)', color: 'var(--color-on-error)'},
};

const paintFromTokens = ([fill, text]) => ({
  backgroundColor: `var(${fill})`,
  color: `var(${text})`,
});
const badgePaintTokens = {neutral: ['--color-neutral', '--color-text-primary'], ...semantic, ...hueTokenPairs};
const avatarStatusDotPaintTokens = {
  success: ['--color-success', '--color-on-success'],
  neutral: ['--color-background-surface', '--color-text-secondary'],
  error: ['--color-error', '--color-on-error'],
};
const statusDotPaintTokens = {
  accent: ['--color-accent', '--color-on-accent'],
  neutral: ['--color-icon-secondary', '--color-background-surface'],
  ...Object.fromEntries(['success', 'warning', 'error'].map(status =>
    [status, [`--color-icon-${status}`, '--color-background-surface']],
  )),
};
const progressBarFillPaintTokens = {
  accent: ['--color-accent'],
  success: ['--color-text-success'],
  warning: ['--color-text-warning'],
  error: ['--color-text-error'],
  neutral: ['--color-text-secondary'],
  disabled: ['--color-text-secondary'],
};
const paintByVariant = {
  button: buttonVariantPaint,
  'avatar-status-dot': Object.fromEntries(Object.entries(avatarStatusDotPaintTokens).map(
    ([variant, tokens]) => [variant, paintFromTokens(tokens)],
  )),
  badge: {
    ...Object.fromEntries(Object.entries(badgePaintTokens).map(([variant, tokens]) => [variant, paintFromTokens(tokens)])),
    neutral: {
      backgroundColor: 'var(--_button-on-fill, var(--color-neutral))',
      color: 'var(--_button-fill, var(--color-text-primary))',
    },
  },
  'status-dot': Object.fromEntries(Object.entries(statusDotPaintTokens).map(([variant, tokens]) => [variant, paintFromTokens(tokens)])),
  'progress-bar-fill': Object.fromEntries(Object.entries(progressBarFillPaintTokens).map(
    ([variant, [token]]) => [variant, {backgroundColor: `var(${token})`}],
  )),
};

function colorHalf(value, mode) {
  if (typeof value !== 'string') return undefined;
  const text = value.trim();
  return splitEditorColorModes(text)?.[mode] ?? text;
}

// Astryx 0.7.17 palette/generate/mapping LIFT_PARTS: secondary text is
// lifted inside the nested controls and tinted card variants that sit on
// these grounds. The compile-time contrast fallback belongs with the
// component rules, not with the palette's token ownership.
const liftedSecondaryTextParts = [
  ['item', 'selected', '--color-accent-muted'],
  ['tree-list-item', 'selected', '--color-accent-muted'],
  ['file-input', 'mode:dropzone', '--color-accent-muted'],
  ['citation', 'variant:number', '--color-accent-muted'],
  ['segmented-control-item', 'base', '--color-neutral'],
  ...hues.map(color => ['card', `variant:${color}`, `--color-background-${color}`]),
];

function fixedColor(value) {
  return typeof value === 'string' ? readColor(value.trim()) : null;
}

function compositeOver(top, alpha, under) {
  return top.map((channel, index) => channel * alpha + under[index] * (1 - alpha));
}

function contrastRatio(first, second) {
  const luminance = rgb => {
    const channels = rgb.map(channel => Math.round(Math.max(0, Math.min(255, channel)))).map(channel => {
      const c = channel / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
  };
  const [high, low] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (high + 0.05) / (low + 0.05);
}

function tokenSide(value, mode) {
  if (Array.isArray(value)) return value[mode === 'dark' ? 1 : 0];
  return colorHalf(value, mode);
}

function drawnToken(tokens, base, token, mode) {
  let value = tokenSide(tokens?.[token], mode) ?? base?.[mode]?.[token];
  for (let index = 0; index < 6; index++) {
    const reference = /^var\(\s*(--[\w-]+)\s*\)$/.exec(String(value ?? '').trim())?.[1];
    if (!reference) break;
    value = tokenSide(tokens?.[reference], mode) ?? base?.[mode]?.[reference];
  }
  return typeof value === 'string' ? value : undefined;
}

function baseLiftedText(base, target, key, mode) {
  const block = base?.components?.[target]?.[key];
  const own = block?.['--color-text-secondary'] ?? block?.[`@${mode}`]?.['--color-text-secondary'];
  return colorHalf(own, mode) ?? base?.[mode]?.['--color-text-secondary'];
}

function rowReachesLiftedPart(row, target) {
  if (row?.on === target) return true;
  if (row?.on === 'containers' && containerFamily.includes(target)) return true;
  if (row?.on === 'inputs' && inputFamily.includes(target)) return true;
  if (row?.on === 'checks' && checkFamily.includes(target)) return true;
  return false;
}

function rowWritesLiftedBlock(row, target, key, mode) {
  if (row?.source !== 'token' || row.thing !== '--color-text-secondary' || row.on == null || row.state) return false;
  if (row.mode && row.mode !== mode) return false;
  return rowReachesLiftedPart(row, target) && (row.when ?? 'base') === key;
}

// Apply the fixed editor's nested-control secondary-text adjustment. A
// palette lift is already contrast-checked by the palette mapper. Without a
// palette, an exact whole-theme secondary color still reaches these nested
// blocks only where it reads at 4.5:1 on the tinted ground over its surface;
// otherwise the base lift is kept for that mode. Exact part settings then
// win in the lifted block, as they do upstream.
function reconnectLiftedSecondaryText(components, base, rows, tokens) {
  const exactText = {};
  for (const row of rows ?? []) {
    if (row?.source === 'token' && row.thing === '--color-text-secondary' && row.on == null && row.when == null && row.state == null) {
      for (const mode of ['light', 'dark']) if (!row.mode || row.mode === mode) exactText[mode] = row.value;
    }
  }
  for (const [target, key, ground] of liftedSecondaryTextParts) {
    if (!Object.hasOwn(parts, target)) continue;
    const existingBlock = components[target]?.[key];
    const generatedLight = existingBlock?.['@light']?.['--color-text-secondary'];
    const generatedDark = existingBlock?.['@dark']?.['--color-text-secondary'];
    let lift = generatedLight && generatedDark
      ? {light: {color: generatedLight}, dark: {color: generatedDark}}
      : null;
    if (!lift && Object.keys(exactText).length) {
      const at = mode => {
        const exact = exactText[mode];
        if (exact == null) return baseLiftedText(base, target, key, mode);
        const fill = fixedColor(drawnToken(tokens, base, ground, mode));
        const under = fixedColor(drawnToken(tokens, base, '--color-background-surface', mode));
        const text = fixedColor(colorHalf(exact, mode));
        if (!fill || !under || !text) return exact;
        const seen = compositeOver(fill.rgb, fill.alpha, under.rgb);
        const fallback = baseLiftedText(base, target, key, mode);
        const back = fixedColor(fallback);
        const exactRatio = contrastRatio(text.rgb, seen);
        return exactRatio >= 4.5 || !back || contrastRatio(back.rgb, seen) <= exactRatio
          ? exact
          : fallback;
      };
      lift = {light: {color: at('light')}, dark: {color: at('dark')}};
    }
    if (!lift) continue;
    const value = {...lift};
    for (const row of rows ?? []) {
      if (row?.source !== 'token' || row.thing !== '--color-text-secondary' || row.on == null || row.when != null || row.state != null) continue;
      if (!rowReachesLiftedPart(row, target)) continue;
      for (const mode of ['light', 'dark']) if (!row.mode || row.mode === mode) value[mode] = {color: row.value};
    }
    if (!value.light?.color || !value.dark?.color) continue;
    const block = (components[target] ??= {})[key] ??= {};
    if (block['--color-text-secondary'] == null) {
      block['--color-text-secondary'] = `light-dark(${value.light.color}, ${value.dark.color})`;
    }
    // The settings compiler's intermediate mode blocks are folded into the
    // fixed light-dark() form. Mode rows written directly on this same block
    // stay nested and still win in their mode.
    for (const mode of ['light', 'dark']) {
      const modeBlock = block[`@${mode}`];
      if (modeBlock?.['--color-text-secondary'] === value[mode].color &&
          !(rows ?? []).some(row => rowWritesLiftedBlock(row, target, key, mode))) {
        delete modeBlock['--color-text-secondary'];
      }
      if (modeBlock && !Object.keys(modeBlock).length) delete block[`@${mode}`];
    }
  }
}

export function reconnectEditorColorRoles(components, base, roles, modes, rows, tokens) {
  reconnectLiftedSecondaryText(components, base, rows, tokens);
  if (!roles.size) return;
  const accentTokens = ['--color-accent', '--color-text-accent', '--color-icon-accent'];
  const literal = (value, mode) => readColor(colorHalf(value, mode) ?? '');
  const sameColor = (first, second) => first && second && first.alpha === second.alpha &&
    first.rgb.every((channel, index) => channel === second.rgb[index]);
  for (const [part, scopes] of Object.entries(base.components ?? {})) {
    if (!Object.hasOwn(parts, part)) continue;
    for (const [key, look] of Object.entries(scopes)) {
      if (!look || (key !== 'base' && !/^[\w-]+:[\w-]+$/.test(key))) continue;
      const set = (property, value) => {
        const generated = components[part]?.[key];
        const direct = rows.some(row => row.on === part && !row.state && (row.when ?? 'base') === key &&
          (property.startsWith('--')
            ? row.source === 'token' && row.thing === property
            : row.source === 'property' && (kebab(row.thing) === kebab(property) ||
              property === 'backgroundColor' && kebab(row.thing) === 'background')));
        if (direct || generated?.[property] != null ||
            property === 'backgroundColor' && generated?.background != null ||
            property === 'borderColor' && generated?.border != null) return;
        ((components[part] ??= {})[key] ??= {})[property] = value;
      };
      const variant = /^variant:(accent|info|success|warning|error)$/.exec(key)?.[1];
      const paint = variant && roles.has(variant) ? paintByVariant[part]?.[variant] : undefined;
      for (const [property, core] of Object.entries(paint ?? {})) {
        const value = look[property];
        if (typeof value !== 'string') continue;
        const reference = /^var\(\s*(--[\w-]+)\s*\)$/.exec(value.trim())?.[1];
        if (!reference) {
          if (modes.every(mode => literal(value, mode))) set(property, core);
          continue;
        }
        if (new RegExp(`-${variant}(-|$)`).test(reference)) continue;
        const candidates = property === 'color'
          ? [`--color-on-${variant}-muted`, `--color-text-${variant}`, `--color-on-${variant}`]
          : [`--color-${variant}-muted`, `--color-${variant}`];
        const equivalent = candidates.map(token => ({
          token,
          matches: modes.filter(mode => base[mode]?.[token] != null &&
            String(base[mode][token]).toLowerCase() === String(base[mode]?.[reference] ?? '').toLowerCase()).length,
        })).filter(candidate => candidate.matches).sort((a, b) => b.matches - a.matches)[0];
        set(property, equivalent ? `var(${equivalent.token})` : core);
      }
      for (const [property, value] of Object.entries(look)) {
        const role = /^--color-(?:on-)?(accent|info|success|warning|error)(?:-[\w-]+)?$/.exec(property)?.[1];
        if (!role || !roles.has(role) || typeof value !== 'string') continue;
        const reference = /^var\(\s*(--[\w-]+)\s*\)$/.exec(value.trim())?.[1];
        if (!reference || reference === property) continue;
        const own = tokens[property];
        if (Array.isArray(own)) set(property, `light-dark(${own[0]}, ${own[1]})`);
        else if (typeof own === 'string') set(property, own);
      }
      if (roles.has('accent')) {
        for (const [property, token] of [['color', '--color-text-accent'], ['backgroundColor', '--color-accent'], ['borderColor', '--color-accent']]) {
          const value = look[property];
          if (typeof value !== 'string' || components[part]?.[key]?.[property] != null) continue;
          if (modes.every(mode => accentTokens.some(accent => sameColor(literal(value, mode), literal(base[mode]?.[accent], mode))))) {
            set(property, `var(${token})`);
          }
        }
      }
    }
  }
}

function readVariantPaint(base, target, variant, property, mode, state) {
  const block = base?.[target]?.[`variant:${variant}`];
  const layers = [block?.[`@${mode}`], block];
  const candidates = property === 'backgroundColor' ? [property, 'background'] : [property];
  for (const layer of layers) {
    const styles = state ? layer?.[`:${state}`] : layer;
    for (const candidate of candidates) {
      const value = colorHalf(styles?.[candidate], mode);
      if (value != null) return value;
    }
  }
  return state ? undefined : paintByVariant[target][variant][property];
}

function coveringBackground(scopes) {
  for (const scope of scopes) {
    const values = Object.entries(scope ?? {})
      .filter(([key, value]) => (key === 'background' || key === 'backgroundImage') && typeof value === 'string');
    if (values.length) {
      const [key, value] = values.at(-1);
      return backgroundImageCoversColor({[key]: value}) ? value : undefined;
    }
  }
}

function backgroundScopes(generated, inherited, mode, selector, authored) {
  const blocks = [authored?.[`@${mode}`], authored, generated?.[`@${mode}`], generated, inherited?.[`@${mode}`], inherited];
  return selector ? [...blocks.map(block => block?.[selector]), ...blocks] : blocks;
}

export function collectEditorAuthoredBackgrounds(layers) {
  const captured = Object.create(null);
  function read(destination, style) {
    for (const [key, value] of Object.entries(style ?? {})) {
      if ((key === 'background' || key === 'backgroundImage') && typeof value === 'string') {
        delete destination[key];
        destination[key] = value;
      } else if ((key.startsWith(':') || key === '@light' || key === '@dark') &&
          value && typeof value === 'object' && !Array.isArray(value)) {
        const children = {};
        read(children, value);
        if (Object.keys(children).length) read(destination[key] ??= {}, children);
      }
    }
  }
  for (const layer of layers) {
    for (const [target, scopes] of Object.entries(layer ?? {})) {
      if (!Object.hasOwn(parts, target)) continue;
      for (const [key, style] of Object.entries(scopes ?? {})) {
        const own = {};
        read(own, style);
        if (Object.keys(own).length) read((captured[target] ??= Object.create(null))[key] ??= {}, own);
      }
    }
  }
  return captured;
}

// One half of a light-dark() pair (1 light, 2 dark), or the value itself
// (the fixed halfOf).
function halfOfPair(value, side) {
  const inner = /^light-dark\((.*)\)$/s.exec(String(value).trim())?.[1];
  const halves = inner == null ? [] : splitTop(inner, ',');
  return halves.length === 2 ? halves[side - 1].trim() : String(value).trim();
}

// The value a variant of a part shows for a color property where the theme
// sets none of its own (the fixed exactVariantValue): the base theme's rule
// for that variant (in the state, else at rest), else Core's census, else
// transparent for a background Core never paints; null for a text color
// Core never sets.
function exactVariantValue(input, baseComponents, target, css, name, state, stateOnly = false) {
  const kebabs = css === 'background-color' ? ['background-color', 'background'] : [css];
  const props = kebabs.map(camel);
  const steps = state ? (stateOnly ? [state] : [state, undefined]) : [undefined];
  const scopes = baseComponents?.[target];
  for (const st of steps) {
    for (const prop of props) {
      const key = `variant:${name}`;
      const block = scopes?.[key];
      const found = st
        ? block?.[`:${st}`]?.[prop] ?? scopes?.[`${key}+${st}`]?.[prop]
        : block?.[prop];
      if (typeof found === 'string') return found;
    }
  }
  for (const st of steps) {
    for (const prop of kebabs) {
      const at = input.map[target]?.at?.[prop];
      for (const [key, val] of Object.entries(at ?? {})) {
        const [attrs, cond = ''] = key.split(' ');
        if (!attrs.split(',').includes(`variant=${name}`)) continue;
        if (st ? cond.includes(`:${st}`) : cond === '') return val;
      }
    }
  }
  if (stateOnly) return null;
  return css === 'background-color' ? 'transparent' : css === 'color' ? null : 'currentcolor';
}

// A color for one mode on a part whose variants each have their own (the
// fixed putComp variant split): each variant's rule (in the state, for a
// state setting) gets the color in its block for that mode, so no variant
// takes another's and the other mode stays as it was. The part's own rule
// is left alone.
function writeVariantModeSplit({
  components, baseComponents, compileNotes, rows = [], property, mode, value,
  interaction, target, state, rowOn, rowThing,
}) {
  const input = editorPropertyChecksInput();
  const cssKebab = kebab(property) === 'background' ? 'background-color' : kebab(property);
  const css = camel(cssKebab);
  const family = [css, ...(css === 'backgroundColor' ? ['background'] : [])];
  const keyed = interaction?.keyed ? [...interaction.keyed] : [];
  const selector = interaction?.selector;
  const names = [...new Set([
    ...(censusVariantValues(input, target).variant ?? []),
    ...(input.map[target]?.attrs?.variant ?? []),
  ])];
  const scopes = components[target] ??= {};
  for (const name of names) {
    const x = exactVariantValue(input, baseComponents, target, cssKebab, name, state);
    const variantKey = [`variant:${name}`, ...keyed].join('+');
    const variantBlock = scopes[variantKey] ??= {};
    // A variant whose own background is an image (a gradient) keeps it: one
    // mode's color is not written there, and the result says so.
    const image = family.map(prop => variantBlock[prop])
      .find(v => typeof v === 'string' && /gradient\(|url\(/i.test(v));
    if (image) {
      compileNotes?.add(`${target} variant:${name} keeps its own background image (${image}), so the ${mode} color is not written there`);
      continue;
    }
    const modeStyles = variantBlock[`@${mode}`] ??= {};
    const targetStyle = selector ? (modeStyles[selector] ??= {}) : modeStyles;
    for (const prop of family) delete targetStyle[prop];
    targetStyle[css] = value;
    // A resting color on the variant's rule in this mode would also hide
    // the hover the variant shows unset in this mode: that hover is written
    // back there as it was, unless a hover setting of the theme's own gives
    // it one.
    if (!state && !(rows ?? []).some(y =>
      y?.on === rowOn && y.state === 'hover' &&
      (kebab(String(y.thing ?? '')) === 'background' ? 'background-color' : kebab(String(y.thing ?? ''))) === cssKebab &&
      y.source === 'property'
    )) {
      const hover = exactVariantValue(input, baseComponents, target, cssKebab, name, 'hover', true);
      if (hover != null && hover !== x) {
        const hoverStyle = (variantBlock[`@${mode}`] ??= {})[':hover'] ??= {};
        hoverStyle[css] ??= halfOfPair(hover, mode === 'light' ? 1 : 2);
      }
    }
  }
}

function writeVariantModePaint({
  components, baseComponents, compileNotes, rows = [], property, mode, value,
  interaction, rootMode, target, authoredBackgrounds,
}) {
  const selector = interaction?.selector;
  const stateKey = [...(interaction?.keys ?? [])].sort().join('+');
  const variants = components[target] ??= {};
  const sameProperty = row => {
    if (row?.source !== 'property' || row.on !== target || typeof row.thing !== 'string') return false;
    const name = camel(kebab(row.thing));
    return name === property || property === 'backgroundColor' && ['background', 'backgroundImage'].includes(name);
  };
  const authoredHover = rows.some(row => row?.state === 'hover' && sameProperty(row));
  if (property === 'backgroundColor') {
    const plainImage = coveringBackground(backgroundScopes(
      variants.base, baseComponents?.[target]?.base, mode, selector, authoredBackgrounds?.[target]?.base,
    ));
    if (plainImage) {
      compileNotes?.add(`${target}'s own background is an image (${plainImage}) over its ${mode} color.`);
    }
  }
  for (const variant of Object.keys(paintByVariant[target])) {
    const key = `variant:${variant}`;
    if (rows.some(row => {
      if (row?.when !== key || !sameProperty(row)) return false;
      const rowState = typeof row.state === 'string' ? row.state.split('+').sort().join('+') : '';
      const fixedColor = typeof row.value === 'string' && Boolean(readColor(row.value.trim()));
      const rowMode = row.mode ?? (fixedColor ? rootMode : undefined);
      return rowState === stateKey && (!rowMode || rowMode === mode);
    })) continue;
    const block = variants[key] ??= {};
    const inherited = baseComponents?.[target]?.[key];
    const modeKey = `@${mode}`;
    if (property === 'backgroundColor') {
      const image = coveringBackground(backgroundScopes(block, inherited, mode, selector, authoredBackgrounds?.[target]?.[key]));
      if (image) {
        compileNotes?.add(`${target} ${key} keeps its own background image (${image}), so the ${mode} color is not written there`);
        continue;
      }
    }
    const styles = block[modeKey] ??= {};
    const paint = selector ? styles[selector] ??= {} : styles;
    if (property === 'backgroundColor') setModeBackground(paint, property, value);
    else paint[property] = value;
    if (selector || authoredHover) continue;
    const rest = readVariantPaint(baseComponents, target, variant, property, mode);
    const hover = readVariantPaint(baseComponents, target, variant, property, mode, 'hover');
    // Core paints no separate hover color for these variants. The Button
    // overlay is an image. Restore only an inherited hover color.
    if (hover != null && hover !== rest) {
      const hoverStyle = styles[':hover'] ??= {};
      hoverStyle[property] ??= hover;
    }
  }
}
const interactiveCardParts = ['selectable-card', 'clickable-card'];
const paddingEdges = ['block-start', 'block-end', 'inline-start', 'inline-end'];

function paddingSides(property, value, direction) {
  const css = /^(?:initial|unset|inherit|revert(?:-layer)?)$/i.test(value.trim()) ? 'initial' : value.trim();
  const length = item =>
    /^[+-]?(?:\d*\.\d+|\d+)(?:e[+-]?\d+)?$/i.test(item) && Number(item) === 0 ? '0px' : item;
  const [a, b = a, c = a, d = b] = splitTop(css, ' ').map(length);
  const left = direction === 'ltr' ? 'inline-start' : 'inline-end';
  const right = direction === 'ltr' ? 'inline-end' : 'inline-start';
  if (property === 'padding') return {'block-start': a, [right]: b, 'block-end': c, [left]: d};
  if (property === 'paddingBlock') return {'block-start': a, 'block-end': b};
  if (property === 'paddingInline') return {'inline-start': a, 'inline-end': b};
  const side = {
    paddingTop: 'block-start', paddingBottom: 'block-end', paddingLeft: left, paddingRight: right,
    paddingBlockStart: 'block-start', paddingBlockEnd: 'block-end',
    paddingInlineStart: 'inline-start', paddingInlineEnd: 'inline-end',
  }[property];
  return side ? {[side]: length(css)} : {};
}

function ownsPaddingSide(block, prefix, side) {
  if (!block) return false;
  if (block[`${prefix}-${side}`] != null) return true;
  const name = camel(`padding-${side}`);
  return typeof block.padding === 'string' || typeof block[name] === 'string' ||
    (side.startsWith('inline') && typeof block.paddingInline === 'string') ||
    (side.startsWith('block') && typeof block.paddingBlock === 'string') ||
    (side === 'block-start' && typeof block.paddingTop === 'string') ||
    (side === 'block-end' && typeof block.paddingBottom === 'string');
}

const inheritedSidePairs = /^(?:(padding|margin)-(block|inline)|border-(block|inline)-(color|style|width))$/;
const inheritedSideBox = /^border-(color|style|width)$/;

function expandInheritedSideLonghand(property, value) {
  const pair = inheritedSidePairs.exec(property);
  const box = inheritedSideBox.exec(property);
  if (!pair && !box) return null;
  const words = splitTop(value.trim(), ' ');
  if (pair && words.length >= 1 && words.length <= 2) {
    const [, kind, axis, borderAxis, type] = pair;
    const names = ['start', 'end'].map(side => kind ? `${kind}-${axis}-${side}` : `border-${borderAxis}-${side}-${type}`);
    return [[names[0], words[0]], [names[1], words[1] ?? words[0]]];
  }
  if (box && words.length >= 1 && words.length <= 4) {
    const [top, right = top, bottom = top, left = right] = words;
    return ['top', 'right', 'bottom', 'left'].map((side, index) =>
      [`border-${side}-${box[1]}`, [top, right, bottom, left][index]]);
  }
  return null;
}

export function preserveEditorLonghandOrder(components, inherited) {
  function expand(block, base) {
    const earlier = [];
    const output = {};
    for (const [key, value] of Object.entries(block)) {
      if (value && typeof value === 'object' && (key.startsWith(':') || key === '@light' || key === '@dark')) {
        output[key] = expand(value, base?.[key]);
        continue;
      }
      const name = kebab(key);
      const covered = earlier.some(property => property === 'padding' && name.startsWith('padding-') ||
        property === 'margin' && name.startsWith('margin-') ||
        property === 'border' && name.startsWith('border-') ||
        /^border-(?:color|style|width)$/.test(property) &&
          /^border-(?:block|inline)-(?:color|style|width)$/.test(name) &&
          name.endsWith(property.slice('border'.length)));
      const sides = covered && typeof value === 'string' && typeof base?.[key] === 'string'
        ? expandInheritedSideLonghand(name, value)
        : null;
      earlier.push(name);
      for (const [property, side] of sides ?? [[name, value]]) {
        const emitted = sides ? camel(property) : key;
        delete output[emitted];
        output[emitted] = side;
      }
    }
    return output;
  }
  for (const [target, rules] of Object.entries(components)) {
    if (!inherited?.[target]) continue;
    for (const [key, block] of Object.entries(rules)) {
      if (inherited[target][key]) rules[key] = expand(block, inherited[target][key]);
    }
  }
}

export function isEditorPaddingSetting(row) {
  return row?.source === 'property' && typeof row.thing === 'string' && row.on != null &&
    derivedContainerPaddingProperties.includes(kebab(row.thing));
}

function authoredPaddingSides(part, style, direction) {
  const owner = interactiveCardParts.includes(part) ? 'card' : part;
  const prefix = `--astryx-${owner}-padding`;
  const sides = new Set();
  for (const [property, value] of Object.entries(style ?? {})) {
    if (typeof value !== 'string' && typeof value !== 'number') continue;
    if (derivedContainerPaddingProperties.includes(kebab(property))) {
      for (const side of Object.keys(paddingSides(camel(kebab(property)), String(value), direction))) sides.add(side);
    } else if (property === prefix) {
      for (const side of paddingEdges) sides.add(side);
    } else if (property === `${prefix}-inline`) {
      sides.add('inline-start');
      sides.add('inline-end');
    } else if (property.startsWith(prefix + '-')) {
      sides.add(property.slice(prefix.length + 1));
    }
  }
  return sides;
}

/** Record only explicitly authored padding, before Vue merges inheritance. */
export function collectEditorAuthoredPadding(layers, expandPadding) {
  const entries = new Map();
  const variants = new Map();
  for (const layer of layers) {
    for (const [part, scopes] of Object.entries(layer ?? {})) {
      if (!Object.hasOwn(parts, part)) continue;
      for (const [scope, block] of Object.entries(scopes ?? {})) {
        const key = scope.split('+').sort().join('+');
        if (scope !== 'base' && !scope.includes('+') && derivedContainerPaddingTargets.has(part)) {
          const id = JSON.stringify([part, key, '@padding-fallback']);
          variants.set(id, {...variants.get(id), ...block});
        }
        const pseudos = [['', block], ...Object.entries(block ?? {}).filter(([name]) => name.startsWith(':'))];
        for (const [pseudo, style] of pseudos) {
          for (const direction of ['ltr', 'rtl']) {
            const sides = authoredPaddingSides(part, style, direction);
            if (!sides.size) continue;
            const id = JSON.stringify([part, key, pseudo, direction]);
            const seen = entries.get(id) ?? new Set();
            for (const side of sides) seen.add(side);
            entries.set(id, seen);
          }
        }
      }
    }
  }
  for (const [id, block] of variants) {
    const [part] = JSON.parse(id);
    const prefix = `--astryx-${part}-padding`;
    const declarations = Object.entries(block).filter(([, value]) =>
      typeof value === 'string' || typeof value === 'number',
    ).map(([property, value]) => [property, String(value)]);
    const emitted = new Map(expandPadding(part, declarations));
    // The author's per-side token already wins by selector specificity.
    // Clear a base variable only when the author draws via a broader token.
    const ownsWhole = emitted.has(prefix);
    const ownsPair = emitted.has(`${prefix}-inline`);
    const sides = ownsWhole ? paddingEdges : ownsPair ? paddingEdges.slice(2) : [];
    const fallback = sides.filter(side => !emitted.has(`${prefix}-${side}`));
    if (ownsWhole && !ownsPair) fallback.push('inline-pair');
    if (fallback.length) entries.set(id, new Set(fallback));
  }
  return Object.fromEntries([...entries].map(([id, sides]) => [id, [...sides].sort()]));
}

function authorPaddingAt(authoredPadding, part, key, selector, direction) {
  const scope = key.split('+').sort().join('+');
  const combined = [...new Set([
    selector ?? '',
    `${selector ?? ''}:dir(${direction})`,
    `:dir(${direction})${selector ?? ''}`,
    `${selector ?? ''}:where(:dir(${direction}))`,
    `:where(:dir(${direction}))${selector ?? ''}`,
  ])];
  return new Set(combined.flatMap(pseudo =>
    authoredPadding?.[JSON.stringify([part, scope, pseudo, direction])] ?? [],
  ));
}

function editorPaddingDirection(key, selector, direction) {
  const dir = `:dir(${direction})`;
  return key === 'base' && !selector ? `:where(${dir})` : `${selector ?? ''}${dir}`;
}

function paddingAncestor(on, key, selector) {
  const attributes = key === 'base' ? '' : key.split('+').map(condition => {
    const [axis, setting = axis] = condition.split(':');
    return `[data-${kebab(axis)}="${setting}"]`;
  }).join('');
  return `.astryx-${on}${attributes}${selector ?? ''}`;
}

export function applyAuthoredVariantPadding(components, authoredPadding) {
  for (const [id, sides] of Object.entries(authoredPadding ?? {})) {
    const [part, key, scope] = JSON.parse(id);
    if (scope !== '@padding-fallback') continue;
    const target = components[part];
    const base = target?.base;
    if (!base) continue;
    const prefix = `--astryx-${part}-padding`;
    for (const direction of ['ltr', 'rtl']) {
      const dir = `:dir(${direction})`;
      const baseDir = editorPaddingDirection('base', undefined, direction);
      for (const side of sides) {
        const pair = side === 'inline-pair';
        const token = `${prefix}-${pair ? 'inline' : side}`;
        const generated = pair
          ? base[token] != null || typeof base.paddingInline === 'string' || typeof base.padding === 'string'
          : ownsPaddingSide(base, prefix, side);
        if (!generated && base[baseDir]?.[token] == null) continue;
        const rule = (target[key] ??= {});
        (rule[dir] ??= {})[token] ??= 'initial';
      }
    }
  }
}

export function orderEditorPaddingRules(components) {
  for (const target of Object.keys(components)) {
    const blocks = components[target];
    if (!blocks || !Object.values(blocks).some(block => Object.entries(block).some(([key, style]) =>
      key.startsWith(':') && style && typeof style === 'object' &&
      Object.keys(style).some(property => /^--astryx-.*-padding(?:-|$)/.test(property) ||
        derivedContainerPaddingProperties.includes(kebab(property))),
    ))) continue;
    const variantOrder = key => key === 'base' ? 0 : /^variant:[^+]+$/.test(key) ? 1 : 2;
    const pseudoOrder = key => {
      if (!key.startsWith(':')) return 0;
      if (key.startsWith(':where(.astryx-') && key.includes(' *)')) return 1;
      if (/^:(where\(:)?dir\(/.test(key)) return 2;
      return 3;
    };
    components[target] = Object.fromEntries(Object.entries(blocks)
      .sort(([a], [b]) => variantOrder(a) - variantOrder(b))
      .map(([key, block]) => [key, Object.fromEntries(Object.entries(block)
        .sort(([a], [b]) => pseudoOrder(a) - pseudoOrder(b)))]));
  }
}

function writeOwnBoxPadding({styles, targetStyle, authoredPadding, on, key, selector, property, value, compileNotes}) {
  const directions = ['ltr', 'rtl'];
  const ownership = directions.map(direction => authorPaddingAt(authoredPadding, on, key, selector, direction));
  if (ownership.every(sides => sides.size === 0)) return false;

  const physical = {
    'block-start': 'top', 'block-end': 'bottom', 'inline-start': 'left', 'inline-end': 'right',
  };
  const byProperty = Object.entries(paddingSides(property, value, 'ltr'));
  for (const [side, parsed] of byProperty) {
    const length = /^(?:initial|unset|inherit|revert(?:-layer)?)$/i.test(value.trim()) ? value : parsed;
    const physicalSide = property === 'padding' ? physical[side] : /^padding(Top|Right|Bottom|Left)$/.test(property)
      ? kebab(property).slice('padding-'.length) : undefined;
    const css = camel(`padding-${physicalSide ?? side}`);
    const held = directions.map((direction, index) => {
      const [logical] = Object.keys(paddingSides(css, length, direction));
      return ownership[index].has(logical);
    });
    if (held.some(Boolean)) {
      compileNotes?.add(`${on}${key === 'base' ? '' : ' ' + key} keeps the ${kebab(css)} set in its theme source.`);
    }
    if (held.every(Boolean)) continue;
    for (const [index, direction] of directions.entries()) {
      if (held[index]) continue;
      const directionKey = editorPaddingDirection(key, selector, direction);
      const rule = styles[directionKey];
      if (!rule) continue;
      const [covered] = Object.keys(paddingSides(css, length, direction));
      for (const [previous, earlier] of Object.entries(rule)) {
        const priorSides = typeof earlier === 'string'
          ? Object.keys(paddingSides(camel(kebab(previous)), earlier, direction)) : [];
        if (priorSides.length === 1 && priorSides[0] === covered) {
          delete rule[previous];
        }
      }
      if (!Object.keys(rule).length) delete styles[directionKey];
    }
    if (held.every(owned => !owned)) {
      delete targetStyle[css];
      targetStyle[css] = length;
      continue;
    }
    const rule = editorPaddingDirection(key, selector, directions[held[0] ? 1 : 0]);
    (styles[rule] ??= {})[css] = length;
  }
  return true;
}

function writeWholeBoxPaddingSides(styles, targetStyle, key, selector, property, value) {
  const physical = {'block-start': 'paddingTop', 'block-end': 'paddingBottom'};
  for (const [side, length] of Object.entries(paddingSides(property, value, 'ltr'))) {
    if (physical[side]) {
      delete targetStyle[physical[side]];
      targetStyle[physical[side]] = length;
      continue;
    }
    for (const direction of ['ltr', 'rtl']) {
      const rule = editorPaddingDirection(key, selector, direction);
      const left = (side === 'inline-start') === (direction === 'ltr');
      (styles[rule] ??= {})[left ? 'paddingLeft' : 'paddingRight'] = length;
    }
  }
}

function writeDirectionalPadding({
  components, baseComponents, authoredPadding, compileNotes, on, owner, key, styles, selector, declarations,
}) {
  const prefix = `--astryx-${owner}-padding`;
  const needsReset = on !== owner || key !== 'base' || selector != null;
  const ownerBase = needsReset ? ((components[owner] ??= {}).base ??= {}) : undefined;
  for (const direction of ['ltr', 'rtl']) {
    const ruleKey = editorPaddingDirection(key, selector, direction);
    const resetKey = `:where(${paddingAncestor(on, key, selector)} *):where(:dir(${direction}))`;
    const owned = authorPaddingAt(authoredPadding, on, key, selector, direction);
    const authoredBase = authorPaddingAt(authoredPadding, owner, 'base', undefined, direction);
    for (const [property, value] of declarations) {
      for (const [side, length] of Object.entries(paddingSides(property, value, direction))) {
        if (owned.has(side)) {
          compileNotes?.add(`${on}${key === 'base' ? '' : ' ' + key} keeps the padding set in its theme source (${side} in ${direction.toUpperCase()}).`);
          continue;
        }
        const token = `${prefix}-${side}`;
        (styles[ruleKey] ??= {})[token] = length;
        if (ownerBase && !authoredBase.has(side) && !ownsPaddingSide(ownerBase, prefix, side) &&
            !ownsPaddingSide(baseComponents?.[owner]?.base, prefix, side)) {
          (ownerBase[resetKey] ??= {})[token] = 'initial';
        }
      }
    }
  }
}

// ---------------------------------------------------------------------------
// The fixed editor's padding model (Astryx 0.7.17 compileTheme's padQueue and
// emitPadding): every padding setting on a part whose padding Core writes to
// one variable per side (the derived registry's container expansion, and the
// card a clickable or selectable card is drawn by) is queued as the rows are
// written and resolved once, after every setting. Each scope's settings, in
// the order they were made, resolve to the four logical sides for each
// direction (a physical left is the inline-start in a left-to-right box and
// the inline-end in a right-to-left one; the padding shorthand is physical
// too). A side the same in both directions is written in the scope's own
// block, one that differs in a rule for each direction. On the part's own
// plain rule the sides go as logical longhands, which Core lowers to the
// variables together with the base theme's padding; anywhere narrower they
// go to the side variables themselves, and a plain one of the part inside
// the narrower selector is reset to its own fallback.
// ---------------------------------------------------------------------------

// A side as CSS reads it inside calc(): a bare 0 is no length (the fixed
// emitPadding's length()).
function paddingSideLength(value) {
  const text = String(value).trim();
  return /^[+-]?(?:\d*\.\d+|\d+)(?:[eE][+-]?\d+)?$/.test(text) && Number(text) === 0 ? '0px' : text;
}

// The padding sides one queued row resolves to in each direction, with each
// side's value (the fixed emitPadding row resolution).
function paddingQueueRowSides(property, value, direction) {
  const prop = kebab(property);
  const raw = String(value).trim();
  // initial and unset leave the variable without a value, so the part takes
  // Core's own default for it.
  const css = /^(?:initial|unset|inherit|revert(?:-layer)?)$/i.test(raw) ? 'initial' : raw;
  const words = splitTop(css, ' ').map(paddingSideLength);
  const one = paddingSideLength(css);
  const left = direction === 'ltr' ? 'inline-start' : 'inline-end';
  const right = direction === 'ltr' ? 'inline-end' : 'inline-start';
  const out = {};
  if (prop === 'padding') {
    const [top, r = top, bottom = top, l = r] = words;
    out['block-start'] = top;
    out[right] = r;
    out['block-end'] = bottom;
    out[left] = l;
  } else if (prop === 'padding-block') {
    out['block-start'] = words[0];
    out['block-end'] = words[1] ?? words[0];
  } else if (prop === 'padding-inline') {
    out['inline-start'] = words[0];
    out['inline-end'] = words[1] ?? words[0];
  } else if (prop === 'padding-top') out['block-start'] = one;
  else if (prop === 'padding-bottom') out['block-end'] = one;
  else if (prop === 'padding-left') out[left] = one;
  else if (prop === 'padding-right') out[right] = one;
  else {
    const side = prop.slice('padding-'.length);
    if (/^(?:block|inline)-(?:start|end)$/.test(side)) out[side] = one;
  }
  return out;
}

// The variables Core writes on a part's plain rule for the padding it
// holds, as Core lowers the padding properties there (the fixed
// basePaddingVars): the whole padding when the four sides are equal, else
// each side given (an inline pair as one).
function basePaddingVars(owner, block, inherited, authoredPadding) {
  const prefix = `--astryx-${owner}-padding`;
  const keys = [];
  for (const layer of [inherited ?? {}, block ?? {}]) {
    for (const [key, value] of Object.entries(layer)) {
      if (typeof value === 'string') keys.push([key, value]);
    }
  }
  const resolved = {};
  for (const [key, value] of keys) {
    const words = splitTop(value.trim(), ' ');
    if (key === 'padding') {
      resolved.bs = words[0];
      resolved.in = words[1] ?? words[0];
      resolved.be = words[2] ?? words[0];
      delete resolved.is;
      delete resolved.ie;
    } else if (key === 'paddingBlock') {
      resolved.bs = words[0];
      resolved.be = words[1] ?? words[0];
    } else if (key === 'paddingInline') {
      if (words.length > 1) [resolved.is, resolved.ie] = words;
      else resolved.in = words[0];
    } else if (key === 'paddingTop' || key === 'paddingBlockStart') resolved.bs = value;
    else if (key === 'paddingBottom' || key === 'paddingBlockEnd') resolved.be = value;
    else if (key === 'paddingInlineStart') resolved.is = value;
    else if (key === 'paddingInlineEnd') resolved.ie = value;
  }
  const out = new Set(Object.keys(block ?? {}).filter(key => key.startsWith(prefix)));
  const is = resolved.is ?? resolved.in;
  const ie = resolved.ie ?? resolved.in;
  if (is != null && is === ie && resolved.bs === is && resolved.be === is) out.add(prefix);
  else {
    if (resolved.is != null || resolved.ie != null) {
      if (is != null) out.add(`${prefix}-inline-start`);
      if (ie != null) out.add(`${prefix}-inline-end`);
    } else if (resolved.in != null) out.add(`${prefix}-inline`);
    if (resolved.bs != null) out.add(`${prefix}-block-start`);
    if (resolved.be != null) out.add(`${prefix}-block-end`);
  }
  for (const direction of ['ltr', 'rtl']) {
    for (const side of authorPaddingAt(authoredPadding, owner, 'base', undefined, direction)) {
      out.add(`${prefix}-${side}`);
    }
  }
  return out;
}

/**
 * The fixed emitPadding: resolve each scope's queued padding rows to the
 * four logical sides per direction and write the variables the part's box
 * reads, lowered to logical longhands on the part's own plain rule, with a
 * plain part inside a narrower selector reset to its own fallback.
 */
export function emitEditorPaddingQueue(components, queue, {baseComponents, authoredPadding, compileNotes} = {}) {
  if (!queue?.length) return;
  const groups = new Map();
  for (const entry of queue) {
    const id = `${entry.target}\0${entry.key}\0${entry.selector ?? ''}`;
    let group = groups.get(id);
    if (!group) {
      group = {target: entry.target, owner: entry.owner, key: entry.key, selector: entry.selector, keyed: entry.keyed ?? [], entries: []};
      groups.set(id, group);
    }
    group.entries.push(entry);
  }
  // The side variables written on a narrower selector, by owner, with that
  // selector: they inherit, so a plain one of the part inside is reset to
  // its own fallback below.
  const narrow = new Map();
  for (const group of groups.values()) {
    const {target, owner, key, selector, keyed} = group;
    const prefix = `--astryx-${owner}-padding`;
    const scoped = target !== owner || key !== 'base' || selector != null;
    const side = {ltr: {}, rtl: {}};
    for (const entry of group.entries) {
      for (const direction of ['ltr', 'rtl']) {
        Object.assign(side[direction], paddingQueueRowSides(entry.property, entry.value, direction));
      }
    }
    // The own source's padding on the same rule wins on the sides it sets;
    // the editor's other sides still apply.
    const ownedByDirection = {};
    for (const direction of ['ltr', 'rtl']) {
      ownedByDirection[direction] = authorPaddingAt(authoredPadding, target, key, selector, direction);
    }
    if (!(ownedByDirection.ltr.size === 4 && ownedByDirection.rtl.size === 4)) {
      for (const direction of ['ltr', 'rtl']) {
        const owned = ownedByDirection[direction];
        for (const name of Object.keys(side[direction])) {
          if (owned.has(name)) {
            compileNotes?.add(`${target}${key === 'base' ? '' : ' ' + key} keeps the padding set in its theme source (${name} in ${direction.toUpperCase()}).`);
            delete side[direction][name];
          }
        }
      }
    } else {
      continue;
    }
    let plain = {};
    const ltr = {};
    const rtl = {};
    for (const name of paddingEdges) {
      const [a, b] = [side.ltr[name], side.rtl[name]];
      if (a != null && a === b) plain[`${prefix}-${name}`] = a;
      else {
        if (a != null) ltr[`${prefix}-${name}`] = a;
        if (b != null) rtl[`${prefix}-${name}`] = b;
      }
    }
    // On the part's own plain rule a side the same in both directions is
    // written as its logical padding property, which Core lowers to the
    // variables together with the base theme's and the own source's padding
    // in the same block. Only the plain rule: a variant's or a state's rule
    // written that way would come out as the whole padding alone, which the
    // base's own side variables out-rank.
    const lowered = target === owner && key === 'base' && selector == null;
    if (lowered) {
      plain = Object.fromEntries(Object.entries(plain).map(([name, value]) => [
        camel(`padding-${name.slice(prefix.length + 1)}`), value,
      ]));
    }
    // A part drawn by another (a clickable card) writes its sides for each
    // direction too, so a direction rule the card's own base has never
    // out-ranks it.
    if (target !== owner) {
      for (const [name, value] of Object.entries(plain)) {
        ltr[name] ??= value;
        rtl[name] ??= value;
      }
    }
    if (scoped) {
      // The selector a narrower padding scope is written with, or null for a
      // state Core writes as a block of its own (a keyed state).
      const narrowSel = keyed.length ? null : `.astryx-${target}${
        key === 'base' ? '' : key.split('+').map(condition => {
          const [axis, setting = axis] = condition.split(':');
          return `[data-${kebab(axis)}="${setting}"]`;
        }).join('')
      }${selector ?? ''}`;
      if (narrowSel) {
        const bySel = narrow.get(owner) ?? new Map();
        const names = bySel.get(narrowSel) ?? new Set();
        for (const name of [...Object.keys(plain), ...Object.keys(ltr), ...Object.keys(rtl)]) {
          if (name.startsWith(prefix)) names.add(name);
        }
        bySel.set(narrowSel, names);
        narrow.set(owner, bySel);
      }
    }
    const block = (components[target] ??= {})[key] ??= {};
    const targetStyle = selector ? (block[selector] ??= {}) : block;
    for (const [name, value] of Object.entries(plain)) targetStyle[name] = value;
    for (const [direction, rule] of [['ltr', ltr], ['rtl', rtl]]) {
      if (!Object.keys(rule).length) continue;
      const ruleKey = editorPaddingDirection(key, selector, direction);
      block[ruleKey] = {...(block[ruleKey] ?? {}), ...rule};
    }
  }
  // A plain part inside a narrower one: each side the narrower selector
  // writes is reset (left without a value, so Core's own fallback holds), on
  // the part's own class at its own weight, before any base setting a theme
  // gives it.
  for (const [owner, bySel] of narrow) {
    const block = ((components[owner] ??= {}).base ??= {});
    const own = basePaddingVars(owner, block, baseComponents?.[owner]?.base, authoredPadding);
    for (const [sel, names] of bySel) {
      const reset = {};
      for (const name of names) {
        if (!(name in block) && !own.has(name)) reset[name] = 'initial';
      }
      if (Object.keys(reset).length) {
        const resetKey = `:where(${sel} *)`;
        block[resetKey] = {...(block[resetKey] ?? {}), ...reset};
      }
    }
  }
}

const shadowCardParts = ['card', ...interactiveCardParts];
const cardFocusTokens = ['--focus-outline-width', '--focus-outline-style', '--focus-outline-color', '--focus-outline-offset'];
const cardRingToken = '--selectable-card-ring-color';

// The fixed census's resting box-shadow layers Core composes from private
// variables on each part (withCoreShadowLayers reads the first rule with no
// state and no selected mark). A selectable card's every census rule is a
// selected one, so it keeps a theme shadow as written.
const coreShadowLayers = {
  card: ['var(--_card-ring,0 0 transparent)', 'var(--_card-elevation,0 0 transparent)'],
  'clickable-card': ['var(--_card-ring,0 0 transparent)', 'var(--_card-elevation,0 0 transparent)'],
};
const elevationLayer = /^var\(\s*--_card-elevation\b/;

// A theme shadow on a part whose shadow Core composes from layers of its own
// (a card's selection ring and elevation) keeps those layers before it; no
// shadow takes the elevation out but keeps the ring. Exactly the fixed
// editor's withCoreShadowLayers.
function composeCardShadow(on, value) {
  const shadow = String(value).trim();
  const layers = (coreShadowLayers[on] ?? [])
    .filter(layer => !(/^none$/i.test(shadow) && elevationLayer.test(layer)));
  if (!layers.length || layers.every(layer => shadow.includes(layer))) return value;
  return /^none$/i.test(shadow) ? layers.join(', ') : `${layers.join(', ')}, ${shadow}`;
}

// A part's shadow with the layers Core composes its own shadow from (the
// private variables in its resting declaration), over the theme's; a shadow
// of none keeps Core's marks alone (a selection ring), never its elevation,
// which is a shadow too. Any other part's is as given. Exactly the fixed
// editor's withCoreShadowLayers, census-driven.
function withCoreShadowLayers(input, target, value) {
  const at = input.map[target]?.at?.['box-shadow'] ?? {};
  const rest = Object.entries(at).find(([key]) => !/:|selected=/.test(key))?.[1];
  const isElevation = layer => {
    const name = /^var\(\s*(--_[a-z0-9-]+)/.exec(layer)?.[1];
    const values = name ? (input.shadowVarValues?.[name] ?? []) : [];
    return values.length > 0 &&
      values.every(x => /^(?:var\(\s*--shadow-[a-z0-9-]+\s*\)|0 0 transparent|none)$/.test(x));
  };
  const shadow = String(value).trim();
  const layers = splitTop(String(rest ?? ''), ',')
    .map(x => x.trim())
    .filter(x => /^var\(\s*--_/.test(x) && !(/^none$/i.test(shadow) && isElevation(x)));
  if (!layers.length || layers.every(layer => shadow.includes(layer))) return value;
  return /^none$/i.test(shadow) ? layers.join(', ') : `${layers.join(', ')}, ${shadow}`;
}
// A resting shadow on a part that draws rings in its box-shadow in some
// states (an input's hover and focus rings), ported from the fixed editor's
// withRingStates: for each set of the part's renders Core styles apart (a
// variant, each status), in each state Core rings any of them in, the
// theme's shadow with what Core draws for that set in that state after it
// (`<shadow>, <ring>`), so every ring still shows and a set that draws none
// there gets the shadow alone. A shadow of none puts the rings back in
// their states and keeps a set's own none where the ring of the set it
// refines would reach it. A write for one set (--when status:error)
// composes that set only. States are written hover first, so a focus rule
// after it wins while both hold, as Core's own order does. A state the
// theme sets a shadow of its own keeps that. With no shadow (null), each
// set's focus look as Core draws it, alone: what a hover setting must not
// hide.
function writeRingStates({components, rows, target, when, value}) {
  const input = editorPropertyChecksInput();
  const none = /^\s*none\s*$/i.test(String(value));
  const focusOnly = value == null;
  const props = input.target[target]?.props ?? [];
  const at = input.map[target]?.at?.['box-shadow'] ?? {};
  const ORDER = ['hover', 'active', 'focus', 'focus-visible', 'focus-within'];
  const keyed = Object.keys(at).map(key =>
    key.split(' ')[0].split(',').filter(Boolean).map(attr => attr.split('=')));
  const tells = key => {
    const values = keyed.map(list => list.find(([name]) => name === key)?.[1]);
    return new Set(values).size > 1;
  };
  const sets = new Map();
  const ringed = new Set();
  for (const [key, val] of Object.entries(at)) {
    const [attrs, ...restPieces] = key.split(' ');
    const cond = restPieces.join(' ');
    const pairs = attrs.split(',').filter(Boolean).map(attr => attr.split('='))
      .filter(([name]) => tells(name));
    // A rule under an attribute set cannot name (disabled, read-only) is
    // left as Core draws it.
    if (pairs.some(([name]) => !props.includes(name))) continue;
    const names = pairs.map(([name, val2]) => `${name}:${val2}`).sort();
    const id = names.join('+');
    const set = sets.get(id) ?? {pairs: names, rest: null, states: new Map()};
    sets.set(id, set);
    if (!cond) {
      set.rest = String(val);
      continue;
    }
    const state = ORDER.find(x => new RegExp(`^:${x}(?![\\w-])`).test(cond));
    if (!state) continue;
    set.states.set(state, String(val));
    if (!/^\s*none\s*$/i.test(String(val))) ringed.add(state);
  }
  if (!ringed.size) return;
  const parentOf = set =>
    [...sets.values()]
      .filter(x => x !== set && x.pairs.length < set.pairs.length && x.pairs.every(p => set.pairs.includes(p)))
      .sort((a, b) => b.pairs.length - a.pairs.length)[0] ?? null;
  const coreOf = (set, state) => {
    const own = set.states.get(state);
    if (own != null) return own;
    return parentOf(set) ? set.rest : null;
  };
  const asked = String(when ?? '').split('+').filter(Boolean);
  const ownState = (state, pairs) =>
    (rows ?? []).some(y =>
      y?.source === 'property' && kebab(String(y.thing ?? '')) === 'box-shadow' &&
      y.state === state &&
      (y.when == null || String(y.when).split('+').every(p => pairs.includes(p))) &&
      enginePartsOf(input, y).includes(target));
  const scopes = components[target] ??= {};
  for (const set of sets.values()) {
    if (!asked.every(p => set.pairs.includes(p))) continue;
    const parent = parentOf(set);
    for (const state of ORDER.filter(x => ringed.has(x))) {
      if (focusOnly && !/^focus/.test(state)) continue;
      if (ownState(state, set.pairs)) continue;
      const core = coreOf(set, state);
      if (core == null) continue;
      const scopeKey = set.pairs.join('+') || 'base';
      const block = scopes[scopeKey] ??= {};
      const pseudo = `:${state}`;
      if (focusOnly) {
        (block[pseudo] ??= {}).boxShadow = core;
        continue;
      }
      const coreNone = /^\s*none\s*$/i.test(core);
      if (none && coreNone) {
        const above = parent ? coreOf(parent, state) : null;
        if (!above || /^\s*none\s*$/i.test(above)) continue;
        if (!asked.every(p => (parent?.pairs ?? []).includes(p))) continue;
      }
      (block[pseudo] ??= {}).boxShadow = none ? core : coreNone ? value : `${value}, ${core}`;
    }
  }
}

const cardVariantTokens = {
  default: ['--color-background-card', '--color-border'],
  transparent: [],
  muted: ['--color-background-muted'],
  ...Object.fromEntries([...hues, 'gray'].map(color => [color, [`--color-background-${color}`]])),
};
const checkFamily = ['checkbox-indicator', 'radio-indicator'];
const checkFocusTokens = {
  'outline-color': '--focus-outline-color',
  'outline-width': '--focus-outline-width',
  'outline-style': '--focus-outline-style',
  'outline-offset': '--focus-outline-offset',
};
const checkPaintProperties = ['color', 'background-color', 'border-color', 'border-style', 'border-width', 'border-radius', 'opacity', 'width', 'height'];
const checkTokens = [
  '--border-width', '--color-border', '--color-border-emphasized', '--color-background-surface',
  '--color-background-muted', '--color-accent', '--color-on-accent',
];
const menuFamily = ['dropdown-menu', 'selector-popup', 'multi-selector-popup', 'typeahead-dropdown', 'context-menu'];
const layerBackgroundParts = new Set([
  ...containerFamily, ...menuFamily, 'complex-selector-popup', 'typeahead-popup', 'more-menu', 'toast', 'tooltip',
]);
const layerBackgroundProperties = ['background', 'background-image'];
const groupedPanelProperties = [...containerPaintProperties, ...layerBackgroundProperties];
const menuSurfaces = menuFamily.filter(part => part !== 'typeahead-dropdown');
const menuPaintTokens = ['--color-background-popover', '--shadow-low', '--radius-container'];
const containerGroupTokens = [
  '--radius-container', '--border-width', '--color-border', '--color-border-emphasized',
  '--color-background-surface', '--color-background-card', '--color-background-popover',
  '--color-background-muted', ...[...hues, 'gray'].map(color => `--color-background-${color}`),
  '--shadow-low', '--shadow-med', '--shadow-high',
];
const groupedInputProperties = ['background-color', 'border-color', 'border-style', 'border-width'];
const groupedInputTokens = ['--border-width', '--color-border-emphasized', '--color-background-surface', '--radius-element'];
const inputPaintOnly = {
  tokens: groupedInputTokens,
  scopes: Object.fromEntries(Object.keys(inputScopes).map(key => [key, []])),
  properties: groupedInputProperties,
};
const dateTimeSegments = ['date-time-input-date-segment', 'date-time-input-time-segment'];
const selectorsWithAlternatePaint = new Set(['selector', 'multi-selector', 'complex-selector']);
// Selector and multi-selector have variant-driven rest fill/edge differences;
// complex-selector uses the same control paint but its rest box matches the
// plain inputs in the fixed census, so it spreads with them.
const sizeAwareTextInputs = new Set(['typeahead', 'tokenizer']);
const chooserPaint = {
  tokens: [
    ...inputWrapperTokens,
    '--focus-outline-width', '--focus-outline-color', '--focus-outline-style', '--focus-outline-offset',
  ],
  scopes: {...inputScopes, ...inputStatusScopes},
  properties: [...inputWrapperProperties, 'outline-color', 'outline-width', 'outline-style', 'outline-offset'],
};
const selectorPaint = {
  ...chooserPaint,
  tokens: [...chooserPaint.tokens, '--color-neutral', '--color-overlay-hover', '--color-overlay-pressed'],
  scopes: {...chooserPaint.scopes, 'variant:input': [], 'variant:ghost': [], 'variant:secondary': []},
};

const headingScopes = {
  ...Object.fromEntries([1, 2, 3, 4, 5, 6].map(level =>
    [`level:${level}`, textScaleTokens(`heading-${level}`)],
  )),
  ...Object.fromEntries([1, 2, 3].map(level =>
    [`type:display-${level}`, textScaleTokens(`display-${level}`)],
  )),
  ...Object.fromEntries(textWeights.map(weight =>
    [`weight:${weight}`, [`--font-weight-${weight}`]],
  )),
  ...textColors,
};
const textScopes = {
  ...Object.fromEntries(['body', 'large', 'label', 'supporting', 'display-1', 'display-2', 'display-3'].map(type =>
    [`type:${type}`, textScaleTokens(type)],
  )),
  'type:code': [...textScaleTokens('code'), '--font-family-code'],
  'type:inherit': [],
  ...Object.fromEntries(['4xs', '3xs', '2xs', 'xsm', 'sm', 'base', 'lg', 'xl', '2xl', '3xl', '4xl'].map(size =>
    [`size:${size}`, [`--font-size-${size === 'xsm' ? 'xs' : size}`]],
  )),
  ...textColors,
};
const chatDensityScopes = {
  'density:compact': [], 'density:balanced': [], 'density:spacious': [],
};
const chatSenderScopes = {'sender:user': [], 'sender:assistant': [], 'sender:system': []};
const chatMessageScopes = {...chatDensityScopes, ...chatSenderScopes};
const chatLabelTokens = [...navSupportingTokens, '--color-text-secondary'];
const chatBodyTokens = ['--font-family-body', '--text-body-size', '--text-body-leading', '--color-text-primary'];
const chatParts = {
  'chat-layout': {
    tokens: ['--spacing-2', '--spacing-3', '--spacing-4', '--spacing-6', '--focus-outline-width'],
    scopes: chatDensityScopes,
    properties: ['background-color', 'gap'],
  },
  'chat-message': {
    tokens: [...chatLabelTokens, '--font-weight-semibold', '--spacing-0-5', '--spacing-1', '--spacing-1-5',
      '--spacing-2', '--spacing-3', '--spacing-5'],
    scopes: chatMessageScopes,
    properties: ['gap', 'background-color'],
  },
  'chat-message-list': {
    tokens: ['--spacing-0', '--spacing-0-5', '--spacing-1', '--spacing-1-5', '--spacing-2', '--spacing-3',
      '--spacing-4', '--spacing-5', '--spacing-6', '--spacing-8', '--spacing-10', '--focus-outline-width'],
    scopes: chatDensityScopes,
    properties: ['gap', 'padding', 'background-color'],
  },
  'chat-message-bubble': {
    tokens: [...chatBodyTokens, '--color-neutral', '--radius-chat', '--radius-container', '--radius-inner',
      '--spacing-1-5', '--spacing-3', '--spacing-4', '--spacing-5'],
    scopes: {...chatMessageScopes, 'variant:filled': [], 'variant:ghost': []},
    properties: [...typeProperties, 'gap', 'padding-block', 'padding-inline', 'background-color', 'border-radius', 'width'],
  },
  'chat-message-metadata': {
    tokens: [...chatLabelTokens, '--color-text-error', '--font-weight-normal', '--spacing-1'],
    properties: [...typeProperties, 'gap'],
  },
  'chat-system-message': {
    tokens: [...chatLabelTokens, '--font-family-body', '--font-weight-normal', '--spacing-1', '--spacing-1-5', '--spacing-2'],
    scopes: {'variant:default': [], 'variant:divider': []},
    properties: [...typeProperties, 'gap', 'background-color'],
  },
  'chat-composer': {
    tokens: [
      ...chatBodyTokens, '--color-text-secondary', '--color-text-disabled', '--color-accent', '--color-accent-muted',
      '--color-background-popover', '--color-border-emphasized', '--border-width', '--radius-chat',
      '--radius-element', '--shadow-low', '--shadow-med', '--spacing-1', '--spacing-2', '--spacing-3',
    ],
    scopes: chatDensityScopes,
    properties: [...panelPaintProperties, 'gap', 'padding', ...boxPaddingSides],
  },
  'chat-composer-input': {
    tokens: [...chatBodyTokens, ...chatLabelTokens, '--color-accent', '--color-overlay-hover', '--radius-element',
      '--spacing-1', '--spacing-2', '--spacing-3'],
    properties: ['background-color'],
  },
  'chat-composer-drawer': {
    tokens: ['--color-background-muted', '--color-background-surface', '--color-icon-primary', '--color-icon-secondary',
      ...navTextTokens, '--text-body-size', '--radius-chat', '--radius-full', '--spacing-0-5', '--spacing-1',
      '--spacing-2', '--spacing-3', '--spacing-4', '--spacing-5', '--duration-fast', '--duration-medium', '--ease-standard'],
    scopes: {'collapsed:collapsed': []},
    properties: [...panelPaintProperties, 'gap', 'padding'],
  },
  'chat-layout-scroll-button': {
    tokens: ['--color-background-popover', '--duration-fast-max', '--ease-standard', '--radius-full', '--shadow-med',
      '--size-element-md', '--spacing-2', '--spacing-3'],
    properties: ['width', 'height', 'background-color', 'border-radius', 'box-shadow'],
  },
  'chat-dictation-button': {
    tokens: ['--color-accent', '--color-error', '--radius-full'],
    properties: ['color', 'background-color', 'border-radius'],
  },
  'chat-send-button': {
    tokens: ['--radius-full'],
    properties: ['color', 'background-color', 'border-radius'],
  },
  'chat-tool-calls': {
    tokens: [...chatLabelTokens, '--font-family-body', '--font-family-code', '--font-weight-medium',
      '--color-accent', '--color-background-muted', '--color-icon-error', '--color-icon-success', '--color-overlay-hover',
      '--color-text-disabled', '--color-text-error', '--color-text-success', '--radius-element', '--radius-full',
      '--spacing-0-5', '--spacing-1', '--spacing-1-5', '--spacing-2'],
    properties: ['gap', 'padding', 'background-color'],
  },
};

const selectorSectionHeading = {
  tokens: [...supportingTypeTokens, '--color-text-secondary', '--spacing-1', '--spacing-2'],
  properties: [...typeProperties, 'padding-block', 'padding-inline'],
};
const selectorEmptyState = {
  tokens: ['--font-family-body', ...navLabelTokens, '--color-text-secondary', '--spacing-3'],
  properties: [...typeProperties, 'padding'],
};
const selectorDropdownRow = {
  tokens: [
    '--font-family-body', ...navLabelTokens, ...navTextTokens, '--radius-element',
    '--color-overlay-hover', '--spacing-1', '--spacing-1-5', '--spacing-2', '--spacing-3',
  ],
  scopes: selectorOptionScopes,
  properties: [...typeProperties, 'gap', 'padding-inline', 'padding-block', 'background-color', 'border-radius'],
};
const compactVariantScope = {'variant:compact': []};
const fileModeScopes = {'mode:dropzone': [], 'mode:input': []};
const iconPaintScopes = Object.fromEntries([
  'primary', 'secondary', 'tertiary', 'disabled', 'accent', 'info', 'success', 'error', 'warning', 'inherit', ...hues, 'gray',
].map(color => {
  const token = color === 'accent' ? '--color-accent' : `--color-icon-${color === 'tertiary' ? 'secondary' : color}`;
  return [`color:${color}`, color === 'inherit' ? [] : [token]];
}));
const resizeHandleTokens = ['--color-border', '--duration-fast', '--ease-standard'];
const indicatorMark = {
  tokens: ['--color-on-accent'],
  scopes: paginationSizeScopes,
  properties: ['color', 'background-color', 'width', 'height'],
};
const dateTimeSegmentTargets = Object.fromEntries(dateTimeSegments.map(target => [target, {
  tokens: inputWrapperTokens,
  scopes: {...inputScopes, ...inputStatusScopes},
  properties: inputWrapperProperties,
}]));
const parts = {
  // Lab targets reflected by the pinned component roots and their public parts.
  'chat-emoji-picker': {
    tokens: ['--spacing-0-5', '--spacing-2', '--text-body-leading'],
    properties: ['background-color', 'gap', 'padding'],
  },
  'chat-reaction-bar': {
    tokens: ['--spacing-1', '--spacing-2', '--radius-full', '--color-background-muted',
      '--color-accent-muted', '--color-border-emphasized', '--color-text-accent', '--color-text-secondary'],
    properties: ['gap', 'background-color', 'color'],
  },
  'chat-reasoning': {
    tokens: [...chatLabelTokens, '--color-text-disabled', '--font-weight-medium',
      '--spacing-0-5', '--spacing-1', '--spacing-1-5', '--spacing-2', '--duration-fast', '--duration-medium', '--ease-standard'],
    scopes: {'expanded:expanded': [], 'streaming:streaming': []},
    properties: ['color', 'gap', 'padding', 'background-color'],
  },
  'chat-typing-indicator': {
    tokens: [...chatLabelTokens, '--color-icon-secondary', '--radius-full', '--spacing-0-5', '--spacing-2', '--duration-slow'],
    properties: ['color', 'gap', 'padding'],
  },
  'chat-unread-divider': {
    tokens: ['--color-error', '--color-text-error', '--font-family-body', '--font-weight-bold',
      '--spacing-1', '--spacing-2', '--text-supporting-leading', '--text-supporting-size'],
    properties: ['color', 'gap', 'padding'],
  },
  'circle-check-indicator': {
    tokens: ['--color-accent', '--color-border-emphasized', '--color-on-accent', '--color-overlay-pressed',
      '--color-tint-hover', '--duration-fast', '--ease-standard', '--radius-full'],
    scopes: {'size:sm': [], 'size:md': [], 'checked:checked': [], 'checked:indeterminate': [], 'disabled:disabled': []},
    properties: ['background-color', 'border-color', 'border-radius', 'color', 'opacity'],
  },
  'circle-check-indicator-check': {
    tokens: ['--color-on-accent', '--duration-fast', '--ease-standard'],
    scopes: {'size:sm': [], 'size:md': []},
    properties: ['color', 'stroke', 'opacity'],
  },
  'circle-check-indicator-dash': {
    tokens: ['--color-on-accent', '--duration-fast', '--ease-standard', '--radius-full'],
    scopes: {'size:sm': [], 'size:md': []},
    properties: ['color', 'background-color', 'border-radius', 'opacity'],
  },
  codeeditor: {
    tokens: ['--border-width', '--color-accent', '--color-background-muted', '--color-border',
      '--color-text-disabled', '--color-text-primary', '--font-family-code', '--font-size-base',
      '--font-size-sm', '--radius-element', '--spacing-3', '--spacing-4', '--text-code-leading'],
    scopes: {'size:sm': [], 'size:md': []},
    scopeValues: codeLanguageScope,
    properties: ['font-family', 'font-size', 'line-height', 'background-color', 'color', 'border-color', 'border-radius', 'padding'],
  },
  comments: {
    tokens: ['--spacing-1', '--spacing-2', '--spacing-3', '--spacing-4', '--spacing-6', '--spacing-8', '--color-background-card'],
    scopes: {'layout:pane': [], 'layout:embedded': [], 'density:compact': [], 'density:balanced': [],
      'container:section': [], 'container:card': []},
    properties: ['background-color', 'gap', 'padding'],
  },
  'comment-thread': {
    tokens: ['--spacing-1', '--spacing-2', '--spacing-3', '--spacing-4', '--radius-container',
      '--color-background-card', '--color-border', '--border-width'],
    scopes: {'container:section': [], 'container:card': []},
    properties: ['background-color', 'border-color', 'border-radius', 'gap', 'padding'],
  },
  'comment-composer': {
    tokens: ['--color-border', '--color-text-secondary', '--spacing-1', '--spacing-2', '--spacing-3',
      '--radius-element', '--text-body-size', '--text-supporting-size'],
    properties: ['background-color', 'border-color', 'color', 'gap', 'padding'],
  },
  'comment-pin': {
    tokens: ['--color-accent', '--color-background-popover', '--color-on-accent', '--color-text-secondary',
      '--size-element-sm', '--size-element-md', '--size-element-lg', '--spacing-1', '--shadow-med',
      '--font-family-body', '--font-weight-semibold', '--text-supporting-leading', '--text-supporting-size'],
    scopes: {'size:sm': [], 'size:md': [], 'size:lg': [], 'grouped:grouped': [], 'unread:unread': [],
      'selected:selected': [], 'dimmed:dimmed': [], 'resolved:resolved': [], 'disabled:disabled': []},
    properties: ['color', 'background-color', 'border-color', 'box-shadow', 'gap', 'opacity'],
  },
  'diff-viewer': {
    tokens: ['--color-background-surface', '--color-border', '--color-text-primary', '--border-width',
      '--font-family-code', '--radius-element', '--text-code-leading', '--text-code-size'],
    scopes: {'viewMode:unified': [], 'viewMode:split': []},
    properties: ['background-color', 'border-color', 'border-radius', 'color', 'font-family'],
  },
  'diff-viewer-header': {
    tokens: ['--color-background-surface', '--color-border', '--spacing-1', '--spacing-2', '--spacing-3', '--spacing-4'],
    properties: ['background-color', 'border-color', 'gap', 'padding'],
  },
  'diff-viewer-path': {
    tokens: ['--color-text-primary', '--font-family-code', '--font-weight-medium', '--text-code-leading', '--text-code-size'],
    properties: ['color', 'font-family', 'font-size', 'font-weight', 'line-height'],
  },
  'emoji-picker': {
    tokens: ['--color-background-popover', '--spacing-0-5', '--spacing-2', '--spacing-3', '--spacing-8', '--text-large-size'],
    properties: ['background-color', 'gap', 'padding'],
  },
  'line-clamp': {
    tokens: ['--focus-outline-color', '--focus-outline-style', '--focus-outline-width', '--focus-outline-offset'],
    properties: ['-webkit-line-clamp', 'overflow', 'overflow-wrap', 'word-break', 'outline-color'],
  },
  'list-input': {
    tokens: ['--size-element-md', '--spacing-0-5', '--spacing-1', '--spacing-2', '--spacing-8',
      '--color-text-primary', '--color-text-secondary', '--font-weight-medium', '--text-label-leading', '--text-label-size'],
    scopes: {'state:loading': [], 'state:disabled': [], 'reorderable:true': []},
    properties: ['gap', 'padding', 'color', 'background-color'],
  },
  'log-stream': {
    tokens: ['--border-width', '--color-background-muted', '--color-background-surface', '--color-border',
      '--color-text-primary', '--color-text-secondary', '--font-family-code', '--font-size-sm',
      '--font-size-xs', '--radius-element', '--spacing-1', '--spacing-3'],
    variants: {default: [], terminal: []},
    properties: ['background-color', 'border-color', 'border-radius', 'color', 'font-family', 'padding'],
  },
  'media-artwork': {
    tokens: ['--radius-element', '--color-background-muted', '--color-text-secondary'],
    properties: ['background-color', 'color', 'border-radius', 'aspect-ratio'],
  },
  'media-track-button': {
    tokens: [],
    properties: ['background-color', 'color', 'border-radius'],
  },
  schedule: {
    tokens: ['--border-width', '--color-background-card', '--color-background-surface', '--color-border',
      '--color-text-primary', '--color-text-secondary', '--radius-container', '--spacing-2',
      '--spacing-3', '--spacing-4', '--spacing-8'],
    properties: ['background-color', 'border-color', 'border-radius', 'gap', 'padding', 'color'],
  },
  'selectable-card-group': {
    tokens: ['--spacing-3'],
    scopes: {'orientation:horizontal': [], 'orientation:vertical': [], 'selectionMode:single': [], 'selectionMode:multiple': []},
    properties: ['gap'],
  },
  stat: {
    tokens: ['--color-text-primary', '--color-text-secondary', '--color-text-error', '--color-text-success',
      '--font-family-heading', '--font-size-xl', '--font-size-2xl', '--font-size-3xl',
      '--font-weight-medium', '--font-weight-semibold', '--spacing-1', '--spacing-2',
      '--text-heading-2-leading', '--text-supporting-leading', '--text-supporting-size'],
    scopes: {'size:sm': [], 'size:md': [], 'size:lg': []},
    properties: ['gap', 'color', 'font-family', 'font-size', 'font-weight'],
  },
  'svg-icon': {
    tokens: ['--color-icon-primary', '--color-icon-secondary', '--color-icon-disabled', '--color-icon-success',
      '--color-icon-error', '--color-icon-warning', '--color-accent'],
    scopes: Object.fromEntries([
      ...['linear', 'bold', 'twotone', 'bulk', 'broken'].map(value => `variation:${value}`),
      ...['xsm', 'sm', 'md', 'lg'].map(value => `size:${value}`),
      ...['primary', 'secondary', 'disabled', 'accent', 'positive', 'negative', 'warning', 'inherit'].map(value => `color:${value}`),
    ].map(key => [key, []])),
    properties: ['color', 'width', 'height'],
  },
  'weighted-svg-icon': {
    tokens: ['--color-icon-primary', '--color-icon-secondary', '--color-icon-disabled', '--color-icon-success',
      '--color-icon-error', '--color-icon-warning', '--color-accent'],
    scopes: Object.fromEntries([
      ...['xsm', 'sm', 'md', 'lg'].map(value => `size:${value}`),
      ...['primary', 'secondary', 'disabled', 'accent', 'positive', 'negative', 'warning', 'inherit'].map(value => `color:${value}`),
    ].map(key => [key, []])),
    properties: ['color', 'width', 'height'],
  },
  'transfer-list': {
    tokens: ['--spacing-1', '--spacing-2', '--spacing-3', '--spacing-4', '--size-element-sm'],
    properties: ['gap', 'padding'],
  },
  'transfer-list-collection': {
    tokens: ['--spacing-3', '--spacing-4'],
    properties: ['gap', 'padding'],
  },
  'transfer-list-panel': {
    tokens: ['--border-width', '--color-background-surface', '--color-border', '--spacing-2', '--spacing-3', '--spacing-4'],
    scopes: {'side:selected': [], 'side:available': []},
    properties: ['gap', 'padding', 'background-color', 'border-color'],
  },
  'transfer-list-item': {
    tokens: ['--color-border', '--color-border-focus', '--color-text-accent', '--size-element-sm', '--spacing-1', '--spacing-2',
      '--text-body-leading', '--text-body-size', '--text-body-weight'],
    scopes: {'side:selected': [], 'side:available': [], 'state:enabled': [], 'state:disabled': [], 'reorder:movable': [], 'reorder:fixed': []},
    properties: ['gap', 'padding', 'background-color', 'border-color', 'color'],
  },
  ...Object.fromEntries(checkFamily.map(part => [part, {
    tokens: [...checkTokens, ...Object.values(checkFocusTokens), ...(part === 'checkbox-indicator' ? ['--radius-inner'] : [])],
    scopes: {'size:sm': [], 'size:md': []},
    properties: checkPaintProperties,
  }])),
  ...Object.fromEntries(menuSurfaces.slice(1).map(part => [part, {
    tokens: menuPaintTokens,
    properties: containerPaintProperties,
  }])),
  'context-menu': {
    tokens: [...menuPaintTokens, '--color-background-surface', '--spacing-0-5', '--spacing-1', '--spacing-4'],
    properties: [...containerPaintProperties, 'border-radius', 'gap', 'max-height', 'padding', ...boxPaddingSides],
  },
  'bottom-sheet-handle': {
    tokens: ['--radius-full', '--color-border', '--color-background-surface', '--spacing-1', '--spacing-6', '--size-element-lg'],
    properties: ['background-color', 'height', 'width', 'padding'],
  },
  'button-group': {
    tokens: ['--radius-element', '--shadow-low', '--shadow-med', '--shadow-high'],
    scopes: {
      'presentation:adaptive': [],
      ...selectorOptionScopes, ...sliderOrientationScopes,
      'elevation:none': [], 'elevation:low': [], 'elevation:med': [], 'elevation:high': [],
    },
    properties: ['border-radius', 'box-shadow', 'gap'],
  },
  'checkbox-indicator-check': indicatorMark,
  'checkbox-indicator-dash': indicatorMark,
  'radio-indicator-dot': indicatorMark,
  'complex-selector-popup': {
    tokens: ['--spacing-4'],
    properties: [...panelPaintProperties, 'width', 'min-width', 'max-height', 'padding'],
  },
  'complex-selector-indicator-icon': dateToggleIcon,
  'date-time-input-toggle-icon': dateToggleIcon,
  'date-time-input-clock-icon': {
    tokens: ['--color-icon-secondary'],
    properties: ['color', 'width', 'height'],
  },
  'date-time-input-time-listbox': {
    tokens: ['--spacing-1'],
    properties: ['gap', 'padding', 'max-height', 'background-color'],
  },
  'date-time-input-time-option': {
    tokens: [
      ...layerTextTokens, '--radius-element', '--font-weight-medium', '--color-overlay-hover',
      '--spacing-1', '--spacing-1-5', '--spacing-2',
    ],
    properties: [...typeProperties, 'padding-block', 'padding-inline', 'background-color', 'border-radius'],
  },
  'dropdown-menu-divider': {
    tokens: ['--spacing-1', '--color-border', '--border-width'],
    properties: ['margin-block', 'background-color', 'border-color'],
  },
  'dropdown-menu-indicator-icon': {
    tokens: ['--color-icon-secondary'],
    properties: ['color', 'width', 'height'],
  },
  'dropdown-menu-radio': {
    tokens: checkTokens,
    scopes: paginationSizeScopes,
    properties: checkPaintProperties,
  },
  'empty-state': {
    tokens: ['--spacing-1', '--spacing-2', '--spacing-4', '--spacing-6', '--spacing-8'],
    scopes: compactVariantScope,
    properties: ['gap', 'padding', 'background-color'],
  },
  'empty-state-title': {
    tokens: ['--font-weight-semibold', '--color-text-primary', ...navLabelTokens, '--text-large-size', '--text-large-leading'],
    scopes: compactVariantScope,
    properties: typeProperties,
  },
  'empty-state-description': {
    tokens: ['--font-weight-normal', '--color-text-secondary', ...navSupportingTokens, '--text-body-size', '--text-body-leading'],
    scopes: compactVariantScope,
    properties: typeProperties,
  },
  'file-input': {
    tokens: [
      ...layerTextTokens, '--color-text-secondary', '--color-accent', '--color-accent-muted',
      '--color-background-surface', '--color-border-emphasized', '--border-width', '--radius-element',
      '--radius-full', '--size-element-md', '--spacing-1', '--spacing-2', '--spacing-4', '--spacing-6',
    ],
    scopes: {
      ...fileModeScopes,
      ...Object.fromEntries(fieldStatusTypes.map(status => [`status:${status}`, [`--color-border-${status}`]])),
    },
    properties: [...panelPaintProperties, 'gap', 'padding'],
  },
  'file-input-icon': {
    tokens: ['--color-accent', '--color-text-secondary'],
    scopes: fileModeScopes,
    properties: ['color', 'width', 'height'],
  },
  'form-layout': {
    tokens: ['--spacing-3', '--spacing-4'],
    scopes: {'direction:vertical': [], 'direction:horizontal': [], 'direction:horizontal-labels': []},
    properties: ['gap', 'column-gap', 'row-gap'],
  },
  icon: {
    tokens: [],
    scopes: {...selectorOptionScopes, 'size:xsm': [], ...iconPaintScopes},
    properties: ['color', 'width', 'height'],
  },
  'input-clear-button': {
    tokens: ['--color-overlay-hover', '--color-overlay-pressed'],
    properties: ['color', 'background-color', 'width', 'height'],
  },
  'input-clear-icon': {
    tokens: ['--color-icon-secondary'],
    properties: ['color', 'width', 'height'],
  },
  overlay: {
    tokens: ['--color-overlay', '--spacing-2', '--spacing-3'],
    properties: ['background-color'],
  },
  'overlay-scrim': {
    tokens: ['--color-overlay', '--spacing-2', '--spacing-3'],
    scopes: {'position:fill': [], 'position:top': [], 'position:bottom': []},
    properties: ['background-color', 'padding', 'gap'],
  },
  'radio-list': {
    tokens: ['--spacing-1', '--spacing-2', '--spacing-3'],
    scopes: {...paginationSizeScopes, ...sliderOrientationScopes},
    properties: ['gap', 'background-color'],
  },
  'radio-list-item': {
    tokens: ['--spacing-1', '--spacing-2', '--color-background-surface', '--color-overlay-hover', '--color-accent-muted'],
    scopes: paginationSizeScopes,
    properties: ['gap', 'background-color', 'border-radius'],
  },
  'resize-handle': {
    tokens: resizeHandleTokens,
    scopeValues: {direction: openVisualValue},
    properties: ['background-color', 'width', 'height'],
  },
  'resize-handle-pill': {
    tokens: [...resizeHandleTokens, '--radius-full', '--color-accent'],
    properties: ['background-color', 'border-radius', 'width', 'height'],
  },
  'scrollable-area': {
    tokens: ['--color-neutral'],
    scopes: {'axis:inline': [], 'axis:block': [], 'axis:both': []},
    properties: ['background-color', 'max-height', 'max-width', 'scrollbar-color'],
  },
  'segmented-control': {
    tokens: ['--color-neutral', '--radius-element', '--spacing-0-5'],
    scopes: selectorOptionScopes,
    properties: ['background-color', 'border-radius', 'padding', ...boxPaddingSides],
  },
  'segmented-control-item': {
    tokens: [
      ...navTextTokens, ...navLabelTokens, ...navSupportingTokens, ...tabSizeTokens, '--color-text-disabled',
      '--font-weight-medium', '--font-weight-semibold', '--color-background-surface', '--shadow-low',
      '--spacing-1', '--spacing-2', '--spacing-3', '--color-overlay-hover', '--color-overlay-pressed',
      ...cardFocusTokens,
    ],
    scopes: selectorOptionScopes,
    properties: [...typeProperties, 'background-color', 'box-shadow', 'padding-inline', 'gap', 'height', 'border-radius'],
  },
  'typeahead-dropdown': {
    tokens: ['--spacing-1', '--spacing-4'],
    properties: [...containerPaintProperties, 'padding', 'max-height'],
  },
  'bottom-sheet': {
    tokens: ['--color-background-surface', '--color-border', '--border-width', '--radius-container', '--shadow-high'],
    properties: [...containerPaintProperties, ...derivedContainerPaddingProperties],
  },
  'alert-dialog': {
    tokens: ['--color-background-surface', '--radius-container', '--shadow-high'],
    properties: [...panelPaintProperties, 'width'],
  },
  'alert-dialog-title': {
    tokens: ['--color-text-primary', ...textScaleTokens('heading-2')],
    properties: typeProperties,
  },
  'alert-dialog-description': {
    tokens: ['--color-text-secondary', ...textScaleTokens('body')],
    properties: typeProperties,
  },
  ...Object.fromEntries(modalHeaders.map(header => [header, {
    tokens: ['--spacing-2', '--spacing-3', '--size-element-md', '--text-heading-2-size', '--text-heading-2-leading'],
    properties: ['gap'],
  }])),
  ...Object.fromEntries(modalHeaderSlots.map(slot => [slot, {
    tokens: ['--spacing-2'],
    properties: ['gap'],
  }])),
  ...Object.fromEntries(modalHeaderTitles.map(title => [title, {
    tokens: ['--spacing-0', ...textScaleTokens('heading-2')],
    properties: ['gap'],
  }])),
  ...Object.fromEntries(modalHeaderCloseIcons.map(icon => [icon, {
    tokens: [],
    properties: ['color'],
  }])),
  'hover-card': {
    tokens: ['--color-background-surface', '--radius-container', '--shadow-med'],
    properties: containerPaintProperties,
  },
  ...Object.fromEntries(interactiveCardParts.map(part => [part, {
    tokens: [
      '--color-background-card', '--color-border', '--radius-container', '--color-accent',
      '--color-border-emphasized', '--color-overlay-hover', '--color-overlay-pressed', ...cardFocusTokens,
      ...(part === 'selectable-card' ? [cardRingToken, ...[...hues, 'gray'].map(color => `--color-border-${color}`)] : []),
    ],
    localTokens: part === 'selectable-card' ? [cardRingToken] : undefined,
    scopes: {
      'presentation:adaptive': [],
      ...Object.fromEntries(Object.entries(cardVariantTokens).map(([variant, tokens]) => [`variant:${variant}`, tokens])),
      ...(part === 'selectable-card' ? {'selected:true': []} : {}),
    },
    scopeValues: {variant: new RegExp(`^(?!(?:${Object.keys(cardVariantTokens).join('|')})$)[a-z][\\w-]*$`, 'i')},
    properties: [...containerPaintProperties, 'border-radius', ...derivedContainerPaddingProperties],
  }])),
  'time-input': dateWrapper,
  'date-time-input': {
    ...inputPaintOnly,
    tokens: [...inputPaintOnly.tokens, '--spacing-2'],
    properties: [...inputPaintOnly.properties, 'gap'],
  },
  ...dateTimeSegmentTargets,
  ...Object.fromEntries([...sizeAwareTextInputs].map(part => [part, chooserPaint])),
  ...Object.fromEntries([...selectorsWithAlternatePaint].map(part => [part, selectorPaint])),
  badge: {
    tokens: ['--radius-full', '--text-supporting-size', '--text-supporting-leading', '--font-weight-medium', '--spacing-1', '--spacing-2', '--spacing-5'],
    variants: badgePaintTokens,
    properties: ['border-radius', 'font-size', 'font-weight', 'line-height', 'background-color', 'color'],
  },
  avatar: {
    tokens: ['--color-background-surface', '--focus-outline-width', '--focus-outline-style', '--focus-outline-color', '--focus-outline-offset'],
    scopes: {...avatarSizeScopes, ...avatarShapeScopes},
    properties: ['width', 'height', 'border-radius', 'border-color', 'background-color'],
  },
  'avatar-fallback': {
    tokens: ['--color-neutral', '--color-text-primary', '--font-family-body', '--font-weight-medium'],
    scopes: avatarSizeScopes,
    properties: [...typeProperties, 'background-color'],
  },
  'avatar-status-dot': {
    tokens: ['--radius-full', '--color-background-surface'],
    variants: avatarStatusDotPaintTokens,
    properties: ['color', 'background-color', 'border-color', 'border-radius', 'border-width', 'width', 'height'],
  },
  'avatar-status-dot-glyph': {
    tokens: [],
    scopes: {'shape:ring': [], 'shape:minus': []},
    properties: ['color', 'width', 'height'],
  },
  'avatar-group': {
    tokens: [],
    scopes: {...avatarSizeScopes, 'shape:circle': [], 'shape:rounded': [], 'shape:square': []},
    properties: ['padding-inline-start', 'align-items'],
  },
  'avatar-group-overflow': {
    tokens: [
      '--color-background-surface', '--color-neutral', '--color-text-secondary', '--color-overlay-hover',
      '--color-overlay-pressed', '--font-family-body', '--font-weight-medium', '--text-supporting-size',
      '--text-supporting-leading', '--spacing-2', '--focus-outline-width', '--focus-outline-style',
      '--focus-outline-color', '--focus-outline-offset',
    ],
    scopes: {...avatarSizeScopes, ...avatarShapeScopes},
    properties: [...typeProperties, 'background-color', 'border-color', 'border-radius', 'padding-inline', 'min-width', 'height'],
  },
  banner: {
    tokens: ['--spacing-2', '--spacing-3', '--spacing-4'],
    scopes: {...bannerContainerScopes, ...bannerStatusScopes},
    properties: [
      'background-color', 'color', 'border-radius', 'padding-block', 'padding-inline', 'column-gap', 'row-gap',
      'border-style', 'border-width', 'border-color', 'box-shadow',
    ],
  },
  'banner-frame': {
    tokens: [],
    scopes: {
      ...bannerContainerScopes,
      'elevation:none': [], 'elevation:low': ['--shadow-low'], 'elevation:med': ['--shadow-med'], 'elevation:high': ['--shadow-high'],
    },
    properties: ['border-radius', 'box-shadow'],
  },
  'banner-content': {
    tokens: ['--color-background-card', '--color-border', '--border-width', '--spacing-3', '--spacing-4'],
    scopes: {...bannerContainerScopes, ...Object.fromEntries(Object.keys(bannerStatusScopes).map(scope => [scope, []]))},
    properties: [...containerPaintProperties, 'border-radius', 'padding-block', 'padding-inline'],
  },
  'banner-message': {
    tokens: [],
    properties: ['gap', 'min-width', 'flex-basis'],
  },
  'banner-title': {
    tokens: ['--text-label-size', '--text-label-leading', '--font-weight-semibold', '--color-text-primary'],
    properties: typeProperties,
  },
  'banner-description': {
    tokens: ['--text-supporting-size', '--text-supporting-leading', '--font-weight-normal', '--color-text-secondary'],
    properties: typeProperties,
  },
  'banner-icon': {
    tokens: [],
    scopes: Object.fromEntries(Object.keys(bannerStatusScopes).map(scope => [scope, []])),
    properties: ['color', 'width', 'height'],
  },
  'banner-close': {
    tokens: ['--radius-element', '--size-element-sm', '--color-overlay-hover', '--color-overlay-pressed'],
    properties: ['color', 'background-color', 'border-radius'],
  },
  calendar: {
    tokens: ['--spacing-2', '--spacing-3', '--spacing-4', '--font-weight-semibold', '--text-label-size', '--text-label-leading', '--color-text-primary'],
    scopes: {'mode:single': [], 'mode:range': []},
    properties: ['padding', 'min-width'],
  },
  'calendar-nav': {
    tokens: ['--radius-element', '--color-text-primary', '--color-text-disabled'],
    scopes: {'nav:prev': [], 'nav:next': []},
    properties: ['color', 'background-color', 'border-radius'],
  },
  'calendar-day': {
    tokens: [
      '--size-element-sm', '--radius-full', '--text-body-size', '--text-body-leading', '--color-text-primary',
      '--color-text-secondary', '--color-border-emphasized', '--color-accent', '--color-on-accent',
      '--color-overlay-hover', '--color-overlay-pressed', '--duration-fast', '--ease-standard',
      '--focus-outline-width', '--focus-outline-style', '--focus-outline-color', '--focus-outline-offset',
    ],
    scopes: {'marker:today-only': []},
    properties: [...typeProperties, 'min-width', 'min-height', 'border-radius', 'background-color', 'box-shadow', 'opacity'],
  },
  'calendar-range': {
    tokens: ['--color-accent-muted', '--radius-full'],
    scopes: calendarRangeScopes,
    properties: calendarRangeProperties,
  },
  'calendar-range-preview': {
    tokens: ['--color-overlay-hover', '--radius-full'],
    scopes: calendarRangeScopes,
    properties: calendarRangeProperties,
  },
  grid: {
    tokens: layoutSpacingTokens,
    scopes: {
      ...layoutGapScopes, ...gridAlignmentScopes,
      'columns:fill': [], 'columns:fit': [],
    },
    properties: ['gap', 'column-gap', 'row-gap', 'grid-template-columns', 'grid-auto-rows', 'align-items', 'justify-items'],
  },
  'grid-span': {
    tokens: [],
    properties: ['grid-column', 'grid-row', 'grid-template-columns', 'min-width', 'height'],
  },
  stack: {
    tokens: layoutSpacingTokens,
    scopes: {
      ...layoutGapScopes, 'direction:horizontal': [], 'direction:vertical': [],
      'wrap:nowrap': [], 'wrap:wrap': [], 'wrap:wrap-reverse': [],
    },
    properties: ['gap', 'column-gap', 'row-gap', 'padding', 'padding-inline', 'padding-block', 'align-items', 'justify-content'],
  },
  'stack-item': {
    tokens: [],
    scopes: {'size:fill': [], 'size:static': []},
    properties: ['flex-grow', 'flex-shrink', 'align-self', 'min-width', 'min-height', 'overflow'],
  },
  center: {
    tokens: layoutSpacingTokens,
    scopes: {'axis:both': [], 'axis:horizontal': [], 'axis:vertical': []},
    properties: ['padding', 'padding-inline', 'padding-block', 'align-items', 'justify-content', 'width', 'height', 'max-width', 'min-height'],
  },
  'aspect-ratio': {
    tokens: [],
    scopes: {'shape:rectangle': [], 'shape:ellipse': []},
    properties: ['aspect-ratio', 'border-radius', 'width', 'overflow'],
  },
  breadcrumbs: {
    tokens: ['--spacing-1'],
    scopes: {'variant:default': [], 'variant:supporting': []},
    properties: [],
  },
  'breadcrumb-item': {
    tokens: ['--spacing-1', '--font-weight-semibold', '--color-text-secondary', '--text-supporting-size', '--text-supporting-leading'],
    scopes: breadcrumbScopes,
    properties: ['gap', 'font-family', 'font-size', 'line-height'],
  },
  'breadcrumb-item-menu-trigger': {
    tokens: [
      '--spacing-1', '--color-text-secondary', '--text-supporting-size', '--text-supporting-leading',
      '--focus-outline-width', '--focus-outline-style', '--focus-outline-color', '--focus-outline-offset',
    ],
    scopes: {'variant:default': [], 'variant:supporting': []},
    properties: [...typeProperties, 'gap', 'padding-block'],
  },
  'breadcrumb-menu': {
    tokens: ['--spacing-0-5', '--spacing-1', '--spacing-4', '--radius-container'],
    properties: ['gap', 'padding', 'border-radius', 'max-height'],
  },
  button: {
    tokens: [
      '--radius-element', '--color-overlay-hover', '--color-overlay-pressed',
      '--spacing-2', '--spacing-3',
    ],
    variants: {
      primary: ['--color-accent', '--color-on-accent'],
      secondary: ['--color-neutral', '--color-text-primary'],
      ghost: ['--color-text-primary'],
      destructive: ['--color-error', '--color-on-error'],
    },
    scopes: {
      ...Object.fromEntries(['sm', 'md', 'lg'].map(size =>
        [`size:${size}`, [`--size-element-${size}`]],
      )),
      'elevation:none': [], 'elevation:low': [], 'elevation:med': [], 'elevation:high': [],
    },
    properties: ['color', ...layoutPaintProperties, 'box-shadow'],
  },
  card: {
    tokens: ['--radius-container'],
    variants: cardVariantTokens,
    scopes: {
      'elevation:none': [],
      'elevation:low': ['--shadow-low'],
      'elevation:med': ['--shadow-med'],
      'elevation:high': ['--shadow-high'],
    },
    properties: [...containerPaintProperties, 'border-radius', ...derivedContainerPaddingProperties],
  },
  code: {
    tokens: [
      '--font-family-code', '--text-code-size', '--color-background-muted',
      '--spacing-0', '--spacing-1', '--radius-inner',
    ],
    scopes: {
      'color:primary': ['--color-text-primary'],
      'color:secondary': ['--color-text-secondary'],
      'color:inherit': [],
      'size:inherit': [],
    },
    properties: ['font-family', 'font-size', 'line-height', 'background-color', 'color', 'border-radius'],
  },
  carousel: {
    tokens: [
      '--color-background-popover', '--radius-full', '--shadow-med', '--duration-fast', '--ease-standard',
      '--focus-outline-color', '--focus-outline-offset', '--focus-outline-style', '--focus-outline-width',
    ],
    properties: ['background-color'],
  },
  ...chatParts,
  'carousel-scroller': {
    tokens: carouselSpacingTokens,
    scopes: {
      ...Object.fromEntries(carouselSpacingSteps.slice(0, 7).map(step => [`gap:${step}`, []])),
      ...Object.fromEntries(carouselSpacingSteps.map(step => [`padding:${step}`, []])),
      'snap:snap': [],
      'edgeFade:edge-fade': [],
    },
    properties: ['gap', 'padding', 'padding-block', 'padding-inline', 'scroll-padding-inline'],
  },
  collapsible: {
    tokens: ['--border-width', '--color-border'],
    scopes: disclosureDensityScopes,
    properties: ['background-color', ...layoutDividerProperties('block-start')],
  },
  'collapsible-trigger': {
    tokens: [
      '--font-family-body', '--text-large-size', '--text-large-leading', '--font-weight-semibold',
      '--color-text-primary', '--color-overlay-pressed', '--spacing-1', '--spacing-2', '--spacing-3',
      '--focus-outline-width', '--focus-outline-style', '--focus-outline-color', '--focus-outline-offset',
      '--duration-fast', '--ease-standard',
    ],
    scopes: {...disclosureDensityScopes, 'chevronPosition:start': [], 'chevronPosition:end': []},
    properties: [...typeProperties, 'background-color', 'padding-block'],
  },
  'collapsible-content': {
    tokens: [...layerTextTokens, '--spacing-1', '--spacing-2', '--spacing-3'],
    scopes: disclosureDensityScopes,
    properties: [...typeProperties, 'background-color', 'padding-block-start', 'padding-block-end'],
  },
  'collapsible-group': {
    tokens: ['--border-width', '--color-border', '--spacing-1', '--spacing-2', '--spacing-3'],
    scopes: disclosureDensityScopes,
    properties: ['background-color', 'gap'],
  },
  'command-palette-empty': {
    tokens: [...supportingTypeTokens, '--color-text-secondary', '--spacing-4', '--spacing-8'],
    properties: [...typeProperties, 'padding-block', 'padding-inline', 'background-color'],
  },
  'command-palette-footer': {
    tokens: [...supportingTypeTokens, '--color-text-secondary', '--spacing-1', '--spacing-2', '--spacing-4'],
    properties: [...typeProperties, 'gap', 'padding-block', 'padding-inline', 'background-color'],
  },
  'command-palette-group': {
    tokens: ['--spacing-0-5', '--spacing-1', '--spacing-3'],
    properties: ['gap', 'padding-block', 'background-color'],
  },
  'command-palette-group-heading': {
    tokens: [...supportingTypeTokens, '--color-text-secondary', '--spacing-1', '--spacing-3'],
    properties: [...typeProperties, 'padding-block', 'padding-inline'],
  },
  'command-palette-input': {
    tokens: [...chatBodyTokens, '--color-text-secondary', '--spacing-1', '--spacing-2', '--spacing-3', '--spacing-4'],
    properties: ['gap', 'padding-block', 'padding-inline', 'background-color'],
  },
  'command-palette-item': {
    tokens: [
      '--font-family-body', ...navLabelTokens, '--color-accent-muted', '--color-overlay-hover',
      '--color-text-primary', '--radius-inner', '--spacing-2', '--spacing-3',
    ],
    properties: [...typeProperties, 'gap', 'padding-block', 'padding-inline', 'background-color', 'border-radius', 'opacity'],
  },
  'command-palette-list': {
    tokens: ['--spacing-0-5', '--spacing-1'],
    properties: ['gap', 'padding', 'background-color', 'max-height'],
  },
  'power-search': {
    tokens: [
      '--spacing-1', '--spacing-2', '--spacing-3', '--font-family-body',
      '--text-body-size', '--text-body-leading', '--color-text-secondary', ...tabSizeTokens,
    ],
    properties: ['width', 'background-color'],
  },
  dialog: {
    tokens: ['--color-background-surface', '--radius-container', '--shadow-high', ...layerTextTokens],
    scopes: {'variant:standard': [], 'variant:fullscreen': []},
    properties: [...panelPaintProperties, ...typeProperties, ...derivedContainerPaddingProperties],
  },
  'date-input': dateWrapper,
  'date-range-input': dateWrapper,
  'date-input-toggle-icon': dateToggleIcon,
  'date-range-input-toggle-icon': dateToggleIcon,
  'date-range-input-presets': {
    tokens: ['--spacing-1', '--spacing-3', '--border-width', '--color-border-emphasized'],
    properties: [
      'gap', 'padding', 'border-inline-end-color', 'border-inline-end-style', 'border-inline-end-width',
      'border-block-end-color', 'border-block-end-style', 'border-block-end-width',
    ],
  },
  'date-range-input-preset': {
    tokens: [
      '--spacing-1', '--spacing-2', '--radius-element', '--color-overlay-hover',
      '--font-family-body', '--text-label-size', '--text-label-leading', '--color-text-primary',
      '--color-accent-muted', '--color-text-accent', '--color-text-disabled',
    ],
    properties: [...typeProperties, 'background-color', 'border-radius', 'padding'],
  },
  divider: {
    tokens: ['--border-width', '--color-border', '--color-border-emphasized', '--spacing-3', '--text-supporting-size',
      '--text-supporting-leading', '--color-text-secondary'],
    variants: {subtle: ['--color-border'], strong: ['--color-border-emphasized']},
    scopes: {'orientation:horizontal': [], 'orientation:vertical': []},
    properties: [],
  },
  drawer: {
    tokens: ['--color-background-surface', '--shadow-high', ...layerTextTokens],
    scopes: {'side:start': [], 'side:end': []},
    properties: [...panelPaintProperties, ...typeProperties, ...derivedContainerPaddingProperties],
  },
  'dropdown-menu': {
    tokens: ['--spacing-1'],
    scopes: {
      'presentation:adaptive': [],
      'presentation:popover': ['--color-background-popover', '--radius-container', '--shadow-low', '--spacing-0-5', '--spacing-4'],
      'presentation:bottom-sheet': [],
    },
    properties: [...panelPaintProperties, 'padding', ...boxPaddingSides, 'gap'],
  },
  'dropdown-menu-item': {
    tokens: [
      '--color-text-primary', '--font-family-body', '--text-label-size', '--text-label-leading',
      '--color-overlay-hover', '--color-overlay-pressed', '--focus-outline-width', '--spacing-2',
    ],
    scopes: {
      'size:sm': ['--spacing-1'],
      'size:md': ['--spacing-1-5'],
      'size:lg': [],
      'variant:destructive': ['--color-text-error'],
    },
    properties: [...typeProperties, 'padding', 'padding-block', 'padding-inline', 'background-color'],
  },
  'dropdown-menu-section-heading': {
    tokens: [
      '--spacing-1', '--spacing-2', '--font-family-body', '--text-supporting-size',
      '--text-supporting-leading', '--color-text-secondary',
    ],
    properties: [...typeProperties, 'padding', 'padding-block', 'padding-inline'],
  },
  field: {
    tokens: ['--spacing-1'],
    scopes: {'layout:horizontal-labels': ['--border-width']},
    properties: ['gap'],
  },
  'field-label': {
    tokens: [
      '--spacing-1', '--font-family-body', '--text-label-size', '--text-label-leading',
      '--font-weight-semibold', '--color-text-primary', '--color-text-disabled',
      '--font-weight-normal', '--text-supporting-size', '--text-supporting-leading', '--color-text-secondary',
    ],
    properties: [...typeProperties, 'gap'],
  },
  'field-status': {
    tokens: [...supportingTypeTokens, '--spacing-1', '--spacing-2', '--radius-element'],
    scopes: {
      ...Object.fromEntries(fieldStatusTypes.map(type =>
        [`type:${type}`, [`--color-${type}-muted`, `--color-on-${type}-muted`]],
      )),
      'variant:attached': ['--spacing-1-5'],
      'variant:detached': [],
      'variant:tooltip': [],
    },
    properties: [...typeProperties, 'background-color', 'border-radius', 'padding-block', 'padding-inline', 'margin-top'],
  },
  'field-status-icon': {
    tokens: ['--text-supporting-size', '--text-supporting-leading'],
    scopes: Object.fromEntries(fieldStatusTypes.map(type => [`type:${type}`, []])),
    properties: ['color', 'height'],
  },
  'input-group': {
    tokens: ['--border-width', '--radius-element'],
    scopes: inputScopes,
    properties: ['height'],
  },
  'input-group-text': {
    tokens: [
      '--spacing-2', '--color-background-muted', '--font-family-body', '--text-body-size',
      '--text-body-leading', '--color-text-secondary', '--border-width',
      '--color-border-emphasized', '--radius-element',
    ],
    properties: [...typeProperties, 'background-color', 'border-style', 'border-width', 'border-color', 'padding-inline'],
  },
  'input-status-icon': {
    tokens: [],
    scopes: {
      'size:md': [],
      ...Object.fromEntries(fieldStatusTypes.map(status => [`status:${status}`, [`--color-icon-${status}`]])),
    },
    properties: ['color', 'width', 'height'],
  },
  markdown: {
    tokens: ['--font-family-body', '--color-text-primary', '--text-body-size', '--text-body-leading'],
    scopes: {'density:default': [], 'density:compact': []},
    properties: [...typeProperties, 'width', 'max-width'],
  },
  ...Object.fromEntries([
    ['blockquote', '4', '2'],
    ['codeblock', '4', '2'],
    ['heading', '6', '3'],
    ['hr', '6', '3'],
    ['image', '3', '2'],
    ['list', '3', '1'],
    ['paragraph', '3', '1'],
    ['table', '4', '2'],
  ].map(([block, defaultStep, compactStep]) => {
    const heading = block === 'heading';
    const rule = block === 'hr';
    return [`markdown-${block}`, {
      tokens: [
        ...(heading ? ['--font-family-heading', '--color-text-primary'] : []),
        ...(rule ? ['--border-width', '--color-border'] : []),
      ],
      scopes: heading ? {
        'density:default': ['--spacing-6', '--spacing-3', '--spacing-4', '--spacing-2'],
        'density:compact': ['--spacing-4', '--spacing-2', '--spacing-3', '--spacing-1'],
        ...Object.fromEntries([1, 2, 3, 4, 5, 6].map(level =>
          [`level:${level}`, textScaleTokens(`heading-${level}`)],
        )),
      } : {
        'density:default': [`--spacing-${defaultStep}`],
        'density:compact': [`--spacing-${compactStep}`],
      },
      properties: [
        'margin-block-start', 'margin-block-end',
        ...(heading ? typeProperties : []),
        ...(rule ? ['border-top-color', 'border-top-width', 'border-top-style'] : []),
      ],
    }];
  })),
  'code-block': {
    tokens: ['--color-syntax-background'],
    scopes: {
      'size:sm': [], 'size:md': [], 'container:section': [],
      'container:card': ['--color-border', '--border-width', '--radius-element'],
    },
    scopeValues: codeLanguageScope,
    properties: [...panelPaintProperties, 'width', 'min-width', 'max-width'],
  },
  'code-block-header': {
    tokens: ['--color-syntax-background', '--color-border', '--border-width', '--spacing-2', '--spacing-4'],
    scopes: {'size:sm': [], 'size:md': [], 'container:card': [], 'container:section': []},
    scopeValues: codeLanguageScope,
    properties: ['background-color', 'border-bottom-color', 'border-bottom-width', 'border-bottom-style', 'padding-block', 'padding-inline'],
  },
  'code-block-title': {
    tokens: ['--font-family-code', '--font-weight-medium', '--color-syntax-comment', '--text-supporting-size', '--text-supporting-leading'],
    scopes: {'size:sm': [], 'size:md': []},
    scopeValues: codeLanguageScope,
    properties: typeProperties,
  },
  'code-block-copy-button': {
    tokens: ['--color-syntax-comment'],
    properties: ['color'],
  },
  blockquote: {
    tokens: ['--color-text-secondary', '--color-border-emphasized', '--spacing-0-5', '--spacing-4',
      '--spacing-2', '--text-supporting-size', '--text-supporting-leading'],
    properties: ['color', 'border-inline-start-color', 'border-inline-start-style', 'border-inline-start-width', 'padding-inline-start'],
  },
  citation: {
    tokens: ['--color-text-secondary', '--color-text-primary', '--color-overlay-hover', '--text-supporting-size',
      '--text-supporting-leading', '--spacing-1', '--spacing-5', '--duration-fast-max', '--ease-standard'],
    scopes: {
      'variant:label': ['--text-supporting-weight', '--radius-element', '--border-width', '--color-border', '--spacing-2', '--spacing-0-5'],
      'variant:number': ['--font-weight-semibold', '--color-accent-muted', '--radius-full'],
    },
    properties: [...typeProperties, ...panelPaintProperties, 'min-width', 'height', 'gap', 'padding-inline', 'margin-inline-start'],
  },
  'rich-text-editor': {
    tokens: inputWrapperTokens,
    scopes: {
      ...Object.fromEntries(['sm', 'md', 'lg'].map(size => [`size:${size}`, []])),
      ...inputStatusScopes,
    },
    properties: inputWrapperProperties,
  },
  heading: {
    tokens: ['--font-family-heading'],
    scopes: headingScopes,
    properties: typeProperties,
  },
  text: {
    // Weight changes a token read but is not reflected as a visual axis.
    tokens: textWeights.map(weight => `--font-weight-${weight}`),
    scopes: textScopes,
    properties: typeProperties,
  },
  'text-input': {
    tokens: inputWrapperTokens,
    scopes: {...inputScopes, ...inputStatusScopes},
    properties: inputWrapperProperties,
  },
  'app-shell': appShellScope,
  'app-shell-header': appShellScope,
  'app-shell-sidenav': appShellScope,
  layout: {
    tokens: layoutSpacingTokens,
    scopes: {'height:fill': [], 'height:auto': []},
    properties: [],
  },
  list: {
    tokens: ['--spacing-0-5', '--spacing-2'],
    scopes: {...listDensityScopes, 'listStyle:none': [], 'listStyle:disc': [], 'listStyle:decimal': [], 'listStyle:circle': []},
    properties: ['gap', 'background-color'],
  },
  'list-item': {
    tokens: ['--border-width', '--color-border', '--color-accent', '--color-icon-disabled', '--color-icon-secondary',
      '--color-overlay-pressed', '--color-text-primary', '--spacing-1', '--spacing-4', '--text-body-size', '--text-body-leading'],
    properties: ['background-color', 'border-color'],
  },
  item: {
    tokens: [
      ...navTextTokens, ...navSupportingTokens, '--text-body-size', '--text-body-leading',
      '--color-accent-muted', '--color-overlay-hover', '--color-overlay-pressed',
      '--radius-element', '--spacing-1', '--spacing-2', '--spacing-3',
    ],
    scopes: {...listDensityScopes, 'align:center': [], 'align:start': [], 'align:first-line': []},
    properties: ['gap', 'padding', 'background-color', 'border-radius'],
  },
  'tree-list': {
    tokens: ['--color-border-emphasized', '--spacing-0-5', '--spacing-1', '--spacing-2', '--spacing-3', '--spacing-4', '--spacing-5'],
    scopes: {...listDensityScopes, 'variant:lineGuides': [], 'variant:noGuides': []},
    properties: ['gap', 'background-color'],
  },
  'tree-list-item': {
    tokens: ['--spacing-0-5', '--spacing-1', '--spacing-2', '--spacing-3', '--color-accent-muted', '--radius-element'],
    scopes: listDensityScopes,
    properties: ['gap', 'padding-inline', 'padding-block', 'background-color', 'border-radius'],
  },
  'tree-list-item-label': {
    tokens: [...navTextTokens, ...navSupportingTokens, '--text-body-size', '--text-body-leading'],
    properties: typeProperties,
  },
  'tree-list-chevron': {
    tokens: ['--color-icon-secondary', '--radius-inner', '--spacing-4'],
    scopes: indicatorStateScopes,
    properties: ['width', 'height', 'color', 'border-radius'],
  },
  'tree-list-guide': {
    tokens: ['--color-border-emphasized'],
    properties: ['background-color'],
  },
  'selector-option': {
    tokens: ['--color-text-primary', '--color-text-secondary'],
    properties: typeProperties,
  },
  'selector-option-row': selectorDropdownRow,
  'selector-empty-state': selectorEmptyState,
  'selector-section-heading': selectorSectionHeading,
  'selector-check': {
    tokens: ['--color-icon-primary'],
    properties: ['color', 'width', 'height'],
  },
  'selector-indicator-icon': {
    tokens: ['--color-icon-secondary'],
    scopes: indicatorStateScopes,
    properties: ['color', 'width', 'height'],
  },
  'selector-search': {
    tokens: ['--font-family-body', '--text-body-size', '--text-body-leading', ...navTextTokens],
    properties: [...typeProperties, 'background-color'],
  },
  'multi-selector-empty-state': selectorEmptyState,
  'multi-selector-section-heading': selectorSectionHeading,
  'multi-selector-option': {
    tokens: ['--font-family-body', ...navLabelTokens, '--font-weight-medium', '--color-text-primary',
      '--color-text-disabled', '--radius-element', '--color-overlay-hover', '--spacing-2'],
    scopes: {
      'size:sm': ['--spacing-0-5', '--spacing-1'],
      'size:md': ['--spacing-1', '--spacing-1-5'],
      'size:lg': ['--spacing-1'],
    },
    properties: [...typeProperties, 'gap', 'padding-inline', 'padding-block', 'background-color', 'border-radius', 'opacity'],
  },
  'more-menu': {
    tokens: ['--spacing-1'],
    scopes: {
      'presentation:popover': [...menuPaintTokens, '--spacing-0-5', '--spacing-4'],
      'presentation:bottom-sheet': [],
    },
    properties: [...panelPaintProperties, 'padding', 'gap'],
  },
  'multi-selector-search': {
    tokens: ['--spacing-1', '--spacing-1-5', '--spacing-2', '--radius-element', '--color-accent',
      '--font-family-body', ...navLabelTokens, '--color-text-primary', '--duration-fast', '--ease-standard'],
    properties: ['background-color', 'padding-block', 'padding-inline'],
  },
  'multi-selector-indicator-icon': {
    tokens: ['--color-icon-secondary'],
    scopes: indicatorStateScopes,
    properties: ['color', 'width', 'height'],
  },
  'typeahead-popup': {
    tokens: menuPaintTokens,
    properties: panelPaintProperties,
  },
  'typeahead-option': selectorDropdownRow,
  'typeahead-empty-state': {
    tokens: ['--color-text-secondary', '--spacing-3', ...navSupportingTokens],
    properties: [...typeProperties, 'padding'],
  },
  'typeahead-item': {
    tokens: [...navTextTokens, ...navLabelTokens, ...navSupportingTokens, '--font-weight-normal', '--spacing-2'],
    properties: ['gap', 'background-color'],
  },
  switch: {
    tokens: ['--color-accent', '--color-background-gray', '--color-tint-hover', '--color-overlay-pressed', '--radius-full', ...cardFocusTokens],
    scopes: paginationSizeScopes,
    properties: ['background-color', 'border-radius', 'width', 'height', 'opacity'],
  },
  'switch-thumb': {
    tokens: ['--color-background-surface', '--shadow-low', '--radius-full', '--color-overlay-pressed'],
    scopes: paginationSizeScopes,
    properties: ['background-color', 'border-radius', 'box-shadow', 'width', 'height'],
  },
  'switch-field': {
    tokens: ['--spacing-2'],
    scopes: {
      'labelPosition:start': [], 'labelPosition:end': [],
      'labelSpacing:hug': [], 'labelSpacing:spread': [],
    },
    properties: ['width', 'gap'],
  },
  'switch-label': {
    tokens: [...supportingTypeTokens, '--color-text-secondary'],
    properties: typeProperties,
  },
  'checkbox-input': {
    tokens: ['--spacing-2', '--radius-inner', '--color-overlay-pressed'],
    scopes: paginationSizeScopes,
    properties: ['gap', 'background-color'],
  },
  'checkbox-label': {
    tokens: [...supportingTypeTokens, '--color-text-secondary', '--font-weight-normal'],
    properties: typeProperties,
  },
  'checkbox-list': {
    tokens: ['--spacing-0-5', '--spacing-1', '--spacing-2'],
    properties: ['gap', 'background-color'],
  },
  'circular-progress': {
    tokens: [...navSupportingTokens, '--font-weight-medium', '--font-weight-normal', '--color-text-secondary', '--color-text-disabled', '--spacing-1'],
    scopes: {
      ...selectorOptionScopes,
      ...Object.fromEntries(['accent', 'success', 'warning', 'error', 'neutral'].map(variant => [`variant:${variant}`, []])),
    },
    properties: ['gap'],
  },
  'circular-progress-track': {
    tokens: ['--color-background-muted'],
    properties: ['stroke'],
  },
  'circular-progress-fill': {
    tokens: ['--duration-medium', '--ease-standard'],
    variants: progressBarFillPaintTokens,
    properties: ['stroke'],
  },
  'layout-content': {
    tokens: layoutSpacingTokens,
    scopes: layoutContainerScopes,
    properties: [...layoutPaintProperties, ...layoutPaddingProperties],
  },
  'layout-header': {
    tokens: ['--color-border', ...layoutSpacingTokens],
    scopes: layoutContainerScopes,
    properties: [...layoutPaintProperties, ...layoutDividerProperties('block-end'), 'height'],
  },
  'layout-footer': {
    tokens: ['--color-border', ...layoutSpacingTokens],
    scopes: layoutContainerScopes,
    properties: [...layoutPaintProperties, ...layoutDividerProperties('block-start'), 'height'],
  },
  'layout-panel': {
    tokens: ['--color-border', ...layoutSpacingTokens],
    properties: [
      ...layoutPaintProperties, ...layoutPaddingProperties,
      ...layoutDividerProperties('inline-start', 'inline-end'), 'width',
    ],
  },
  'metadata-list': {
    tokens: [
      '--spacing-2', '--spacing-3', '--spacing-4', '--color-text-accent',
      '--text-body-size', '--text-body-leading', '--font-weight-medium',
    ],
    scopes: {'orientation:horizontal': [], 'orientation:vertical': [], 'columns:single': [], 'columns:multi': []},
    properties: [],
  },
  'metadata-list-item': {
    tokens: [
      '--spacing-0-5', '--spacing-2', '--color-text-primary', '--color-text-secondary',
      '--text-body-size', '--text-body-leading', '--font-weight-medium',
    ],
    properties: ['gap'],
  },
  'number-input': {
    tokens: [
      ...inputWrapperTokens, '--spacing-4', '--color-icon-secondary', '--color-icon-disabled',
    ],
    scopes: {...inputScopes, ...inputStatusScopes},
    properties: [...inputWrapperProperties, ...derivedContainerPaddingProperties],
  },
  'number-input-stepper': {
    tokens: [
      '--color-background-surface', '--color-icon-secondary', '--color-icon-disabled',
      '--color-overlay-hover', '--color-overlay-pressed',
    ],
    scopes: {
      'direction:increment': [],
      'direction:decrement': ['--border-width', '--color-border-emphasized'],
    },
    properties: ['color', 'background-color', 'border-block-start-width', 'border-block-start-color', 'border-block-start-style'],
  },
  stepper: {
    tokens: ['--spacing-1', '--spacing-2', '--step-connector-gap'],
    localTokens: ['--step-connector-gap'],
    scopes: {
      'orientation:horizontal': [], 'orientation:vertical': [],
      'indicatorPosition:separated': [], 'indicatorPosition:on-track': [],
    },
    properties: ['gap', 'width'],
  },
  'stepper-frame': {
    tokens: ['--step-connector-gap'],
    localTokens: ['--step-connector-gap'],
    properties: ['gap', 'width'],
  },
  'stepper-summary': {
    tokens: ['--spacing-2'],
    properties: ['gap'],
  },
  step: {
    tokens: [
      '--spacing-0-5', '--spacing-1', '--spacing-2', '--spacing-3', '--spacing-4', '--spacing-6',
      '--radius-element', '--radius-full', '--color-accent', '--color-border', '--color-text-secondary',
    ],
    scopes: stepPaintScopes,
    scopeValues: {status: openVisualValue},
    properties: ['gap', 'background-color'],
  },
  'step-label': {
    tokens: [
      '--color-text-disabled', '--color-text-primary', '--color-text-secondary',
      '--font-weight-normal', '--font-weight-semibold', '--text-body-size', '--text-body-leading',
    ],
    scopes: stepPaintScopes,
    scopeValues: {status: openVisualValue, disabled: openVisualValue},
    properties: typeProperties,
  },
  'step-indicator': {
    tokens: [
      '--spacing-4', '--font-size-xs', '--font-weight-semibold', '--radius-full',
      '--color-background-muted', '--color-background-surface', '--color-icon-disabled',
      '--color-icon-secondary', '--color-text-disabled', '--color-text-secondary',
      ...['accent', 'success', 'warning', 'error'].flatMap(status =>
        [`--color-${status}`, `--color-on-${status}`],
      ),
      '--color-icon-success', '--color-icon-warning', '--color-icon-error',
    ],
    scopes: stepPaintScopes,
    scopeValues: {status: openVisualValue, disabled: openVisualValue},
    properties: ['width', 'height', 'border-radius', 'background-color', ...typeProperties],
  },
  'step-description': {
    tokens: ['--text-supporting-size', '--spacing-4', '--color-text-secondary'],
    scopes: stepPaintScopes,
    scopeValues: {status: openVisualValue},
    properties: typeProperties,
  },
  'step-bar': {
    tokens: ['--spacing-0-5', '--spacing-1', '--radius-full', '--color-border', '--color-accent', '--duration-medium'],
    properties: ['width', 'height', 'border-radius', 'background-color', 'margin-block-end'],
  },
  'step-connector': {
    tokens: ['--color-border', '--color-accent', '--duration-medium'],
    properties: ['background-color', 'border-radius'],
  },
  table: {
    tokens: [
      '--color-text-primary', '--color-text-secondary', '--color-border', '--color-background-muted',
      '--color-overlay-hover', '--border-width', '--spacing-1', '--spacing-2', '--spacing-3', '--spacing-4',
      '--text-body-size', '--text-body-leading', '--text-label-size', '--text-label-leading', '--font-weight-semibold',
    ],
    properties: ['width', 'border-collapse', 'border-spacing', 'table-layout', 'background-color', 'font-family', 'color'],
  },
  'table-scroll-wrapper': {
    tokens: [
      '--color-shadow', '--color-background-card', '--border-width',
      '--focus-outline-width', '--focus-outline-color', '--focus-outline-style',
    ],
    properties: ['width', 'max-height', 'background-color'],
  },
  'table-header': {
    tokens: [
      '--color-text-secondary', '--color-border', '--border-width', '--font-weight-semibold',
      '--text-label-size', '--text-label-leading', '--spacing-1', '--spacing-2', '--spacing-3', '--spacing-4',
    ],
    properties: ['background-color'],
  },
  'table-footer': {
    tokens: ['--color-text-primary', '--color-border', '--border-width', '--text-body-size', '--text-body-leading',
      '--spacing-1', '--spacing-2', '--spacing-3', '--spacing-4'],
    properties: ['background-color'],
  },
  'table-body': {
    tokens: ['--color-background-muted', '--color-overlay-hover', '--color-border', '--border-width',
      '--text-body-size', '--text-body-leading', '--spacing-1', '--spacing-2', '--spacing-3', '--spacing-4'],
    properties: ['background-color'],
  },
  'table-row': {
    tokens: [
      '--color-background-muted', '--color-overlay-hover', '--duration-fast', '--ease-standard',
      '--spacing-1', '--spacing-2', '--spacing-3', '--spacing-4',
    ],
    scopes: {'parity:even': [], 'parity:odd': []},
    properties: ['background-color'],
  },
  'table-cell': {
    tokens: ['--text-body-size', '--text-body-leading', '--color-border', '--border-width'],
    scopes: tableDensityScopes,
    properties: [...typeProperties, 'padding-block', 'padding-inline', 'background-color'],
  },
  'table-header-cell': {
    tokens: [
      '--text-label-size', '--text-label-leading', '--font-weight-semibold',
      '--color-text-secondary', '--color-border', '--border-width',
    ],
    scopes: tableDensityScopes,
    properties: [...typeProperties, 'padding-block', 'padding-inline', 'background-color',
      'border-bottom-color', 'border-bottom-style', 'border-bottom-width'],
  },
  pagination: {
    tokens: ['--spacing-1', '--spacing-4', '--spacing-10'],
    scopes: paginationScopes,
    properties: ['gap'],
  },
  'pagination-list': {
    tokens: ['--spacing-1', '--spacing-1-5', '--spacing-2', '--spacing-4'],
    scopes: paginationScopes,
    properties: ['gap'],
  },
  'pagination-item': {
    tokens: ['--spacing-1', '--radius-element', '--color-neutral', '--color-text-primary',
      '--color-text-secondary', '--color-overlay-hover', '--color-overlay-pressed', '--size-element-sm', '--size-element-md'],
    properties: [...typeProperties, 'background-color', 'border-radius', 'width', 'height'],
  },
  'pagination-dot': {
    tokens: ['--color-neutral', '--color-accent', '--spacing-1-5', '--spacing-2', '--duration-fast', '--ease-standard'],
    scopes: paginationSizeScopes,
    properties: ['background-color', 'border-radius', 'width', 'height', 'opacity'],
  },
  'pagination-ellipsis': {
    tokens: [...navLabelTokens, ...navSupportingTokens, '--size-element-sm', '--size-element-md', '--color-text-secondary'],
    properties: [...typeProperties, 'min-width', 'min-height'],
  },
  'pagination-input-label': {
    tokens: [...navLabelTokens, ...navSupportingTokens, '--color-text-secondary'],
    scopes: paginationSizeScopes,
    properties: typeProperties,
  },
  'pagination-input-total': {
    tokens: [...navLabelTokens, ...navSupportingTokens, '--color-text-secondary'],
    scopes: paginationSizeScopes,
    properties: typeProperties,
  },
  slider: {
    tokens: ['--spacing-2', ...navSupportingTokens, ...navLabelTokens, ...navTextTokens, '--font-family-body'],
    scopes: sliderOrientationScopes,
    properties: ['gap', 'padding-block-end'],
  },
  'slider-control': {
    tokens: ['--color-track', '--color-accent', '--color-background-muted', '--color-text-secondary'],
    scopes: sliderOrientationScopes,
    properties: ['width', 'height', 'min-width', 'min-height'],
  },
  'slider-track': {
    tokens: ['--color-track', '--radius-full'],
    scopes: sliderOrientationScopes,
    properties: ['background-color', 'border-radius', 'width', 'height'],
  },
  'slider-thumb': {
    tokens: ['--color-accent', '--color-tint-hover', '--color-overlay-pressed', '--radius-full',
      '--duration-fast', '--ease-standard', '--focus-outline-width', '--focus-outline-style',
      '--focus-outline-color', '--focus-outline-offset'],
    scopes: sliderOrientationScopes,
    properties: ['background-color', 'border-radius', 'width', 'height', 'box-shadow'],
  },
  'tab-bar': {
    tokens: [
      '--radius-full', '--color-background-popover', '--shadow-med', '--color-text-primary',
      '--color-text-disabled', '--color-accent', '--color-overlay-pressed', '--font-family-body',
      '--font-weight-medium', '--font-weight-semibold', '--duration-medium', '--ease-standard',
    ],
    properties: ['gap', 'padding', 'border-radius', 'background-color', 'box-shadow'],
  },
  'tab-bar-item': {
    tokens: [
      '--color-text-primary', '--color-text-disabled', '--color-accent', '--color-overlay-pressed',
      '--radius-full', '--font-family-body', '--font-weight-medium', '--font-weight-semibold',
      '--focus-outline-width', '--focus-outline-style', '--focus-outline-color', '--focus-outline-offset',
    ],
    properties: [...typeProperties, 'gap', 'background-color', 'border-radius'],
  },
  'media-player': {
    tokens: ['--color-background-surface', '--color-text-primary', '--color-accent', '--radius-container',
      '--spacing-1', '--spacing-2', '--duration-medium', '--ease-standard'],
    scopes: {'controls:visible': [], 'controls:hidden': []},
    properties: ['background-color', 'width', 'height'],
  },
  'media-player-element': {
    tokens: [],
    scopes: {'kind:audio': [], 'kind:video': []},
    properties: ['width', 'height', 'object-fit', 'object-position'],
  },
  'media-time-slider': {
    tokens: [
      '--radius-full', '--radius-container', '--color-track', '--color-accent', '--color-text-primary',
      '--color-background-surface', '--spacing-1', '--spacing-2', '--font-family-body', ...navSupportingTokens,
    ],
    properties: ['width', 'background-color'],
  },
  'media-volume': {
    tokens: mediaRevealTokens,
    properties: ['gap', 'background-color'],
  },
  'media-playback-rate': {
    tokens: mediaRevealTokens,
    scopes: {'variant:slider': [], 'variant:menu': []},
    properties: ['gap', 'background-color'],
  },
  'media-time': {
    tokens: ['--color-text-primary', ...navSupportingTokens],
    scopes: {'display:current': [], 'display:duration': [], 'display:remaining': [], 'display:current-duration': []},
    properties: typeProperties,
  },
  ...Object.fromEntries(mediaControlButtons.map(name => [name, {
    tokens: ['--color-text-primary', '--radius-element'],
    properties: ['color', 'background-color', 'border-radius'],
  }])),
  'media-playback-rate-button': {
    tokens: ['--color-text-primary', '--radius-element', '--spacing-3'],
    properties: ['color', 'background-color', 'border-radius', 'min-width'],
  },
  'media-volume-slider': {
    tokens: ['--color-accent', '--color-track'],
    properties: ['width'],
  },
  'media-playback-rate-slider': {
    tokens: ['--color-accent', '--color-track'],
    properties: ['width'],
  },
  'tab-list': {
    tokens: ['--spacing-0-5', '--spacing-1', '--border-width', '--color-border'],
    scopes: Object.fromEntries(tabSizes.map((size, index) => [`size:${size}`, [tabSizeTokens[index]]])),
    properties: ['gap', 'padding-block-end', 'border-bottom-width', 'border-bottom-style', 'border-bottom-color'],
  },
  'tab-strip': {
    tokens: ['--spacing-3', '--spacing-8', '--focus-outline-width', '--focus-outline-offset', '--duration-medium', '--ease-standard'],
    properties: ['gap', 'scroll-padding-inline'],
  },
  'tab-scroll-button': {
    tokens: [...tabSizeTokens, '--radius-full', '--color-background-popover', '--shadow-low',
      '--color-text-secondary', '--color-text-primary'],
    properties: ['height', 'width', 'border-radius', 'background-color', 'color', 'box-shadow'],
  },
  tab: {
    tokens: [...tabControlTokens, '--color-overlay-pressed'],
    properties: [...typeProperties, 'gap', 'padding-inline', 'min-height', 'border-radius'],
  },
  'tab-indicator': {
    tokens: ['--spacing-3', '--radius-full', '--duration-fast', '--ease-standard', '--color-accent', '--color-icon-primary'],
    properties: ['background-color', 'border-radius', 'height', 'opacity'],
  },
  'tab-menu': {
    tokens: [...tabControlTokens, '--spacing-4'],
    properties: [...typeProperties, 'gap', 'padding-inline', 'min-height', 'border-radius'],
  },
  'tab-menu-dropdown': {
    tokens: ['--spacing-0-5', '--spacing-1', '--spacing-3', '--text-supporting-size',
      '--text-supporting-leading', '--color-text-secondary', '--font-weight-semibold'],
    properties: ['gap', 'padding-block', 'padding-inline'],
  },
  'tab-menu-item': {
    tokens: [...tabTypeTokens, ...tabSizeTokens, '--spacing-2', '--spacing-3', '--radius-element', '--color-text-primary',
      '--color-overlay-hover', '--font-weight-medium', '--duration-fast', '--ease-standard'],
    properties: [...typeProperties, 'gap', 'padding-block', 'padding-inline', 'min-height', 'background-color', 'border-radius'],
  },
  'text-area': {
    tokens: [...inputWrapperTokens, '--spacing-6', '--spacing-7', '--spacing-12'],
    scopes: {'size:sm': [], 'size:md': [], 'size:lg': [], ...inputStatusScopes},
    properties: inputWrapperProperties,
  },
  'text-area-control': {
    tokens: [
      '--spacing-1', '--spacing-2', '--spacing-6', '--spacing-7', '--spacing-12',
      '--font-family-body', '--text-body-size', '--text-body-leading',
      '--color-text-primary', '--color-text-secondary',
    ],
    properties: [...typeProperties, 'background-color', 'padding-block', 'padding-inline'],
  },
  'text-area-counter': {
    tokens: [...supportingTypeTokens, '--spacing-1', '--color-text-secondary', '--color-text-error'],
    properties: [...typeProperties, 'gap'],
  },
  'side-nav': {
    tokens: [
      ...navSupportingTokens, ...navTextTokens, '--text-large-size', '--text-large-leading',
      '--font-weight-normal', '--font-weight-semibold', '--color-icon-secondary', '--color-overlay-hover',
      '--radius-container', '--radius-element', '--spacing-0-5', '--spacing-1', '--spacing-2',
      '--spacing-6', '--spacing-7', '--spacing-8', '--spacing-12',
    ],
    scopes: {'mode:topbar': []},
    properties: ['gap', 'padding', 'background-color'],
  },
  'side-nav-heading': {
    tokens: [
      ...navSupportingTokens, ...navTextTokens, '--text-large-size', '--text-large-leading',
      '--font-weight-normal', '--font-weight-semibold', '--color-icon-secondary', '--color-overlay-hover',
      '--radius-element', '--spacing-1', '--spacing-2', '--spacing-7', '--spacing-8',
    ],
    properties: ['gap', 'padding', 'background-color', 'color'],
  },
  'side-nav-item': {
    tokens: [
      ...navLabelTokens, '--font-weight-normal', '--font-weight-medium', '--color-text-primary',
      '--color-text-disabled', '--color-neutral', '--color-overlay-hover', '--color-overlay-pressed',
      '--radius-element', '--spacing-1', '--spacing-2', '--spacing-6',
    ],
    scopes: Object.fromEntries(tabSizes.map(size => [`size:${size}`, [`--size-element-${size}`]])),
    properties: [...typeProperties, 'gap', 'padding-inline', 'min-height', 'background-color', 'border-radius'],
  },
  'side-nav-section': {
    tokens: [...navSupportingTokens, '--font-weight-semibold', '--color-text-secondary', '--spacing-0-5', '--spacing-1', '--spacing-2'],
    properties: ['padding-block', 'background-color', 'color'],
  },
  'mobile-nav': {
    tokens: ['--color-overlay', '--duration-medium', '--ease-standard'],
    scopes: mobileNavSideScopes,
    properties: [],
  },
  'mobile-nav-drawer': {
    tokens: [
      '--border-width', '--color-border', '--color-background-surface', '--color-text-primary',
      '--ease-standard', '--spacing-1', '--spacing-2', '--spacing-12',
    ],
    scopes: mobileNavSideScopes,
    properties: [
      ...panelPaintProperties, 'color', 'width', 'max-width',
      ...layoutDividerProperties('inline-start', 'inline-end'),
    ],
  },
  'top-nav': {
    tokens: ['--spacing-0-5', '--spacing-1', '--spacing-2', '--spacing-4'],
    scopes: {'mode:mobile-bar': []},
    properties: ['gap', 'padding-inline', 'background-color'],
  },
  'top-nav-item': {
    tokens: [
      ...navLabelTokens, ...navTextTokens, '--font-weight-medium', '--font-weight-semibold',
      '--color-text-disabled', '--color-neutral', '--color-overlay-hover', '--color-overlay-pressed',
      '--radius-element', '--spacing-1-5', '--spacing-2', '--spacing-3',
    ],
    scopes: topNavDrawerScope,
    properties: [...typeProperties, 'gap', 'background-color', 'border-radius', 'padding-block', 'padding-inline'],
  },
  'top-nav-heading': {
    tokens: [
      ...navSupportingTokens, ...navTextTokens, '--text-large-size', '--text-large-leading',
      '--font-weight-normal', '--font-weight-semibold', '--color-icon-secondary', '--color-overlay-hover',
      '--radius-element', '--spacing-1', '--spacing-2', '--spacing-7', '--spacing-8',
    ],
    scopes: topNavDrawerScope,
    properties: ['gap', 'background-color', 'color'],
  },
  'top-nav-menu': {
    tokens: [
      ...navLabelTokens, ...navSupportingTokens, ...navTextTokens, '--font-weight-medium',
      '--font-weight-normal', '--font-weight-semibold', '--color-neutral', '--color-overlay-hover',
      '--radius-element', '--spacing-0-5', '--spacing-1', '--spacing-1-5', '--spacing-2', '--spacing-3', '--spacing-6',
    ],
    properties: ['gap', 'padding', 'background-color', 'border-radius', 'color'],
  },
  'top-nav-mega-menu': {
    tokens: [
      ...navLabelTokens, ...navTextTokens, '--font-weight-medium', '--color-background-muted',
      '--color-background-popover', '--color-border', '--border-width', '--color-overlay-hover',
      '--radius-container', '--radius-element', '--shadow-low', '--spacing-1-5', '--spacing-2',
      '--spacing-3', '--spacing-4', '--spacing-6',
    ],
    scopes: topNavDrawerScope,
    properties: [...panelPaintProperties, 'gap', 'padding', 'color'],
  },
  'top-nav-mega-menu-item': {
    tokens: [
      ...navLabelTokens, ...navSupportingTokens, ...navTextTokens, '--font-weight-normal',
      '--font-weight-semibold', '--color-icon-secondary', '--color-neutral', '--color-overlay-hover',
      '--radius-element', '--spacing-0-5', '--spacing-1', '--spacing-3', '--spacing-6',
    ],
    scopes: topNavDrawerScope,
    properties: ['gap', 'padding', 'background-color', 'border-radius', 'color'],
  },
  'top-nav-mega-menu-featured-card': {
    tokens: [
      ...navLabelTokens, ...navSupportingTokens, ...navTextTokens, '--font-weight-semibold',
      '--color-text-accent', '--spacing-2', '--spacing-4',
    ],
    properties: ['gap', 'padding', 'background-color', 'color'],
  },
  toast: {
    tokens: [
      ...mediaSurfaceTextTokens, '--spacing-1', '--spacing-2', '--spacing-3', '--spacing-4',
      '--radius-container', '--shadow-med', '--font-family-body', '--font-size-base',
    ],
    scopes: {
      'type:info': ['--color-background-inverted'],
      'type:error': ['--color-background-error-inverted'],
    },
    properties: [...containerPaintProperties, 'color', 'border-radius', 'width', 'max-width', 'padding-block', 'padding-inline'],
  },
  'toast-close': {
    tokens: [
      '--size-element-sm', '--radius-element', '--spacing-2', '--spacing-3',
      '--color-overlay-hover', '--color-overlay-pressed',
    ],
    properties: ['color', 'background-color', 'border-radius', 'width', 'height', 'padding-block', 'padding-inline'],
  },
  tooltip: {
    tokens: [
      '--color-background-inverted', '--color-background-surface', '--radius-container',
      '--font-family-body', '--text-body-size', '--text-body-leading', '--spacing-1', '--spacing-2',
    ],
    properties: [...typeProperties, 'background-color', 'border-radius', 'box-shadow'],
  },
  kbd: {
    tokens: ['--spacing-1'],
    properties: ['gap'],
  },
  'kbd-key': {
    tokens: [
      '--spacing-1', '--spacing-5', '--radius-inner', '--color-neutral', '--color-border-emphasized',
      '--color-text-primary', '--font-family-body', '--text-supporting-size', '--font-weight-medium',
      '--text-supporting-leading',
    ],
    properties: ['border-radius', 'background-color', 'border-bottom-color', 'color', 'font-family', 'font-size', 'font-weight', 'line-height'],
  },
  popover: {
    tokens: ['--color-background-popover', '--radius-container', '--shadow-low'],
    properties: panelPaintProperties,
  },
  skeleton: {
    tokens: [
      '--color-skeleton', '--color-text-primary', '--radius-none',
      '--radius-inner', '--radius-element', '--radius-container', '--radius-full',
    ],
    properties: ['background-color', 'border-radius'],
  },
  spinner: {
    tokens: [
      '--spacing-2', '--spinner-color', '--spinner-track-color',
      '--spinner-diameter', '--spinner-stroke-width', '--spinner-arc-fraction',
    ],
    localTokens: [
      '--spinner-color', '--spinner-track-color', '--spinner-diameter',
      '--spinner-stroke-width', '--spinner-arc-fraction',
    ],
    scopes: {
      'size:sm': [], 'size:md': [], 'size:lg': [], 'size:xl': [],
      'shade:default': ['--color-accent', '--color-track'],
      'shade:subtle': ['--color-text-secondary', '--color-track'],
      'shade:onMedia': ['--color-on-dark'],
      'shade:inherit': [],
    },
    properties: ['color', 'gap'],
  },
  section: {
    tokens: ['--color-border'],
    scopes: {
      'variant:section': ['--color-background-surface'],
      'variant:transparent': [],
      'variant:muted': ['--color-background-muted'],
    },
    properties: [
      'background-color', ...derivedContainerPaddingProperties, 'border-color', 'border-style', 'border-width',
      'border-top-color', 'border-bottom-color', 'border-inline-start-color', 'border-inline-end-color',
    ],
  },
  'status-dot': {
    tokens: [],
    variants: statusDotPaintTokens,
    properties: ['background-color', 'color'],
  },
  'progress-bar-track': {
    tokens: ['--radius-full', '--color-background-muted'],
    properties: ['background-color', 'border-radius'],
  },
  'progress-bar-fill': {
    tokens: ['--radius-full'],
    variants: progressBarFillPaintTokens,
    properties: ['background-color'],
  },
  'chat-tokenized-text': {
    tokens: [],
    properties: ['display', ...typeProperties],
  },
  'trigger-menu': {
    tokens: ['--spacing-1'],
    properties: ['min-width', 'max-height', 'padding'],
  },
  'item-swipe-action': {
    tokens: ['--font-family-body', ...navSupportingTokens, '--font-weight-medium', '--spacing-1', '--spacing-3'],
    variants: {
      neutral: ['--color-neutral', '--color-text-primary'],
      accent: ['--color-accent', '--color-on-accent'],
      destructive: ['--color-error', '--color-on-error'],
    },
    properties: [...typeProperties, 'background-color', 'gap', 'min-width', 'padding-inline'],
  },
  'item-swipe-panel': {
    tokens: ['--color-neutral', '--color-accent', '--color-error'],
    scopes: {'side:leading': [], 'side:trailing': []},
    properties: ['background-color', 'border-radius'],
  },
  lightbox: {
    tokens: ['--font-family-body', ...textScaleTokens('body'), '--color-overlay', '--color-on-dark'],
    properties: [...typeProperties, 'background-color', 'padding'],
  },
  link: {
    tokens: ['--color-overlay-pressed', '--spacing-0-5', '--text-body-size', '--text-body-leading'],
    localTokens: ['--link-hover-color'],
    scopes: {
      ...textColors,
      'color:primary': [...textColors['color:primary'], '--color-tint-hover'],
      'color:secondary': [...textColors['color:secondary'], '--color-tint-hover'],
      'color:accent': ['--color-text-accent', '--color-tint-hover', '--link-hover-color'],
    },
    properties: [...typeProperties, 'background-color', 'text-decoration-color', 'text-decoration-line', 'gap'],
  },
  'nav-heading-menu': {
    tokens: ['--spacing-0-5'],
    scopes: {'size:sm': [], 'size:md': [], 'size:lg': []},
    properties: ['gap', 'min-width'],
  },
  'nav-heading-menu-item': {
    tokens: [
      '--font-family-body', ...navLabelTokens, '--color-text-primary', '--color-overlay-hover',
      '--radius-element', '--spacing-1', '--spacing-2', '--spacing-3',
    ],
    scopes: {'size:sm': [], 'size:md': [], 'size:lg': []},
    properties: [...typeProperties, 'background-color', 'border-radius', 'gap', 'padding-block', 'padding-inline'],
  },
  'nav-icon': {
    tokens: ['--color-accent', '--color-on-accent', '--size-element-md'],
    properties: ['background-color', 'color', 'border-radius', 'width', 'height'],
  },
  outline: {
    tokens: ['--color-border', '--radius-full', '--spacing-0-5'],
    scopes: {'density:default': [], 'density:compact': []},
    properties: ['gap', 'width', 'background-color', 'padding'],
  },
  'outline-indicator': {
    tokens: ['--color-icon-primary', '--radius-full', '--duration-fast-min', '--ease-standard'],
    properties: ['background-color', 'border-radius', 'width', 'transition-duration', 'transition-timing-function'],
  },
  'outline-item': {
    tokens: [
      '--color-text-secondary', '--color-overlay-hover', '--color-overlay-pressed', '--font-weight-normal',
      '--radius-element', ...textScaleTokens('body'), '--spacing-1', '--spacing-2', '--spacing-3',
      '--spacing-7', '--spacing-11', '--spacing-12',
    ],
    scopes: {
      'active:active': ['--color-text-primary', '--font-weight-semibold'],
      ...Object.fromEntries([1, 2, 3, 4, 5, 6].map(level => [`level:${level}`, []])),
    },
    properties: [...typeProperties, 'background-color', 'border-radius', 'padding-block', 'padding-inline-start', 'padding-inline-end'],
  },
  'overflow-list': {
    tokens: layoutSpacingTokens,
    properties: ['gap', 'width', 'min-width', 'max-height'],
  },
  'progress-bar': {
    tokens: ['--spacing-1'],
    variants: Object.fromEntries(Object.keys(progressBarFillPaintTokens)
      .filter(variant => variant !== 'disabled').map(variant => [variant, []])),
    properties: ['gap', 'min-width', 'width'],
  },
  'progress-bar-mark': {
    tokens: ['--focus-outline-color', '--focus-outline-width', '--focus-outline-style', '--focus-outline-offset'],
    variants: Object.fromEntries(Object.keys(progressBarFillPaintTokens).map(variant => [
      variant, variant === 'accent' ? ['--color-on-accent'] : variant === 'disabled' ? ['--color-text-secondary'] : [],
    ])),
    scopes: {
      'placement:fill': ['--color-background-surface', '--color-on-accent'],
      'placement:track': ['--color-text-primary', '--color-text-secondary'],
    },
    properties: ['background-color', 'width', 'height', 'outline-color', 'outline-width', 'outline-style', 'outline-offset'],
  },
  thumbnail: {
    tokens: [],
    properties: ['width', 'min-width', 'max-width', 'gap'],
  },
  timer: {
    tokens: ['--font-family-body', ...textScaleTokens('body'), ...navLabelTokens, ...navSupportingTokens, ...navTextTokens],
    properties: typeProperties,
  },
  timestamp: {
    tokens: [
      '--font-family-body', '--font-family-code', ...textScaleTokens('body'), ...textScaleTokens('large'),
      ...textScaleTokens('code'), ...[1, 2, 3].flatMap(level => textScaleTokens(`display-${level}`)),
      ...navLabelTokens, ...navSupportingTokens, ...navTextTokens,
    ],
    scopes: {
      ...Object.fromEntries([
        'relative', 'relative_short', 'auto', 'date', 'date_long', 'date_weekday', 'date_time', 'time',
        'system_date', 'system_date_time', 'system_time', 'unix_seconds',
      ].map(format => [`format:${format}`, []])),
      ...Object.fromEntries(['body', 'large', 'label', 'supporting', 'code', 'display-1', 'display-2', 'display-3', 'inherit'].map(type =>
        [`type:${type}`, textScopes[`type:${type}`]],
      )),
      ...textColors,
    },
    properties: typeProperties,
  },
  'timestamp-copy-button': {
    tokens: ['--spacing-1', '--size-element-sm', '--radius-element', '--color-text-primary', '--color-overlay-hover', '--color-overlay-pressed'],
    properties: ['color', 'background-color', 'border-radius', 'width', 'height', 'padding-inline'],
  },
  'toggle-button': {
    tokens: ['--radius-element', '--color-text-primary', '--color-overlay-hover', '--color-overlay-pressed', ...cardFocusTokens],
    scopes: {
      'is-pressed:true': ['--color-overlay-pressed', '--font-weight-semibold'],
      'is-pressed:false': [],
      'grouped:grouped': [],
      ...Object.fromEntries(['none', 'low', 'med', 'high'].map(elevation => [`elevation:${elevation}`, []])),
    },
    properties: [...typeProperties, 'background-color', 'border-radius', 'box-shadow'],
  },
  'toggle-button-group': {
    tokens: ['--spacing-1'],
    properties: ['gap', 'max-width'],
  },
  token: {
    tokens: [
      ...navSupportingTokens, '--font-weight-medium', '--radius-full', '--radius-inner',
      '--spacing-1', '--spacing-2', '--duration-fast', '--ease-standard',
    ],
    scopes: {
      'color:default': ['--color-neutral', '--color-text-primary'],
      ...Object.fromEntries(['red', 'orange', 'yellow', 'green', 'teal', 'cyan', 'blue', 'purple', 'pink', 'gray']
        .map(color => [`color:${color}`, [`--color-background-${color}`, `--color-text-${color}`]])),
      ...Object.fromEntries(['sm', 'md', 'lg'].map(size => [`size:${size}`, [`--size-element-${size}`]])),
    },
    properties: [...typeProperties, 'background-color', 'border-radius', 'height', 'gap', 'padding-inline', 'opacity'],
  },
  toolbar: {
    tokens: ['--size-element-sm', ...layoutSpacingTokens],
    scopes: {'size:sm': [], 'size:md': [], 'size:lg': []},
    properties: ['gap', 'min-height', 'padding-block', 'padding-inline'],
  },
};

/** Custom properties a component setting's own scope can read. */
export function editorComponentVariableNames(on) {
  const targets = on === 'inputs' ? inputFamily :
    on === 'containers' ? containerFamily :
    on === 'menus' ? menuFamily :
    on === 'checks' ? checkFamily :
    Object.hasOwn(parts, on) ? [on] : [];
  const names = new Set();
  for (const target of targets) {
    for (const token of parts[target]?.tokens ?? []) names.add(token);
    for (const token of parts[target]?.localTokens ?? []) names.add(token);
  }
  return names;
}

const colorProperty = /^(?:color|background-color|border-color|border-(?:top|bottom)-color|border-(?:block|inline)-(?:start|end)-color|outline-color|text-decoration-color)$/;
const cornerTokens = {
  ...Object.fromEntries(containerFamily.map(part => [part, '--radius-container'])),
  ...Object.fromEntries(menuFamily.map(part => [part, '--radius-container'])),
  ...Object.fromEntries([...inputFamily, ...dateTimeSegments].map(part => [part, '--radius-element'])),
  badge: '--radius-full',
  button: '--radius-element',
  'button-group': '--radius-element',
  'toggle-button': '--radius-element',
  'checkbox-indicator': '--radius-inner',
  'alert-dialog': '--radius-container',
  code: '--radius-inner',
  'kbd-key': '--radius-inner',
  'nav-heading-menu-item': '--radius-element',
  'outline-item': '--radius-element',
  token: '--radius-inner',
  'progress-bar-track': '--radius-full',
  'progress-bar-fill': '--radius-full',
};
// Radius reads the fixed census establishes for parts whose radius is fed
// through an internal custom property rather than appearing in the static
// token list. The whole-theme corners dial needs them when it rewrites a
// hard-coded base-theme radius back to the public radius token.
const censusRadiusTokens = {
  banner: '--radius-container',
  field: '--radius-element',
};

/** The parts the census knows, with the group names (Astryx 0.7.17 ctx.parts). */
export function editorCensusPartNames() {
  return [...Object.keys(parts), 'inputs', 'checks', 'containers', 'menus'];
}

/** The public radius token a part's resting corners read in the fixed census. */
export function editorPartRadiusToken(on) {
  if (!Object.hasOwn(parts, on)) return null;
  const explicit = (parts[on]?.tokens ?? []).find(token => /^--radius-/.test(token));
  return explicit ?? cornerTokens[on] ?? censusRadiusTokens[on] ??
    (containerFamily.includes(on) || menuFamily.includes(on) ? '--radius-container' : '--radius-element');
}
const spacingParts = new Set([
  'chat-emoji-picker', 'chat-reaction-bar', 'chat-reasoning', 'chat-typing-indicator', 'chat-unread-divider',
  'codeeditor', 'comments', 'comment-thread', 'comment-composer', 'comment-pin', 'diff-viewer-header',
  'emoji-picker', 'list-input', 'log-stream', 'schedule', 'selectable-card-group', 'stat',
  'transfer-list', 'transfer-list-collection', 'transfer-list-panel', 'transfer-list-item',
  'badge', 'button', 'code', 'divider', 'kbd', 'kbd-key',
  'avatar-group-overflow', 'banner', 'banner-content', 'calendar', 'grid', 'stack', 'center',
  'trigger-menu', 'item-swipe-action', 'link', 'nav-heading-menu', 'nav-heading-menu-item',
  'outline', 'outline-item', 'overflow-list', 'progress-bar', 'timestamp-copy-button', 'toggle-button-group', 'token', 'toolbar',
  'multi-selector-option', 'multi-selector-search',
  ...containerFamily, ...menuFamily, ...checkFamily, ...layoutParts, ...metadataListParts, ...breadcrumbParts, ...tabParts, ...topNavParts, ...sideNavParts, ...disclosureParts, ...stepperParts,
  ...Object.keys(chatParts).filter(part => chatParts[part].tokens.some(token => token.startsWith('--spacing-'))),
  ...tableParts.filter(part => part !== 'table-scroll-wrapper'),
  ...commandPaletteParts, 'power-search', 'complex-selector-popup', 'more-menu',
  'bottom-sheet-handle', ...dateTimeSegments, 'date-time-input-time-listbox', 'date-time-input-time-option',
  'dropdown-menu-divider', 'empty-state', 'file-input', 'form-layout', 'overlay-scrim',
  'radio-list', 'radio-list-item', 'segmented-control', 'segmented-control-item',
  'list', 'list-item', 'item', 'tree-list', 'tree-list-item',
  'selector-option-row', 'selector-empty-state', 'selector-section-heading',
  'multi-selector-empty-state', 'multi-selector-section-heading',
  'typeahead-option', 'typeahead-empty-state', 'typeahead-item',
  'switch-field', 'checkbox-input', 'checkbox-list', 'circular-progress',
  ...modalHeaders, ...modalHeaderSlots, ...modalHeaderTitles,
  'pagination', 'pagination-list', 'pagination-item', 'pagination-dot', 'slider',
  'carousel-scroller', 'mobile-nav-drawer', 'media-player', 'media-time-slider', 'media-volume', 'media-playback-rate',
  'markdown-blockquote', 'markdown-codeblock', 'markdown-heading', 'markdown-hr', 'markdown-image',
  'markdown-list', 'markdown-paragraph', 'markdown-table', 'code-block-header', 'blockquote', 'citation', 'rich-text-editor',
]);
const kebab = property => property.replace(/[A-Z]/g, character => `-${character.toLowerCase()}`);
const camel = property => property.replace(/-([a-z])/g, (_, character) => character.toUpperCase());
const colorToken = /^(?:--color-|--syntax-)|^--focus-outline-color$/;
const validMode = mode => mode === 'light' || mode === 'dark';
// Astryx 0.7.17 _tables.mjs COMMON_STATES order, followed by the ARIA
// states partStates adds for Button. The fixed editor canonicalizes a typed
// compound into this order before paintedTogether validation and writing.
const buttonStates = {
  hover: ':hover',
  active: ':active',
  focus: ':focus',
  'focus-visible': ':focus-visible',
  'focus-within': ':focus-within',
  disabled: ':is(:disabled,[aria-disabled="true"])',
  pressed: ':is([aria-pressed="true"])',
  expanded: ':is([aria-expanded="true"])',
};
// Interaction selectors for the oracle-probed parts are generated by
// oracleStateSlot below. This table remains for reflected parts whose state
// axes have not yet been re-probed one by one.
const rowPseudoStates = {};
const rowMomentStates = new Set(['hover', 'focus', 'focus-visible', 'focus-within', 'active']);
// The fixed editor's paintedTogether interaction pieces (COMMON_STATES
// without disabled). Attribute/data states are the marked pieces that must
// be painted by one Core condition when several are named together.
const oracleCommonStates = ['hover', 'active', 'focus', 'focus-visible', 'focus-within', 'disabled'];
const oracleInteractionStates = new Set(oracleCommonStates.slice(0, -1));
const oracleInteractionList = [...oracleInteractionStates];
const identityStateValues = states => Object.fromEntries(states.map(state => [state, state]));
// The remaining Core targets whose partStates are exactly COMMON_STATES share
// one compact axis shape. Their entries are still per-part oracle verdicts:
// every singleton and every compound in the six-state powerset was checked
// against the pinned editor, including the four-, five- and six-state rows.
const commonOracleAxis = ({settable, interactions = [], disabledPainted = false, wrapsControl = false, never = {}}) => ({
  states: oracleCommonStates,
  settable,
  marked: disabledPainted ? [['disabled']] : [],
  interactions,
  wrapsControl,
  never,
});
// Fixed partStates() order is reflected target states first, then the common
// states not already reflected, then any census-discovered ARIA states.
// Oracle-probed state axes. `states` is the fixed partStates() order;
// `own`/`stateValues` feed the fixed stateSlot() write shape; `marked` lists
// maximal census co-occurrence groups for non-interaction pieces. These are
// not census supersets: each row below is backed by the pinned CLI probe
// matrix for singles, pairs, triples and targeted boundary compounds.
const oraclePaintedTogetherAxes = {
  'text-input': {
    states: ['disabled', 'readonly', 'hover', 'active', 'focus', 'focus-visible', 'focus-within'],
    own: ['disabled', 'readonly'],
    stateValues: identityStateValues(['disabled', 'readonly']),
    settable: ['disabled', 'readonly', 'hover', 'active', 'focus-within'],
    marked: [['disabled'], ['readonly']],
    wrapsControl: true,
  },
  'text-area': {
    states: ['disabled', 'readonly', 'hover', 'active', 'focus', 'focus-visible', 'focus-within'],
    own: ['disabled', 'readonly'],
    stateValues: identityStateValues(['disabled', 'readonly']),
    settable: ['disabled', 'readonly', 'hover', 'active', 'focus-within'],
    marked: [['disabled'], ['readonly']],
    wrapsControl: true,
  },
  'number-input': {
    states: ['disabled', 'readonly', 'hover', 'active', 'focus', 'focus-visible', 'focus-within'],
    own: ['disabled', 'readonly'],
    stateValues: identityStateValues(['disabled', 'readonly']),
    settable: ['disabled', 'readonly', 'hover', 'active', 'focus-within'],
    marked: [['disabled'], ['readonly']],
    wrapsControl: true,
  },
  'date-input': {
    states: ['disabled', 'hover', 'active', 'focus', 'focus-visible', 'focus-within'],
    own: ['disabled'],
    stateValues: identityStateValues(['disabled']),
    settable: ['disabled', 'hover', 'active', 'focus-within'],
    marked: [['disabled']],
    wrapsControl: true,
  },
  'time-input': {
    states: ['disabled', 'hover', 'active', 'focus', 'focus-visible', 'focus-within'],
    own: ['disabled'],
    stateValues: identityStateValues(['disabled']),
    settable: ['disabled', 'hover', 'active', 'focus-within'],
    marked: [['disabled']],
    wrapsControl: true,
  },
  'date-range-input': {
    states: ['disabled', 'hover', 'active', 'focus', 'focus-visible', 'focus-within'],
    own: ['disabled'],
    stateValues: identityStateValues(['disabled']),
    settable: ['disabled', 'hover', 'active', 'focus-within'],
    marked: [['disabled']],
    wrapsControl: true,
  },
  'date-time-input': {
    states: ['disabled', 'hover', 'active', 'focus', 'focus-visible', 'focus-within'],
    own: ['disabled'],
    stateValues: identityStateValues(['disabled']),
    settable: ['disabled', 'hover', 'active', 'focus-within'],
    marked: [['disabled']],
    interactive: false,
    wrapsControl: true,
  },
  'date-time-input-date-segment': {
    states: ['hover', 'active', 'focus', 'focus-visible', 'focus-within', 'disabled'],
    settable: ['hover', 'focus-within', 'disabled'],
    marked: [],
    wrapsControl: true,
  },
  'date-time-input-time-segment': {
    states: ['hover', 'active', 'focus', 'focus-visible', 'focus-within', 'disabled'],
    settable: ['hover', 'focus-within', 'disabled'],
    marked: [],
    wrapsControl: true,
  },
  'file-input': {
    states: ['hover', 'active', 'focus', 'focus-visible', 'focus-within', 'disabled'],
    settable: ['hover', 'focus-within', 'disabled'],
    marked: [['disabled']],
    wrapsControl: true,
  },
  'selector': {
    states: ['disabled', 'readonly', 'hover', 'active', 'focus', 'focus-visible', 'focus-within', 'expanded'],
    own: ['disabled', 'readonly'],
    stateValues: identityStateValues(['disabled', 'readonly']),
    settable: ['disabled', 'readonly', 'hover', 'active', 'focus-within', 'expanded'],
    marked: [['disabled'], ['readonly'], ['expanded']],
    wrapsControl: true,
  },
  'multi-selector': {
    states: ['disabled', 'readonly', 'hover', 'active', 'focus', 'focus-visible', 'focus-within', 'expanded'],
    own: ['disabled', 'readonly'],
    stateValues: identityStateValues(['disabled', 'readonly']),
    settable: ['disabled', 'readonly', 'hover', 'active', 'focus-within', 'expanded'],
    marked: [['disabled'], ['readonly'], ['expanded']],
    wrapsControl: true,
  },
  'complex-selector': {
    states: ['hover', 'active', 'focus', 'focus-visible', 'focus-within', 'disabled'],
    settable: ['hover', 'active', 'focus-within', 'disabled'],
    marked: [],
    interactive: false,
    wrapsControl: true,
  },
  'typeahead': {
    states: ['hover', 'active', 'focus', 'focus-visible', 'focus-within', 'disabled'],
    settable: ['hover', 'active', 'focus-within', 'disabled'],
    marked: [['disabled']],
    wrapsControl: true,
  },
  'tokenizer': {
    states: ['disabled', 'hover', 'active', 'focus', 'focus-visible', 'focus-within'],
    own: ['disabled'],
    stateValues: identityStateValues(['disabled']),
    settable: ['disabled', 'hover', 'active', 'focus-within'],
    marked: [['disabled']],
    wrapsControl: true,
  },
  'checkbox-input': {
    states: ['hover', 'active', 'focus', 'focus-visible', 'focus-within', 'disabled'],
    settable: ['hover', 'focus-within'],
    marked: [],
    interactive: false,
    wrapsControl: true,
  },
  'checkbox-indicator': {
    states: ['checked', 'disabled', 'hover', 'active', 'focus', 'focus-visible', 'focus-within'],
    own: ['checked', 'disabled'],
    stateValues: identityStateValues(['checked', 'disabled']),
    settable: ['checked', 'disabled'],
    marked: [['checked', 'disabled']],
    interactive: false,
  },
  'radio-indicator': {
    states: ['checked', 'disabled', 'hover', 'active', 'focus', 'focus-visible', 'focus-within'],
    own: ['checked', 'disabled'],
    stateValues: identityStateValues(['checked', 'disabled']),
    settable: ['checked', 'disabled'],
    marked: [['checked', 'disabled']],
    interactive: false,
  },
  'radio-list-item': {
    states: ['selected', 'disabled', 'hover', 'active', 'focus', 'focus-visible', 'focus-within'],
    own: ['selected', 'disabled'],
    stateValues: identityStateValues(['selected', 'disabled']),
    settable: ['selected', 'disabled', 'hover', 'focus', 'focus-visible', 'focus-within'],
    marked: [['disabled', 'selected']],
  },
  'selector-option-row': {
    states: ['highlighted', 'selected', 'disabled', 'hover', 'active', 'focus', 'focus-visible', 'focus-within'],
    own: ['highlighted', 'selected', 'disabled'],
    stateValues: identityStateValues(['highlighted', 'selected', 'disabled']),
    settable: ['highlighted', 'selected', 'disabled', 'hover', 'focus-within'],
    marked: [['disabled', 'selected']],
    interactive: false,
    wrapsControl: true,
  },
  'multi-selector-option': {
    states: ['select-all', 'highlighted', 'selected', 'disabled', 'hover', 'active', 'focus', 'focus-visible', 'focus-within'],
    own: ['select-all', 'highlighted', 'selected', 'disabled'],
    stateValues: identityStateValues(['select-all', 'highlighted', 'selected', 'disabled']),
    settable: ['select-all', 'highlighted', 'selected', 'disabled', 'hover', 'focus-within'],
    marked: [['disabled', 'select-all']],
    interactive: false,
    wrapsControl: true,
  },
  'typeahead-option': {
    states: ['highlighted', 'selected', 'hover', 'active', 'focus', 'focus-visible', 'focus-within', 'disabled'],
    own: ['highlighted', 'selected'],
    stateValues: identityStateValues(['highlighted', 'selected']),
    settable: ['highlighted', 'selected', 'hover', 'focus-within', 'disabled'],
    marked: [['disabled', 'highlighted']],
    interactive: false,
    wrapsControl: true,
  },
  'dropdown-menu-radio': {
    states: ['checked', 'disabled', 'hover', 'active', 'focus', 'focus-visible', 'focus-within'],
    own: ['checked', 'disabled'],
    stateValues: identityStateValues(['checked', 'disabled']),
    settable: ['checked', 'disabled', 'hover', 'focus-within'],
    marked: [['checked']],
    interactive: false,
  },
  'command-palette-item': {
    states: ['highlighted', 'selected', 'disabled', 'hover', 'active', 'focus', 'focus-visible', 'focus-within'],
    own: ['highlighted', 'selected', 'disabled'],
    stateValues: identityStateValues(['highlighted', 'selected', 'disabled']),
    settable: ['highlighted', 'selected', 'disabled', 'hover', 'active', 'focus-within'],
    marked: [['disabled', 'highlighted'], ['disabled', 'selected']],
  },
  'table-row': {
    states: ['selected', 'striped', 'hover', 'active', 'focus', 'focus-visible', 'focus-within', 'disabled'],
    own: ['selected', 'striped'],
    stateValues: identityStateValues(['selected', 'striped']),
    settable: ['selected', 'striped', 'hover', 'focus-within'],
    marked: [['striped']],
  },
  'table-cell': {
    states: ['hover', 'active', 'focus', 'focus-visible', 'focus-within', 'disabled'],
    settable: ['hover', 'focus-within'],
    marked: [],
    interactive: false,
  },
  'table-header-cell': {
    states: ['hover', 'active', 'focus', 'focus-visible', 'focus-within', 'disabled'],
    settable: ['hover', 'focus-within'],
    marked: [],
    interactive: false,
  },
  'tab': {
    states: ['selected', 'hover', 'active', 'focus', 'focus-visible', 'focus-within', 'disabled'],
    own: ['selected'],
    stateValues: identityStateValues(['selected']),
    settable: ['selected', 'hover', 'focus', 'focus-visible', 'focus-within', 'disabled'],
    marked: [['disabled', 'selected']],
  },
  'tab-indicator': {
    states: ['selected', 'hover', 'active', 'focus', 'focus-visible', 'focus-within', 'disabled'],
    own: ['selected'],
    stateValues: identityStateValues(['selected']),
    settable: ['selected', 'hover', 'focus-within'],
    marked: [['selected']],
    interactive: false,
  },
  'pagination-item': {
    states: ['selected', 'first', 'last', 'hover', 'active', 'focus', 'focus-visible', 'focus-within', 'disabled', 'expanded'],
    own: ['selected', 'first', 'last'],
    stateValues: identityStateValues(['selected', 'first', 'last']),
    marked: [['expanded', 'first'], ['expanded', 'selected'], ['expanded', 'last'], ['disabled', 'selected'], ['disabled', 'last']],
  },
  'pagination-dot': {
    states: ['active', 'hover', 'focus', 'focus-visible', 'focus-within', 'disabled'],
    own: ['active'],
    stateValues: identityStateValues(['active']),
    marked: [['disabled']],
  },
  'calendar-nav': {
    states: ['disabled', 'hover', 'active', 'focus', 'focus-visible', 'focus-within', 'expanded'],
    own: ['disabled'],
    stateValues: identityStateValues(['disabled']),
    marked: [['disabled'], ['expanded']],
  },
  'banner-close': {
    states: ['hover', 'active', 'focus', 'focus-visible', 'focus-within', 'disabled', 'expanded'],
    settable: ['hover', 'active', 'focus', 'focus-visible', 'focus-within', 'expanded'],
    marked: [['disabled'], ['expanded']],
  },
  'input-clear-button': {
    states: ['hover', 'active', 'focus', 'focus-visible', 'focus-within', 'disabled', 'expanded'],
    marked: [['disabled'], ['expanded']],
  },
  'code-block-copy-button': {
    states: ['hover', 'active', 'focus', 'focus-visible', 'focus-within', 'disabled', 'expanded'],
    settable: ['hover', 'active', 'focus', 'focus-visible', 'focus-within', 'expanded'],
    marked: [['disabled'], ['expanded']],
  },
  'list-item': {
    states: ['hover', 'active', 'focus', 'focus-visible', 'focus-within', 'disabled', 'current'],
    marked: [['disabled'], ['current']],
  },
  'tree-list-item': {
    states: ['selected', 'disabled', 'hover', 'active', 'focus', 'focus-visible', 'focus-within'],
    own: ['selected', 'disabled'],
    stateValues: identityStateValues(['selected', 'disabled']),
    marked: [['disabled']],
  },
  'tree-list-item-label': {
    states: ['selected', 'hover', 'active', 'focus', 'focus-visible', 'focus-within', 'disabled'],
    own: ['selected'],
    stateValues: identityStateValues(['selected']),
    settable: ['selected', 'hover', 'focus-within'],
    marked: [],
    interactive: false,
  },
  'date-range-input-preset': {
    states: ['selected', 'disabled', 'hover', 'active', 'focus', 'focus-visible', 'focus-within'],
    own: ['selected', 'disabled'],
    stateValues: identityStateValues(['selected', 'disabled']),
    settable: ['selected', 'disabled', 'hover'],
    marked: [],
    interactive: false,
    wrapsControl: true,
  },
  'number-input-stepper': {
    states: ['direction', 'hover', 'active', 'focus', 'focus-visible', 'focus-within', 'disabled'],
    own: ['direction'],
    stateValues: identityStateValues(['direction']),
    settable: ['direction', 'hover', 'active', 'focus-within', 'disabled'],
    marked: [['direction', 'disabled']],
    wrapsControl: true,
  },
  'collapsible-trigger': {
    states: ['open', 'disabled', 'hover', 'active', 'focus', 'focus-visible', 'focus-within'],
    own: ['open', 'disabled'],
    stateValues: identityStateValues(['open', 'disabled']),
    marked: [['disabled', 'open']],
  },
  'slider-thumb': {
    states: ['disabled', 'hover', 'active', 'focus', 'focus-visible', 'focus-within'],
    own: ['disabled'],
    stateValues: identityStateValues(['disabled']),
    settable: ['disabled', 'hover'],
    marked: [['disabled']],
    wrapsControl: true,
  },
  button: {
    states: [...oracleCommonStates, 'pressed', 'expanded'],
    own: [],
    stateValues: {},
    // Rendered Button conditions co-paint disabled+pressed and
    // pressed+expanded, but never disabled+expanded (with or without pressed).
    marked: [['disabled', 'pressed'], ['pressed', 'expanded']],
  },
  'calendar-day': {
    states: ['selected', 'today', 'disabled', 'in-range', 'marker', 'hover', 'active', 'focus', 'focus-visible', 'focus-within'],
    own: ['selected', 'today', 'disabled', 'in-range', 'marker'],
    stateValues: identityStateValues(['selected', 'today', 'disabled', 'in-range', 'marker']),
    // The rendered CalendarDay conditions collapse to these maximal marked
    // groups: today+disabled+marker and selected+disabled+in-range. Any
    // interaction states ride along because the day is a button.
    marked: [['today', 'disabled', 'marker'], ['selected', 'disabled', 'in-range']],
  },
  'clickable-card': {
    states: oracleCommonStates,
    settable: ['hover', 'focus', 'focus-visible', 'focus-within', 'disabled'],
    own: [],
    stateValues: {},
    marked: [['disabled']],
  },
  'selectable-card': {
    states: oracleCommonStates,
    settable: ['hover', 'focus', 'focus-visible', 'focus-within', 'disabled'],
    own: [],
    stateValues: {},
    marked: [['disabled']],
  },
  'step-label': {
    states: ['selected', ...oracleCommonStates],
    settable: ['selected', 'hover', 'focus-within'],
    own: ['selected'],
    stateValues: {selected: 'selected'},
    marked: [],
    compounds: false,
  },
  'step-indicator': {
    states: ['selected', ...oracleCommonStates],
    settable: ['selected', 'hover', 'focus-within'],
    own: ['selected'],
    stateValues: {selected: 'selected'},
    marked: [],
    compounds: false,
  },
  'chat-composer-drawer': {
    states: oracleCommonStates,
    settable: ['hover', 'focus-within'],
    own: [],
    stateValues: {},
    marked: [],
    compounds: false,
  },
  item: {
    states: ['highlighted', 'selected', 'disabled', 'hover', 'active', 'focus', 'focus-visible', 'focus-within', 'current'],
    own: ['highlighted', 'selected', 'disabled'],
    stateValues: identityStateValues(['highlighted', 'selected', 'disabled']),
    // Pairwise oracle boundaries: highlighted+disabled, selected+disabled
    // and selected+current are painted; highlighted+selected,
    // highlighted+current and disabled+current are not. Consequently the
    // three-way selected+disabled+current is not painted either.
    marked: [['highlighted', 'disabled'], ['selected', 'disabled'], ['selected', 'current']],
  },
  'dropdown-menu-item': {
    states: oracleCommonStates,
    own: [],
    stateValues: {},
    marked: [['disabled']],
  },
  'toggle-button': {
    states: ['isPressed', 'grouped', ...oracleCommonStates, 'expanded'],
    own: ['isPressed', 'grouped'],
    stateValues: {isPressed: 'true', grouped: 'grouped'},
    // isPressed co-paints with disabled or expanded, but those two never
    // co-paint with each other. grouped is a resting layout condition: the
    // oracle accepts it alone and rejects every compound containing it.
    marked: [['isPressed', 'disabled'], ['isPressed', 'expanded']],
    compoundless: ['grouped'],
  },
  'segmented-control-item': {
    states: ['selected', 'disabled', 'hover', 'active', 'focus', 'focus-visible', 'focus-within'],
    own: ['selected', 'disabled'],
    stateValues: identityStateValues(['selected', 'disabled']),
    marked: [['selected', 'disabled']],
  },
  switch: {
    states: ['checked', 'disabled', 'hover', 'active', 'focus', 'focus-visible', 'focus-within'],
    settable: ['checked', 'disabled'],
    own: ['checked', 'disabled'],
    stateValues: identityStateValues(['checked', 'disabled']),
    marked: [['checked', 'disabled']],
    interactive: false,
    wrapsControl: true,
  },
  'switch-thumb': {
    states: ['checked', ...oracleCommonStates],
    settable: ['checked', 'hover', 'focus-within', 'disabled'],
    own: ['checked'],
    stateValues: {checked: 'checked'},
    marked: [],
    compounds: false,
    wrapsControl: true,
  },
  'top-nav-item': {
    states: ['mode', 'selected', ...oracleCommonStates],
    own: ['mode', 'selected'],
    stateValues: identityStateValues(['mode', 'selected']),
    marked: [['mode', 'selected', 'disabled']],
  },
  'side-nav-item': {
    states: ['selected', 'disabled', 'hover', 'active', 'focus', 'focus-visible', 'focus-within'],
    own: ['selected', 'disabled'],
    stateValues: identityStateValues(['selected', 'disabled']),
    marked: [['selected', 'disabled']],
  },
  'toast-close': {
    states: [...oracleCommonStates, 'expanded'],
    settable: ['hover', 'active', 'focus', 'focus-visible', 'focus-within', 'expanded'],
    own: [],
    stateValues: {},
    // Disabled is accepted with pointer/focus pieces even though bare
    // disabled has no effect; disabled+expanded is the one paintedTogether
    // boundary the oracle rejects.
    marked: [['disabled'], ['expanded']],
  },
  "calendar-range": {
    states: ["start", "end", "hover", "active", "focus", "focus-visible", "focus-within", "disabled"],
    own: ["start", "end"],
    stateValues: {"start":"start","end":"end"},
    settable: ["start", "end", "hover", "disabled"],
    marked: [["start"], ["end"]],
    interactions: [],
  },
  "calendar-range-preview": {
    states: ["start", "end", "hover", "active", "focus", "focus-visible", "focus-within", "disabled"],
    own: ["start", "end"],
    stateValues: {"start":"start","end":"end"},
    settable: ["start", "end", "hover"],
    marked: [],
    interactions: [],
  },
  collapsible: {
    states: ["divided", "hover", "active", "focus", "focus-visible", "focus-within", "disabled"],
    own: ["divided"],
    stateValues: {"divided":"divided"},
    settable: ["divided", "hover", "focus-within", "disabled"],
    marked: [],
    interactions: [],
  },
  "collapsible-content": {
    states: ["open", "hover", "active", "focus", "focus-visible", "focus-within", "disabled"],
    own: ["open"],
    stateValues: {"open":"open"},
    settable: ["open", "hover", "focus-within", "disabled"],
    marked: [["open"]],
    interactions: [],
  },
  "complex-selector-indicator-icon": {
    states: ["state", "hover", "active", "focus", "focus-visible", "focus-within", "disabled"],
    own: ["state"],
    stateValues: {"state":"state"},
    settable: ["state", "hover", "focus-within"],
    marked: [],
    interactions: [],
    wrapsControl: true,
  },
  "date-input-toggle-icon": {
    states: ["state", "hover", "active", "focus", "focus-visible", "focus-within", "disabled"],
    own: ["state"],
    stateValues: {"state":"state"},
    settable: ["state", "hover", "disabled"],
    marked: [["state"]],
    interactions: [],
    wrapsControl: true,
  },
  "date-range-input-toggle-icon": {
    states: ["state", "hover", "active", "focus", "focus-visible", "focus-within", "disabled"],
    own: ["state"],
    stateValues: {"state":"state"},
    settable: ["state", "hover", "disabled"],
    marked: [["state"]],
    interactions: [],
    wrapsControl: true,
  },
  "date-time-input-toggle-icon": {
    states: ["state", "hover", "active", "focus", "focus-visible", "focus-within", "disabled"],
    own: ["state"],
    stateValues: {"state":"state"},
    settable: ["state", "hover", "disabled"],
    marked: [["state"]],
    interactions: [],
    wrapsControl: true,
  },
  "multi-selector-indicator-icon": {
    states: ["state", "hover", "active", "focus", "focus-visible", "focus-within", "disabled"],
    own: ["state"],
    stateValues: {"state":"state"},
    settable: ["state", "hover", "focus-within", "disabled"],
    marked: [["state"]],
    interactions: [],
    wrapsControl: true,
  },
  "outline-item": {
    states: ["active", "hover", "focus", "focus-visible", "focus-within", "disabled"],
    own: ["active"],
    stateValues: {"active":"active"},
    settable: ["active", "hover", "focus", "focus-visible", "focus-within"],
    marked: [["disabled"]],
    interactions: ["hover", "active", "focus", "focus-visible", "focus-within"],
  },
  "selector-indicator-icon": {
    states: ["state", "hover", "active", "focus", "focus-visible", "focus-within", "disabled"],
    own: ["state"],
    stateValues: {"state":"state"},
    settable: ["state", "hover", "focus-within", "disabled"],
    marked: [["state"]],
    interactions: [],
    wrapsControl: true,
  },
  slider: {
    states: ["disabled", "hover", "active", "focus", "focus-visible", "focus-within"],
    own: ["disabled"],
    stateValues: {"disabled":"disabled"},
    settable: ["disabled", "hover"],
    marked: [["disabled"]],
    interactions: [],
    wrapsControl: true,
  },
  "slider-control": {
    states: ["disabled", "hover", "active", "focus", "focus-visible", "focus-within"],
    own: ["disabled"],
    stateValues: {"disabled":"disabled"},
    settable: ["disabled", "hover"],
    marked: [["disabled"]],
    interactions: [],
    wrapsControl: true,
  },
  step: {
    states: ["selected", "hover", "active", "focus", "focus-visible", "focus-within", "disabled"],
    own: ["selected"],
    stateValues: {"selected":"selected"},
    settable: ["selected", "hover", "focus-within", "disabled"],
    marked: [["selected"]],
    interactions: [],
  },
  token: {
    states: ["disabled", "hover", "active", "focus", "focus-visible", "focus-within"],
    own: ["disabled"],
    stateValues: {"disabled":"disabled"},
    settable: ["disabled", "hover", "active", "focus", "focus-visible", "focus-within"],
    marked: [["disabled"]],
    interactions: ["hover", "active", "focus", "focus-visible", "focus-within"],
  },
  toolbar: {
    states: ["size", "hover", "active", "focus", "focus-visible", "focus-within", "disabled"],
    own: ["size"],
    stateValues: {"size":"size"},
    settable: ["size", "hover", "focus-within"],
    marked: [["size"]],
    interactions: [],
  },
  "top-nav": {
    states: ["mode", "hover", "active", "focus", "focus-visible", "focus-within", "disabled"],
    own: ["mode"],
    stateValues: {"mode":"mode"},
    settable: ["mode", "hover", "focus-within"],
    marked: [["mode"]],
    interactions: [],
  },
  "top-nav-heading": {
    states: ["mode", "hover", "active", "focus", "focus-visible", "focus-within", "disabled"],
    own: ["mode"],
    stateValues: {"mode":"mode"},
    settable: ["mode", "hover", "focus-within", "disabled"],
    marked: [["mode"]],
    interactions: [],
  },
  "top-nav-mega-menu": {
    states: ["mode", "hover", "active", "focus", "focus-visible", "focus-within", "disabled"],
    own: ["mode"],
    stateValues: {"mode":"mode"},
    settable: ["mode", "hover", "focus-within"],
    marked: [],
    interactions: [],
  },
  "top-nav-mega-menu-item": {
    states: ["mode", "hover", "active", "focus", "focus-visible", "focus-within", "disabled"],
    own: ["mode"],
    stateValues: {"mode":"mode"},
    settable: ["mode", "hover", "focus-within"],
    marked: [],
    interactions: [],
  },
  "tree-list-chevron": {
    states: ["state", "hover", "active", "focus", "focus-visible", "focus-within", "disabled"],
    own: ["state"],
    stateValues: {"state":"state"},
    settable: ["state", "hover", "focus-within"],
    marked: [["state", "disabled"]],
    interactions: ["hover", "active", "focus", "focus-visible", "focus-within"],
  },
  // COMMON_STATES-only targets below are generated from the pinned 0.7.17
  // oracle powerset probe (all 63 nonempty state combinations per part).
  "alert-dialog": commonOracleAxis({settable: ["hover"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", "focus-within": "insideless", disabled: "unmarked"}}),
  "alert-dialog-description": commonOracleAxis({settable: ["hover"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", "focus-within": "insideless", disabled: "unmarked"}}),
  "alert-dialog-title": commonOracleAxis({settable: ["hover"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", "focus-within": "insideless", disabled: "unmarked"}}),
  "app-shell": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "app-shell-header": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "app-shell-sidenav": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "aspect-ratio": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  avatar: commonOracleAxis({settable: ["hover","focus","focus-visible","focus-within"], interactions: oracleInteractionList, disabledPainted: true, never: {active: "pressed", disabled: "unmarked"}}),
  "avatar-fallback": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "avatar-group": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "avatar-group-overflow": commonOracleAxis({settable: ["hover","active","focus","focus-visible","focus-within"], interactions: oracleInteractionList, disabledPainted: true, never: {disabled: "unmarked"}}),
  "avatar-status-dot": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", disabled: "noOwn"}}),
  "avatar-status-dot-glyph": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", disabled: "noOwn"}}),
  badge: commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  banner: commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "banner-content": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", disabled: "noOwn"}}),
  "banner-description": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "banner-frame": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "banner-icon": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "banner-message": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "banner-title": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  blockquote: commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "bottom-sheet": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "bottom-sheet-handle": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "breadcrumb-item": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "breadcrumb-item-menu-trigger": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", disabled: "noOwn"}}),
  "breadcrumb-menu": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", disabled: "noOwn"}}),
  breadcrumbs: commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "button-group": commonOracleAxis({settable: ["hover","focus-within","disabled"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless"}}),
  calendar: commonOracleAxis({settable: ["hover","disabled"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", "focus-within": "insideless"}}),
  card: commonOracleAxis({settable: ["hover","focus","focus-visible","focus-within"], interactions: oracleInteractionList, disabledPainted: true, never: {active: "pressed", disabled: "unmarked"}}),
  carousel: commonOracleAxis({settable: ["hover","focus","focus-visible","focus-within","disabled"], interactions: oracleInteractionList, never: {active: "pressed"}}),
  "carousel-scroller": commonOracleAxis({settable: ["hover","focus-within","disabled"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless"}}),
  center: commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "chat-composer": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", disabled: "noOwn"}}),
  "chat-composer-input": commonOracleAxis({settable: ["hover"], never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", "focus-within": "noOwn", disabled: "noOwn"}}),
  "chat-dictation-button": commonOracleAxis({settable: ["hover"], never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", "focus-within": "noOwn", disabled: "noOwn"}}),
  "chat-layout": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", disabled: "noOwn"}}),
  "chat-layout-scroll-button": commonOracleAxis({settable: ["hover"], never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", "focus-within": "noOwn", disabled: "noOwn"}}),
  "chat-message": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "chat-message-bubble": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "chat-message-list": commonOracleAxis({settable: ["hover","focus","focus-visible","focus-within"], interactions: oracleInteractionList, never: {active: "pressed", disabled: "unmarked"}}),
  "chat-message-metadata": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", disabled: "noOwn"}}),
  "chat-send-button": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", disabled: "noOwn"}}),
  "chat-system-message": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", disabled: "noOwn"}}),
  "chat-tokenized-text": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", disabled: "noOwn"}}),
  "chat-tool-calls": commonOracleAxis({settable: ["hover"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", "focus-within": "insideless", disabled: "unmarked"}}),
  "checkbox-indicator-check": commonOracleAxis({settable: ["hover"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", "focus-within": "insideless", disabled: "unmarked"}}),
  "checkbox-indicator-dash": commonOracleAxis({settable: ["hover"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", "focus-within": "insideless", disabled: "unmarked"}}),
  "checkbox-label": commonOracleAxis({settable: ["hover","focus-within","disabled"], wrapsControl: true, never: {active: "pressed", focus: "focusless", "focus-visible": "focusless"}}),
  "checkbox-list": commonOracleAxis({settable: ["hover","focus-within","disabled"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless"}}),
  citation: commonOracleAxis({settable: ["hover"], interactions: oracleInteractionList, disabledPainted: true, never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", "focus-within": "insideless", disabled: "unmarked"}}),
  code: commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "code-block": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "code-block-header": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "code-block-title": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "collapsible-group": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", disabled: "noOwn"}}),
  "command-palette-empty": commonOracleAxis({settable: ["hover","focus-within","disabled"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless"}}),
  "command-palette-footer": commonOracleAxis({settable: ["hover","focus-within","disabled"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless"}}),
  "command-palette-group": commonOracleAxis({settable: ["hover","focus-within","disabled"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless"}}),
  "command-palette-group-heading": commonOracleAxis({settable: ["hover","focus-within","disabled"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless"}}),
  "command-palette-input": commonOracleAxis({settable: ["hover","focus-within","disabled"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless"}}),
  "command-palette-list": commonOracleAxis({settable: ["hover","focus-within","disabled"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless"}}),
  "complex-selector-popup": commonOracleAxis({settable: ["hover","focus-within"], wrapsControl: true, never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", disabled: "noOwn"}}),
  "context-menu": commonOracleAxis({settable: ["hover","focus-within","disabled"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless"}}),
  "date-range-input-presets": commonOracleAxis({settable: ["hover"], wrapsControl: true, never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", "focus-within": "noOwn", disabled: "noOwn"}}),
  "date-time-input-clock-icon": commonOracleAxis({settable: ["hover","disabled"], wrapsControl: true, never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", "focus-within": "insideless"}}),
  "date-time-input-time-listbox": commonOracleAxis({settable: ["hover"], wrapsControl: true, never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", "focus-within": "noOwn", disabled: "noOwn"}}),
  "date-time-input-time-option": commonOracleAxis({settable: ["hover"], wrapsControl: true, never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", "focus-within": "noOwn", disabled: "noOwn"}}),
  dialog: commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "dialog-header": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "dialog-header-close-icon": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "dialog-header-end-content": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "dialog-header-start-content": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", disabled: "noOwn"}}),
  "dialog-header-title-block": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  divider: commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  drawer: commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "drawer-header": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "drawer-header-close-icon": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "drawer-header-end-content": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "drawer-header-start-content": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", disabled: "noOwn"}}),
  "drawer-header-title-block": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "dropdown-menu": commonOracleAxis({settable: ["hover","focus-within","disabled"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless"}}),
  "dropdown-menu-divider": commonOracleAxis({settable: ["hover","focus-within","disabled"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless"}}),
  "dropdown-menu-indicator-icon": commonOracleAxis({settable: ["hover","focus-within","disabled"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless"}}),
  "dropdown-menu-section-heading": commonOracleAxis({settable: ["hover","focus-within","disabled"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless"}}),
  "empty-state": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "empty-state-description": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "empty-state-title": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  field: commonOracleAxis({settable: ["hover","focus-within","disabled"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless"}}),
  "field-label": commonOracleAxis({settable: ["hover","focus-within","disabled"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless"}}),
  "field-status": commonOracleAxis({settable: ["hover"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", "focus-within": "insideless", disabled: "unmarked"}}),
  "field-status-icon": commonOracleAxis({settable: ["hover"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", "focus-within": "insideless", disabled: "unmarked"}}),
  "file-input-icon": commonOracleAxis({settable: ["disabled"], wrapsControl: true, never: {hover: "underInput:file-input", active: "underInput:file-input", focus: "underInput:file-input", "focus-visible": "underInput:file-input", "focus-within": "underInput:file-input"}}),
  "form-layout": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  grid: commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "grid-span": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  heading: commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "hover-card": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  icon: commonOracleAxis({settable: [], never: {hover: "underInput:file-input", active: "underInput:file-input", focus: "underInput:file-input", "focus-visible": "underInput:file-input", "focus-within": "underInput:file-input", disabled: "unmarked"}}),
  "input-clear-icon": commonOracleAxis({settable: ["hover","focus-within","disabled"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless"}}),
  "input-group": commonOracleAxis({settable: ["hover","focus-within","disabled"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless"}}),
  "input-group-text": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", disabled: "noOwn"}}),
  "input-status-icon": commonOracleAxis({settable: ["disabled"], never: {hover: "underInput:file-input", active: "underInput:file-input", focus: "underInput:file-input", "focus-visible": "underInput:file-input", "focus-within": "underInput:file-input"}}),
  "item-swipe-action": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", disabled: "noOwn"}}),
  "item-swipe-panel": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", disabled: "noOwn"}}),
  kbd: commonOracleAxis({settable: ["hover"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", "focus-within": "insideless", disabled: "unmarked"}}),
  "kbd-key": commonOracleAxis({settable: ["hover"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", "focus-within": "insideless", disabled: "unmarked"}}),
  layout: commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "layout-content": commonOracleAxis({settable: ["hover","focus-within"], interactions: oracleInteractionList, never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "layout-footer": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "layout-header": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "layout-panel": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  lightbox: commonOracleAxis({settable: ["hover"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", "focus-within": "insideless", disabled: "unmarked"}}),
  link: commonOracleAxis({settable: ["hover","active","focus","focus-visible","focus-within","disabled"], interactions: oracleInteractionList, disabledPainted: true}),
  list: commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  markdown: commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "markdown-blockquote": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", disabled: "noOwn"}}),
  "markdown-codeblock": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "markdown-heading": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "markdown-hr": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", disabled: "noOwn"}}),
  "markdown-image": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", disabled: "noOwn"}}),
  "markdown-list": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", disabled: "noOwn"}}),
  "markdown-paragraph": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "markdown-table": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", disabled: "noOwn"}}),
  "metadata-list": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "metadata-list-item": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "mobile-nav": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "mobile-nav-drawer": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "more-menu": commonOracleAxis({settable: ["hover","focus-within","disabled"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless"}}),
  "multi-selector-empty-state": commonOracleAxis({settable: ["hover","focus-within"], wrapsControl: true, never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", disabled: "noOwn"}}),
  "multi-selector-popup": commonOracleAxis({settable: ["hover","focus","focus-visible","focus-within","disabled"], interactions: oracleInteractionList, wrapsControl: true, never: {active: "pressed"}}),
  "multi-selector-search": commonOracleAxis({settable: ["hover","focus-within","disabled"], wrapsControl: true, never: {active: "pressed", focus: "focusless", "focus-visible": "focusless"}}),
  "multi-selector-section-heading": commonOracleAxis({settable: ["hover","focus-within"], wrapsControl: true, never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", disabled: "noOwn"}}),
  "nav-heading-menu": commonOracleAxis({settable: ["hover","focus-within","disabled"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless"}}),
  "nav-heading-menu-item": commonOracleAxis({settable: ["hover","focus","focus-visible","focus-within","disabled"], interactions: oracleInteractionList, disabledPainted: true, never: {active: "pressed"}}),
  "nav-icon": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  outline: commonOracleAxis({settable: ["hover"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", "focus-within": "insideless", disabled: "unmarked"}}),
  "outline-indicator": commonOracleAxis({settable: ["hover"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", "focus-within": "insideless", disabled: "unmarked"}}),
  "overflow-list": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  overlay: commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "overlay-scrim": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  pagination: commonOracleAxis({settable: ["hover","disabled"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", "focus-within": "insideless"}}),
  "pagination-ellipsis": commonOracleAxis({settable: ["hover","disabled"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", "focus-within": "insideless"}}),
  "pagination-input-label": commonOracleAxis({settable: ["hover","disabled"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", "focus-within": "insideless"}}),
  "pagination-input-total": commonOracleAxis({settable: ["hover","disabled"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", "focus-within": "insideless"}}),
  "pagination-list": commonOracleAxis({settable: ["hover","disabled"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", "focus-within": "insideless"}}),
  popover: commonOracleAxis({settable: ["hover","focus","focus-visible","focus-within","disabled"], interactions: oracleInteractionList, never: {active: "pressed"}}),
  "power-search": commonOracleAxis({settable: ["hover","focus-within"], wrapsControl: true, never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", disabled: "noOwn"}}),
  "progress-bar": commonOracleAxis({settable: ["hover","disabled"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", "focus-within": "insideless"}}),
  "progress-bar-fill": commonOracleAxis({settable: ["hover","disabled"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", "focus-within": "insideless"}}),
  "progress-bar-mark": commonOracleAxis({settable: ["hover"], never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", "focus-within": "noOwn", disabled: "noOwn"}}),
  "progress-bar-track": commonOracleAxis({settable: ["hover","disabled"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", "focus-within": "insideless"}}),
  "radio-indicator-dot": commonOracleAxis({settable: ["hover","focus-within","disabled"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless"}}),
  "radio-list": commonOracleAxis({settable: ["hover","focus-within","disabled"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless"}}),
  "resize-handle": commonOracleAxis({settable: ["hover"], never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", "focus-within": "noOwn", disabled: "noOwn"}}),
  "resize-handle-pill": commonOracleAxis({settable: ["hover"], never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", "focus-within": "noOwn", disabled: "noOwn"}}),
  "scrollable-area": commonOracleAxis({settable: ["hover","focus","focus-visible","focus-within"], interactions: oracleInteractionList, never: {active: "pressed", disabled: "unmarked"}}),
  section: commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "segmented-control": commonOracleAxis({settable: ["hover","focus-within","disabled"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless"}}),
  "selector-check": commonOracleAxis({settable: ["hover","focus-within","disabled"], wrapsControl: true, never: {active: "pressed", focus: "focusless", "focus-visible": "focusless"}}),
  "selector-empty-state": commonOracleAxis({settable: ["hover","focus-within"], wrapsControl: true, never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", disabled: "noOwn"}}),
  "selector-option": commonOracleAxis({settable: ["hover","focus","focus-visible","focus-within","disabled"], interactions: oracleInteractionList, wrapsControl: true, never: {active: "pressed"}}),
  "selector-popup": commonOracleAxis({settable: ["hover","focus","focus-visible","focus-within","disabled"], interactions: oracleInteractionList, wrapsControl: true, never: {active: "pressed"}}),
  "selector-search": commonOracleAxis({settable: ["hover","focus-within","disabled"], wrapsControl: true, never: {active: "pressed", focus: "focusless", "focus-visible": "focusless"}}),
  "selector-section-heading": commonOracleAxis({settable: ["hover","focus-within"], wrapsControl: true, never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", disabled: "noOwn"}}),
  "side-nav": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "side-nav-heading": commonOracleAxis({settable: ["hover","focus-within","disabled"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless"}}),
  "side-nav-section": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  skeleton: commonOracleAxis({settable: ["hover"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", "focus-within": "insideless", disabled: "unmarked"}}),
  "slider-track": commonOracleAxis({settable: ["hover","disabled"], wrapsControl: true, never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", "focus-within": "insideless"}}),
  spinner: commonOracleAxis({settable: [], never: {hover: "underInput:file-input", active: "underInput:file-input", focus: "underInput:file-input", "focus-visible": "underInput:file-input", "focus-within": "underInput:file-input", disabled: "unmarked"}}),
  stack: commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "stack-item": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", disabled: "noOwn"}}),
  "status-dot": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "step-bar": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "step-connector": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "step-description": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", disabled: "noOwn"}}),
  stepper: commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "stepper-frame": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "stepper-summary": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", disabled: "noOwn"}}),
  "switch-field": commonOracleAxis({settable: ["hover","focus-within"], wrapsControl: true, never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", disabled: "noOwn"}}),
  "switch-label": commonOracleAxis({settable: ["hover","focus-within","disabled"], wrapsControl: true, never: {active: "pressed", focus: "focusless", "focus-visible": "focusless"}}),
  "tab-list": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "tab-menu": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", disabled: "noOwn"}}),
  "tab-menu-dropdown": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", disabled: "noOwn"}}),
  "tab-menu-item": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", disabled: "noOwn"}}),
  "tab-scroll-button": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", disabled: "noOwn"}}),
  "tab-strip": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  table: commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "table-body": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", disabled: "noOwn"}}),
  "table-footer": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", disabled: "noOwn"}}),
  "table-header": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", disabled: "noOwn"}}),
  "table-scroll-wrapper": commonOracleAxis({settable: ["hover","focus","focus-visible","focus-within"], interactions: oracleInteractionList, never: {active: "pressed", disabled: "unmarked"}}),
  text: commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "text-area-control": commonOracleAxis({settable: ["hover","focus-within","disabled"], interactions: oracleInteractionList, wrapsControl: true, never: {active: "pressed", focus: "focusless", "focus-visible": "focusless"}}),
  "text-area-counter": commonOracleAxis({settable: ["hover","focus-within"], wrapsControl: true, never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", disabled: "noOwn"}}),
  thumbnail: commonOracleAxis({settable: ["hover","disabled"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", "focus-within": "insideless"}}),
  timer: commonOracleAxis({settable: ["hover"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", "focus-within": "insideless", disabled: "unmarked"}}),
  timestamp: commonOracleAxis({settable: ["hover"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", "focus-within": "insideless", disabled: "unmarked"}}),
  "timestamp-copy-button": commonOracleAxis({settable: ["hover"], never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", "focus-within": "noOwn", disabled: "noOwn"}}),
  toast: commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "toggle-button-group": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", disabled: "noOwn"}}),
  tooltip: commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "top-nav-mega-menu-featured-card": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", disabled: "noOwn"}}),
  "top-nav-menu": commonOracleAxis({settable: ["hover","focus","focus-visible","focus-within"], interactions: oracleInteractionList, disabledPainted: true, never: {active: "pressed", disabled: "unmarked"}}),
  "tree-list": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "pressed", focus: "focusless", "focus-visible": "focusless", disabled: "unmarked"}}),
  "tree-list-guide": commonOracleAxis({settable: ["hover","focus-within"], never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", disabled: "noOwn"}}),
  "trigger-menu": commonOracleAxis({settable: ["hover"], never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", "focus-within": "noOwn", disabled: "noOwn"}}),
  "typeahead-dropdown": commonOracleAxis({settable: ["hover","focus-within","disabled"], wrapsControl: true, never: {active: "pressed", focus: "focusless", "focus-visible": "focusless"}}),
  "typeahead-empty-state": commonOracleAxis({settable: ["hover","focus-within"], wrapsControl: true, never: {active: "noOwn", focus: "noOwn", "focus-visible": "noOwn", disabled: "noOwn"}}),
  "typeahead-item": commonOracleAxis({settable: ["hover","focus-within","disabled"], wrapsControl: true, never: {active: "pressed", focus: "focusless", "focus-visible": "focusless"}}),
  "typeahead-popup": commonOracleAxis({settable: ["hover","focus","focus-visible","focus-within","disabled"], interactions: oracleInteractionList, wrapsControl: true, never: {active: "pressed"}}),

};

// Refusal metadata, as the fixed editor's refuse() attaches it to the
// AstryxError it throws: a stable code, and suggestions that lead with the
// lines that do what was meant ({name, reason: "do this instead"}) followed
// by the words it reads ({name, reason: "did you mean"}). A compile refusal
// keeps its first line unchanged and carries the same list on `suggestions`
// (the fixed field) and the pair on `refusal` (code beside the list: the
// error's own `code` belongs to the caller that made it).
const editorCommand = THEME_EDITOR_PREFIX;
const editorHow = THEME_EDITOR_HOW;

function quoteEditorArgument(value) {
  const text = String(value);
  if (/^[A-Za-z0-9@/._-]+$/u.test(text)) return text;
  return `'${text.replace(/'/gu, `'\\''`)}'`;
}

// The row a component refusal names, kept on the problem function a row's
// compile hands down: the line a suggestion offers is that row changed.
function rowProblem(problem, row, options) {
  if (!problem || problem.row === row) return problem;
  return Object.assign(message => problem(message), {row, options, vetting: problem.vetting});
}

// The fixed setLine(): flags in on, when, state, mode, only order; a
// condition list in sorted order, as `set` stores --when.
function editorSetLine(slug, row, flags = {}) {
  const s = {on: row.on, when: editorWhenFlag(row.when), state: row.state, mode: row.mode, only: row.only, ...flags};
  const {when} = s;
  const value = row.value;
  return `${editorCommand} set ${slug} ${quoteEditorArgument(row.thing)}${value ? ` ${quoteEditorArgument(value)}` : ''}` +
    `${s.on ? ` --on ${s.on}` : ''}${when ? ` --when ${when}` : ''}${s.state ? ` --state ${s.state}` : ''}` +
    `${s.mode ? ` --mode ${s.mode}` : ''}${s.only ? ' --only' : ''}`;
}

// A --when as set stores it: its conditions in sorted order.
function editorWhenFlag(when) {
  return typeof when === 'string' ? when.trim().split(/\s*\+\s*/).sort().join('+') : when;
}

function refusal(problem, message, {code = 'ERR_THEME_UNKNOWN_STATE', run, didYouMean = []} = {}) {
  const error = problem(message);
  const row = problem?.row;
  const slug = /^themes\/([^/]+)\//.exec(String(error?.message ?? ''))?.[1];
  const lines = typeof run === 'function'
    ? (row && slug ? run({
      set: flags => editorSetLine(slug, row, flags),
      // The fixed inline-paint repair: the token on the painting part, in
      // the state only when Core paints it there alone, never a condition.
      inline: (token, part, state) => `${editorCommand} set ${slug} ${token} ${quoteEditorArgument(row.value)} --on ${part}` +
        `${state ? ` --state ${state}` : ''}${row.mode ? ` --mode ${row.mode}` : ''}`,
      how: on => `${editorHow} ${quoteEditorArgument(on)}`,
      howParts: on => `${editorHow} --list parts ${String(on).split('-')[0]}`,
      row,
      slug,
    }) : [])
    : run ?? [];
  // A line with what it is for (`<line>   # both modes`) keeps its reason.
  const suggestions = [
    ...lines.map(line => {
      const [name, comment] = String(line).split(/\s{2,}#\s*/);
      return {name: name.trim(), reason: comment ? `do this instead: ${comment.trim()}` : 'do this instead'};
    }),
    ...didYouMean.map(name => ({name, reason: 'did you mean'})),
  ];
  if (error && typeof error === 'object') {
    error.refusal = {code, suggestions};
    const shown = problem?.vetting || !slug ? suggestions : vetSuggestions(suggestions, problem, slug);
    if (shown.length) error.suggestions = shown;
  }
  return error;
}

// A printed command read back into its arguments as a POSIX shell reads
// them (the fixed _vet.mjs splitCommand); null when a quote does not close.
function splitEditorCommand(line) {
  const out = [];
  let current = '';
  let has = false;
  for (let index = 0; index < line.length; index++) {
    const character = line[index];
    if (character === "'") {
      const end = line.indexOf("'", index + 1);
      if (end < 0) return null;
      current += line.slice(index + 1, end);
      has = true;
      index = end;
    } else if (character === '"') {
      let next = index + 1;
      for (; next < line.length && line[next] !== '"'; next++) {
        if (line[next] === '\\' && next + 1 < line.length) next++;
        current += line[next];
      }
      if (next >= line.length) return null;
      has = true;
      index = next;
    } else if (character === '\\' && index + 1 < line.length) {
      current += line[index + 1];
      has = true;
      index++;
    } else if (/\s/.test(character)) {
      if (has) out.push(current);
      current = '';
      has = false;
    } else {
      current += character;
      has = true;
    }
  }
  if (has) out.push(current);
  return out;
}

// A suggested `set <slug> <thing> <value> [flags]` line read back, or null
// for any other line (the fixed _vet.mjs readSetLine).
function readEditorSetLine(name, slug) {
  const prefix = `${editorCommand} set ${slug} `;
  if (!name.startsWith(prefix)) return null;
  const rest = name.slice(prefix.length);
  if (/<[^>]*>|…/.test(rest)) return null;
  const args = splitEditorCommand(rest);
  if (!args || !args.length) return null;
  const positional = [];
  const flags = {};
  for (let index = 0; index < args.length; index++) {
    const arg = args[index];
    const flag = /^--([a-z]+)(?:=(.*))?$/.exec(arg);
    if (flag && (['on', 'when', 'state', 'mode', 'only'].includes(flag[1])) && positional.length) {
      if (flag[1] === 'only') {
        flags.only = true;
        continue;
      }
      const value = flag[2] ?? args[(index += 1)];
      if (value == null) return null;
      flags[flag[1]] = value;
    } else if (flag && positional.length) {
      if (flag[1] === 'png') continue;
      return null;
    } else positional.push(arg);
  }
  if (positional.length > 2 || !positional.length) return null;
  return {thing: positional[0], value: positional[1] ?? '', flags};
}

// The fixed editor's vetSuggestions: each suggested `set` line is checked as
// the compile checks a saved row (here: the same component check, nothing
// written); a refused line is followed through the first repair its own
// refusal offers that passes the input gate (same command and theme, no
// scope that was not typed, the value as typed), and a line no repair saves
// is dropped. When every suggestion goes, the refusal points at set --help.
function vetSuggestions(list, problem, slug) {
  const options = problem.options;
  if (!options || !list.length) return list;
  const original = problem.row;
  const base = Object.assign(message => problem(message), {vetting: true});
  const refusalOf = name => {
    const line = readEditorSetLine(name, slug);
    if (!line) return null;
    const row = {
      // A suggested line names its setting the way set reads one: a token
      // by its dashes, else the row's own kind.
      source: line.thing.startsWith('--') ? 'token' : original.source, thing: line.thing, value: line.value,
      ...(line.flags.on != null ? {on: line.flags.on} : {}),
      ...(line.flags.when != null ? {when: line.flags.when} : {}),
      ...(line.flags.state != null ? {state: line.flags.state} : {}),
      ...(line.flags.mode != null ? {mode: line.flags.mode} : {}),
      ...(line.flags.only ? {only: true} : {}),
    };
    try {
      applyComponentSetting({...options, row, components: {}, compileNotes: new Set(), problem: base});
      return null;
    } catch (error) {
      return {suggestions: error?.refusal?.suggestions ?? []};
    }
  };
  const repairs = (was, name) => {
    if (!name.startsWith(`${editorCommand} set ${slug} `)) return false;
    const before = readEditorSetLine(was, slug);
    const next = readEditorSetLine(name, slug);
    if (!before || !next) return true;
    if (['on', 'when', 'state', 'mode'].some(key => next.flags[key] != null && before.flags[key] == null)) return false;
    return next.value === before.value;
  };
  const kept = [];
  for (const suggestion of list) {
    if (!readEditorSetLine(suggestion.name, slug)) {
      kept.push(suggestion);
      continue;
    }
    const tried = new Set([suggestion.name]);
    let now = suggestion.name;
    for (;;) {
      const refused = refusalOf(now);
      if (!refused) {
        if (!kept.some(item => item.name === now)) kept.push({...suggestion, name: now});
        break;
      }
      if (refused.suggestions.some(item => item.name === now)) {
        kept.push({...suggestion, name: now});
        break;
      }
      const next = refused.suggestions.find(item => !tried.has(item.name) && repairs(suggestion.name, item.name));
      if (!next) break;
      now = next.name;
      tried.add(now);
    }
  }
  if (kept.length === list.length && kept.every((item, index) => item.name === list[index].name)) return list;
  return kept.length ? kept : [{name: `${editorCommand} set --help`, reason: 'see what set takes'}];
}

// The run lines and reading the fixed editor gives a no-effect state
// refusal, by its message (the message is the family: one rule each).
function neverAppliesRefusal(problem, position, message, on, state) {
  const meta = {code: 'ERR_THEME_NO_EFFECT'};
  if (/ is drawn under an invisible input | are drawn under an invisible input /.test(message)) {
    meta.run = ({set, how, row}) => [
      ...(String(row.thing).startsWith('--') ? [set({state: undefined})] : []),
      how(on),
    ];
  } else if (/ shows focus on its box, around the field itself, /.test(message)) {
    meta.didYouMean = ['focus-within'];
    meta.run = ({set}) => [set({state: 'focus-within'})];
  } else if (/ has no styles of its own /.test(message)) {
    meta.run = ({howParts}) => [howParts(on)];
  } else {
    meta.run = ({how}) => [how(on)];
  }
  return refusal(problem, `${position}: ${message}`, meta);
}

// The fixed editor's per-part condition and drawn-alike tables
// (theme-editor-preview/oracle-part-tables.generated.json, read from the
// pinned theming targets and census by scripts/theme-editor-oracle-part-tables.mjs).
let oracleTablesCache;
function oracleTables() {
  oracleTablesCache ??= JSON.parse(readFileSync(
    new URL('./theme-editor-preview/oracle-part-tables.generated.json', import.meta.url), 'utf8'));
  return oracleTablesCache;
}

// Whether a group member draws a property as the member named does, at rest
// (the fixed drawnAlike): unknown either way counts as alike.
function oracleDrawnAlike(on, member, thing) {
  if (member === on || !on) return true;
  const name = String(thing ?? '');
  if (name.startsWith('--')) return true;
  const property = name === 'corners' ? 'border-radius' : kebab(name);
  const rest = oracleTables().rest;
  const a = rest[on]?.[property] ?? null;
  const b = rest[member]?.[property] ?? null;
  return a == null || b == null || a === b;
}

// The fixed whenReading(): a condition written in other letters or with `=`
// (`Variant: Primary`) and the reading a typo of a prop or value is near.
function oracleWhenReading(when, props, variants) {
  const conditions = Object.keys(variants);
  const typed = /^\s*([^:=\s]+)\s*[:=]\s*([^:=]+?)\s*$/.exec(when);
  let written = null;
  if (typed) {
    const prop = props.find(x => x.toLowerCase() === typed[1].toLowerCase());
    const values = prop ? (variants[prop] ?? []) : [];
    const value = values.length ? values.find(x => x.toLowerCase() === typed[2].toLowerCase()) : typed[2];
    const read = prop && value ? `${prop}:${value}` : null;
    if (read && read !== when) written = read;
  }
  const [prop, value, ...more] = when.split(':');
  if (!value || more.length) return {written, meant: null};
  const typoIn = (word, list) => {
    const hits = list.filter(item => /^[a-z][a-z-]{3,}$/.test(String(word).trim().toLowerCase()) &&
      /^[a-z][a-z-]{3,}$/.test(String(item).trim().toLowerCase()) && oracleTypoNear(word, item));
    return hits.length === 1 ? hits[0] : null;
  };
  const propMeant = [...props, ...conditions].includes(prop) ? prop : typoIn(prop, [...new Set([...props, ...conditions])]);
  const valuesMeant = propMeant ? (variants[propMeant] ?? []) : [];
  const valueMeant = !valuesMeant.length || valuesMeant.includes(value) ? value : typoIn(value, valuesMeant);
  return {written, meant: propMeant && valueMeant ? `${propMeant}:${valueMeant}` : null};
}

// The fixed --when check on a part: each condition (several, one per prop,
// joined by +, in sorted order) in the part's own spelling, of one of its
// props, with a value that prop takes. It runs before any state check.
function refuseUnlessPartWhen(on, when, position, problem) {
  const part = oracleTables().parts[on];
  if (!part || when == null || typeof when !== 'string') return;
  const variants = part.variants ?? {};
  const conditions = Object.keys(variants);
  const sorted = editorWhenFlag(when);
  const pieces = sorted.split('+');
  const withPiece = (index, piece) => pieces.map((item, at) => at === index ? piece : item).join('+');
  const seen = new Set();
  for (const [index, piece] of pieces.entries()) {
    const reading = oracleWhenReading(piece, part.props, variants);
    if (reading.written) {
      throw refusal(problem, `${position}: --when "${piece}" is written ${reading.written}.`, {
        code: 'ERR_THEME_UNKNOWN_VARIANT',
        didYouMean: [withPiece(index, reading.written)],
        run: ({set}) => [set({when: withPiece(index, reading.written)})],
      });
    }
    const [prop, value, ...more] = piece.split(':');
    if (!value || more.length) {
      throw refusal(problem, `${position}: --when takes <prop>:<value>, such as variant:primary.`, {
        code: 'ERR_THEME_BAD_VALUE', run: () => [`${editorHow} ${on}`],
      });
    }
    if (seen.has(prop)) {
      throw refusal(problem, `${position}: --when names ${prop} twice (${sorted}); a part has one ${prop} at a time.`, {
        code: 'ERR_THEME_BAD_VALUE', run: () => [`${editorHow} ${on}`],
      });
    }
    seen.add(prop);
    const meantRun = set => reading.meant ? [set({when: withPiece(index, reading.meant)})] : [];
    if (!part.props.includes(prop) && !conditions.includes(prop)) {
      throw refusal(problem, `${position}: ${on} has no prop "${prop}". It has: ${part.props.join(', ') || 'none'}.`, {
        code: 'ERR_THEME_UNKNOWN_VARIANT',
        didYouMean: oracleNearest(prop, part.props),
        run: ({set}) => [...meantRun(set), `${editorHow} ${on}`],
      });
    }
    const values = variants[prop] ?? [];
    if (values.length && !values.includes(value)) {
      throw refusal(problem, `${position}: ${on} has no ${prop} "${value}". ${prop} is one of: ${values.join(', ')}.`, {
        code: 'ERR_THEME_UNKNOWN_VARIANT',
        didYouMean: oracleNearest(value, values),
        run: ({set}) => [...meantRun(set), `${editorHow} ${on}`],
      });
    }
  }
}

// The fixed check of a --when on a group: some member has every condition.
function refuseUnlessGroupWhen(group, when, position, problem) {
  const {parts: table, families} = oracleTables();
  const members = families[group];
  if (!members || when == null || typeof when !== 'string') return;
  const sorted = editorWhenFlag(when);
  const fits = members.some(member => sorted.split('+').every(piece => {
    const [prop, value, ...more] = piece.split(':');
    const variants = table[member]?.variants ?? {};
    if (!value || more.length || !(table[member]?.props.includes(prop) || prop in variants)) return false;
    const values = variants[prop] ?? [];
    return !values.length || values.includes(value);
  }));
  if (fits) return;
  const props = [...new Set(members.flatMap(member => table[member]?.props ?? []))];
  const variants = {};
  for (const member of members) {
    for (const [prop, values] of Object.entries(table[member]?.variants ?? {})) {
      variants[prop] = [...new Set([...(variants[prop] ?? []), ...values])];
    }
  }
  const reading = oracleWhenReading(sorted, props, variants);
  const meant = reading.written ?? reading.meant;
  throw refusal(problem, `${position}: No member of the ${group} group has ${sorted}.`, {
    code: 'ERR_THEME_UNKNOWN_VARIANT',
    ...(meant ? {didYouMean: [meant]} : {}),
    run: ({set}) => [...(meant ? [set({when: meant})] : []), `${editorHow} ${group}`],
  });
}

// The fixed partsOf(): the parts a row styles. A group styles its members
// and an auto-spread member (inputs, checks) the members drawn alike unless
// only; a border or a fill lands where each member draws its edges or
// paints its box.
const oracleColorProperties = /^(color|background-color|border(-(top|right|bottom|left|block|inline))?-color|outline-color|fill|stroke|caret-color|text-decoration-color)$/;

function oraclePartsOf(row) {
  const {families, spread} = oracleTables();
  const property = kebab(String(row.thing ?? ''));
  const spreadOf = members => /^border(?!.*radius)(-|$)/.test(property)
    ? [...new Set(members.flatMap(member => spread[member]?.border ?? [member]))]
    : /^background(-color)?$/.test(property)
      ? [...new Set(members.flatMap(member => spread[member]?.fill ?? [member]))]
      : members;
  if (Object.hasOwn(families, row.on)) return spreadOf(families[row.on]);
  const family = ['inputs', 'checks'].find(group => families[group].includes(row.on));
  if (family && !row.only) return spreadOf(families[family].filter(member => oracleDrawnAlike(row.on, member, property)));
  return [row.on];
}

// The fixed drawsLine(): whether any of the parts draws the line (a width
// other than 0) at rest, or in the state named.
function oracleDrawsLine(targets, property, state) {
  const keys = property === 'border'
    ? ['border-width', ...['top', 'right', 'bottom', 'left'].map(side => `border-${side}-width`)]
    : property.startsWith('border-') ? [`${property}-width`, 'border-width'] : [`${property}-width`];
  const {lines} = oracleTables();
  return targets.some(target => keys.some(key =>
    (lines[target]?.[key] ?? []).some(selector => state ? selector.includes(state) : !/:/.test(selector))));
}

// --mode on a part property that is no plain color, as the fixed editor
// refuses it: a value with no color is set for both modes; a shadow's color
// goes in the value; a shorthand's color goes through its color longhand,
// unless the line is one the part does not draw now.
function refuseModeOnNonColor(row, position, problem) {
  if (row?.source !== 'property' || (row.mode !== 'light' && row.mode !== 'dark') || typeof row.value !== 'string') return;
  const property = kebab(String(row.thing));
  const value = row.value;
  if (oracleColorProperties.test(property) || property === 'background' && isColorValue(value) ||
      /^background(-image)?$/.test(property) && /gradient\(/i.test(value) && !/url\(/i.test(value)) return;
  const words = splitTop(value.trim(), ' ').filter(Boolean);
  const colorWord = /gradient\(/i.test(value) ? null
    : words.find(word => isColorValue(word) && !/^(currentcolor|inherit|initial|unset|revert)$/i.test(word)) ?? null;
  const longhand = `${property}-color`;
  const alt = !colorWord ? null : property === 'background' ? 'background-color'
    : oracleTables().colorLonghands.includes(longhand) && oracleColorProperties.test(longhand) ? longhand : null;
  const lined = /^(?:border(?:-(?:top|right|bottom|left))?|outline)$/.test(property);
  const undrawn = lined && !oracleDrawsLine(oraclePartsOf(row), property, row.state ?? null);
  const shapeWords = alt && property !== 'background' ? words.filter(word => word !== colorWord) : [];
  const code = 'ERR_THEME_NO_MODE';
  if (alt && undrawn) {
    throw refusal(problem, `${position}: --mode takes a plain color; ${row.on} draws no ${property} now, and a line's width and style are the same in both modes, so it would show in the other mode too. Write its color in the value as light-dark(<light>, <dark>), with transparent for the mode that shows none.`, {code});
  }
  if (alt) {
    throw refusal(problem, `${position}: --mode takes a plain color; ${property} mixes a color with ${words.length > 1 ? 'other words' : 'nothing else'}, so its color goes per mode through ${alt}${shapeWords.length ? `, and its ${property === 'text-decoration' ? 'line and style' : 'width and style'} for both modes` : ''}.`, {code});
  }
  if (colorWord && /shadow$/.test(property)) {
    throw refusal(problem, `${position}: --mode takes a plain color; ${property} mixes a color with sizes, so --mode cannot hold it. Its color can still differ between light and dark: write it in the value as light-dark(<light>, <dark>).`, {code});
  }
  const scope = `${row.on ? ` --on ${row.on}` : ''}${row.when ? ` --when ${editorWhenFlag(row.when)}` : ''}` +
    `${row.state ? ` --state ${row.state}` : ''}${row.only ? ' --only' : ''}`;
  throw refusal(problem, `${position}: --mode works on plain colors; ${property} is not a color, so it is set for both modes.`, {
    code,
    run: ({row: typed, slug}) => colorWord
      ? [`${editorHow} ${typed.on ?? ''}`.trim()]
      : [`${editorCommand} set ${slug} ${property} ${quoteEditorArgument(value)}${scope}   # both modes`],
  });
}

// The fixed no-effect state checks over every part a row reaches
// (partsOf), in their order: a part drawn under an invisible input, a
// wrapper that shows focus on its box, then a state Core never styles on
// any of them. Null when the state applies on some part reached.
function oracleNoEffectRefusal(row, state, position, problem) {
  const {noEffect} = oracleTables();
  const all = oraclePartsOf(row);
  const facts = part => noEffect[part] ?? {dead: []};
  if (/^(hover|active|focus|focus-visible|focus-within)$/.test(state)) {
    const under = all.filter(part => facts(part).underInput != null);
    if (under.length && under.length === all.length) {
      const holders = [...new Set(under.map(part => facts(part).underInput).filter(Boolean))];
      return neverAppliesRefusal(problem, position, `${under.join(', ')} ${under.length > 1 ? 'are' : 'is'} drawn under an invisible input that takes the pointer and the focus, so --state ${state} on ${under.length > 1 ? 'them' : 'it'} would never apply${holders.length ? `; the input is inside ${holders.join(', ')}, where ${state} lands` : ''}.`, row.on, state);
    }
  }
  if (state === 'focus' || state === 'focus-visible') {
    const focused = all.filter(part => facts(part).focusState);
    if (focused.length && focused.every(part => facts(part).focusState === 'focus-within')) {
      return neverAppliesRefusal(problem, position, `${row.on} shows focus on its box, around the field itself, so ${state} never applies there; focus-within does (the box while the field inside has focus).`, row.on, state);
    }
  }
  if (!['disabled', 'focus', 'focus-visible', 'focus-within', 'active'].includes(state)) return null;
  const dead = all.filter(part => facts(part).dead.includes(state));
  if (!all.length || dead.length !== all.length) return null;
  const first = facts(dead[0]);
  const bare = Boolean(first.bare);
  const within = Boolean(first.within);
  const focus = /^focus/.test(state);
  const inline = first.inline ?? {};
  const ringToken = focus ? inline[kebab(String(row.thing))] ?? (Object.values(inline).includes(row.thing) ? row.thing : null) : null;
  const message = bare
    ? `${row.on} has no styles of its own (its looks come from the parts inside it), so --state ${state} never applies on it.`
    : state === 'active'
      ? `Core never styles ${row.on} while it is pressed, so --state active never applies on it.`
      : state === 'disabled'
        ? `${row.on} is never marked disabled (its component takes no disabled prop, and Core never styles it disabled), so --state disabled never applies on it.`
        : state === 'focus-within'
          ? `nothing inside ${row.on} takes focus (what takes focus sits beside it), so --state focus-within never applies on it.`
          : `${row.on} never takes focus itself (what takes focus is inside it or beside it), so --state ${state} never applies on it.${within ? ' focus-within does: the part while something inside it has focus.' : ''}`;
  return refusal(problem, `${position}: ${message}${ringToken ? ` Core draws ${dead[0]}'s focus ring at focus time from ${ringToken}, set on the part with no state.` : ''}`, {
    code: 'ERR_THEME_NO_EFFECT',
    ...(within && !bare && focus ? {didYouMean: ['focus-within']} : {}),
    run: ({set, how, howParts, inline: line}) => [
      ringToken ? line(ringToken, row.on)
        : within && !bare && focus ? set({state: 'focus-within'})
          : bare ? howParts(row.on) : how(row.on),
    ],
  });
}

// The fixed settings reader's stateSpelling(): each `+` piece is trimmed,
// any leading pseudo colons are dropped, camel humps and spaces/underscores
// become dashes, and the piece is lowercased. Direct parts then continue
// through partState(); groups keep this piece order exactly, duplicates
// included.
function oracleStateSpelling(state) {
  return String(state)
    .split(/\s*\+\s*/)
    .map(piece => piece
      .trim()
      .replace(/^:+/, '')
      .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
      .replace(/[\s_]+/g, '-')
      .toLowerCase())
    .join('+');
}

function canonicalOracleStateKeys(target, state) {
  const axis = oraclePaintedTogetherAxes[target];
  if (!axis || typeof state !== 'string') return undefined;
  // Mirror partState() in the fixed CLI: read each piece case/dash
  // insensitively, including prop/ARIA spellings such as is-pressed and
  // aria-pressed; deduplicate; then sort known pieces into the part's own
  // state order. Unknown pieces stay only so they can be refused below.
  state = oracleStateSpelling(state);
  const states = axis.states;
  const flat = value => value.replace(/[-_\s]/g, '').toLowerCase();
  const bare = value => flat(value.replace(/^is(?=[A-Z])|^is-(?=[a-z])/, '').replace(/^aria-/i, ''));
  const forms = value => [flat(value), `is${bare(value)}`, `aria${bare(value)}`];
  const pieces = state.split('+').map(piece =>
    states.find(known => flat(known) === flat(piece)) ??
    states.find(known => flat(known) === bare(piece)) ??
    states.find(known => forms(known).includes(flat(piece))) ??
    piece,
  );
  const at = piece => states.includes(piece) ? states.indexOf(piece) : states.length;
  return [...new Set(pieces)].sort((a, b) => at(a) - at(b));
}

function oraclePaintsTogether(target, keys) {
  const axis = oraclePaintedTogetherAxes[target];
  if (!axis || keys.length < 2) return true;
  if (axis.compounds === false || keys.some(key => axis.compoundless?.includes(key))) return false;
  const interactions = keys.filter(key => oracleInteractionStates.has(key));
  // Census-derived axes added after the original 58-part matrix record each
  // interaction piece's own paintedTogether verdict: a non-interactive part
  // can still paint one state (hover) while never painting another (focus).
  // The older probed rows predate that distinction and keep their boolean.
  if (interactions.length && (
    axis.interactions
      ? interactions.some(key => !axis.interactions.includes(key))
      : axis.interactive === false
  )) return false;
  const marked = keys.filter(key => !oracleInteractionStates.has(key));
  if (!marked.length) return true;
  return axis.marked.some(group => marked.every(key => group.includes(key)));
}

function refuseUnlessPaintedTogether(target, keys, position, problem) {
  if (keys.length > 1 && !oraclePaintsTogether(target, keys)) {
    throw refusal(problem, `${position}: Core never paints ${target} ${keys.join(' and ')} at once, so a change there would match nothing. Name one state at a time.`, {
      run: ({set}) => keys.slice(0, 4).map(state => set({state})),
    });
  }
}

function oracleStateSelector(state, wrapsControl = false) {
  const aria = {
    current: '[aria-current]:not([aria-current="false"])',
    pressed: '[aria-pressed="true"]',
    expanded: '[aria-expanded="true"]',
  }[state];
  if (aria) return `:is(${aria})`;
  if (state !== 'disabled') return `:${state}`;
  return wrapsControl
    ? ':is(:disabled,[aria-disabled="true"],:has(:is(input,button,select,textarea):is(:disabled,[aria-disabled="true"])))'
    : ':is(:disabled,[aria-disabled="true"])';
}

function oracleStateSlot(axis, keys) {
  const own = axis.own ?? [];
  return {
    keys: new Set(keys),
    keyed: keys.filter(key => own.includes(key)).map(key => {
      const value = axis.stateValues?.[key];
      return value && value !== key ? `${key}:${value}` : key;
    }),
    selector: keys.filter(key => !own.includes(key)).map(key => oracleStateSelector(key, axis.wrapsControl)).join('') || undefined,
  };
}

function oracleNeverApplies(target, state) {
  const probed = oraclePaintedTogetherAxes[target]?.never?.[state];
  if (probed === 'pressed') {
    return `Core never styles ${target} while it is pressed, so --state active never applies on it.`;
  }
  if (probed === 'focusless') {
    return `${target} never takes focus itself (what takes focus is inside it or beside it), so --state ${state} never applies on it.`;
  }
  if (probed === 'insideless') {
    return `nothing inside ${target} takes focus (what takes focus sits beside it), so --state focus-within never applies on it.`;
  }
  if (probed === 'unmarked') {
    return `${target} is never marked disabled (its component takes no disabled prop, and Core never styles it disabled), so --state disabled never applies on it.`;
  }
  if (probed === 'noOwn') {
    return `${target} has no styles of its own (its looks come from the parts inside it), so --state ${state} never applies on it.`;
  }
  if (probed?.startsWith('underInput:')) {
    const owner = probed.slice('underInput:'.length);
    return `${target} is drawn under an invisible input that takes the pointer and the focus, so --state ${state} on it would never apply; the input is inside ${owner}, where ${state} lands.`;
  }
  // Census-added parts: these refusal families are the fixed editor's own
  // no-effect verdicts for opacity probes. They are deliberately separate
  // from paintedTogether: several parts reject the bare state yet accept it
  // inside a compound because the compound path never applies these single-
  // state no-effect checks.
  const censusNoOwnStyleParts = [
    'calendar-range-preview', 'complex-selector-indicator-icon',
    'top-nav-mega-menu', 'top-nav-mega-menu-item',
  ];
  if (censusNoOwnStyleParts.includes(target)) {
    return `${target} has no styles of its own (its looks come from the parts inside it), so --state ${state} never applies on it.`;
  }
  const censusPressedNeverParts = [
    'calendar-range', 'collapsible', 'collapsible-content', 'date-input-toggle-icon',
    'date-range-input-toggle-icon', 'date-time-input-toggle-icon', 'multi-selector-indicator-icon',
    'selector-indicator-icon', 'slider', 'slider-control', 'step', 'toolbar', 'top-nav',
    'top-nav-heading', 'tree-list-chevron',
  ];
  if (state === 'active' && censusPressedNeverParts.includes(target)) {
    return `Core never styles ${target} while it is pressed, so --state active never applies on it.`;
  }
  const censusSelfFocuslessParts = censusPressedNeverParts;
  if ((state === 'focus' || state === 'focus-visible') && censusSelfFocuslessParts.includes(target)) {
    return `${target} never takes focus itself (what takes focus is inside it or beside it), so --state ${state} never applies on it.`;
  }
  if (state === 'focus-within' && [
    'calendar-range', 'date-input-toggle-icon', 'date-range-input-toggle-icon',
    'date-time-input-toggle-icon', 'slider', 'slider-control',
  ].includes(target)) {
    return `nothing inside ${target} takes focus (what takes focus sits beside it), so --state focus-within never applies on it.`;
  }
  if (state === 'disabled' && ['outline-item', 'toolbar', 'top-nav', 'tree-list-chevron'].includes(target)) {
    return `${target} is never marked disabled (its component takes no disabled prop, and Core never styles it disabled), so --state disabled never applies on it.`;
  }
  const inputBoxFocusParts = [
    'text-input', 'text-area', 'number-input', 'date-input', 'time-input', 'date-range-input',
    'date-time-input', 'date-time-input-date-segment', 'date-time-input-time-segment', 'file-input',
    'selector', 'multi-selector', 'complex-selector', 'typeahead', 'tokenizer',
  ];
  if ((state === 'focus' || state === 'focus-visible') && inputBoxFocusParts.includes(target)) {
    return `${target} shows focus on its box, around the field itself, so ${state} never applies there; focus-within does (the box while the field inside has focus).`;
  }
  if (state === 'active' && [
    'clickable-card', 'selectable-card', 'step-label', 'step-indicator', 'chat-composer-drawer', 'switch-thumb',
    'date-time-input-date-segment', 'date-time-input-time-segment', 'file-input', 'radio-list-item',
    'selector-option-row', 'multi-selector-option', 'typeahead-option', 'table-row', 'table-cell',
    'table-header-cell', 'tab', 'tab-indicator', 'tree-list-item-label', 'dropdown-menu-radio', 'slider-thumb',
  ].includes(target)) {
    return `Core never styles ${target} while it is pressed, so --state active never applies on it.`;
  }
  if ((state === 'focus' || state === 'focus-visible') && [
    'step-label', 'step-indicator', 'chat-composer-drawer', 'switch-thumb', 'selector-option-row',
    'multi-selector-option', 'typeahead-option', 'table-row', 'table-cell', 'table-header-cell',
    'tab-indicator', 'tree-list-item-label', 'number-input-stepper', 'dropdown-menu-radio',
    'command-palette-item', 'slider-thumb',
  ].includes(target)) {
    return `${target} never takes focus itself (what takes focus is inside it or beside it), so --state ${state} never applies on it.`;
  }
  if (state === 'focus-within' && target === 'slider-thumb') {
    return 'nothing inside slider-thumb takes focus (what takes focus sits beside it), so --state focus-within never applies on it.';
  }
  if (state === 'disabled' && [
    'step-label', 'step-indicator', 'chat-composer-drawer', 'toast-close', 'table-row', 'table-cell',
    'table-header-cell', 'tab-indicator', 'tree-list-item-label', 'banner-close', 'code-block-copy-button',
  ].includes(target)) {
    return `${target} is never marked disabled (its component takes no disabled prop, and Core never styles it disabled), so --state disabled never applies on it.`;
  }
  if (target === 'checkbox-input' && !['hover', 'focus-within'].includes(state)) {
    return `checkbox-input has no styles of its own (its looks come from the parts inside it), so --state ${state} never applies on it.`;
  }
  if (target === 'date-range-input-preset' && !['selected', 'disabled', 'hover'].includes(state)) {
    return `date-range-input-preset has no styles of its own (its looks come from the parts inside it), so --state ${state} never applies on it.`;
  }
  if ((target === 'checkbox-indicator' || target === 'radio-indicator') && oracleInteractionStates.has(state)) {
    return `checkbox-indicator, radio-indicator are drawn under an invisible input that takes the pointer and the focus, so --state ${state} on them would never apply; the input is inside checkbox-input, item, where ${state} lands.`;
  }
  if (target === 'switch' && oracleInteractionStates.has(state)) {
    return `switch is drawn under an invisible input that takes the pointer and the focus, so --state ${state} on it would never apply; the input is inside switch-field, where ${state} lands.`;
  }
  return null;
}

// The fixed editor's fuzzy-match machinery for state words, ported from
// foundation/text/levenshtein.mjs and theme-edit/_settings.mjs: the unknown-
// state refusal names inner parts that have the state, but not when the word
// is a synonym or a typo of one of the part's own states (the CLI offers
// that reading instead). Only the message-visible half is needed here: the
// didYouMean/run suggestion metadata the CLI attaches is out of the compile
// surface.
function oracleLevenshteinWithin(a, b, max, swaps) {
  const over = max + 1;
  if (Math.abs(a.length - b.length) > max) return over;
  let before = new Array(b.length + 1).fill(over);
  let previous = new Array(b.length + 1).fill(over);
  let current = new Array(b.length + 1).fill(over);
  for (let j = 0; j <= Math.min(b.length, max); j++) previous[j] = j;
  for (let i = 1; i <= a.length; i++) {
    current.fill(over);
    const from = Math.max(1, i - max);
    const to = Math.min(b.length, i + max);
    if (i <= max) current[0] = i;
    let rowMin = current[0];
    for (let j = from; j <= to; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let value = Math.min(
        previous[j - 1] + cost,
        previous[j] + 1,
        current[j - 1] + 1,
        over,
      );
      if (
        swaps &&
        i > 1 &&
        j > 1 &&
        a[i - 1] === b[j - 2] &&
        a[i - 2] === b[j - 1]
      ) {
        value = Math.min(value, before[j - 2] + 1);
      }
      current[j] = value;
      if (value < rowMin) rowMin = value;
    }
    if (rowMin >= over) return over;
    [before, previous, current] = [previous, current, before];
  }
  return Math.min(previous[b.length], over);
}

function oracleTypoLimit(typed) {
  const n = String(typed).trim().replace(/^-+/, '').length;
  return n < 4 ? 0 : n <= 5 ? 1 : 2;
}

function oracleTypoNear(typed, word) {
  const t = String(typed).trim().toLowerCase();
  const limit = oracleTypoLimit(t);
  return oracleLevenshteinWithin(t, String(word).trim().toLowerCase(), limit, true) <= limit;
}

function oracleNegates(x) {
  return /(^|[\s-])(not|no|non|without|never|less)([\s-]|$)|anything but|^un(round|bold|rais|outlin|cap)|-none$/i.test(
    String(x).trim(),
  );
}

function oracleNearest(x, list, n = 3) {
  if (
    oracleNegates(x) &&
    ![...list].some(c => /^(no|not)-/.test(c) && oracleTypoNear(x, c))
  )
    return [];
  if (x.length > 64) return [];
  const limit = oracleTypoLimit(x);
  const typed = x.toLowerCase();
  return [...list]
    .filter(c => c.length > 2)
    .map(c => [c, oracleLevenshteinWithin(typed, c.toLowerCase(), limit, true)])
    .filter(([, d]) => d <= limit)
    .sort((a, b) => a[1] - b[1])
    .slice(0, n)
    .map(([c]) => c);
}

// Other words for a state, each read as the first of these there is — the
// fixed editor's one table (theme-edit/_check.mjs STATE_SYNONYMS).
const oracleStateSynonyms = {
  pressed: ['isPressed', 'active'],
  press: ['isPressed', 'active'],
  on: ['isPressed', 'checked', 'selected'],
  down: ['active'],
  clicked: ['active'],
  hovered: ['hover'],
  focused: ['focus-visible', 'focus-within', 'focus'],
  checked: ['checked', 'selected'],
  selected: ['selected', 'checked'],
  open: ['open', 'expanded'],
  expanded: ['expanded', 'open'],
  inactive: ['disabled'],
};

function oracleSameState(state, states) {
  const flat = value => value.replace(/[-_\s]/g, '').toLowerCase();
  return states.find(x => flat(x) === flat(state)) ?? null;
}

// A negated state word (`unpressed`, `not-pressed`, `non-selected`) names the
// part when it is NOT in the state it denies: never the state itself. A word
// the synonym table reads (inactive) keeps that reading instead.
function oracleNegatedState(state, states) {
  const w = state.toLowerCase();
  if (oracleStateSynonyms[w]) return null;
  const m = /^(?:un|non-?|not-?)([a-z][a-z-]*)$/.exec(w);
  if (!m) return null;
  const denied = m[1];
  return (
    oracleSameState(denied, states) ??
    (oracleStateSynonyms[denied] ?? []).find(x => states.includes(x)) ??
    null
  );
}

function oracleStateMeant(state, states) {
  return (
    (oracleStateSynonyms[state.toLowerCase()] ?? []).find(x => states.includes(x)) ??
    oracleNearest(state, states)[0] ??
    null
  );
}

// The fixed editor names up to three parts inside the one asked that have
// the state (`today` is not a state of calendar; calendar-day has it). Its
// target keys enumerate alphabetically, and a part is "inside" by the
// naming convention: its key starts with the part's key and a dash.
const oracleTargetKeysSorted = Object.keys(oraclePaintedTogetherAxes).sort();

function oraclePartInteraction(target, state, position, problem) {
  const axis = oraclePaintedTogetherAxes[target];
  const keys = canonicalOracleStateKeys(target, state) ?? [];
  const settable = axis.settable ?? axis.states;
  const canon = keys.join('+');
  // Several states in one --state written with separators other than +
  // (`hover,focus-visible`, `hover focus-visible`): the fixed editor reads
  // the raw typed text a word at a time, each lowercased word a state of the
  // part as the part names it (case-sensitive: camelCase states match only
  // in lowercase when the part's own name is lowercase too), and refuses
  // them as one line per state, never a compound.
  const typedStates = String(state ?? '')
    .split(/\s*(?:,|\/|&|\band\b)\s*|\s+/)
    .map(x => x.trim().toLowerCase())
    .filter(Boolean);
  if (
    typedStates.length > 1 &&
    typedStates.every(x => axis.states.includes(x)) &&
    !axis.states.includes(canon)
  ) {
    throw refusal(problem, `${position}: "${String(state)}" names ${typedStates.length} states; --state takes one at a time.`, {
      didYouMean: typedStates,
      run: ({set}) => typedStates.slice(0, 6).map(piece => set({state: piece})),
    });
  }
  if (keys.length && keys.every(key => axis.states.includes(key))) {
    // An auto-spread member (an input, a check) reaches the members drawn
    // alike with it for this property: the fixed no-effect checks read all
    // of them, so a state dead on the member alone can still apply.
    const typed = problem?.row;
    const familyMember = ['inputs', 'checks'].some(group => oracleTables().families[group].includes(target));
    if (keys.length === 1 && familyMember && typed?.source === 'property' && typeof typed.thing === 'string') {
      const refused = oracleNoEffectRefusal({...typed, on: target}, keys[0], position, problem);
      if (refused) throw refused;
      return oracleStateSlot(axis, keys);
    }
    if (keys.length === 1 && !settable.includes(keys[0])) {
      const never = oracleNeverApplies(target, keys[0]);
      if (never) throw neverAppliesRefusal(problem, position, never, target, keys[0]);
      const meant = oracleStateMeant(canon, axis.states);
      throw refusal(problem, `${position}: "${canon}" is not a state of ${target}. States: ${settable.join(', ') || 'none'}.`, {
        ...(meant ? {didYouMean: [meant]} : {}),
        run: ({set, how}) => meant ? [set({state: meant})] : [how(target)],
      });
    }
    refuseUnlessPaintedTogether(target, keys, position, problem);
    return oracleStateSlot(axis, keys);
  }
  // A negated state (`unpressed`) is the part at rest: the same line with
  // no --state, never the state it denies.
  const denied = keys.length ? oracleNegatedState(canon, axis.states) : null;
  if (denied) {
    throw refusal(problem, `${position}: "${canon}" is not a state of ${target}: it names ${target} when it is not ${denied}, its rest look, which a setting with no --state gives.`, {
      run: ({set}) => [set({state: undefined})],
    });
  }
  // A part drawn inside this one that has the state (a calendar's day is
  // today; the calendar is not) is named — unless the word reads as another
  // of the part's own states, which the fixed editor offers instead.
  const meant = canon ? oracleStateMeant(canon, axis.states) : null;
  const inner = meant ? [] : oracleTargetKeysSorted
    .filter(k => k.startsWith(`${target}-`) &&
      canon.split('+').every(piece => (oraclePaintedTogetherAxes[k]?.states ?? []).includes(piece)))
    .slice(0, 3);
  throw refusal(problem, `${position}: "${canon}" is not a state of ${target}. States: ${settable.join(', ') || 'none'}.${inner.length ? ` ${inner.join(', ')} ${inner.length > 1 ? 'have' : 'has'} it.` : ''}`, {
    ...(meant ? {didYouMean: [meant]} : {}),
    run: ({set, how}) => meant
      ? [set({state: meant})]
      : [...inner.map(k => set({on: k, state: canon})), how(target)],
  });
}

// Group states are the union of their members' partStates. The fixed editor
// checks only that every piece occurs somewhere in the group: it does not
// apply paintedTogether at group level, so compounds such as inputs
// disabled+readonly are valid even though no one input paints them together.
const oracleGroupStateAxes = {
  inputs: {
    states: ['disabled', 'readonly', 'hover', 'active', 'focus', 'focus-visible', 'focus-within', 'expanded'],
    settable: ['disabled', 'readonly', 'hover', 'active', 'focus-within', 'expanded'],
  },
  containers: {
    states: oracleCommonStates,
    settable: ['hover', 'focus', 'focus-visible', 'focus-within', 'disabled'],
  },
  menus: {
    states: oracleCommonStates,
    settable: ['hover', 'focus', 'focus-visible', 'focus-within', 'disabled'],
  },
  checks: {
    states: ['checked', ...oracleCommonStates],
    settable: ['checked', 'disabled'],
  },
};

function oracleGroupNeverApplies(group, state) {
  if ((state === 'focus' || state === 'focus-visible') && group === 'inputs') {
    return `inputs shows focus on its box, around the field itself, so ${state} never applies there; focus-within does (the box while the field inside has focus).`;
  }
  if (state === 'active' && (group === 'containers' || group === 'menus')) {
    return `Core never styles ${group} while it is pressed, so --state active never applies on it.`;
  }
  if (group === 'checks' && oracleInteractionStates.has(state)) {
    return `checkbox-indicator, radio-indicator are drawn under an invisible input that takes the pointer and the focus, so --state ${state} on them would never apply; the input is inside checkbox-input, item, where ${state} lands.`;
  }
  return null;
}

function oracleGroupStatePieces(group, state, position, problem) {
  if (state == null) return null;
  const axis = oracleGroupStateAxes[group];
  const spelled = oracleStateSpelling(state);
  // Unlike a direct part, a group has no partState() canonical ordering:
  // the fixed editor validates these spelled pieces as written and the
  // build keeps their order and duplicates in every member's stateSlot().
  const pieces = spelled.split('+').filter(Boolean);
  // The fixed order: a single state that never applies is named first, then
  // the group's --when, then a state no member has.
  if (axis && pieces.length === 1 && axis.states.includes(pieces[0]) && !axis.settable.includes(pieces[0])) {
    const never = oracleGroupNeverApplies(group, pieces[0]);
    if (never) throw neverAppliesRefusal(problem, position, never, group, pieces[0]);
  }
  refuseUnlessGroupWhen(group, problem?.row?.when, position, problem);
  const unknownInGroup = () => {
    const meant = axis ? oracleStateMeant(spelled, axis.states) : null;
    return refusal(problem, `${position}: ${JSON.stringify(spelled)} is not a state of any member of the ${group} group.`, {
      ...(meant ? {didYouMean: [meant]} : {}),
      run: ({set}) => [...(meant ? [set({state: meant})] : []), `${editorHow} ${group}`],
    });
  };
  if (!axis || !pieces.length || pieces.some(piece => !axis.states.includes(piece))) {
    throw unknownInGroup();
  }
  if (pieces.length === 1 && !axis.settable.includes(pieces[0])) {
    const never = oracleGroupNeverApplies(group, pieces[0]);
    if (never) throw neverAppliesRefusal(problem, position, never, group, pieces[0]);
    throw unknownInGroup();
  }
  return pieces;
}

// Once a group (or an auto-spread input member) has validated its state, the
// fixed build writes that same state row to every destination. A piece is a
// style key only where that destination itself reflects it; everywhere else
// it remains part of the pseudo selector in the row's original piece order.
function oracleSpreadStateInteraction(target, pieces) {
  const axis = oraclePaintedTogetherAxes[target];
  const own = axis?.own ?? reflectedPartStates[target] ?? [];
  return {
    keys: new Set(pieces),
    ...oracleStateSlot({
      own,
      stateValues: axis?.stateValues ?? identityStateValues(own),
      wrapsControl: axis?.wrapsControl ?? false,
    }, pieces),
  };
}

function buttonPseudo(target, state, position, problem) {
  if (state == null) return undefined;
  const keys = canonicalOracleStateKeys(target, state) ?? [];
  if (target !== 'button' || !keys.length || keys.some(key => !Object.hasOwn(buttonStates, key))) {
    throw problem(`${position}: unsupported state ${JSON.stringify(state)} for ${target}. Use a Button interaction state (hover, active, focus, focus-visible, focus-within, disabled, pressed or expanded).`);
  }
  refuseUnlessPaintedTogether(target, keys, position, problem);
  return {keys: new Set(keys), selector: keys.map(key => buttonStates[key]).join('')};
}

function inputWrapperState(target, state, position, problem) {
  if (state == null) return undefined;
  const keys = typeof state === 'string' ? state.split('+') : [];
  const wrapsDisabledControl = wrappedDisabledInputParts.has(target);
  const supported = ['disabled', 'hover', 'focus-within',
    ...(dateInputParts.has(target) || wrapsDisabledControl || target === 'tokenizer' ? [] : ['readonly']),
  ];
  if (!keys.length || new Set(keys).size !== keys.length || keys.some(key => !supported.includes(key)) ||
      keys.includes('hover') && keys.includes('focus-within')) {
    throw problem(`${position}: unsupported ${target} state ${JSON.stringify(state)}. Use ${supported.join(', ')}.`);
  }
  const moment = keys.includes('hover') ? ':hover' : keys.includes('focus-within') ? ':focus-within' : '';
  // These surfaces expose disabled through their controls, not data-disabled
  // on the themed wrapper. Use the fixed editor's wrapped-control selector.
  const descendantDisabled = wrapsDisabledControl && keys.includes('disabled')
    ? ':is(:disabled,[aria-disabled="true"],:has(:is(input,button,select,textarea):is(:disabled,[aria-disabled="true"])))'
    : '';
  return {
    keys: new Set(keys),
    keyed: (wrapsDisabledControl ? ['readonly'] : ['disabled', 'readonly']).filter(key => keys.includes(key)),
    selector: (moment + descendantDisabled) || undefined,
  };
}

function componentInteraction(target, state, position, problem) {
  if (state == null) return undefined;
  if (Object.hasOwn(oraclePaintedTogetherAxes, target)) return oraclePartInteraction(target, state, position, problem);
  if (statefulInputParts.has(target)) return inputWrapperState(target, state, position, problem);
  if (target === 'number-input-stepper' && state === 'disabled') {
    return {keys: new Set([state]), selector: buttonStates.disabled};
  }
  if (Object.hasOwn(reflectedPartStates, target)) {
    const reflected = reflectedPartStates[target];
    const pseudos = rowPseudoStates[target] ?? {};
    const supported = [...reflected, ...Object.keys(pseudos)];
    const keys = typeof state === 'string' ? state.split('+') : [];
    if (!keys.length || new Set(keys).size !== keys.length || keys.some(key => !supported.includes(key)) ||
        keys.filter(key => Object.hasOwn(pseudos, key) && rowMomentStates.has(key)).length > 1) {
      throw problem(`${position}: unsupported ${target} state ${JSON.stringify(state)}. Use ${supported.join(', ')}.`);
    }
    return {
      keys: new Set(keys),
      keyed: reflected.filter(key => keys.includes(key)),
      selector: Object.keys(pseudos).filter(key => keys.includes(key)).map(key => pseudos[key]).join('') || undefined,
    };
  }
  if (['tab', 'tab-indicator'].includes(target) && state === 'selected') {
    return {keys: new Set([state]), keyed: [state]};
  }
  if (checkFamily.includes(target)) {
    const keys = typeof state === 'string' ? state.split('+') : [];
    const supported = target === 'checkbox-indicator' ? ['checked', 'indeterminate', 'disabled'] : ['checked', 'disabled'];
    if (!keys.length || new Set(keys).size !== keys.length || keys.some(key => !supported.includes(key)) ||
        keys.includes('checked') && keys.includes('indeterminate')) {
      throw problem(`${position}: unsupported ${target} state ${JSON.stringify(state)}. Use ${supported.join(', ')}.`);
    }
    return {
      keys: new Set(keys),
      keyed: supported.filter(key => keys.includes(key)).map(key => key === 'indeterminate' ? 'checked:indeterminate' : key),
    };
  }
  if (target === 'date-range-input-preset') {
    const keys = typeof state === 'string' ? state.split('+') : [];
    const supported = ['selected', 'disabled'];
    if (!keys.length || new Set(keys).size !== keys.length || keys.some(key => !supported.includes(key))) {
      throw problem(`${position}: unsupported ${target} state ${JSON.stringify(state)}. Use selected, disabled, or both.`);
    }
    return {keys: new Set(keys), keyed: supported.filter(key => keys.includes(key))};
  }
  return buttonPseudo(target, state, position, problem);
}

/**
 * Validate a typed `--state` against the part or group it scopes and return
 * the spelling `set` saves. The raw typed text is what the multi-state
 * verdict reads (`hover focus-visible` names two states), while the row is
 * saved in the part's own spelling. Saved settings do not come through here:
 * their loader canonicalizes whitespace before the stored-row check, exactly
 * as Astryx 0.7.17 readAsMeant/checkSetting do.
 */
export function editorTypedStateScope(row, position, problem) {
  const {on, state} = row ?? {};
  if (typeof on !== 'string' || typeof state !== 'string' || !state) return null;
  if (Object.hasOwn(oracleTables().families, on)) {
    const pieces = oracleGroupStatePieces(on, state, position, problem);
    return pieces?.length ? pieces.join('+') : null;
  }
  const interaction = componentInteraction(on, state, position, problem);
  return interaction ? [...interaction.keys].join('+') : null;
}

function buttonStateToken(state, token, variant) {
  return state?.keys.has('focus-visible') && (
    ['--focus-outline-width', '--focus-outline-style', '--button-focus-offset'].includes(token) ||
    token === '--focus-outline-color' && variant !== 'destructive'
  );
}

function buttonStateProperty(state, property) {
  if (!state) return false;
  if (property === 'opacity') return state.keys.has('disabled');
  if (property === 'outline-color' || property === 'outline-width' || property === 'outline-offset') {
    return state.keys.has('focus-visible');
  }
  return property === 'color' || property === 'background-color';
}

function visualScope(part, when, on, position, problem) {
  const available = new Map([
    ...Object.entries(part.variants ?? {}).map(([variant, tokens]) => [`variant:${variant}`, tokens]),
    ...Object.entries(part.scopes ?? {}),
  ]);
  if (when == null) return {key: 'base', consumed: [...available.values()].flat()};
  if (typeof when !== 'string') {
    throw problem(`${position} names unsupported visual scope ${JSON.stringify(when)} for ${on}.`);
  }
  const conditions = new Map();
  const consumed = [];
  for (const condition of when.split('+')) {
    const separator = condition.indexOf(':');
    if (separator < 1) {
      throw problem(`${position} names unsupported visual scope ${JSON.stringify(condition)} for ${on}.`);
    }
    const prop = condition.slice(0, separator);
    const value = condition.slice(separator + 1);
    const openScope = part.scopeValues && Object.hasOwn(part.scopeValues, prop) && part.scopeValues[prop].test(value);
    // An enumerated scope keeps the tokens that value reads even when the
    // prop's doc type is open-ended; the open reading is only the fallback
    // for a value outside the rendered enumeration.
    const tokens = available.get(condition) ?? (openScope ? [] : undefined);
    if (!tokens) {
      throw problem(`${position} names unsupported visual scope ${JSON.stringify(condition)} for ${on}.`);
    }
    if (conditions.has(prop)) throw problem(`${position} repeats visual scope property ${prop} for ${on}.`);
    conditions.set(prop, value);
    consumed.push(...tokens);
  }
  // Equivalent conjunctions write the same compiled rule, regardless of input order.
  const key = [...conditions.keys()].sort().map(prop => `${prop}:${conditions.get(prop)}`).join('+');
  if (on === 'button' && !conditions.has('size')) {
    // Variant styling does not replace the control-height tokens. Any of
    // the three reflected sizes can occur within a variant-only selector.
    for (const tokens of Object.values(part.scopes)) consumed.push(...tokens);
  }
  if (on === 'card') {
    if (!conditions.has('elevation')) consumed.push(...Object.values(part.scopes).flat());
    if (!conditions.has('variant')) consumed.push(...Object.values(part.variants).flat());
  }
  if ((on === 'avatar' || on === 'avatar-group-overflow') && !conditions.has('shape')) {
    consumed.push(...Object.values(avatarShapeScopes).flat());
  }
  if (on === 'banner' || on === 'banner-frame' || on === 'banner-content') {
    for (const [scope, tokens] of Object.entries(part.scopes)) {
      const [prop] = scope.split(':');
      if (!conditions.has(prop)) consumed.push(...tokens);
    }
  }
  if (on === 'heading' || on === 'markdown-heading' || on === 'text' || on === 'dropdown-menu-item' || on === 'field-status' ||
      on === 'input-group' || on === 'input-status-icon' || statefulInputParts.has(on) ||
      selectorsWithAlternatePaint.has(on) || sizeAwareTextInputs.has(on) || on === 'spinner') {
    const matching = Object.entries(part.scopes).flatMap(([scope, tokens]) => {
      const [prop, value] = scope.split(':');
      return !conditions.has(prop) || conditions.get(prop) === value ? tokens : [];
    });
    const reads = matching.filter(token =>
      !(on === 'heading' && conditions.has('type') && token.startsWith('--text-heading-')) &&
      !(conditions.has('weight') && /^--text-.*-weight$/.test(token)) &&
      !(conditions.has('size') && /^--text-.*-size$/.test(token)),
    );
    if (inputFamily.includes(on) && conditions.has('size')) {
      // The input row's size styles are one dynamic style map in Core, so
      // the fixed editor's census cannot tie the small and default control
      // heights to the exact reflected size that reads them. It accepts
      // either token in either size scope (unlike a button, whose size
      // rules are statically scoped). Large keeps its own narrower census:
      // it is not added to a small/default scope here.
      for (const scope of ['size:sm', 'size:md']) {
        for (const token of part.scopes?.[scope] ?? []) {
          if (/^--size-element-/.test(token) && !reads.includes(token)) reads.push(token);
        }
      }
    }
    return {key, consumed: reads};
  }
  return {key, consumed, variant: conditions.get('variant')};
}

export function componentSpacingScopes(row, position, problem) {
  const {on, when, only} = row;
  const input = inputFamily.includes(on);
  const check = checkFamily.includes(on);
  const family = on === 'containers' ? containerFamily :
    on === 'menus' ? menuFamily :
    on === 'checks' || check && !only ? checkFamily :
    on === 'inputs' || input && !only ? inputFamily : undefined;
  if (only && !input && !check) throw problem(`${position} spacing only applies to an individual input or check indicator.`);
  // The fixed census reads no spacing or control-height token on either
  // check indicator. Although checks are an AUTO_SPREAD family for paint and
  // corners, the spacing dial itself is a no-effect change there.
  if (on === 'checks' || check) {
    throw problem(`${position} ${on} reads no spacing or control size, so spacing changes nothing you see there. For space around it, set margin or padding on it.`);
  }
  if (!family && !input && !spacingParts.has(on)) {
    throw problem(`${position} cannot target ${JSON.stringify(on)} with spacing. Use inputs, containers, menus, checks or a supported direct part: ${[...spacingParts].join(', ')}.`);
  }
  // Spacing has no own CSS property for drawnAlike to distinguish. For
  // auto-spreading inputs and checks, one part expands like the group.
  if ((input || check) && when != null) visualScope(parts[on], when, on, position, problem);
  const targets = family ? groupScope(family, row, position, problem) : [on];
  return targets.map(target => [target, visualScope(parts[target], when, target, position, problem).key]);
}

export function applyComponentCorners({components, row, position, base, problem: rowless}) {
  const problem = rowProblem(rowless, row);
  const {on, when, state, mode, value} = row;
  const check = on === 'checks' || checkFamily.includes(on);
  const input = inputFamily.includes(on);
  const family = on === 'containers' ? containerFamily : on === 'menus' ? menuFamily :
    on === 'checks' ? checkFamily : on === 'inputs' || input && !row.only ? inputFamily : undefined;
  if ((!family && !check && !Object.hasOwn(cornerTokens, on)) || (!check && state != null) ||
      mode != null || row.only && !checkFamily.includes(on) && !input || row.axis != null) {
    throw problem(`${position} requires a supported corners target, including containers, menus, checks or inputs, without mode or axis.`);
  }
  if (input && when != null) visualScope(parts[on], when, on, position, problem);
  // Check corners validate a state once at the row's origin. An explicit
  // checks row uses the group's spelled pieces; a member row uses that
  // member's canonical partState pieces. Each destination then applies only
  // its own stateSlot split (checked/disabled keys versus pseudo pieces).
  const checkStatePieces = check && state != null
    ? on === 'checks'
      ? oracleGroupStatePieces('checks', state, position, problem)
      : [...componentInteraction(on, state, position, problem).keys]
    : null;
  const destinations = (family ?? [on]).flatMap(part => part === 'date-time-input' ? dateTimeSegments : [part]);
  const targets = family ? groupScope(destinations, row, position, problem) : destinations;
  for (const target of targets) {
    const {key} = visualScope(parts[target], when, target, position, problem);
    const token = cornerTokens[target];
    const radius = componentCornerValue(value, base, token);
    if (radius == null) {
      throw problem(`${position} corners takes square, small, medium, large, round, pill, or a nonnegative px length.`);
    }
    if (target === 'radio-indicator') {
      // The pinned radio mark stays circular independently of the dial. Its
      // state was already validated at the row's origin above.
      continue;
    }
    const blocks = components[target] ??= {};
    const interaction = checkStatePieces
      ? oracleSpreadStateInteraction(target, checkStatePieces)
      : undefined;
    const scoped = interaction?.keyed?.length
      ? [...(key === 'base' ? [] : key.split('+')), ...interaction.keyed].join('+')
      : key;
    // InputGroup and ButtonGroup round their exposed edges from a token
    // while keeping the adjacent (internal) corners square.
    const positional = ['button', 'button-group', 'toggle-button'].includes(target) || inputFamily.includes(target);
    const block = blocks[scoped] ??= {};
    const style = interaction?.selector ? (block[interaction.selector] ??= {}) : block;
    style[positional ? token : 'borderRadius'] = radius;
  }
}

function groupScope(targets, row, position, problem, spreadAll = false) {
  if (row.when == null) return targets;
  if (typeof row.when !== 'string') {
    throw problem(`${position} ${row.on} requires visual scope conditions in prop:value form.`);
  }
  const conditions = row.when.split('+');
  const destinations = targets.filter(target => {
    const {scopes, variants} = parts[target];
    return conditions.every(condition => Object.hasOwn(scopes ?? {}, condition) ||
      condition.startsWith('variant:') && Object.hasOwn(variants ?? {}, condition.slice('variant:'.length)));
  });
  if (!destinations.length) {
    throw problem(`${position} ${row.on} has no supported part for ${JSON.stringify(row.when)}.`);
  }
  // The fixed editor checks that the scope exists somewhere in the family,
  // then writes the same scoped row to every member. Members without that
  // variant keep the inert declaration and the CLI reports a warning.
  return spreadAll ? targets : destinations;
}

// Contained controls in the fixed editor's rendered container census read
// these spacing tokens through the container. The static part table records
// only a part's own surface tokens, so these census reads are kept separate.
const containedSpacingReads = {
  card: ['--spacing-0-5', '--spacing-1', '--spacing-1-5', '--spacing-2', '--spacing-3', '--spacing-4', '--spacing-5', '--spacing-6', '--spacing-8'],
  dialog: ['--spacing-0', '--spacing-0-5', '--spacing-1', '--spacing-1-5', '--spacing-2', '--spacing-3', '--spacing-4', '--spacing-5', '--spacing-6', '--spacing-8'],
  drawer: ['--spacing-0-5', '--spacing-1', '--spacing-1-5', '--spacing-2', '--spacing-3', '--spacing-4', '--spacing-5', '--spacing-6', '--spacing-8'],
  popover: ['--spacing-0-5', '--spacing-1', '--spacing-1-5', '--spacing-2', '--spacing-3', '--spacing-4', '--spacing-5', '--spacing-6', '--spacing-8'],
  'hover-card': ['--spacing-0-5', '--spacing-1', '--spacing-2', '--spacing-3', '--spacing-4', '--spacing-6'],
  'bottom-sheet': ['--spacing-0-5', '--spacing-1', '--spacing-1-5', '--spacing-2', '--spacing-3', '--spacing-4', '--spacing-5', '--spacing-6', '--spacing-8'],
  'dropdown-menu': ['--spacing-0-5', '--spacing-1', '--spacing-1-5', '--spacing-2', '--spacing-4', '--spacing-6'],
  'selector-popup': ['--spacing-1', '--spacing-1-5', '--spacing-2', '--spacing-4', '--spacing-6'],
  'multi-selector-popup': ['--spacing-1', '--spacing-1-5', '--spacing-2', '--spacing-4', '--spacing-6'],
  'typeahead-dropdown': ['--spacing-1', '--spacing-1-5', '--spacing-2', '--spacing-4', '--spacing-6'],
  'context-menu': ['--spacing-0-5', '--spacing-1', '--spacing-1-5', '--spacing-2', '--spacing-4', '--spacing-6'],
};

function baseComponentTokenReads(baseComponents, target) {
  const reads = new Set();
  const visit = value => {
    if (typeof value === 'string') {
      for (const match of value.matchAll(/var\(\s*(--[\w-]+)/g)) reads.add(match[1]);
      return;
    }
    if (Array.isArray(value)) {
      for (const item of value) visit(item);
      return;
    }
    if (value && typeof value === 'object') {
      for (const item of Object.values(value)) visit(item);
    }
  };
  visit(baseComponents?.[target]);
  return reads;
}

function unsupportedVisualScope(error) {
  return error instanceof Error && error.message.includes('names unsupported visual scope');
}

function safeVisualConsumed(part, when, target, position, problem) {
  try {
    return visualScope(part, when, target, position, problem).consumed;
  } catch (error) {
    if (!unsupportedVisualScope(error)) throw error;
    // A family row is written to members that do not implement the variant.
    // Their lack of support must not erase reads another member supplies.
    return [];
  }
}

/**
 * Whether the census records the part (or a part inside it) reading the
 * token in the scope the row names — the acceptance half of Astryx 0.7.17
 * checkTokenOn (_compiler.mjs), word for word: an unscoped row is read
 * wherever the token is read at all, and a --when row is read when some
 * rule that reads the token does not exclude the condition (a rule that
 * names the prop with another value does; one that names it not at all,
 * an `always` rule or a state rule does not). What a line inside the part
 * declares is recorded as the part's own already; any other part inside
 * it that reads the token takes it (the `inside` exception, which parts
 * drawn as one line — the dividers — do not carry). The static part table
 * stays the first source: it records the reads the census cannot see
 * (Core's dynamic style maps), so this only adds the reads the fixed
 * editor's own render recorded and the table never knew — card's
 * --border-width among them.
 * @param {object} input the census input (editorPropertyChecksInput shape)
 * @param {string} target
 * @param {string} token
 * @param {string | undefined} when the row's --when (`variant:strong`), if any
 * @returns {boolean}
 */
function censusReadsToken(input, target, token, when) {
  if (!censusAllReads(input, target).has(token)) return false;
  const whens = String(when ?? '')
    .split('+')
    .map(w => w.split(':'))
    .filter(([p, v]) => p && v);
  if (!whens.length) return true;
  const conds = Object.values(input.map[target]?.own ?? {}).flatMap(x => x.tokens?.[token] ?? []);
  const inVariant = (/** @type {string} */ c) => {
    const attrs = c.split(' ')[0].split(',');
    return whens.every(([p, v]) => {
      const own = attrs.find(a => a.startsWith(`${p}=`));
      return !own || own === `${p}=${v}`;
    });
  };
  const inside =
    !input.map[target]?.line?.length &&
    (input.map[target]?.inside?.[token] ?? []).length > 0;
  if (inside) return true;
  if (!conds.length) return true;
  return conds.some(inVariant);
}

function partReadsToken(target, token, consumed, baseComponents, when) {
  const part = parts[target];
  return part.tokens.includes(token) || consumed.includes(token) ||
    (containedSpacingReads[target] ?? []).includes(token) ||
    baseComponentTokenReads(baseComponents, target).has(token) ||
    censusReadsToken(editorPropertyChecksInput(), target, token, when);
}

function groupTokenScope(targets, row, position, problem, baseComponents) {
  const consumers = targets.filter(target => {
    const part = parts[target];
    const consumed = safeVisualConsumed(part, row.when, target, position, problem);
    return partReadsToken(target, row.thing, consumed, baseComponents, row.when);
  });
  if (!consumers.length) {
    throw problem(`${position}: ${row.on}${row.when ? ' ' + row.when : ''} has no supported part reading ${row.thing}.`);
  }
  // Acceptance is family-wide once one member reads the token. The fixed
  // editor writes every member and only notes the non-readers in its result.
  return targets;
}

export function applyComponentSetting(options) {
  options = {...options, problem: rowProblem(options.problem, options.row, options)};
  const {row, position, problem} = options;
  const {on, source, thing, only} = row;
  // The fixed editor reads a part's --when before any state; a group's
  // after a state that never applies there (oracleGroupStatePieces).
  if (typeof on === 'string' && !Object.hasOwn(oracleTables().families, on)) {
    refuseUnlessPartWhen(on, row.when, position, problem);
  } else if (typeof on === 'string' && row.state == null) {
    refuseUnlessGroupWhen(on, row.when, position, problem);
  }
  const property = source === 'property' && typeof thing === 'string' ? kebab(thing) : undefined;
  if (on === 'menus') {
    // Explicit menu token rows are validated by member reads, as inputs and
    // containers are; only property spreading is limited to shared paint.
    const token = source === 'token';
    const spreadStatePieces = oracleGroupStatePieces('menus', row.state, position, problem);
    refuseModeOnNonColor(row, position, problem);
    if (only || row.axis != null) {
      throw problem(`${position} menus accepts fill, border and shadow properties or shared surface tokens without only.`);
    }
    const scoped = groupScope(menuFamily, row, position, problem, true);
    const targets = token ? groupTokenScope(scoped, row, position, problem, options.baseComponents) : scoped;
    for (const target of targets) {
      applyDirectComponentSetting({...options, row: {...row, on: target}, groupedVisual: true, spreadStatePieces});
    }
    return;
  }
  if (on === 'checks' || checkFamily.includes(on)) {
    if (on === 'checks' && only) throw problem(`${position} only applies to an individual check indicator.`);
    if (on !== 'checks' && row.state != null) {
      const stateKeys = canonicalOracleStateKeys(on, row.state);
      if (stateKeys?.length === 1 && oracleInteractionStates.has(stateKeys[0])) {
        // The fixed editor validates against the parts the row reaches after
        // only and drawnAlike spreading. Checkbox and radio paint most of
        // these properties alike, but their rest background-color and
        // border-radius differ, so those two rows stay on the named member
        // even without only. Interaction states never reach either indicator itself: the
        // invisible native input inside checkbox-input/item takes them.
        const singular = only || property === 'border-radius' || property === 'background-color';
        const under = singular ? [on] : checkFamily;
        const holders = under.map(target => target === 'checkbox-indicator' ? 'checkbox-input' : 'item');
        const stateName = stateKeys[0];
        throw neverAppliesRefusal(problem, position, `${under.join(', ')} ${under.length > 1 ? 'are' : 'is'} drawn under an invisible input that takes the pointer and the focus, so --state ${stateName} on ${under.length > 1 ? 'them' : 'it'} would never apply; the input is inside ${holders.join(', ')}, where ${stateName} lands.`, on, stateName);
      }
    }
    let spreadStatePieces = on === 'checks'
      ? oracleGroupStatePieces('checks', row.state, position, problem)
      : null;
    const indeterminate = typeof row.state === 'string' && row.state.split('+').includes('indeterminate');
    // A member row spreads to the members that draw the property alike at
    // rest (the fixed AUTO_SPREAD drawnAlike): a checkbox's fill and corners
    // differ from a radio's, so those stay on the member named.
    const spreads = !only && (source === 'token' ? checkTokens.includes(thing) || Object.values(checkFocusTokens).includes(thing) :
      checkFamily.every(member => oracleDrawnAlike(on === 'checks' ? member : on, member, property)));
    if (on !== 'checks' && spreads && row.state != null) {
      // AUTO_SPREAD validates the state once on the member named in the
      // settings row. Revalidating it on each destination would wrongly use
      // checkbox-indicator's axis for a radio-indicator row (and vice versa)
      // before the fixed member-specific stateSlot write happens.
      spreadStatePieces = [...componentInteraction(on, row.state, position, problem).keys];
    }
    let targets = on === 'checks' || spreads ? checkFamily : [on];
    if (on !== 'radio-indicator' && (indeterminate || source === 'token' && thing === '--radius-inner')) {
      targets = targets.filter(target => target === 'checkbox-indicator');
    }
    for (const target of targets) {
      applyDirectComponentSetting({
        ...options,
        // memberOnly keeps the row's own only flag past the write-time
        // stripping: the fixed editor's validation-time family read names
        // checkbox-indicator in the inline-paint refusal for a radio row
        // without only, but the radio indicator itself with it.
        row: {...row, on: target, only: false, memberOnly: only ? true : undefined, namedOn: row.namedOn ?? row.on},
        ...(spreadStatePieces ? {spreadStatePieces} : {}),
      });
    }
    return;
  }
  if (on === 'containers') {
    // A group token setting is valid when any member reads the token in the
    // requested scope. The fixed editor then writes the group row across the
    // family and names non-reading members in its note; the compile-side
    // semantic that matters here is the same member selection, since writes
    // to non-readers have no effect.
    const token = source === 'token';
    const spreadStatePieces = oracleGroupStatePieces('containers', row.state, position, problem);
    refuseModeOnNonColor(row, position, problem);
    if (only || row.axis != null) {
      throw problem(`${position} containers accepts fill, border and shadow properties or shared surface tokens without only.`);
    }
    const scoped = groupScope(containerFamily, row, position, problem, true);
    const targets = token ? groupTokenScope(scoped, row, position, problem, options.baseComponents) : scoped;
    for (const target of targets) {
      applyDirectComponentSetting({
        ...options,
        row: {...row, on: target},
        groupedContainer: true,
        groupedVisual: true,
        spreadStatePieces,
      });
    }
    return;
  }
  const member = inputFamily.includes(on);
  const group = on === 'inputs';
  // The explicit inputs group accepts any token at least one member reads in
  // the requested scope; member-origin auto-spread still uses the shared
  // paint tokens that draw the family alike.
  const sharedToken = source === 'token' && (group || groupedInputTokens.includes(thing));
  const sharedPaint = groupedInputProperties.includes(property);
  if (group) {
    oracleGroupStatePieces('inputs', row.state, position, problem);
    refuseModeOnNonColor(row, position, problem);
  }
  if (group && (only || row.axis != null || source === 'token' && !sharedToken)) {
    throw problem(`${position} inputs accepts shared surface/border properties and tokens with an optional size, status or selector variant condition.`);
  }
  if (only && !member) {
    throw problem(`${position} only is supported on an individual member of inputs.`);
  }
  // The explicit group includes all members. An individual member shares
  // tokens with its family and paint only with members that draw it alike,
  // including scoped/state rows (the fixed AUTO_SPREAD inputs behavior).
  // A member's own property (one the member named takes) spreads to the
  // members drawn alike as well, as the fixed AUTO_SPREAD partsOf does for
  // any property; only the shared paint and tokens did before.
  const memberProperty = source === 'property' && member && !only && !sharedPaint;
  const dateTimeBoxless = on === 'date-time-input' &&
    (/^border(?!.*radius)(-|$)|^background(-color)?$/.test(kebab(String(row.thing ?? ''))));
  if (memberProperty && !dateTimeBoxless) {
    // The member named is checked as itself first; the others it is drawn
    // alike with then take the same row. A date-time row paints no box of
    // its own: its fill and edge are the segments', so the member write
    // itself is the segments' (the spread below).
    applyDirectComponentSetting({...options, row: {...row, only: false, memberOnly: row.only ? true : undefined}});
  }
  const spreads = group || member && !only && (sharedToken || sharedPaint || memberProperty);
  let spreadStatePieces = group
    ? oracleGroupStatePieces('inputs', row.state, position, problem)
    : null;
  if (!group && spreads && row.state != null && !memberProperty) {
    // Validate and canonicalize once against the named member. The same
    // canonical pieces are then written to every input they spread to.
    spreadStatePieces = [...componentInteraction(on, row.state, position, problem).keys];
  } else if (memberProperty && row.state != null) {
    spreadStatePieces = [...componentInteraction(on, row.state, position, problem).keys];
  }
  const targets = spreads
    ? inputFamily.filter(target => group || sharedToken || oracleDrawnAlike(on, target, property))
    : [on];
  const destinations = targets.flatMap(target => {
    // The date-time row does not paint a box. Its children own the fill and edge.
    return spreads && target === 'date-time-input' && (sharedPaint || /^border(?!.*radius)(-|$)|^background(-color)?$/.test(property ?? ''))
      ? dateTimeSegments : [target];
  });
  const scopedDestinations = group ? groupScope(destinations, row, position, problem, true) : destinations;
  const finalDestinations = group && source === 'token'
    ? groupTokenScope(scopedDestinations, row, position, problem, options.baseComponents)
    : scopedDestinations;
  for (const target of finalDestinations) {
    if (memberProperty && target === on) continue;
    applyDirectComponentSetting({
      ...options,
      row: {...row, on: target, only: false, memberOnly: row.only ? true : undefined},
      groupedVisual: group || memberProperty,
      spreadDestination: memberProperty,
      spreadStatePieces,
    });
  }
}

function inputHasOutline({rows = [], inherited, on, key, when, state, interaction, mode, rootMode}) {
  const conditions = new Set(String(when ?? '').split('+').filter(Boolean));
  const states = new Set(String(state ?? '').split('+').filter(Boolean));
  const candidates = [];
  const isOutline = property => /^(?:outline|outline-style)$/.test(kebab(property));
  const matches = (expected, actual) => expected == null ||
    String(expected).split('+').every(condition => actual.has(condition));
  const modes = mode || rootMode ? [mode ?? rootMode] : ['light', 'dark'];
  for (const row of rows) {
    if (row?.on !== on || row.source !== 'property' || typeof row.thing !== 'string' ||
        !isOutline(row.thing) || typeof row.value !== 'string' ||
        !matches(row.when, conditions) || !matches(row.state, states)) continue;
    const specificity = [row.when, row.state].reduce(
      (total, value) => total + (value ? String(value).split('+').length : 0), 0,
    );
    candidates.push({specificity, value: row.value, mode: row.mode});
  }
  function authoredOutline(scopes, colorMode) {
    const selector = interaction?.selector;
    const blocks = [scopes?.[key], scopes?.base].filter(Boolean);
    for (const block of blocks) {
      const half = block[`@${colorMode}`];
      const layers = selector ? [half?.[selector], block[selector], half, block] : [half, block];
      for (const layer of layers) {
        const declaration = Object.entries(layer ?? {}).findLast(([property, css]) =>
          typeof css === 'string' && isOutline(property),
        );
        if (declaration) return declaration[1];
      }
    }
  }
  return modes.some(colorMode => {
    const editor = candidates.filter(candidate => !candidate.mode || candidate.mode === colorMode)
      .sort((a, b) => a.specificity - b.specificity || Number(Boolean(a.mode)) - Number(Boolean(b.mode))).at(-1);
    const outline = editor?.value ?? authoredOutline(inherited, colorMode);
    if (!outline) return false;
    const words = splitTop(outline.trim().toLowerCase(), ' ');
    if (words.some(word => /^(?:none|hidden|[+-]?0(?:\.0+)?[a-z]*|initial|unset|revert(?:-layer)?)$/.test(word))) return false;
    return words.some(word => /^(?:auto|dotted|dashed|solid|double|groove|ridge|inset|outset|inherit)$|^var\(/.test(word));
  });
}

function applyDirectComponentSetting({
  components, row, position, tokenDefaults, rootMode, problem, compileNotes, baseComponents, authoredPadding, rows,
  groupedContainer = false, groupedVisual = false, authoredBackgrounds, spreadStatePieces = null, spreadDestination = false,
  paddingQueue,
}) {
  const {on, when, state, mode, source, thing, value} = row;
  const fixedColor = () => Boolean(readColor(value.trim()));
  const part = typeof on === 'string' && Object.hasOwn(parts, on) ? parts[on] : undefined;
  if (!part || row.only || row.axis || !['token', 'property'].includes(source)) {
    throw problem(`${position} cannot target ${JSON.stringify(on)}. Direct parts without group expansion: ${Object.keys(parts).join(', ')}.`);
  }
  const interaction = spreadStatePieces
    ? oracleSpreadStateInteraction(on, spreadStatePieces)
    : componentInteraction(on, state, position, problem);
  if (source === 'property' && checkFamily.includes(on) && typeof thing === 'string') {
    const property = kebab(thing);
    // The fixed census records the focus ring's outline color, width and
    // style on the check indicators as inline styles reading the focus
    // tokens, which no theme rule can replace (outline-offset is not one:
    // the indicators draw no outline of their own, a separate no-effect
    // surface). State validation comes first in the fixed editor, so this
    // refusal is reached only once the state itself holds there.
    if (['outline-color', 'outline-width', 'outline-style'].includes(property)) {
      // Without only, the fixed editor reads the row across the checks
      // family and names the first member the inline paint is recorded on:
      // checkbox-indicator, even for a radio-indicator row.
      const named = !row.memberOnly && on === 'radio-indicator' ? 'checkbox-indicator' : on;
      throw refusal(problem, `${position}: Core paints ${named}'s ${property} as an inline style from ${checkFocusTokens[property]}, which no theme rule can replace; set ${checkFocusTokens[property]} on ${named} instead.`, {
        code: 'ERR_THEME_NO_EFFECT',
        run: ({inline}) => [inline(checkFocusTokens[property], named)],
      });
    }
    if (property === 'outline-offset') {
      throw problem(`${position}: ${row.namedOn ?? on} draws no outline (Core sets its outline to none), so outline-offset never shows there.`);
    }
  }
  let visual;
  try {
    visual = visualScope(part, when, on, position, problem);
  } catch (error) {
    // A condition the fixed editor reads on this part (refuseUnlessPartWhen
    // passed it) keeps its canonical key where the Vue tables name no token
    // reads for it, as a group row does on a member.
    const partCondition = when != null && unsupportedVisualScope(error) && Object.hasOwn(oracleTables().parts, on);
    if (!(groupedVisual || partCondition) || when == null || !unsupportedVisualScope(error)) throw error;
    // Fixed group rows keep their canonical scope on members that do not
    // implement the prop. The declaration is inert there and the CLI warning
    // surface, not the compiler, carries that information.
    const conditions = new Map();
    for (const condition of String(when).split('+')) {
      const separator = condition.indexOf(':');
      if (separator > 0) conditions.set(condition.slice(0, separator), condition.slice(separator + 1));
    }
    visual = {
      key: [...conditions.keys()].sort().map(prop => `${prop}:${conditions.get(prop)}`).join('+'),
      consumed: [],
      variant: undefined,
    };
  }
  const {key: visualKey, consumed, variant} = visual;
  const key = interaction?.keyed?.length
    ? [...(visualKey === 'base' ? [] : visualKey.split('+')), ...interaction.keyed].join('+')
    : visualKey;
  let property;
  let isColor;
  let isModeBackground;
  let isButtonModeGradient;
  let isButtonFillColor;
  let spreadsVariantModePaint;
  if (source === 'token') {
    if (thing === '--color-text-primary' && (on === 'lightbox' || on === 'toast')) {
      const setting = on === 'lightbox' ? '--color-on-dark' : 'color';
      throw problem(`${position}: ${on}'s media surface supplies its text color. Set ${setting} on ${on} instead.`);
    }
    const focusToken = (on === 'button' || on === 'toast-close') && buttonStateToken(interaction, thing, variant) ||
      on === 'dropdown-menu-item' && interaction?.keys.has('focus-visible') &&
        ['--focus-outline-width', '--focus-outline-style', '--focus-outline-color'].includes(thing);
    const selectedRowToken = on === 'table-row' && interaction?.keys.has('selected') && thing === '--color-accent-muted';
    const toastFillToken = on === 'toast' && when == null &&
      ['--color-background-inverted', '--color-background-error-inverted'].includes(thing);
    if (typeof thing !== 'string' || (!Object.hasOwn(tokenDefaults, thing) && !part.localTokens?.includes(thing) &&
        !(thing === '--button-focus-offset' && focusToken)) || thing.startsWith('--_')) {
      throw problem(`${position} names an unknown public token ${JSON.stringify(thing)}.`);
    }
    if ((!groupedVisual && !partReadsToken(on, thing, consumed, baseComponents, when) && !focusToken && !selectedRowToken && !toastFillToken) ||
        interaction && !(on === 'dropdown-menu-item' && thing === '--color-overlay-hover' && interaction.keys.has('focus')) &&
          !['side-nav-item', 'collapsible-trigger', 'table-row', 'tab-bar-item', 'pagination-item', 'slider-thumb',
          'command-palette-item', 'item', 'selector-option-row', 'multi-selector-option', 'typeahead-option', 'calendar-day', 'switch'].includes(on) &&
          !(interaction.keys.has('selected') && ['tab', 'top-nav-item', 'segmented-control-item'].includes(on)) &&
          !(on === 'toggle-button' && thing === '--color-overlay-pressed' && interaction.keys.has('isPressed')) && (thing === '--color-overlay-hover' && !interaction.keys.has('hover') ||
          thing === '--color-overlay-pressed' && !interaction.keys.has('active'))) {
      throw problem(`${position}: ${on}${when ? ' ' + key : ''} does not read ${thing} in the supported scope.`);
    }
    property = thing;
    isColor = colorToken.test(thing) || thing === '--link-hover-color' || thing === cardRingToken ||
      on === 'spinner' && /^--spinner-(?:track-)?color$/.test(thing);
  } else {
    const name = typeof thing === 'string' ? kebab(thing) : '';
    const inputOutline = outlineRingInputParts.has(on) && inputOutlineProperties.includes(name);
    if (on === 'table-row' && interaction?.keys.size === 1 && interaction.keys.has('selected') && /^background(?:-color)?$/.test(name)) {
      // The fixed census records the selected row wash as an inline style
      // reading --color-accent-muted; compounds never reach here (they are
      // painted-together refusals first), matching the fixed lookup of the
      // one exact state key.
      throw refusal(problem, `${position}: By default Core paints table-row's background-color when selected as an inline style from --color-accent-muted, which no theme rule can replace, so set --color-accent-muted on table-row when selected instead; only where the component is set not to paint it (such as a table with its row highlight off) does a selected background-color apply, and there --color-accent-muted paints nothing.`, {
        code: 'ERR_THEME_NO_EFFECT',
        run: ({inline}) => [inline('--color-accent-muted', 'table-row', 'selected')],
      });
    }
    const isButton = on === 'button';
    const isLayerBackground = layerBackgroundParts.has(on) && layoutPaintProperties.includes(name);
    isModeBackground = (isButton || modeBackgroundParts.includes(on) || isLayerBackground) &&
      layoutPaintProperties.includes(name);
    isButtonFillColor = isButton && name === 'background' && isColorValue(value);
    const isFillColor = isModeBackground && name === 'background' &&
      (isButtonFillColor || fixedColor());
    isColor = colorProperty.test(name) || isFillColor || name === 'stroke' && on.startsWith('circular-progress-');
    isButtonModeGradient = isButton && mode != null && ['background', 'background-image'].includes(name) &&
      backgroundGradient.test(value);
    spreadsVariantModePaint = Object.hasOwn(paintByVariant, on) && when == null &&
      (isFillColor || name === 'background-color' || name === 'color') &&
      (mode != null || rootMode != null && fixedColor());
    const stateProperty = inputOutline || (on === 'button' || on === 'toast-close') && buttonStateProperty(interaction, name) ||
      statefulInputParts.has(on) && name === 'opacity' && interaction?.keys.has('disabled') ||
      interactiveCardParts.includes(on) && ['outline-color', 'outline-width', 'outline-style', 'outline-offset'].includes(name) &&
        interaction?.keys.has('focus-within') ||
      Object.hasOwn(rowPseudoStates, on) &&
        (name === 'opacity' && interaction?.keys.has('disabled') ||
          ['outline-color', 'outline-width', 'outline-style', 'outline-offset'].includes(name) && interaction?.keys.has('focus-visible'));
    const layerBackgroundProperty = isLayerBackground && layerBackgroundProperties.includes(name);
    // The census-driven property checks of the fixed editor (Astryx 0.7.17
    // checkOne's property path), in the fixed order. The curated per-part
    // property list is gone: a property the fixed editor accepts writes here,
    // and each no-effect refusal is worded as the fixed editor words it.
    if (!spreadDestination) {
      // The fixed editor checks a row against the settings already saved,
      // never against itself: the compile's cross-row reads (an edge the
      // theme gives the part, an outline style another row sets) exclude
      // the row being written.
      const self = x => x === row ||
        (x?.source === row.source && x?.on === row.on && x?.thing === row.thing &&
          String(x?.value) === String(row.value) && x?.when === row.when && x?.state === row.state &&
          x?.mode === row.mode && Boolean(x?.only) === Boolean(row.only || row.memberOnly));
      const others = (rows ?? []).filter(x => !self(x));
      const noEffect = editorPropertyNoEffect(editorPropertyChecksInput(), {
        on, thing: name, value, when: row.when, state: row.state,
        only: row.only || row.memberOnly,
      }, {settings: others});
      if (noEffect) {
        throw refusal(problem, `${position}: ${noEffect}`, {code: 'ERR_THEME_NO_EFFECT'});
      }
    }
    void stateProperty;
    void layerBackgroundProperty;
    if (name === 'font') {
      throw problem(`${position}: font --on takes body, heading, or code. For one part's font use font-family, and the other parts of the font shorthand one by one.`);
    }
    property = camel(name);
  }
  if (source === 'property') refuseModeOnNonColor(problem.row ?? row, position, problem);
  if (mode !== undefined && (!validMode(mode) || !isColor && !isModeBackground)) {
    throw problem(`${position} cannot set mode ${JSON.stringify(mode)} for ${property} on ${on}.`);
  }
  const half = mode ?? (rootMode && isColor && fixedColor() ? rootMode : undefined);
  if (half && spreadsVariantModePaint) {
    writeVariantModePaint({
      target: on, components, baseComponents, authoredBackgrounds, compileNotes, rows, interaction, rootMode,
      property: property === 'background' ? 'backgroundColor' : property, mode: half, value,
    });
    return;
  }
  if (half && when == null && source === 'property' && !spreadsVariantModePaint &&
      censusVariantsReading(editorPropertyChecksInput(), on, property, row.state).length) {
    writeVariantModeSplit({
      target: on, components, baseComponents, compileNotes, rows, interaction,
      property: property === 'background' ? 'backgroundColor' : property, mode: half, value,
      state: row.state ?? null, rowOn: row.on, rowThing: row.thing,
    });
    return;
  }
  const isLayerGradient = layerBackgroundParts.has(on) &&
    (property === 'background' || property === 'backgroundImage') && backgroundGradient.test(value);
  if (half && isButtonFillColor) property = 'backgroundColor';
  const target = components[on] ??= {};
  if (on === 'heading' && property === 'color') {
    const role = key.split('+').find(condition => condition.startsWith('color:'));
    if (role !== 'color:inherit') {
      const tokens = role ? textColors[role] : navTextTokens;
      // The pinned named role writes its token on Heading itself. Keep the
      // placeholder selector because Vue reads the shared secondary token.
      const headingKey = role === key && role !== 'color:placeholder' ? 'base' : key;
      const heading = target[headingKey] ??= {};
      const style = half ? heading[`@${half}`] ??= {} : heading;
      writeTextColorTokens(style, tokens, value);
      return;
    }
  }
  const block = target[key] ??= {};
  const styles = half ? block[`@${half}`] ??= {} : block;
  const selector = interaction?.selector;
  const targetStyle = selector ? styles[selector] ??= {} : styles;
  // One radius for a part whose corners Core draws by position (a button
  // squares the joins inside a button group; a button group's outer corners
  // are its end buttons'): its corner token on the part, so every position
  // keeps its own corner. A base rule that writes the part's own radius
  // would win over the token: the radius is written there as before.
  if (source === 'property' && property === 'borderRadius' && row.mode == null &&
      splitTop(String(value).trim(), ' ').length === 1 && !String(value).includes('/')) {
    const baseWrites = [baseComponents?.[on]?.base, when == null ? undefined : baseComponents?.[on]?.[when]]
      .some(rule => rule && typeof rule === 'object' && 'borderRadius' in rule);
    if (!baseWrites) {
      const cornerToken = positionalCornerToken(editorPropertyChecksInput(), on);
      if (cornerToken) property = cornerToken;
    }
  }
  if (derivedContainerPaddingProperties.includes(kebab(property))) {
    const sharedCard = interactiveCardParts.includes(on);
    if (sharedCard || derivedContainerPaddingTargets.has(on)) {
      // A padding on a part whose box reads Core's padding variables is
      // resolved with the rest of that part's padding after every setting
      // (the fixed queuePadding/emitPadding). Without a queue the write is
      // a throwaway probe (vetting), where nothing reads the shape.
      paddingQueue?.push({
        target: on, owner: sharedCard ? 'card' : on, key, selector,
        keyed: interaction?.keyed ? [...interaction.keyed] : [], property, value,
      });
      if (paddingQueue) return;
    } else if (writeOwnBoxPadding({
      styles, targetStyle, authoredPadding, on, key, selector, property, value, compileNotes,
    })) {
      return;
    } else if (wholeBoxPaddingParts.has(on)) {
      if (boxPaddingSides.includes(kebab(property))) {
        writeWholeBoxPaddingSides(styles, targetStyle, key, selector, property, value);
        return;
      }
      if (property === 'padding') {
        delete targetStyle.paddingTop;
        delete targetStyle.paddingBottom;
        for (const direction of ['ltr', 'rtl']) {
          const directionKey = editorPaddingDirection(key, selector, direction);
          const rule = styles[directionKey];
          if (!rule) continue;
          delete rule.paddingLeft;
          delete rule.paddingRight;
          if (!Object.keys(rule).length) delete styles[directionKey];
        }
      }
    }
  }
  if (property === 'color') {
    // The fixed build also writes a part's color into the text tokens its
    // inner elements read (innerTextTokens), after --color-on-dark/light on
    // a part drawn on a media surface with no color of its own.
    const {innerText, mediaText} = oracleTables();
    const tokens = [...(mediaText.includes(on) ? mediaSurfaceTextTokens : []), ...(innerText[on] ?? [])];
    if (tokens.length) writeTextColorTokens(targetStyle, tokens, value);
  }
  if (half && isModeBackground) {
    const previousImage = coveringBackground(backgroundScopes(
      block, baseComponents?.[on]?.[key], half, selector, authoredBackgrounds?.[on]?.[key],
    ));
    if (isColor && !backgroundImageCoversColor({[property]: value}) && previousImage) {
      compileNotes?.add(
        `${on}${when ? ' ' + key : ''} has a background image (a gradient) over its color, so the ${half} color does not show until that background is a color`,
      );
    }
    setModeBackground(targetStyle, property, value);
  } else {
    targetStyle[property] = property === 'boxShadow'
      ? (shadowCardParts.includes(on) ? composeCardShadow(on, value) : withCoreShadowLayers(editorPropertyChecksInput(), on, value))
      : value;
  }
  if (property === 'boxShadow' && row.state == null) {
    writeRingStates({components, rows, target: on, when, value: targetStyle[property]});
  } else if (property === 'boxShadow' && /^(?:hover|active)$/.test(String(row.state ?? '')) &&
      !(rows ?? []).some(y =>
        y?.source === 'property' && kebab(String(y.thing ?? '')) === 'box-shadow' && y.state == null &&
        enginePartsOf(editorPropertyChecksInput(), y).includes(on))) {
    // A hover or press shadow on a ringed part: Core draws its hover ring
    // only while the part is not focused, so a focused part keeps its focus
    // ring under the mouse. The focus look, written after the theme's hover
    // rule, wins while both hold.
    writeRingStates({components, rows, target: on, when, value: null});
  }
  if (property === 'boxShadow' && row.state != null && when == null && typeof value === 'string') {
    // A state shadow for the whole part that keeps Core's ring in it: each
    // status that rings itself its own way in that state keeps its own ring
    // there, in place of the plain one.
    const input = editorPropertyChecksInput();
    const at = input.map[on]?.at?.['box-shadow'] ?? {};
    const inState = key => new RegExp(`\\s:${row.state}(?![\\w-])`).test(key);
    const plain = Object.entries(at).find(([key, x]) =>
      inState(key) && !/\bstatus=/.test(key) && !/^\s*none\s*$/.test(String(x)))?.[1];
    if (plain && String(value).includes(String(plain))) {
      for (const [key2, ring] of Object.entries(at)) {
        const status = /\bstatus=([\w-]+)/.exec(key2)?.[1];
        if (!status || !inState(key2) || String(ring) === String(plain)) continue;
        if ((rows ?? []).some(y =>
          y?.source === 'property' && kebab(String(y.thing ?? '')) === 'box-shadow' &&
          y.state === row.state && y.when === `status:${status}` &&
          enginePartsOf(input, y).includes(on))) continue;
        const scopes = components[on] ??= {};
        const scopeKey = [`status:${status}`, ...(interaction?.keyed ? [...interaction.keyed] : [])].join('+');
        const block2 = scopes[scopeKey] ??= {};
        const pseudo2 = interaction?.selector;
        (pseudo2 ? (block2[pseudo2] ??= {}) : block2).boxShadow = String(value).replace(String(plain), String(ring));
      }
    }
  }
}

/** Mirror an AppShell page background on its navigation and reveal it through main. */
/**
 * A saved entry's state on a part read as the part's own spelling, as the
 * fixed editor's savedStateRead (the census half of its state reader) reads
 * it: each `+` piece in the part's own name for it (toggle-button's
 * `is-pressed` is its isPressed), deduplicated and in the part's state
 * order, or null when the part is unknown or a piece names no state of it.
 * The settings loader uses it to persist the spelling a change saves.
 */
export function editorSavedStateRead(on, state) {
  const axis = oraclePaintedTogetherAxes[on];
  if (!axis || typeof state !== 'string') return null;
  const keys = canonicalOracleStateKeys(on, state);
  return keys.length && keys.every(key => axis.states.includes(key)) ? keys.join('+') : null;
}

/**
 * The states a part reflects, as the editor's tables know them: the pinned
 * core doc states plus the interaction states the editor compiles selectors
 * for. Used by the source diagnostics to read bare state keys and to
 * suggest a state a pseudo-class typo is near.
 */
export function editorPartStates(on) {
  return oraclePaintedTogetherAxes[on] ? [...oraclePaintedTogetherAxes[on].states] : [
    ...(reflectedPartStates[on] ?? []),
    ...Object.keys(rowPseudoStates[on] ?? {}),
  ];
}

/** The variable names a part reads (its public tokens and its own local variables). */
export function editorPartVariableNames(on) {
  const part = parts[on];
  return [...(part?.tokens ?? []), ...(part?.localTokens ?? [])];
}

export function linkPageBackground(components, compileNotes) {
  const page = components['app-shell']?.base;
  if (!page) return;
  const related = pagePaintParts.slice(1);
  const shellPaint = new Map([undefined, '@light', '@dark'].map(mode =>
    [mode, pageBackgroundEntries(mode ? page[mode] : page)],
  ));
  if (![...shellPaint.values()].some(entries => entries.length)) return;
  compileNotes.add(
    "the page background on app-shell also paints the shell's header and side nav (they stay opaque when content scrolls under them) and makes the main content area see-through; what is drawn inside keeps its colors, and in the default elevated layout the content panel keeps its own surface",
  );

  // A background of its own wins even when it appears before the page row.
  const overrides = new Map(related.map(part => {
    const scopes = components[part] ?? {};
    const blocks = part === 'layout-content' ? [scopes.base ?? {}] : Object.values(scopes);
    return [part, new Set([undefined, '@light', '@dark'].filter(mode =>
      blocks.some(block => pageBackgroundEntries(mode ? block[mode] : block).length),
    ))];
  }));
  for (const [mode, entries] of shellPaint) {
    if (!entries.length) continue;
    const fixed = entries.some(([, value]) => backgroundGradient.test(value));
    const shellStyle = mode ? page[mode] : page;
    if (fixed) shellStyle.backgroundAttachment = 'fixed';
    for (const part of related) {
      // A mode-specific override stays above the shared rule in its own mode.
      const own = overrides.get(part);
      if (own.has(undefined) || mode && own.has(mode)) continue;
      const scopes = components[part] ??= {};
      const base = scopes.base ??= {};
      const style = mode ? (base[mode] ??= {}) : base;
      if (part === 'layout-content') {
        // Elevated AppShell paints its raised panel on a separate backdrop.
        style[':where(.astryx-app-shell [role="main"])'] = {backgroundColor: 'transparent'};
      } else {
        Object.assign(style, Object.fromEntries(entries));
        if (fixed) style.backgroundAttachment = 'fixed';
      }
    }
  }
}
