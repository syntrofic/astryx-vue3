// Copyright (c) Meta Platforms, Inc. and affiliates.
import {AUDIT_COUNTS, HARDCODED_SITES, NO_REDUCED_MOTION} from './__generated__/motionAudit';
export const BRIEF_FIGURE = 39;


/** The sweep's worklist: every animated file with no reduced-motion branch. */
export const WORKLIST = [
  ...NO_REDUCED_MOTION.reduce((acc, row) => {
    const files = acc.get(row.component) ?? [];
    files.push(row.file);
    acc.set(row.component, files);
    return acc;
  }, new Map<string, string[]>()),
].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));

export const INSTANT_ESCAPES = HARDCODED_SITES.filter(site => site.value === '0.01s');

export const POLICIES: ReadonlyArray<{
  readonly policy: string;
  readonly survives: string;
  readonly forIt: string;
  readonly againstIt: string;
  readonly status: string;
}> = [
  {
    policy: 'Delete',
    survives:
      'Nothing. Transitions collapse to zero, loops stop, the end state arrives on the same frame as the change.',
    forIt:
      'Safest reading of the accessibility guidance: a user who asked for no motion gets no motion, with no argument about which motion was the harmful kind. Trivially lintable, and it is one line per file.',
    againstIt:
      'Deletes feedback that happens to be implemented as a transition. A hover tint, a focus ring fade and a spinner all disappear together, and the spinner leaves nothing behind that says "working".',
    status:
      'What the published page instructs today, and what most of core does.',
  },
  {
    policy: 'Degrade',
    survives:
      'Opacity and colour. Movement multipliers go to zero; loops stop and are replaced with a determinate state.',
    forIt:
      'Keeps state feedback while removing the vestibular trigger, which is what both of the project\u2019s references recommend. The thing that hurts is movement, not the fact that a colour took 175ms to arrive.',
    againstIt:
      'Needs a judgement per component about which half is movement, so it is not a one-line sweep. Gets it wrong quietly: a fade that survives on a surface that also travels is still motion.',
    status:
      'What rubric criterion 10 proposes. A change of published policy, not a bug fix.',
  },
];

export const CSS_RULE = `/* Movement is a multiplier, so the policy has one place to land. */
.surface {
  --motion-translate: 1;
  --motion-scale: 1;
  transform: translateY(calc(8px * var(--motion-translate)))
             scale(calc(1 - 0.06 * var(--motion-scale)));
  transition:
    transform var(--duration-enter) var(--ease-entry),
    opacity var(--duration-enter) var(--ease-entry),
    background-color var(--duration-state) var(--ease-state);
}

/* Degrade: movement goes, opacity and colour stay. Not display: none for
   motion — the feedback is the point, the travel is the problem. */
@media (prefers-reduced-motion: reduce) {
  .surface {
    --motion-translate: 0;
    --motion-scale: 0;
  }

  /* Loops stop. They do not slow down: slower vestibular motion is still
     vestibular motion, and a 3s spinner reads as a hung interface. */
  .spinner,
  .progressIndeterminate {
    animation: none;
  }
}

/* Hover motion is gated on a fine pointer as well. A touch device fires a
   hover on tap, so an un-gated hover animation runs on every tap. */
@media (hover: hover) and (pointer: fine) {
  .row:hover {
    transform: translateY(calc(-1px * var(--motion-translate)));
  }
}

/* An app with its own reduce-motion setting can flip a JS library but cannot
   flip a media query, so the same rules answer to an attribute too. */
[data-reduced-motion='reduce'] .surface {
  --motion-translate: 0;
  --motion-scale: 0;
}`;

export const HOOK = `/**
 * The JS half of the same policy. Charts, canvas and any motion library read
 * this; CSS reads the media query. They have to agree, or a chart animates
 * while the interface around it does not.
 */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() =>
    typeof window === 'undefined'
      ? false
      : window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (event: MediaQueryListEvent) => setReduced(event.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  // The app-level override, so a product setting can force the policy on
  // without touching the OS. Same attribute the CSS above answers to.
  const forced = useContext(MotionPreferenceContext);
  return forced ?? reduced;
}`;

