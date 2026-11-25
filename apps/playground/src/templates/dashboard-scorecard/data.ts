// Demo data from @astryxdesign/cli, dashboard-scorecard.
export type Period = 'WoW' | 'MoM' | 'QoQ';
type Rag = 'green' | 'amber' | 'red';

interface Kpi {
  key: string;
  label: string;
  value: string;
  unit?: string;
  // Delta percentage per period; sign drives arrow + RAG.
  delta: Record<Period, number>;
  // Whether an increase is good (revenue) or bad (churn, cost).
  higherIsBetter: boolean;
}

interface Okr {
  objective: string;
  owner: string;
  actual: number;
  target: number;
  unit: string;
}

interface TrendSeries {
  key: string;
  title: string;
  unit: string;
  kind: 'area' | 'line';
  color: string;
  // 12 periods of [current, prior] pairs.
  data: {t: number; label: string; current: number; prior: number}[];
}

// ============= RAG COLOR MAPPING =============

export function ragFor(deltaPct: number, higherIsBetter: boolean): Rag {
  const favorable = higherIsBetter ? deltaPct >= 0 : deltaPct <= 0;
  const mag = Math.abs(deltaPct);
  if (favorable) {
    return mag >= 1 ? 'green' : 'amber';
  }
  return mag >= 3 ? 'red' : 'amber';
}

// ============= CHART COLORS (design tokens w/ hex fallbacks) =============

const COLORS = {
  blue: 'var(--color-data-categorical-blue, #0171E3)',
  green: 'var(--color-data-categorical-green, #0B991F)',
  orange: 'var(--color-data-categorical-orange, #EB6E00)',
  purple: 'var(--color-data-categorical-purple, #6B1EFD)',
  prior: 'var(--color-text-secondary, #737373)',
};

export const KPIS: Kpi[] = [
  {
    key: 'revenue',
    label: 'Net revenue',
    value: '$4.82M',
    delta: {WoW: 2.4, MoM: 6.1, QoQ: 14.3},
    higherIsBetter: true,
  },
  {
    key: 'arr',
    label: 'ARR',
    value: '$58.1M',
    delta: {WoW: 1.1, MoM: 3.8, QoQ: 11.2},
    higherIsBetter: true,
  },
  {
    key: 'nrr',
    label: 'Net revenue retention',
    value: '112%',
    delta: {WoW: 0.3, MoM: -0.8, QoQ: 2.1},
    higherIsBetter: true,
  },
  {
    key: 'churn',
    label: 'Gross churn',
    value: '1.9%',
    delta: {WoW: 0.4, MoM: 1.6, QoQ: -0.7},
    higherIsBetter: false,
  },
  {
    key: 'cac',
    label: 'CAC payback',
    value: '14.2 mo',
    delta: {WoW: -0.2, MoM: -3.4, QoQ: -8.1},
    higherIsBetter: false,
  },
  {
    key: 'nps',
    label: 'NPS',
    value: '48',
    delta: {WoW: 1.0, MoM: 4.0, QoQ: 6.0},
    higherIsBetter: true,
  },
];

export const OKRS: Okr[] = [
  {
    objective: 'Reach $60M ARR',
    owner: 'Dana Whitfield · CRO',
    actual: 58.1,
    target: 60,
    unit: 'M',
  },
  {
    objective: 'Expand into 3 new enterprise verticals',
    owner: 'Marcus Lin · VP Sales',
    actual: 2,
    target: 3,
    unit: '',
  },
  {
    objective: 'Ship AI copilot GA',
    owner: 'Priya Raman · VP Product',
    actual: 82,
    target: 100,
    unit: '%',
  },
  {
    objective: 'Improve gross margin to 78%',
    owner: 'Tom Okafor · CFO',
    actual: 75.4,
    target: 78,
    unit: '%',
  },
];

export function okrRag(pct: number): Rag {
  if (pct >= 90) {
    return 'green';
  }
  if (pct >= 70) {
    return 'amber';
  }
  return 'red';
}

export const RAG_PROGRESS: Record<Rag, 'success' | 'warning' | 'error'> = {
  green: 'success',
  amber: 'warning',
  red: 'error',
};

// ============= TREND DATA (period-over-period) =============

const WEEK_LABELS = [
  'W1',
  'W2',
  'W3',
  'W4',
  'W5',
  'W6',
  'W7',
  'W8',
  'W9',
  'W10',
  'W11',
  'W12',
];

function makeTrend(
  base: number,
  growth: number,
  priorGap: number,
  wobble: number,
): {t: number; label: string; current: number; prior: number}[] {
  return WEEK_LABELS.map((label, i) => {
    const drift = base * (1 + (growth * i) / 11);
    const wob = Math.sin(i * 1.3) * base * wobble;
    const current = Math.round(drift + wob);
    const prior = Math.round((drift + wob) * (1 - priorGap));
    return {t: i, label, current, prior};
  });
}

export const TRENDS: TrendSeries[] = [
  {
    key: 'revenue',
    title: 'Net revenue',
    unit: 'k',
    kind: 'area',
    color: COLORS.blue,
    data: makeTrend(980, 0.24, 0.12, 0.03),
  },
  {
    key: 'pipeline',
    title: 'Qualified pipeline',
    unit: 'k',
    kind: 'area',
    color: COLORS.green,
    data: makeTrend(3200, 0.31, 0.18, 0.05),
  },
  {
    key: 'activation',
    title: 'Activation rate',
    unit: '%',
    kind: 'line',
    color: COLORS.purple,
    data: makeTrend(42, 0.28, 0.09, 0.04),
  },
  {
    key: 'support',
    title: 'Support CSAT',
    unit: '%',
    kind: 'line',
    color: COLORS.orange,
    data: makeTrend(88, 0.06, 0.03, 0.02),
  },
];

// ============= AUTO-GENERATED NARRATIVE =============

type CalloutStatus = 'success' | 'warning' | 'info';

interface Callout {
  status: CalloutStatus;
  title: string;
  detail: string;
}

export const NARRATIVE: Record<Period, Callout[]> = {
  WoW: [
    {
      status: 'success',
      title: 'Net revenue up 2.4% week-over-week',
      detail:
        'Driven by three enterprise renewals closing early in the East region; expansion ARR contributed 60% of the lift.',
    },
    {
      status: 'warning',
      title: 'Gross churn ticked up 0.4 points',
      detail:
        'Two mid-market logos churned on price; both flagged in QBRs last month. Save-play in motion for the remaining at-risk cohort.',
    },
    {
      status: 'info',
      title: 'CAC payback holding at 14.2 months',
      detail:
        'Paid acquisition efficiency steady; the shift toward partner-sourced pipeline is starting to show in blended CAC.',
    },
  ],
  MoM: [
    {
      status: 'success',
      title: 'Revenue accelerating: +6.1% month-over-month',
      detail:
        'Second consecutive month of accelerating growth. New-logo bookings and expansion both above plan; net-new pipeline covers 3.2x of next quarter target.',
    },
    {
      status: 'warning',
      title: 'NRR dipped 0.8 points to 112%',
      detail:
        'A seasonal downgrade cycle in the SMB segment pulled retention down slightly. Enterprise NRR remains above 120%.',
    },
    {
      status: 'success',
      title: 'CAC payback improved 3.4 points',
      detail:
        'Sales efficiency gains from the new SDR playbook are compounding; payback now inside the 15-month board target.',
    },
  ],
  QoQ: [
    {
      status: 'success',
      title: 'Strong quarter: revenue +14.3%, ARR +11.2%',
      detail:
        'Best quarter on record for net-new ARR. Two of three new verticals landed anchor customers; the AI copilot beta is converting at 2x the baseline trial rate.',
    },
    {
      status: 'success',
      title: 'Churn down 0.7 points quarter-over-quarter',
      detail:
        'Retention initiatives launched in Q1 are paying off; gross churn at a two-year low and NRR up 2.1 points.',
    },
    {
      status: 'warning',
      title: 'Gross margin at 75.4%, short of the 78% goal',
      detail:
        'Infrastructure cost from the AI copilot GA ramp is the primary drag. Finance projects margin recovery once usage-based pricing lands next quarter.',
    },
  ],
};

export const PERIOD_SUBTITLE: Record<Period, string> = {
  WoW: 'Week of Jun 23 – Jun 29, 2026 vs. prior week',
  MoM: 'June 2026 vs. May 2026',
  QoQ: 'Q2 2026 vs. Q1 2026',
};
