// Demo data from @astryxdesign/cli, dashboard-progress.
type Rag = 'onTrack' | 'atRisk' | 'blocked';
export type Phase = 'all' | 'build' | 'beta' | 'ga';
type ReleasePhase = Exclude<Phase, 'all'>;

interface Milestone {
  id: string;
  name: string;
  phase: ReleasePhase;
  // Day offsets on the shared TIMELINE_DAYS scale (project day 0 = kickoff).
  start: number;
  end: number;
  status: Rag;
  dateLabel: string;
}

export interface Workstream extends Record<string, unknown> {
  id: string;
  name: string;
  owner: string;
  phase: ReleasePhase;
  percent: number;
  due: string;
  status: Rag;
}

export interface Risk {
  id: string;
  title: string;
  workstream: string;
  phase: ReleasePhase;
  severity: Rag;
  owner: string;
  detail: string;
}

interface TaskStatusSegment {
  key: string;
  label: string;
  tasks: number;
  // Effort, not head count: `points` is what sizes the donut arc.
  points: number;
  color: string;
}

// ============= LABEL & TONE MAPPING =============

export const PHASE_LABEL: Record<ReleasePhase, string> = {
  build: 'Build',
  beta: 'Beta',
  ga: 'GA',
};

export const RAG_LABEL: Record<Rag, string> = {
  onTrack: 'On track',
  atRisk: 'At risk',
  blocked: 'Blocked',
};

export const RAG_BADGE: Record<Rag, 'green' | 'yellow' | 'red'> = {
  onTrack: 'green',
  atRisk: 'yellow',
  blocked: 'red',
};

// Leading icon for the program-status badge in the page header, the one badge
// loud enough to earn one.

export const RAG_FILL: Record<Rag, string> = {
  onTrack: 'var(--color-data-categorical-green, #0B991F)',
  atRisk: 'var(--color-data-categorical-orange, #EB6E00)',
  blocked: 'var(--color-data-categorical-red, #F5394F)',
};

// ============= CHART CHROME (design tokens w/ hex fallbacks) =============

// The same slots `getChartColors()` resolves in @astryxdesign/charts, as CSS
// vars rather than the hook because page templates depend only on core +
// recharts. CHART_NEUTRAL is the reference-line / not-started tone.
const CHART_NEUTRAL = 'var(--color-data-neutral, #8494A3)';

export const IDEAL_COLOR = CHART_NEUTRAL;
export const ACTUAL_COLOR = 'var(--color-data-categorical-blue, #0171E3)';

export const TIMELINE_DAYS = 90;
const TIMELINE_TICK_STEP = 15;
export const TIMELINE_TICKS = Array.from(
  {length: TIMELINE_DAYS / TIMELINE_TICK_STEP + 1},
  (_, i) => i * TIMELINE_TICK_STEP,
);

// "Today" marker, as a day offset on the same scale.
export const PROJECT_DAY = 58;

export const TASK_STATUS: TaskStatusSegment[] = [
  {
    key: 'closed',
    label: 'Closed',
    tasks: 86,
    points: 190,
    color: 'var(--color-data-categorical-blue, #0171E3)',
  },
  {
    key: 'inProgress',
    label: 'In progress',
    tasks: 24,
    points: 58,
    color: 'var(--color-data-categorical-green, #0B991F)',
  },
  {
    key: 'inReview',
    label: 'In review',
    tasks: 12,
    points: 24,
    color: 'var(--color-data-categorical-orange, #EB6E00)',
  },
  {
    key: 'blocked',
    label: 'Blocked',
    tasks: 5,
    points: 22,
    color: 'var(--color-data-categorical-red, #F5394F)',
  },
  {
    key: 'planned',
    label: 'Planned',
    tasks: 21,
    points: 26,
    color: CHART_NEUTRAL,
  },
];

export const MILESTONES: Milestone[] = [
  {
    id: 'm1',
    name: 'Kickoff & scoping',
    phase: 'build',
    start: 0,
    end: 8,
    status: 'onTrack',
    dateLabel: 'Apr 1 – Apr 9',
  },
  {
    id: 'm2',
    name: 'Architecture sign-off',
    phase: 'build',
    start: 8,
    end: 20,
    status: 'onTrack',
    dateLabel: 'Apr 9 – Apr 21',
  },
  {
    id: 'm3',
    name: 'Feature complete',
    phase: 'build',
    start: 20,
    end: 44,
    status: 'atRisk',
    dateLabel: 'Apr 21 – May 15',
  },
  {
    id: 'm4',
    name: 'Private beta',
    phase: 'beta',
    start: 44,
    end: 62,
    status: 'atRisk',
    dateLabel: 'May 15 – Jun 2',
  },
  {
    id: 'm5',
    name: 'Bug bash & hardening',
    phase: 'beta',
    start: 58,
    end: 72,
    status: 'blocked',
    dateLabel: 'May 29 – Jun 12',
  },
  {
    id: 'm6',
    name: 'GA readiness review',
    phase: 'ga',
    start: 72,
    end: 82,
    status: 'onTrack',
    dateLabel: 'Jun 12 – Jun 22',
  },
  {
    id: 'm7',
    name: 'Public launch',
    phase: 'ga',
    start: 82,
    end: 90,
    status: 'onTrack',
    dateLabel: 'Jun 22 – Jun 30',
  },
];

export const WORKSTREAMS: Workstream[] = [
  {
    id: 'w1',
    name: 'Core platform',
    owner: 'Priya Raman',
    phase: 'build',
    percent: 100,
    due: '2026-04-21',
    status: 'onTrack',
  },
  {
    id: 'w2',
    name: 'Data pipeline',
    owner: 'Marcus Webb',
    phase: 'build',
    percent: 92,
    due: '2026-05-15',
    status: 'atRisk',
  },
  {
    id: 'w3',
    name: 'Web client',
    owner: 'Ana Duarte',
    phase: 'build',
    percent: 88,
    due: '2026-05-15',
    status: 'onTrack',
  },
  {
    id: 'w4',
    name: 'Beta onboarding',
    owner: 'Tom Okafor',
    phase: 'beta',
    percent: 64,
    due: '2026-06-02',
    status: 'atRisk',
  },
  {
    id: 'w5',
    name: 'Load & reliability',
    owner: 'Dana Whitfield',
    phase: 'beta',
    percent: 38,
    due: '2026-06-12',
    status: 'blocked',
  },
  {
    id: 'w6',
    name: 'Docs & enablement',
    owner: 'Sofia Marín',
    phase: 'ga',
    percent: 55,
    due: '2026-06-22',
    status: 'onTrack',
  },
  {
    id: 'w7',
    name: 'Launch marketing',
    owner: 'Kenji Watanabe',
    phase: 'ga',
    percent: 41,
    due: '2026-06-22',
    status: 'onTrack',
  },
  {
    id: 'w8',
    name: 'Go-to-market ops',
    owner: 'Lena Fischer',
    phase: 'ga',
    percent: 30,
    due: '2026-06-30',
    status: 'atRisk',
  },
];

export const RISKS: Risk[] = [
  {
    id: 'r1',
    title: 'Load tests failing at 3x target concurrency',
    workstream: 'Load & reliability',
    phase: 'beta',
    severity: 'blocked',
    owner: 'Dana Whitfield',
    detail:
      'p99 latency degrades past SLO above 12k concurrent sessions. Root cause traced to connection-pool saturation; fix depends on the data-pipeline retry change landing first.',
  },
  {
    id: 'r2',
    title: 'Data pipeline backfill slower than planned',
    workstream: 'Data pipeline',
    phase: 'build',
    severity: 'atRisk',
    owner: 'Marcus Webb',
    detail:
      'Historical backfill is tracking two days behind. Mitigation: parallelizing the backfill workers; feature-complete date at risk if not recovered this week.',
  },
  {
    id: 'r3',
    title: 'Beta onboarding email deliverability',
    workstream: 'Beta onboarding',
    phase: 'beta',
    severity: 'atRisk',
    owner: 'Tom Okafor',
    detail:
      'Invite emails landing in spam for two enterprise domains. Working with IT to allowlist sending IPs before the private beta opens.',
  },
];

// Ideal vs. actual remaining scope (story points), one entry per week. Actual
// trails ideal mid-project (scope discovery), then recovers late.
export const BURNDOWN = (() => {
  const total = 320;
  const actualRemaining = [
    320, 300, 286, 262, 240, 226, 210, 182, 150, 132, 96, 54, 20,
  ];
  const idealStep = total / (actualRemaining.length - 1);
  return actualRemaining.map((actual, i) => ({
    week: i,
    label: `W${i + 1}`,
    ideal: Math.max(0, Math.round(total - idealStep * i)),
    actual,
  }));
})();

export const TASK_POINTS_TOTAL = TASK_STATUS.reduce((sum, s) => sum + s.points, 0);
export const TASK_COUNT_TOTAL = TASK_STATUS.reduce((sum, s) => sum + s.tasks, 0);

// Worst status across every workstream wins.
export const PROGRAM_STATUS: Rag = WORKSTREAMS.some(w => w.status === 'blocked')
  ? 'blocked'
  : WORKSTREAMS.some(w => w.status === 'atRisk')
    ? 'atRisk'
    : 'onTrack';

export function byPhase<T extends {phase: ReleasePhase}>(
  items: T[],
  phase: Phase,
): T[] {
  return phase === 'all' ? items : items.filter(item => item.phase === phase);
}
