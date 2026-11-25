// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import type {CSSProperties} from 'vue';

export type ViewMode = 'preview' | 'tokens';
export type Viewport = 'mobile' | 'tablet' | 'desktop';
export type Behavior = 'current' | 'proposal';
export type MobileIntensity = 'recommended' | number;
type CssVars = CSSProperties & Record<`--${string}`, string | number>;

export type SemanticTokenId =
  | 'layout-padding-inline'
  | 'layout-padding-block'
  | 'section-gap'
  | 'card-padding'
  | 'container-region-gap'
  | 'section-padding'
  | 'dialog-padding'
  | 'overlay-region-gap';

export type MobileTokenOverrides = Partial<Record<SemanticTokenId, number>>;
export type MobileTokenOverridesByBase = Record<number, MobileTokenOverrides>;

interface SpacingPreset {
  label: string;
  value: number;
  description: string;
}

interface SemanticTokenSpec {
  id: SemanticTokenId;
  token: `--${string}`;
  label: string;
  componentScope: string;
  currentMultiplier: number;
  shownInPreview: boolean;
}

export const SPACING_PRESETS: ReadonlyArray<SpacingPreset> = [
  {label: 'S', value: 2, description: 'Compact'},
  {label: 'M', value: 4, description: 'Default'},
  {label: 'L', value: 6, description: 'Comfortable'},
  {label: 'XL', value: 8, description: 'Gigantic'},
] as const;

export const VIEWPORTS: Record<
  Viewport,
  {label: string; width: number; height: number}
> = {
  mobile: {label: 'Mobile', width: 390, height: 844},
  tablet: {label: 'Tablet', width: 768, height: 1024},
  desktop: {label: 'Desktop', width: 1440, height: 900},
};

export const VIEW_OPTIONS: Array<{label: string; value: ViewMode}> = [
  {value: 'preview', label: 'Product preview'},
  {value: 'tokens', label: 'Token values'},
];

export const INTENSITY_MIN = 0;
export const INTENSITY_MAX = 1.5;
export const INTENSITY_STEP = 0.5;

const INTENSITY_OPTIONS = [
  {value: 0, label: 'None'},
  {value: 0.5, label: 'Gentle'},
  {value: 1, label: 'Standard'},
  {value: 1.5, label: 'Dense'},
];

export const INTENSITY_MARKS = INTENSITY_OPTIONS.map(({value}) => ({value}));

export const SEMANTIC_TOKENS: ReadonlyArray<SemanticTokenSpec> = [
  {
    id: 'layout-padding-inline',
    token: '--astryx-layout-padding-inline',
    label: 'Page inline padding',
    componentScope: 'Layout / page shell',
    currentMultiplier: 4,
    shownInPreview: true,
  },
  {
    id: 'layout-padding-block',
    token: '--astryx-layout-padding-block',
    label: 'Page block padding',
    componentScope: 'Layout / page shell',
    currentMultiplier: 4,
    shownInPreview: true,
  },
  {
    id: 'section-gap',
    token: '--astryx-mobile-section-gap',
    label: 'Major section gap',
    componentScope: 'Opt-in layout regions',
    currentMultiplier: 6,
    shownInPreview: true,
  },
  {
    id: 'card-padding',
    token: '--astryx-card-padding',
    label: 'Card/panel inset',
    componentScope: 'Card, ClickableCard, SelectableCard',
    currentMultiplier: 4,
    shownInPreview: true,
  },
  {
    id: 'container-region-gap',
    token: '--astryx-mobile-container-region-gap',
    label: 'Owned container region gap',
    componentScope: 'Regions inside cards/panels',
    currentMultiplier: 3,
    shownInPreview: true,
  },
  {
    id: 'section-padding',
    token: '--astryx-section-padding',
    label: 'Section inset',
    componentScope: 'Section',
    currentMultiplier: 4,
    shownInPreview: false,
  },
  {
    id: 'dialog-padding',
    token: '--astryx-dialog-padding',
    label: 'Dialog/drawer inset',
    componentScope: 'Dialog, Drawer, Bottom Sheet',
    currentMultiplier: 4,
    shownInPreview: false,
  },
  {
    id: 'overlay-region-gap',
    token: '--astryx-mobile-overlay-region-gap',
    label: 'Owned overlay region gap',
    componentScope: 'Regions inside overlays',
    currentMultiplier: 3,
    shownInPreview: false,
  },
] as const;

const EXPLICIT_MOBILE_PROFILES: Record<
  number,
  Record<SemanticTokenId, number>
> = {
  2: {
    'layout-padding-inline': 8,
    'layout-padding-block': 8,
    'section-gap': 12,
    'card-padding': 8,
    'container-region-gap': 6,
    'section-padding': 8,
    'dialog-padding': 8,
    'overlay-region-gap': 6,
  },
  4: {
    'layout-padding-inline': 14,
    'layout-padding-block': 14,
    'section-gap': 22,
    'card-padding': 14,
    'container-region-gap': 10,
    'section-padding': 14,
    'dialog-padding': 14,
    'overlay-region-gap': 10,
  },
  6: {
    'layout-padding-inline': 18,
    'layout-padding-block': 18,
    'section-gap': 30,
    'card-padding': 18,
    'container-region-gap': 12,
    'section-padding': 18,
    'dialog-padding': 18,
    'overlay-region-gap': 12,
  },
  8: {
    'layout-padding-inline': 24,
    'layout-padding-block': 24,
    'section-gap': 40,
    'card-padding': 24,
    'container-region-gap': 16,
    'section-padding': 24,
    'dialog-padding': 24,
    'overlay-region-gap': 16,
  },
};

export const PRODUCT_IMAGES = [
  '/template-assets/light-product-1.png',
  '/template-assets/light-product-1.png',
  '/template-assets/light-product-2.png',
  '/template-assets/light-product-3.png',
  '/template-assets/light-product-4.png',
  '/template-assets/light-product-5.png',
  '/template-assets/light-product-3.png',
] as const;

export const PRODUCT = {
  name: 'Solstice Mug & Plate Set',
  price: 89.0,
  originalPrice: 119.0,
  description:
    'A hand-thrown mug and plate set that brings quiet warmth to every meal. The mug sits easy in the hand with a generous 12 oz capacity, while the 8-inch plate works for everything from toast to tapas. Each piece is kiln-fired at 2,300°F for a finish that resists chips and stains. Subtle variations in the reactive glaze mean no two sets are exactly alike. Dishwasher and microwave safe.',
  composition:
    'High-fire stoneware clay, wheel-thrown and trimmed by hand. Reactive glaze applied by dipping — color pools and breaks naturally over the clay body. Lead-free and food-safe. Unglazed foot ring reveals the raw clay underneath. Each piece is bisque-fired, glazed, then fired again to cone 10 in a gas reduction kiln.',
  deliveryReturns:
    'Free shipping on all ceramics orders over $75. Each piece is individually wrapped in recycled kraft paper and cushioned for transit. Returns accepted within 30 days — items must be unused and in original packaging. Replacement pieces available individually.',
  dimensions:
    'Mug height: 9.5 cm / 3.75 in. Mug diameter: 8.5 cm / 3.35 in. Capacity: 350 ml / 12 oz. Plate diameter: 20 cm / 8 in. Plate height: 2 cm / 0.75 in. Weight: 680 g / 1.5 lb (set).',
};

export const COLORS = [
  {value: 'snow', label: 'Snow'},
  {value: 'sage', label: 'Sage'},
  {value: 'charcoal', label: 'Charcoal'},
];

export const FINISHES = [
  {value: 'matte', label: 'Matte'},
  {value: 'satin', label: 'Satin'},
  {value: 'speckled', label: 'Speckled'},
];

export const fmt = (n: number) => `$${n.toFixed(2)}`;

function getRecommendedIntensity(spacingBase: number): number {
  if (spacingBase <= 2) {
    return 0;
  }

  if (spacingBase <= 4) {
    return 0.5;
  }

  return 1;
}

export function getIntensityMultiplier(
  spacingBase: number,
  intensity: MobileIntensity,
): number {
  if (typeof intensity === 'number') {
    return intensity;
  }

  return getRecommendedIntensity(spacingBase);
}

export function getIntensityLabel(value: number): string {
  const matchingMark = INTENSITY_OPTIONS.find(mark => mark.value === value);
  if (matchingMark != null) {
    return matchingMark.label;
  }

  return `${value}×`;
}

function formatPx(value: number): string {
  return Number.isInteger(value) ? `${value}px` : `${value.toFixed(1)}px`;
}

export function getIntensityRateLabel(spacingBase: number, intensity: number): string {
  const change = spacingBase * intensity;
  return change === 0 ? '0px' : `−${formatPx(change)}`;
}

function getFormulaValue(
  value: number,
  spacingBase: number,
  intensity: MobileIntensity = 'recommended',
): number {
  return Math.max(
    0,
    value - spacingBase * getIntensityMultiplier(spacingBase, intensity),
  );
}

export function getCurrentProfile(
  spacingBase: number,
): Record<SemanticTokenId, number> {
  return Object.fromEntries(
    SEMANTIC_TOKENS.map(item => [
      item.id,
      spacingBase * item.currentMultiplier,
    ]),
  ) as Record<SemanticTokenId, number>;
}

function getRecommendedMobileProfile(
  spacingBase: number,
): Record<SemanticTokenId, number> {
  const explicitProfile = EXPLICIT_MOBILE_PROFILES[spacingBase];
  if (explicitProfile != null) {
    return explicitProfile;
  }

  return Object.fromEntries(
    SEMANTIC_TOKENS.map(item => [
      item.id,
      getFormulaValue(spacingBase * item.currentMultiplier, spacingBase),
    ]),
  ) as Record<SemanticTokenId, number>;
}

export function getMobileProfile(
  spacingBase: number,
  intensity: MobileIntensity = 'recommended',
  overrides: MobileTokenOverrides = {},
): Record<SemanticTokenId, number> {
  const baseProfile =
    intensity === 'recommended'
      ? getRecommendedMobileProfile(spacingBase)
      : (Object.fromEntries(
          SEMANTIC_TOKENS.map(item => [
            item.id,
            getFormulaValue(
              spacingBase * item.currentMultiplier,
              spacingBase,
              intensity,
            ),
          ]),
        ) as Record<SemanticTokenId, number>);

  return {
    ...baseProfile,
    ...overrides,
  };
}

export function getActiveProfile(
  spacingBase: number,
  viewport: Viewport,
  behavior: Behavior,
  intensity: MobileIntensity = 'recommended',
  overrides: MobileTokenOverrides = {},
): Record<SemanticTokenId, number> {
  if (viewport === 'mobile' && behavior === 'proposal') {
    return getMobileProfile(spacingBase, intensity, overrides);
  }

  return getCurrentProfile(spacingBase);
}

export function getSemanticVariables(
  profile: Record<SemanticTokenId, number>,
): CSSProperties {
  const vars: CssVars = {};
  for (const item of SEMANTIC_TOKENS) {
    vars[item.token] = `${profile[item.id]}px`;
  }

  return vars;
}
