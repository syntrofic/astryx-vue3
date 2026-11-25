// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.

import {AUDIT_COUNTS} from './motionLab/__generated__/motionAudit';

export const RECONCILIATION: ReadonlyArray<{
  readonly measure: string;
  readonly brief: string;
  readonly measured: string;
  readonly reading: string;
}> = [
  {
    measure: 'Component directories',
    brief: '107 (90 core, 17 lab)',
    measured: `${AUDIT_COUNTS.componentDirs} (${AUDIT_COUNTS.coreComponentDirs} core, ${AUDIT_COUNTS.labComponentDirs} lab)`,
    reading:
      'Lab matches exactly. Core is higher than the brief\u2019s 90 — the split it quotes is close but not current.',
  },
  {
    measure: 'Animate something',
    brief: '63',
    measured: String(AUDIT_COUNTS.animatingComponents),
    reading:
      'Counted as component directories with at least one transition, animation or keyframe. The brief counted across core and lab together.',
  },
  {
    measure: 'Hardcoded duration / easing',
    brief: '28',
    measured: String(AUDIT_COUNTS.hardcodedTotal),
    reading:
      'Higher, not lower. The brief undercounts: the sweep is bigger than budgeted, and about a quarter of it is a reduced-motion idiom rather than carelessness.',
  },
  {
    measure: 'Files animating with no reduced-motion branch',
    brief: '39',
    measured: String(AUDIT_COUNTS.filesWithoutReducedMotion),
    reading:
      'Close. The gap is counting method, not a disagreement worth chasing.',
  },
  {
    measure: 'Dead no-op transitions',
    brief: '3, in Selector / ComplexSelector / MultiSelector',
    measured: `${AUDIT_COUNTS.noopTransitions}, in Lightbox`,
    reading:
      'The brief\u2019s three do not exist as described. The one real instance is a deliberate transitionProperty: none. Worth re-checking before it becomes a milestone line item.',
  },
  {
    measure: 'CSS transition on transform',
    brief: '20+ components',
    measured: `${AUDIT_COUNTS.transformTransitions} sites, ${AUDIT_COUNTS.transformTransitionComponents} components`,
    reading:
      'The brief is right, and this row is a caution about the tool rather than the doc: two earlier versions of the audit script reported 13 across 9, because a wrapped value and a nested StyleX rule each hid matches. Trust a generated number only as far as its generator has been tested.',
  },
];

