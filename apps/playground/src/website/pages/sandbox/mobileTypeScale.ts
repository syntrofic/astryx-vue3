// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import type {CSSProperties} from 'vue';

export const RATIO_OPTIONS = [
  {value: '1.067', label: '1.067 — Minor Second'},
  {value: '1.125', label: '1.125 — Major Second'},
  {value: '1.2', label: '1.200 — Minor Third'},
  {value: '1.25', label: '1.250 — Major Third'},
  {value: '1.333', label: '1.333 — Perfect Fourth'},
  {value: '1.414', label: '1.414 — Augmented Fourth'},
  {value: '1.5', label: '1.500 — Perfect Fifth'},
  {value: '1.618', label: '1.618 — Golden Ratio'},
];

export type Mode = 'lift' | 'pin' | 'custom';

export const PIN_ANCHORS = [
  {value: '6', label: 'Display 1'},
  {value: '5', label: 'Display 2'},
  {value: '4', label: 'Display 3'},
  {value: '3', label: 'Heading 1'},
  {value: '2', label: 'Heading 2'},
  {value: '1', label: 'Heading 3'},
];

/**
 * Recommended pin anchor for a given desktop ratio. Gentler scales can afford
 * to pin high (the whole ladder is close together, so pinning Display 1 barely
 * tames anything); more dramatic scales need a lower anchor so the display tier
 * doesn't tower over 16px body text on a phone.
 * - up to Major Third (≤ 1.25): pin Display 1
 * - Perfect Fourth (1.333):     pin Heading 2
 * - Aug Fourth → Golden (≥ 1.414): pin Heading 3
 */
export function recommendedPinStep(ratio: number): number {
  if (ratio <= 1.25) {
    return 6; // Display 1
  }
  if (ratio < 1.414) {
    return 2; // Heading 2 (Perfect Fourth range)
  }
  return 1; // Heading 3 (Aug Fourth and above)
}

export const ROLES: ReadonlyArray<{name: string; step: number}> = [
  {name: 'display-1', step: 6},
  {name: 'display-2', step: 5},
  {name: 'display-3', step: 4},
  {name: 'heading-1', step: 3},
  {name: 'heading-2', step: 2},
  {name: 'heading-3', step: 1},
  {name: 'heading-4', step: 0},
  {name: 'heading-5', step: -1},
  {name: 'heading-6', step: -2},
  {name: 'body', step: 0},
  {name: 'large', step: 1},
  {name: 'label', step: 0},
  {name: 'supporting', step: -1},
  {name: 'code', step: 0},
];

export const DEFAULT_BASE = 14;
export const DEFAULT_RATIO = '1.2';
export const DEFAULT_MODE: Mode = 'lift';
export const DEFAULT_PIN_STEP = 3;

/**
 * Tiered target line-height and 4px-grid snap, mirroring expandTypeScale's
 * computeLeading so the preview's leading matches what a shipped scale emits.
 */
function computeLeading(fontSize: number): number {
  const target = fontSize < 20 ? 1.5 : fontSize < 32 ? 1.4 : 1.25;
  const snapped = Math.max(
    Math.round((fontSize * target) / 4) * 4,
    Math.ceil((fontSize + 4) / 4) * 4,
  );
  return Math.round((snapped / fontSize) * 10000) / 10000;
}

/**
 * Build an inline style object that pins the SEMANTIC type-scale tokens to the
 * given role→px size map, so real Astryx components inside render at that scale.
 *
 * Components read the semantic tokens (--text-body-size, --text-display-3-size,
 * …). In the base theme those are `var(--font-size-*)` refs declared on :root,
 * so the browser resolves them at :root — overriding the RAW --font-size-*
 * tokens lower in the tree does nothing (the semantic token already captured
 * root's computed value). Declaring the semantic tokens directly, as literal
 * rem values, is what actually re-sizes the components. This is the token layer
 * a shipped `@media (pointer: coarse)` implementation would target.
 */
export function semanticVars(sizes: Record<string, number>): CSSProperties {
  const vars: Record<string, string> = {};
  for (const role of ROLES) {
    const px = sizes[role.name]!;
    // 16px root → rem, matching expandTypeScale's pxToRem.
    vars[`--text-${role.name}-size`] = `${px / 16}rem`;
    vars[`--text-${role.name}-leading`] = `${computeLeading(px)}`;
  }
  return vars as CSSProperties;
}

// =============================================================================
// Type scale computation
// =============================================================================

function computeSize(base: number, ratio: number, step: number): number {
  return Math.round(base * Math.pow(ratio, step));
}

export function computeDesktopSizes(
  base: number,
  ratio: number,
): Record<string, number> {
  const sizes: Record<string, number> = {};
  for (const role of ROLES) {
    sizes[role.name] = computeSize(base, ratio, role.step);
  }
  return sizes;
}

export function computePinnedSizes(
  base: number,
  ratio: number,
  pinStep: number,
): Record<string, number> {
  const bottom = Math.max(16, base);
  // Re-derive the ratio so the pinned role lands back on its desktop size,
  // then rebuild the entire ladder from the floored base. The scale stays
  // smooth — body meets the 16px floor, the pinned role holds.
  const ratioPinned =
    bottom !== base && pinStep > 0
      ? ratio * Math.pow(base / bottom, 1 / pinStep)
      : ratio;

  const sizes: Record<string, number> = {};
  for (const role of ROLES) {
    sizes[role.name] = computeSize(bottom, ratioPinned, role.step);
  }
  return sizes;
}

export function computeLiftedSizes(
  base: number,
  ratio: number,
): Record<string, number> {
  // Floor the base to the 16px readability minimum, then rebuild the ladder
  // using the FULL desktop ratio. Nothing is pinned — the whole scale lifts
  // together, so the display tier keeps its dramatic size differences instead
  // of being compressed by a tamed ratio.
  const bottom = Math.max(16, base);
  const sizes: Record<string, number> = {};
  for (const role of ROLES) {
    sizes[role.name] = computeSize(bottom, ratio, role.step);
  }
  return sizes;
}

/**
 * Human-readable formula describing how the mobile scale is derived, with the
 * current numbers substituted in. Shown under the Mobile column so the math is
 * self-explanatory.
 */
export function mobileFormula(
  base: number,
  ratio: number,
  mode: Mode,
  adapt: boolean,
  pinStep: number,
): {title: string; formula: string; floor: string; note: string} {
  const bottom = Math.max(16, base);
  const floor =
    bottom !== base ? `Base floored ${base} → ${bottom}px` : `Base ${base}px`;
  if (!adapt) {
    return {
      title: 'No adaptation',
      formula: `size = round(${base} × ${ratio}^step)`,
      floor: `Base ${base}px`,
      note: 'Mobile matches desktop exactly.',
    };
  }
  if (mode === 'lift') {
    return {
      title: 'Lift',
      formula: `size = round(${bottom} × ${ratio}^step)`,
      floor,
      note: 'Full desktop ratio kept, so the whole ladder lifts together.',
    };
  }
  if (mode === 'pin') {
    const rp =
      bottom !== base && pinStep > 0
        ? ratio * Math.pow(base / bottom, 1 / pinStep)
        : ratio;
    const anchor =
      PIN_ANCHORS.find(a => a.value === String(pinStep))?.label ?? 'anchor';
    return {
      title: 'Pin',
      formula: `size = round(${bottom} × ${rp.toFixed(3)}^step)`,
      floor,
      note: `Ratio re-derived (${ratio} → ${rp.toFixed(3)}) so ${anchor} holds its desktop size — the top of the scale eases off, no ceiling clamp.`,
    };
  }
  return {
    title: 'Custom',
    formula: 'size = per-role override',
    floor,
    note: 'Each role is set by hand.',
  };
}

export function readableName(role: string): string {
  return role
    .split('-')
    .map(p => p.charAt(0).toUpperCase() + p.slice(1))
    .join(' ');
}

/**
 * Default font weight per role, matching the DEFAULT_HEADING_WEIGHTS and
 * DEFAULT_TEXT_WEIGHTS in @astryxdesign/core's expandTypeScale:
 *   headings 1–6 → semibold (600)
 *   large        → semibold (600)
 *   label        → medium   (500)
 *   body/code/supporting/display-* → normal (400)
 */
export function roleWeight(role: string): number {
  if (role.startsWith('heading') || role === 'large') {
    return 600;
  }
  if (role === 'label') {
    return 500;
  }
  return 400;
}

export function getSampleText(role: string): string {
  if (role.startsWith('display')) {
    return 'Astryx';
  }
  if (role.startsWith('heading')) {
    return 'The quick brown fox';
  }
  if (role === 'code') {
    return 'const theme = defineTheme()';
  }
  return 'The quick brown fox jumps over the lazy dog';
}
