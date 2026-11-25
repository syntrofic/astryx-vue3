// Demo data from @astryxdesign/cli, dashboard-cohort-funnel.
export type Segment = 'all' | 'web' | 'ios' | 'android';
export type FunnelWindow = '7d' | '30d' | '90d';

interface FunnelStage {
  key: string;
  label: string;
  // Absolute users entering this stage, per segment.
  users: Record<Segment, number>;
}

// ============= COLORS (design tokens w/ hex fallbacks) =============

export const COLORS = {
  blue: 'var(--color-data-categorical-blue, #0171E3)',
  green: 'var(--color-data-categorical-green, #0B991F)',
  orange: 'var(--color-data-categorical-orange, #EB6E00)',
  purple: 'var(--color-data-categorical-purple, #6B1EFD)',
  teal: 'var(--color-data-categorical-teal, #08A3A3)',
};

export const FUNNEL_COLORS = [
  COLORS.blue,
  COLORS.teal,
  COLORS.green,
  COLORS.orange,
  COLORS.purple,
];

// ============= STYLES =============

export const WINDOW_FACTOR: Record<FunnelWindow, number> = {
  '7d': 0.24,
  '30d': 1,
  '90d': 3.1,
};

export const FUNNEL_STAGES: FunnelStage[] = [
  {
    key: 'visit',
    label: 'Visited site',
    users: {all: 128400, web: 82600, ios: 27300, android: 18500},
  },
  {
    key: 'signup',
    label: 'Signed up',
    users: {all: 41200, web: 24800, ios: 9600, android: 6800},
  },
  {
    key: 'activate',
    label: 'Activated',
    users: {all: 22600, web: 12900, ios: 5900, android: 3800},
  },
  {
    key: 'subscribe',
    label: 'Subscribed',
    users: {all: 9100, web: 5100, ios: 2600, android: 1400},
  },
  {
    key: 'retain',
    label: 'Retained 30d',
    users: {all: 6300, web: 3600, ios: 1850, android: 850},
  },
];

// ============= CONVERSION-OVER-TIME =============

interface TrendPoint {
  t: number;
  label: string;
  signup: number;
  activate: number;
  subscribe: number;
}

// Weekly stage-conversion rates (%). Signup->activate->subscribe.
//
// Shaped as a plausible growth story rather than a smooth ramp, so the chart
// reads like real telemetry: a W7 pricing test lifts paid conversion, a W9-W10
// onboarding regression sinks activation until a fix ships, a W15 acquisition
// campaign spikes signups with low-intent traffic (activation dips as signup
// peaks, and the two series cross), W18 is an outage week that knocks all three
// down together, and W19+ recovers to a net-upward trend.
export const TREND: TrendPoint[] = [
  {t: 0, label: 'W1', signup: 30.1, activate: 52.4, subscribe: 38.2},
  {t: 1, label: 'W2', signup: 31.4, activate: 54.1, subscribe: 36.9},
  {t: 2, label: 'W3', signup: 29.2, activate: 51.2, subscribe: 39.8},
  {t: 3, label: 'W4', signup: 32.6, activate: 55.8, subscribe: 37.1},
  {t: 4, label: 'W5', signup: 28.4, activate: 53.6, subscribe: 40.4},
  {t: 5, label: 'W6', signup: 31.8, activate: 56.2, subscribe: 38.3},
  {t: 6, label: 'W7', signup: 33.5, activate: 54.3, subscribe: 44.6},
  {t: 7, label: 'W8', signup: 30.2, activate: 57.1, subscribe: 42.1},
  {t: 8, label: 'W9', signup: 34.1, activate: 48.9, subscribe: 37.4},
  {t: 9, label: 'W10', signup: 29.6, activate: 46.2, subscribe: 35.2},
  {t: 10, label: 'W11', signup: 32.9, activate: 50.4, subscribe: 38.9},
  {t: 11, label: 'W12', signup: 35.4, activate: 55.6, subscribe: 41.3},
  {t: 12, label: 'W13', signup: 31.1, activate: 57.3, subscribe: 39.2},
  {t: 13, label: 'W14', signup: 33.8, activate: 54.8, subscribe: 42.8},
  {t: 14, label: 'W15', signup: 41.2, activate: 49.6, subscribe: 40.1},
  {t: 15, label: 'W16', signup: 38.6, activate: 47.8, subscribe: 36.4},
  {t: 16, label: 'W17', signup: 30.4, activate: 53.2, subscribe: 39.7},
  {t: 17, label: 'W18', signup: 26.8, activate: 44.1, subscribe: 34.2},
  {t: 18, label: 'W19', signup: 31.9, activate: 51.7, subscribe: 38.1},
  {t: 19, label: 'W20', signup: 34.7, activate: 56.4, subscribe: 41.9},
  {t: 20, label: 'W21', signup: 32.2, activate: 58.2, subscribe: 44.2},
  {t: 21, label: 'W22', signup: 36.1, activate: 55.1, subscribe: 40.6},
  {t: 22, label: 'W23', signup: 33.4, activate: 59.4, subscribe: 43.8},
  {t: 23, label: 'W24', signup: 37.2, activate: 56.8, subscribe: 46.1},
  {t: 24, label: 'W25', signup: 34.9, activate: 60.1, subscribe: 42.7},
  {t: 25, label: 'W26', signup: 38.4, activate: 58.6, subscribe: 45.3},
];

// One row per plotted series, so the chart lines and the legend below it can't
// drift apart — both are rendered from this list.
export const TREND_SERIES = [
  {key: 'signup', name: 'Visit → signup', color: COLORS.blue},
  {key: 'activate', name: 'Signup → activation', color: COLORS.green},
  {key: 'subscribe', name: 'Activation → paid', color: COLORS.orange},
] as const;

// Label every fifth week. Derived from TREND so the axis stays in-domain when
// the fixture grows or shrinks.
const TREND_TICK_STEP = 5;
export const TREND_TICKS = Array.from(
  {length: Math.ceil(TREND.length / TREND_TICK_STEP)},
  (_, i) => i * TREND_TICK_STEP,
);

// ============= COHORT RETENTION =============

interface Cohort {
  label: string;
  size: number;
  // Retention % by week index (week 0 = 100 by definition).
  retention: number[];
}

export const COHORTS: Cohort[] = [
  {
    label: 'Apr 6 – Apr 12',
    size: 4820,
    retention: [100, 62, 48, 41, 37, 34, 32, 31],
  },
  {
    label: 'Apr 13 – Apr 19',
    size: 5140,
    retention: [100, 64, 50, 43, 39, 36, 34],
  },
  {label: 'Apr 20 – Apr 26', size: 5390, retention: [100, 66, 52, 45, 41, 38]},
  {label: 'Apr 27 – May 3', size: 5610, retention: [100, 63, 49, 42, 38]},
  {label: 'May 4 – May 10', size: 5980, retention: [100, 67, 54, 47]},
  {label: 'May 11 – May 17', size: 6240, retention: [100, 69, 56]},
  {label: 'May 18 – May 24', size: 6510, retention: [100, 71]},
  {label: 'May 25 – May 31', size: 6720, retention: [100]},
];

export const MAX_WEEKS = 8;

// Map a retention percentage to a Token color (green = sticky, red = leaky).
export function retentionColor(
  pct: number,
): 'green' | 'teal' | 'yellow' | 'orange' | 'red' {
  if (pct >= 70) {
    return 'green';
  }
  if (pct >= 50) {
    return 'teal';
  }
  if (pct >= 40) {
    return 'yellow';
  }
  if (pct >= 32) {
    return 'orange';
  }
  return 'red';
}

// ============= KPIS =============

interface Kpi {
  key: string;
  label: string;
  value: string;
  delta: number;
  higherIsBetter: boolean;
}

export const KPIS: Record<Segment, Kpi[]> = {
  all: [
    {
      key: 'v2s',
      label: 'Visit → signup',
      value: '32.1%',
      delta: 1.8,
      higherIsBetter: true,
    },
    {
      key: 's2a',
      label: 'Signup → activation',
      value: '54.9%',
      delta: 2.4,
      higherIsBetter: true,
    },
    {
      key: 'a2s',
      label: 'Activation → paid',
      value: '40.3%',
      delta: -1.1,
      higherIsBetter: true,
    },
    {
      key: 'w4',
      label: 'Week-4 retention',
      value: '43.2%',
      delta: 3.6,
      higherIsBetter: true,
    },
  ],
  web: [
    {
      key: 'v2s',
      label: 'Visit → signup',
      value: '30.0%',
      delta: 1.2,
      higherIsBetter: true,
    },
    {
      key: 's2a',
      label: 'Signup → activation',
      value: '52.0%',
      delta: 1.9,
      higherIsBetter: true,
    },
    {
      key: 'a2s',
      label: 'Activation → paid',
      value: '39.5%',
      delta: -0.6,
      higherIsBetter: true,
    },
    {
      key: 'w4',
      label: 'Week-4 retention',
      value: '41.8%',
      delta: 2.9,
      higherIsBetter: true,
    },
  ],
  ios: [
    {
      key: 'v2s',
      label: 'Visit → signup',
      value: '35.2%',
      delta: 2.6,
      higherIsBetter: true,
    },
    {
      key: 's2a',
      label: 'Signup → activation',
      value: '61.5%',
      delta: 3.1,
      higherIsBetter: true,
    },
    {
      key: 'a2s',
      label: 'Activation → paid',
      value: '44.1%',
      delta: 0.8,
      higherIsBetter: true,
    },
    {
      key: 'w4',
      label: 'Week-4 retention',
      value: '47.5%',
      delta: 4.2,
      higherIsBetter: true,
    },
  ],
  android: [
    {
      key: 'v2s',
      label: 'Visit → signup',
      value: '36.8%',
      delta: 2.1,
      higherIsBetter: true,
    },
    {
      key: 's2a',
      label: 'Signup → activation',
      value: '55.9%',
      delta: 1.4,
      higherIsBetter: true,
    },
    {
      key: 'a2s',
      label: 'Activation → paid',
      value: '36.8%',
      delta: -2.3,
      higherIsBetter: true,
    },
    {
      key: 'w4',
      label: 'Week-4 retention',
      value: '38.4%',
      delta: -0.9,
      higherIsBetter: true,
    },
  ],
};

export const SEGMENT_OPTIONS = [
  {value: 'all', label: 'All platforms'},
  {value: 'web', label: 'Web'},
  {value: 'ios', label: 'iOS'},
  {value: 'android', label: 'Android'},
];
