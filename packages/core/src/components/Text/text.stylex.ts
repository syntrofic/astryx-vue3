// Copyright (c) Meta Platforms, Inc. and affiliates.

/** Token-backed inline style maps for Vue text and heading consumers. */

import {
  colorVars,
  fontWeightVars,
  textSizeVars,
  typeScaleVars,
  typographyVars,
} from '../../theme/tokens.stylex';

// =============================================================================
// Color Styles
// =============================================================================

export const colorStyles = {
  primary: {
    color: colorVars['--color-text-primary'],
  },
  secondary: {
    color: colorVars['--color-text-secondary'],
  },
  disabled: {
    color: colorVars['--color-text-disabled'],
  },
  placeholder: {
    color: colorVars['--color-text-secondary'],
  },
  accent: {
    color: colorVars['--color-text-accent'],
  },
  inherit: {
    color: 'inherit',
  },
} as const;

// =============================================================================
// Weight Styles
// =============================================================================

export const weightStyles = {
  normal: {
    fontWeight: fontWeightVars['--font-weight-normal'],
  },
  medium: {
    fontWeight: fontWeightVars['--font-weight-medium'],
  },
  semibold: {
    fontWeight: fontWeightVars['--font-weight-semibold'],
  },
  bold: {
    fontWeight: fontWeightVars['--font-weight-bold'],
  },
} as const;

// =============================================================================
// Default Weight by Type (matches theme type-scale tokens)
// =============================================================================

export const defaultWeightByTypeStyles = {
  body: {
    fontWeight: typeScaleVars['--text-body-weight'],
  },
  large: {
    fontWeight: typeScaleVars['--text-large-weight'],
  },
  label: {
    fontWeight: typeScaleVars['--text-label-weight'],
  },
  code: {
    fontWeight: typeScaleVars['--text-code-weight'],
  },
  supporting: {
    fontWeight: typeScaleVars['--text-supporting-weight'],
  },
  'display-1': {
    fontWeight: typeScaleVars['--text-display-1-weight'],
  },
  'display-2': {
    fontWeight: typeScaleVars['--text-display-2-weight'],
  },
  'display-3': {
    fontWeight: typeScaleVars['--text-display-3-weight'],
  },
  inherit: {
    fontWeight: 'inherit',
  },
} as const;

// =============================================================================
// Baseline Size/Leading by Type (from type-scale tokens)
//
// These ensure Text renders with correct sizing even without a theme.
// Theme component overrides (`.astryx-text[data-type="body"]`, etc.) win when
// because they have higher specificity via @scope.
// =============================================================================

export const sizeByTypeStyles = {
  body: {
    fontSize: typeScaleVars['--text-body-size'],
    lineHeight: typeScaleVars['--text-body-leading'],
  },
  large: {
    fontSize: typeScaleVars['--text-large-size'],
    lineHeight: typeScaleVars['--text-large-leading'],
  },
  label: {
    fontSize: typeScaleVars['--text-label-size'],
    lineHeight: typeScaleVars['--text-label-leading'],
  },
  code: {
    fontSize: typeScaleVars['--text-code-size'],
    lineHeight: typeScaleVars['--text-code-leading'],
    fontFamily: typographyVars['--font-family-code'],
  },
  supporting: {
    fontSize: typeScaleVars['--text-supporting-size'],
    lineHeight: typeScaleVars['--text-supporting-leading'],
  },
  'display-1': {
    fontSize: typeScaleVars['--text-display-1-size'],
    lineHeight: typeScaleVars['--text-display-1-leading'],
  },
  'display-2': {
    fontSize: typeScaleVars['--text-display-2-size'],
    lineHeight: typeScaleVars['--text-display-2-leading'],
  },
  'display-3': {
    fontSize: typeScaleVars['--text-display-3-size'],
    lineHeight: typeScaleVars['--text-display-3-leading'],
  },
  inherit: {
    fontSize: 'inherit',
    lineHeight: 'inherit',
  },
} as const;

// =============================================================================
// Explicit Size Override
// =============================================================================

export const sizeStyles = {
  '4xs': {
    fontSize: textSizeVars['--font-size-4xs'],
  },
  '3xs': {
    fontSize: textSizeVars['--font-size-3xs'],
  },
  '2xs': {
    fontSize: textSizeVars['--font-size-2xs'],
  },
  xsm: {
    fontSize: textSizeVars['--font-size-xs'],
  },
  sm: {
    fontSize: textSizeVars['--font-size-sm'],
  },
  base: {
    fontSize: textSizeVars['--font-size-base'],
  },
  lg: {
    fontSize: textSizeVars['--font-size-lg'],
  },
  xl: {
    fontSize: textSizeVars['--font-size-xl'],
  },
  '2xl': {
    fontSize: textSizeVars['--font-size-2xl'],
  },
  '3xl': {
    fontSize: textSizeVars['--font-size-3xl'],
  },
  '4xl': {
    fontSize: textSizeVars['--font-size-4xl'],
  },
} as const;

// =============================================================================
// Baseline Size/Leading by Heading Level (from type-scale tokens)
//
// Same rationale as sizeByTypeStyles — ensures Heading renders
// with correct sizing even without a theme.
// =============================================================================

export const sizeByLevelStyles = {
  1: {
    fontSize: typeScaleVars['--text-heading-1-size'],
    lineHeight: typeScaleVars['--text-heading-1-leading'],
    fontWeight: typeScaleVars['--text-heading-1-weight'],
  },
  2: {
    fontSize: typeScaleVars['--text-heading-2-size'],
    lineHeight: typeScaleVars['--text-heading-2-leading'],
    fontWeight: typeScaleVars['--text-heading-2-weight'],
  },
  3: {
    fontSize: typeScaleVars['--text-heading-3-size'],
    lineHeight: typeScaleVars['--text-heading-3-leading'],
    fontWeight: typeScaleVars['--text-heading-3-weight'],
  },
  4: {
    fontSize: typeScaleVars['--text-heading-4-size'],
    lineHeight: typeScaleVars['--text-heading-4-leading'],
    fontWeight: typeScaleVars['--text-heading-4-weight'],
  },
  5: {
    fontSize: typeScaleVars['--text-heading-5-size'],
    lineHeight: typeScaleVars['--text-heading-5-leading'],
    fontWeight: typeScaleVars['--text-heading-5-weight'],
  },
  6: {
    fontSize: typeScaleVars['--text-heading-6-size'],
    lineHeight: typeScaleVars['--text-heading-6-leading'],
    fontWeight: typeScaleVars['--text-heading-6-weight'],
  },
} as const;

// =============================================================================
// Display Styles
// =============================================================================

// Text that is not truncated. A token longer than its line (a URL, an ID)
// wraps instead of overflowing, so in ordinary flow text does not force
// horizontal scrolling at 320 CSS px (WCAG 2.2 1.4.10; Text and Heading FR3).
// `break-word` keeps min-content, so tables and auto-sized columns lay out
// ordinary words as before; a flex child still needs `min-width: 0` from its
// container. A container that wraps with `anywhere` (an empty state, a toast,
// a banner) sets the private `--_astryx-text-overflow-wrap` beside its own
// `overflow-wrap`, so Text inside it keeps `anywhere`.
const NON_TRUNCATED_OVERFLOW_WRAP =
  'var(--_astryx-text-overflow-wrap, break-word)';
export const displayStyles = {
  inline: {
    display: 'inline',
    overflowWrap: NON_TRUNCATED_OVERFLOW_WRAP,
  },
  block: {
    display: 'block',
    overflowWrap: NON_TRUNCATED_OVERFLOW_WRAP,
  },
} as const;

// =============================================================================
// Truncation Styles
// =============================================================================

export const truncationStyles = {
  // Single-line truncation (maxLines=1)
  singleLine: {
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    display: 'block',
  },
  // Multi-line truncation base (maxLines>1)
  // Note: -webkit-line-clamp value is set via inline style
  multiLine: {
    overflow: 'hidden',
    display: '-webkit-box',
    WebkitBoxOrient: 'vertical',
  },
} as const;

// =============================================================================
// Word Break Styles
// =============================================================================

export const wordBreakStyles = {
  'break-word': {
    wordBreak: 'normal',
    overflowWrap: 'break-word',
  },
  'break-all': {
    wordBreak: 'break-all',
  },
} as const;

// =============================================================================
// Text Wrap Styles
// =============================================================================

export const textWrapStyles = {
  wrap: {
    textWrap: 'wrap',
  },
  nowrap: {
    textWrap: 'nowrap',
  },
  balance: {
    textWrap: 'balance',
  },
  pretty: {
    textWrap: 'pretty',
  },
} as const;

// =============================================================================
// Capsize Styles (Text Box Trim)
// =============================================================================

export const capsizeStyles = {
  enabled: {
    textBoxEdge: 'cap alphabetic',
    textBoxTrim: 'trim-both',
    display: 'block',
  },
} as const;

// =============================================================================
// Decoration Styles
// =============================================================================

export const decorationStyles = {
  strikethrough: {
    textDecoration: 'line-through',
  },
} as const;

// =============================================================================
// Tabular Numbers Style
// =============================================================================

export const tabularNumbersStyle = {
  enabled: {
    fontVariantNumeric: 'tabular-nums',
  },
} as const;

// =============================================================================
// Justify (Text Alignment) Styles
// =============================================================================

export const justifyStyles = {
  start: {
    textAlign: 'start',
  },
  center: {
    textAlign: 'center',
  },
  end: {
    textAlign: 'end',
  },
} as const;

// =============================================================================
// Truncation Tooltip Content Style
// =============================================================================

export const truncationTooltipStyles = {
  content: {
    maxWidth: '300px',
    wordBreak: 'break-word',
  },
} as const;
