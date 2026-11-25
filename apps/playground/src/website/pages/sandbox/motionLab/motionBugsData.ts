// Copyright (c) Meta Platforms, Inc. and affiliates.
import {
  AUDIT_COUNTS,
  DURATION_WITHOUT_CURVE,
  TIMEOUT_LITERALS,
  TRANSFORM_TRANSITIONS,
  TRANSITION_ALL,
} from './__generated__/motionAudit';
/** The rotation rule the brief reads as dead, verbatim from the package. */
export const SELECTOR_SOURCE = `// Rotation lives on the chevron glyph itself (passed through \`xstyle\`), not
// on the layout wrapper above, so the icon's \`selector-indicator-icon\` theme
// target and the open/closed transform sit on one element — a theme can
// restyle the mark and its rotation through a single selector. The wrapper
// keeps only layout. The status branch renders a different icon, so it never
// picks these up and needs no transition opt-out.
triggerIconRotation: {
  transitionProperty: 'transform',
  transitionDuration: durationVars['--duration-fast'],
  transitionTimingFunction: easeVars['--ease-standard'],
  transformOrigin: 'center',
},
triggerIconOpen: {
  transform: 'rotate(180deg)',
},`;

export const LIGHTBOX_SOURCE = `image: {
  maxWidth: '100%',
  maxHeight: '100%',
  objectFit: 'contain',
  pointerEvents: 'none',
  transitionProperty: 'transform',
  transitionDuration: {
    default: '200ms',
    '@media (prefers-reduced-motion: reduce)': '0ms',
  },
  transitionTimingFunction: 'ease-out',
},
imageDragging: {
  transitionProperty: 'none',
},

// ...applied only while the pointer is down, Lightbox.tsx:691
isDragging && styles.imageDragging,`;

export const TIMER_FIX = `// What the brief describes: a literal that has to be kept in sync by hand.
setTimeout(() => setMounted(false), 250);

// What removes the class of bug: the element says when it is done.
export const panel = panelRef.current;
if (panel == null) {
  setMounted(false);
  return;
}
Promise.allSettled(panel.getAnimations().map(a => a.finished)).then(() =>
  setMounted(false),
);

// The transitionend form, for a single known property. Note the guard: a
// bubbling transitionend from a child would unmount the panel early, and a
// zero duration fires nothing at all — which is why --duration-instant
// cannot simply be 0.
panel.addEventListener('transitionend', event => {
  if (event.target === panel && event.propertyName === 'transform') {
    setMounted(false);
  }
});`;

export const INSTANT_DWC = DURATION_WITHOUT_CURVE.filter(
  site => site.decl?.includes('0.01s') === true,
);
export const SUBSTANTIVE_DWC = DURATION_WITHOUT_CURVE.filter(
  site => site.decl?.includes('0.01s') !== true,
);
export const SUBSTANTIVE_DWC_COMPONENTS = [
  ...new Set(SUBSTANTIVE_DWC.map(site => site.component)),
].sort();

/** transform declared inside a longer property list, which a grep never finds. */
export const MULTI_PROPERTY_TRANSFORMS = TRANSFORM_TRANSITIONS.filter(
  site => site.decl?.includes(',') === true,
);
export const SINGLE_PROPERTY_TRANSFORMS =
  TRANSFORM_TRANSITIONS.length - MULTI_PROPERTY_TRANSFORMS.length;
/** ...and the ones that also animate a layout property, which is criterion 6. */
export const LAYOUT_MIXED_TRANSFORMS = MULTI_PROPERTY_TRANSFORMS.filter(site =>
  /width|height|top|left|margin|padding|inset/.test(site.decl ?? ''),
);

export const LINT_MAP: ReadonlyArray<{
  readonly finding: string;
  readonly rule: string;
  readonly status: string;
}> = [
  {
    finding: 'A duration with no declared curve',
    rule: 'require-timing-function — a transitionDuration in a rule with no transitionTimingFunction and no shorthand.',
    status: `${AUDIT_COUNTS.durationWithoutCurve} sites today, ${SUBSTANTIVE_DWC.length} of them substantive.`,
  },
  {
    finding: 'A transitionProperty with no duration',
    rule: "no-noop-transition — same shape, inverted. Must exempt transitionProperty: 'none', which is a deliberate opt-out.",
    status: `${AUDIT_COUNTS.noopTransitions} site today, and it is the exemption case.`,
  },
  {
    finding: 'transition: all',
    rule: 'no-transition-all — a property list containing all.',
    status: `${TRANSITION_ALL.length} today. Pure regression guard.`,
  },
  {
    finding: 'A hardcoded duration, delay or curve',
    rule: 'motion-tokens-only — any time literal or bezier literal outside the token file.',
    status: `${AUDIT_COUNTS.hardcodedTotal} today. Needs an allowlist for the reduced-motion escape.`,
  },
  {
    finding: 'A timer literal standing in for a transition',
    rule: 'no-animation-timeout — a setTimeout whose literal matches a duration token value, inside a component that transitions.',
    status: `${TIMEOUT_LITERALS.length} literal timer in core, and it is unrelated to motion.`,
  },
  {
    finding: 'A CSS transition on transform',
    rule: 'no-transform-transition — criterion 12, the motion-library blocker.',
    status: `${AUDIT_COUNTS.transformTransitions} sites across ${AUDIT_COUNTS.transformTransitionComponents} components — criterion 12's entire caseload.`,
  },
];

