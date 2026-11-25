// Copyright (c) Meta Platforms, Inc. and affiliates.
// Parts whose public token reads and variant attributes are shared by Astryx
// 0.7.17 and the Vue controls. Keep special editor rewrites outside this subset.
import {isColorValue, readColor, splitEditorColorModes, splitTop} from './theme-editor-css-color.mjs';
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
  'calendar-day': ['selected', 'today', 'disabled', 'in-range'],
  collapsible: ['divided'],
  'collapsible-trigger': ['open', 'disabled'],
  'collapsible-content': ['open'],
  'side-nav-item': ['disabled', 'selected'],
  'table-row': ['striped', 'selected'],
  step: ['selected'],
  'step-label': ['disabled', 'selected'],
  'step-indicator': ['disabled', 'selected'],
  item: ['disabled', 'highlighted', 'selected'],
  'tree-list-item': ['disabled', 'selected'],
  'tree-list-item-label': ['selected'],
  'selector-option-row': ['disabled', 'highlighted', 'selected'],
  'multi-selector-option': ['disabled', 'highlighted', 'selected', 'select-all'],
  'typeahead-option': ['highlighted', 'selected'],
  switch: ['checked', 'disabled'],
  'switch-thumb': ['checked'],
  'command-palette-item': ['disabled', 'highlighted', 'selected'],
  'clickable-card': [],
  'selectable-card': ['selected'],
  'date-time-input': ['disabled'],
  'dropdown-menu-item': ['disabled'],
  'top-nav-item': ['selected'],
  'dropdown-menu-radio': ['checked', 'disabled'],
  'radio-list-item': ['disabled', 'selected'],
  'toggle-button': [],
  'segmented-control-item': ['disabled', 'selected'],
  'pagination-item': ['selected', 'first', 'last'],
  'pagination-dot': ['active'],
  slider: ['disabled'],
  'slider-control': ['disabled'],
  'slider-thumb': ['disabled'],
  'tab-bar-item': ['selected'],
  'chat-composer-drawer': ['collapsed'],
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

// These parts draw their own heading and supporting text on inner elements.
const innerNavTextTokens = {
  'top-nav-heading': navTextTokens,
  'top-nav-menu': navTextTokens,
  'top-nav-mega-menu': navTextTokens,
  'top-nav-mega-menu-item': navTextTokens,
  'top-nav-mega-menu-featured-card': navTextTokens,
  'side-nav-heading': navTextTokens,
  'side-nav-section': ['--color-text-secondary'],
};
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

export function reconnectEditorColorRoles(components, base, roles, modes, rows, tokens) {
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

const shadowCardParts = ['card', ...interactiveCardParts];
const cardFocusTokens = ['--focus-outline-width', '--focus-outline-style', '--focus-outline-color', '--focus-outline-offset'];
const cardRingToken = '--selectable-card-ring-color';

function composeCardShadow(value) {
  const shadow = value.trim();
  if (/^(?:inherit|initial|unset|revert(?:-layer)?)$/i.test(shadow)) return value;
  const ring = 'var(--_card-ring, 0 0 transparent)';
  const elevation = 'var(--_card-elevation, 0 0 transparent)';
  if (/^none$/i.test(shadow)) return ring;
  const layers = [ring, elevation].filter(layer => !shadow.includes(layer));
  return layers.length ? [...layers, shadow].join(', ') : value;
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
const menuGroupTokens = [...menuPaintTokens, '--spacing-0-5', '--spacing-1', '--spacing-4'];
const groupedInputProperties = ['background-color', 'border-color', 'border-style', 'border-width'];
const groupedInputTokens = ['--border-width', '--color-border-emphasized', '--color-background-surface', '--radius-element'];
const inputPaintOnly = {
  tokens: groupedInputTokens,
  scopes: Object.fromEntries(Object.keys(inputScopes).map(key => [key, []])),
  properties: groupedInputProperties,
};
const dateTimeSegments = ['date-time-input-date-segment', 'date-time-input-time-segment'];
const selectorsWithAlternatePaint = new Set(['selector', 'multi-selector', 'complex-selector']);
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

function inputPaintMatches(origin, member, property) {
  // The DateTimeInput row has no own reference paint. Astryx treats an
  // unknown rest value as alike and routes its group paint to the segments.
  if (origin === 'date-time-input' || member === 'date-time-input') return true;
  // The three selector controls keep the same color/style border defaults,
  // but ghost and secondary change the fill and set the border width to zero.
  if (property === 'background-color' || property === 'border-width') {
    return selectorsWithAlternatePaint.has(origin) === selectorsWithAlternatePaint.has(member);
  }
  return true;
}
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
    scopes: Object.fromEntries(Object.entries(cardVariantTokens).map(([variant, tokens]) => [`variant:${variant}`, tokens])),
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
    scopes: {'marker:today-only': [], 'marker:today-in-range': []},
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
    scopes: {...layoutGapScopes, ...gridAlignmentScopes},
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
    scopes: Object.fromEntries(['sm', 'md', 'lg'].map(size =>
      [`size:${size}`, [`--size-element-${size}`]],
    )),
    properties: ['color', ...layoutPaintProperties],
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
    scopes: {'labelPosition:start': [], 'labelSpacing:spread': []},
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
    properties: ['gap', 'background-color'],
  },
  'step-label': {
    tokens: [
      '--color-text-disabled', '--color-text-primary', '--color-text-secondary',
      '--font-weight-normal', '--font-weight-semibold', '--text-body-size', '--text-body-leading',
    ],
    scopes: stepPaintScopes,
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
    properties: ['width', 'height', 'border-radius', 'background-color', ...typeProperties],
  },
  'step-description': {
    tokens: ['--text-supporting-size', '--spacing-4', '--color-text-secondary'],
    scopes: stepPaintScopes,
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
    tokens: ['--font-family-body', ...textScaleTokens('body'), ...navLabelTokens, ...navSupportingTokens, ...navTextTokens],
    scopes: Object.fromEntries([
      'relative', 'relative_short', 'date', 'date_long', 'date_weekday', 'date_time', 'time',
      'system_date', 'system_date_time', 'system_time', 'unix_seconds',
    ].map(format => [`format:${format}`, []])),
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
const buttonStates = {
  hover: ':hover',
  active: ':active',
  'focus-visible': ':focus-visible',
  disabled: ':is(:disabled,[aria-disabled="true"])',
  pressed: ':is([aria-pressed="true"])',
  expanded: ':is([aria-expanded="true"])',
};
const rowPseudoStates = {
  ...Object.fromEntries(interactiveCardParts.map(part => [part, {
    hover: ':hover', active: ':active', 'focus-within': ':focus-within',
    disabled: `:is(.astryx-${part}--disabled)`,
  }])),
  item: {hover: ':hover', active: ':active', 'focus-within': ':focus-within'},
  'dropdown-menu-item': {
    focus: ':focus', 'focus-visible': ':focus-visible', active: ':active', expanded: buttonStates.expanded,
  },
  'toggle-button': {
    hover: ':hover', active: ':active', 'focus-visible': ':focus-visible',
    disabled: buttonStates.disabled, pressed: buttonStates.pressed,
  },
  'segmented-control-item': {hover: ':hover', active: ':active', 'focus-visible': ':focus-visible'},
  switch: {
    hover: ':is(.astryx-switch-field__row--scope:hover *)',
    active: ':is(.astryx-switch-field__row--scope:active *)',
    'focus-visible': ':is(.astryx-switch-field__input:focus-visible ~ *)',
  },
  'switch-thumb': {active: ':is(.astryx-switch-field__row--scope:active *)'},
  'top-nav-item': {
    hover: ':hover', active: ':active', 'focus-visible': ':focus-visible', disabled: buttonStates.disabled,
    current: ':is([aria-current]:not([aria-current="false"]))',
  },
  'side-nav-item': {
    hover: ':hover', active: ':active', 'focus-visible': ':focus-visible', 'focus-within': ':focus-within',
    expanded: buttonStates.expanded, current: ':is([aria-current]:not([aria-current="false"]))',
  },
};
const rowMomentStates = new Set(['hover', 'focus', 'focus-visible', 'focus-within', 'active']);
const momentStates = new Set(['hover', 'active', 'focus-visible']);

function buttonPseudo(target, state, position, problem) {
  if (state == null) return undefined;
  const keys = typeof state === 'string' ? state.split('+') : [];
  if (target !== 'button' || !keys.length || new Set(keys).size !== keys.length ||
      keys.some(key => !Object.hasOwn(buttonStates, key)) ||
      keys.filter(key => momentStates.has(key)).length > 1) {
    throw problem(`${position}: unsupported state ${JSON.stringify(state)} for ${target}. Use a Button interaction state (hover, active, focus-visible, disabled, pressed or expanded).`);
  }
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
      keyed: reflected.filter(key => keys.includes(key)).map(key =>
        target === 'selectable-card' && key === 'selected' ? 'selected:true' : key,
      ),
      selector: Object.keys(pseudos).filter(key => keys.includes(key)).map(key => pseudos[key]).join('') || undefined,
    };
  }
  if (['tab', 'tab-indicator'].includes(target) && state === 'selected') {
    return {keys: new Set([state]), keyed: [state]};
  }
  if (target === 'toast-close' && momentStates.has(state)) {
    return {keys: new Set([state]), selector: buttonStates[state]};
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
    const numericColumns = (on === 'metadata-list' || on === 'grid') && /^columns:[1-9][0-9]*$/.test(condition);
    const openScope = part.scopeValues && Object.hasOwn(part.scopeValues, prop) && part.scopeValues[prop].test(value);
    const tokens = numericColumns || openScope ? [] : available.get(condition);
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
  if (!family && !input && !spacingParts.has(on)) {
    throw problem(`${position} cannot target ${JSON.stringify(on)} with spacing. Use inputs, containers, menus, checks or a supported direct part: ${[...spacingParts].join(', ')}.`);
  }
  // Spacing has no own CSS property for drawnAlike to distinguish. For
  // auto-spreading inputs and checks, one part expands like the group.
  if ((input || check) && when != null) visualScope(parts[on], when, on, position, problem);
  const targets = family ? groupScope(family, row, position, problem) : [on];
  return targets.map(target => [target, visualScope(parts[target], when, target, position, problem).key]);
}

export function applyComponentCorners({components, row, position, base, problem}) {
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
      // The pinned radio mark stays circular independently of the dial.
      if (on === target) componentInteraction(target, state, position, problem);
      continue;
    }
    const blocks = components[target] ??= {};
    const interaction = check ? componentInteraction(target, state, position, problem) : undefined;
    const scoped = interaction?.keyed?.length
      ? [...(key === 'base' ? [] : key.split('+')), ...interaction.keyed].join('+')
      : key;
    // InputGroup and ButtonGroup round their exposed edges from a token
    // while keeping the adjacent (internal) corners square.
    const positional = ['button', 'button-group', 'toggle-button'].includes(target) || inputFamily.includes(target);
    blocks[scoped] = {[positional ? token : 'borderRadius']: radius};
  }
}

function groupScope(targets, row, position, problem) {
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
  return destinations;
}

function groupTokenScope(targets, row, position, problem) {
  const consumers = targets.filter(target => {
    const part = parts[target];
    const {consumed} = visualScope(part, row.when, target, position, problem);
    return part.tokens.includes(row.thing) || consumed.includes(row.thing);
  });
  if (!consumers.length) {
    throw problem(`${position}: ${row.on}${row.when ? ' ' + row.when : ''} has no supported part reading ${row.thing}.`);
  }
  return consumers;
}

export function applyComponentSetting(options) {
  const {row, position, problem} = options;
  const {on, source, thing, only} = row;
  const property = source === 'property' && typeof thing === 'string' ? kebab(thing) : undefined;
  if (on === 'menus') {
    const token = source === 'token' && menuGroupTokens.includes(thing);
    if (only || row.state != null || row.axis != null || !token && !groupedPanelProperties.includes(property)) {
      throw problem(`${position} menus accepts fill, border and shadow properties or shared surface tokens without only.`);
    }
    const scoped = groupScope(menuFamily, row, position, problem);
    const targets = token ? groupTokenScope(scoped, row, position, problem) : scoped;
    for (const target of targets) applyDirectComponentSetting({...options, row: {...row, on: target}});
    return;
  }
  if (on === 'checks' || checkFamily.includes(on)) {
    if (on === 'checks' && only) throw problem(`${position} only applies to an individual check indicator.`);
    const indeterminate = typeof row.state === 'string' && row.state.split('+').includes('indeterminate');
    const spreads = !only && (source === 'token' ? checkTokens.includes(thing) || Object.values(checkFocusTokens).includes(thing) :
      checkPaintProperties.includes(property) && property !== 'border-radius' && property !== 'color');
    let targets = on === 'checks' || spreads ? checkFamily : [on];
    if (on !== 'radio-indicator' && (indeterminate || source === 'token' && thing === '--radius-inner')) {
      targets = targets.filter(target => target === 'checkbox-indicator');
    }
    for (const target of targets) {
      applyDirectComponentSetting({...options, row: {...row, on: target, only: false}});
    }
    return;
  }
  if (on === 'containers') {
    const token = source === 'token' && containerGroupTokens.includes(thing);
    if (only || row.state != null || row.axis != null || !token && !groupedPanelProperties.includes(property)) {
      throw problem(`${position} containers accepts fill, border and shadow properties or shared surface tokens without only.`);
    }
    const scoped = groupScope(containerFamily, row, position, problem);
    const targets = token ? groupTokenScope(scoped, row, position, problem) : scoped;
    for (const target of targets) {
      applyDirectComponentSetting({...options, row: {...row, on: target}, groupedContainer: true});
    }
    return;
  }
  const member = inputFamily.includes(on);
  const group = on === 'inputs';
  const hasScope = row.when != null || row.state != null || row.axis != null;
  const sharedToken = source === 'token' && groupedInputTokens.includes(thing);
  const sharedPaint = groupedInputProperties.includes(property);
  if (group && (only || row.state != null || row.axis != null || !sharedToken && !sharedPaint)) {
    throw problem(`${position} inputs accepts shared surface/border properties and tokens with an optional size, status or selector variant condition.`);
  }
  if (only && !member) {
    throw problem(`${position} only is supported on an individual member of inputs.`);
  }
  // The explicit group includes all members. An individual member shares
  // tokens with its family and paint only with members that draw it alike.
  const spreads = group || member && !only && !hasScope && (sharedToken || sharedPaint);
  const targets = spreads
    ? inputFamily.filter(target => group || sharedToken || inputPaintMatches(on, target, property))
    : [on];
  const destinations = targets.flatMap(target => {
    // The date-time row does not paint a box. Its children own the fill and edge.
    return spreads && target === 'date-time-input' && sharedPaint ? dateTimeSegments : [target];
  });
  for (const target of group ? groupScope(destinations, row, position, problem) : destinations) {
    applyDirectComponentSetting({...options, row: {...row, on: target, only: false}});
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
  groupedContainer = false, authoredBackgrounds,
}) {
  const {on, when, state, mode, source, thing, value} = row;
  const fixedColor = () => Boolean(readColor(value.trim()));
  const part = typeof on === 'string' && Object.hasOwn(parts, on) ? parts[on] : undefined;
  if (!part || row.only || row.axis || !['token', 'property'].includes(source)) {
    throw problem(`${position} cannot target ${JSON.stringify(on)}. Direct parts without group expansion: ${Object.keys(parts).join(', ')}.`);
  }
  if (source === 'property' && checkFamily.includes(on) && typeof thing === 'string') {
    const property = kebab(thing);
    if (Object.hasOwn(checkFocusTokens, property)) {
      throw problem(`${position}: The control paints ${on}'s ${property} inline on keyboard focus. Set ${checkFocusTokens[property]} on ${on} without a focus state.`);
    }
  }
  const interaction = componentInteraction(on, state, position, problem);
  const {key: visualKey, consumed, variant} = visualScope(part, when, on, position, problem);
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
    if ((!part.tokens.includes(thing) && !consumed.includes(thing) && !focusToken && !selectedRowToken && !toastFillToken) ||
        interaction && !(on === 'dropdown-menu-item' && thing === '--color-overlay-hover' && interaction.keys.has('focus')) &&
          !['side-nav-item', 'collapsible-trigger', 'table-row', 'tab-bar-item', 'pagination-item', 'slider-thumb',
          'command-palette-item', 'item', 'selector-option-row', 'multi-selector-option', 'typeahead-option', 'calendar-day', 'switch'].includes(on) &&
          !(interaction.keys.has('selected') && ['tab', 'top-nav-item', 'segmented-control-item'].includes(on)) &&
          !(on === 'toggle-button' && thing === '--color-overlay-pressed' && interaction.keys.has('pressed')) && (thing === '--color-overlay-hover' && !interaction.keys.has('hover') ||
          thing === '--color-overlay-pressed' && !interaction.keys.has('active'))) {
      throw problem(`${position}: ${on}${when ? ' ' + key : ''} does not read ${thing} in the supported scope.`);
    }
    property = thing;
    isColor = colorToken.test(thing) || thing === '--link-hover-color' || thing === cardRingToken ||
      on === 'spinner' && /^--spinner-(?:track-)?color$/.test(thing);
  } else {
    const name = typeof thing === 'string' ? kebab(thing) : '';
    if (on === 'tooltip' && derivedContainerPaddingProperties.includes(name)) {
      const spacing = /^padding-(?:inline|left|right)/.test(name) ? '--spacing-2'
        : /^padding-(?:block|top|bottom)/.test(name) ? '--spacing-1' : '--spacing-1 and --spacing-2';
      throw problem(`${position}: Tooltip pads its inner content. Set ${spacing} on tooltip to change that spacing.`);
    }
    const inputOutline = outlineRingInputParts.has(on) && inputOutlineProperties.includes(name);
    if (inputOutline && /^outline-(?:color|width|offset)$/.test(name)) {
      const drawsOutline = inputHasOutline({rows, inherited: baseComponents?.[on], on, key, when, state, interaction, mode, rootMode});
      if (!drawsOutline) {
        const ringState = state === 'hover' ? 'hover' : 'focus-within';
        throw problem(`${position}: ${on} draws its ${ringState} ring with box-shadow and has no outline to style. Set box-shadow in that state, or add an outline-style setting.`);
      }
    }
    if (on === 'divider') {
      const border = /^border(?:-(?:top|right|bottom|left|block|inline)(?:-(?:start|end))?)?-(color|width)$/.exec(name);
      if (border || name === 'background' || name === 'background-color') {
        const tokens = border?.[1] === 'width' ? '--border-width'
          : variant === 'subtle' ? '--color-border'
          : variant === 'strong' ? '--color-border-emphasized' : '--color-border or --color-border-emphasized';
        throw problem(`${position}: Divider draws its line inside the themed wrapper. Set ${tokens} on divider to change the line.`);
      }
    }
    if (on === 'date-time-input' && /^border(?:-|$)/.test(name) && !name.includes('radius')) {
      throw problem(`${position}: DateTimeInput draws its borders on date-time-input-date-segment and date-time-input-time-segment. Set ${name} on those targets instead.`);
    }
    if (on === 'table-row' && interaction?.keys.has('selected') && /^background(?:-color)?$/.test(name)) {
      throw problem(`${position}: Table paints the selected row background from --color-accent-muted in its inline style. Set that token on table-row with state selected. If row highlight is disabled, that token has no effect.`);
    }
    if (derivedContainerPaddingProperties.includes(name) && !state &&
        ['table-row', 'table-body', 'table-header', 'table-footer'].includes(on)) {
      const cells = on === 'table-header' ? 'table-header-cell'
        : on === 'table-row' ? 'table-cell or table-header-cell' : 'table-cell';
      throw problem(`${position}: ${on} cannot draw padding. Set ${name} on ${cells} instead.`);
    }
    if (on === 'chat-composer') {
      const wrapped = 'ChatComposer draws its rounded body inside the themed wrapper.';
      if (/^padding(?:-|$)/.test(name)) {
        throw problem(`${position}: ${wrapped} Set a spacing token used by the composer body, such as --spacing-2 or --spacing-3.`);
      }
      if (/^(?:background|border|box-shadow|outline)(?:-|$)/.test(name) && !name.includes('radius')) {
        throw problem(`${position}: ${wrapped} Set the surface’s color, border, or shadow token to affect the body.`);
      }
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
    if ((!part.properties.includes(name) && !stateProperty && !layerBackgroundProperty) ||
        !groupedContainer && !spreadsVariantModePaint && isColor && part.variants && !variant && name !== 'outline-color' ||
        !groupedContainer && on === 'card' &&
          (variant === 'transparent' && containerPaintProperties.includes(name) || name === 'border-color' && variant !== 'default')) {
      throw problem(`${position}: ${JSON.stringify(thing)} is not a supported direct property for ${on}${variant ? ' ' + key : ''}. Color properties on variant-based parts require an explicit variant.`);
    }
    property = camel(name);
  }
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
  const isLayerGradient = layerBackgroundParts.has(on) &&
    (property === 'background' || property === 'backgroundImage') && backgroundGradient.test(value);
  if (half && part.variants && !variant && !groupedContainer && !isButtonModeGradient && !isLayerGradient) {
    throw problem(`${position}: set an explicit variant for a mode-specific ${on} color.`);
  }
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
  if (derivedContainerPaddingProperties.includes(kebab(property))) {
    const sharedCard = interactiveCardParts.includes(on);
    if (sharedCard || derivedContainerPaddingTargets.has(on)) {
      const words = property === 'padding' ? splitTop(value.trim(), ' ') : [];
      const physical = property === 'paddingLeft' || property === 'paddingRight' ||
        (words.length === 4 && words[1] !== words[3]);
      const authoredSide = ['ltr', 'rtl'].some(direction =>
        authorPaddingAt(authoredPadding, on, key, selector, direction).size > 0,
      );
      if (sharedCard || physical || authoredSide || ['ltr', 'rtl'].some(direction =>
        Object.hasOwn(styles, editorPaddingDirection(key, selector, direction)),
      )) {
        // Keep earlier shorthands in order when a physical setting first
        // splits this scope into its LTR and RTL declarations.
        const declarations = Object.entries(targetStyle).filter(([name]) =>
          derivedContainerPaddingProperties.includes(kebab(name)),
        );
        for (const [name] of declarations) delete targetStyle[name];
        declarations.push([property, value]);
        writeDirectionalPadding({
          components, baseComponents, authoredPadding, compileNotes, on, owner: sharedCard ? 'card' : on, key, styles, selector, declarations,
        });
        return;
      }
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
    const tokens = on === 'toast' || on === 'lightbox' ? mediaSurfaceTextTokens : innerNavTextTokens[on];
    if (tokens) writeTextColorTokens(targetStyle, tokens, value);
  }
  if (derivedContainerPaddingTargets.has(on) && property.startsWith('padding')) {
    if (key === 'base' && !selector) {
      const sides = Object.keys(paddingSides(property, value, 'ltr'));
      for (const [pseudo, reset] of Object.entries(targetStyle)) {
        if (!pseudo.startsWith(':where(.astryx-') || typeof reset !== 'object' || reset == null) continue;
        for (const side of sides) delete reset[`--astryx-${on}-padding-${side}`];
      }
    }
    const superseded = property === 'padding'
      ? derivedContainerPaddingProperties.map(camel)
      : property === 'paddingInline'
        ? ['paddingInlineStart', 'paddingInlineEnd']
        : [];
    for (const name of [...superseded, property]) delete targetStyle[name];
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
    targetStyle[property] = property === 'boxShadow' && shadowCardParts.includes(on)
      ? composeCardShadow(value)
      : value;
  }
}

/** Mirror an AppShell page background on its navigation and reveal it through main. */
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
