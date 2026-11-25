// Demo data from @astryxdesign/cli, dashboard-comparison.
export type Segment = 'all' | 'new' | 'returning';
export type DateRange = '7d' | '30d' | '90d';
export type DeviceFilter = 'all' | 'mobile' | 'desktop' | 'tablet';

// Period-over-period change, in percent: day, week, month, and year.
interface Deltas {
  dd: number;
  ww: number;
  mm: number;
  yy: number;
}

// One point of a sparkline, pre-shaped for recharts so the fixtures do the
// work once at module load instead of on every render of every card.
interface SparkPoint {
  i: number;
  v: number;
}

interface Metric {
  key: string;
  label: string;
  value: string;
  // Whether a rising value is good (engagement) or bad (bounce rate).
  higherIsBetter: boolean;
  deltas: Deltas;
  spark: SparkPoint[];
}

// ============= COLORS (design tokens w/ hex fallbacks) =============

export const COLORS = {
  blue: 'var(--color-data-categorical-blue, #0171E3)',
  green: 'var(--color-data-categorical-green, #0B991F)',
  orange: 'var(--color-data-categorical-orange, #EB6E00)',
  purple: 'var(--color-data-categorical-purple, #6B1EFD)',
  teal: 'var(--color-data-categorical-teal, #08A3A3)',
  neutral: 'var(--color-data-neutral, #8494A3)',
};

const TREND_DAYS = 90;

// Hash-based noise in [0, 1) — deterministic, so previews never shift.
// Shared by the metric sparklines and the active-users trend below.
function noise(i: number, seed: number): number {
  const x = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

// Build a stable but spiky sparkline series: a trend line, a weekly rhythm, a
// mean-reverting drift, per-point jitter, and the occasional outlier burst.
function spark(seed: number, trend: number): SparkPoint[] {
  const out: SparkPoint[] = [];
  let drift = 0;
  for (let i = 0; i < TREND_DAYS; i++) {
    const base = 50 + (trend * i * 24) / TREND_DAYS;
    const weekly = Math.sin((i * Math.PI * 2) / 7 + seed) * 2.5;
    drift = drift * 0.72 + (noise(i, seed) - 0.5) * 7;
    const jitter = (noise(i, seed + 17) - 0.5) * 8;
    const burst =
      noise(i, seed + 91) > 0.9 ? (noise(i, seed + 43) - 0.4) * 20 : 0;
    out.push({i, v: Math.round(base + weekly + drift + jitter + burst)});
  }
  return out;
}

// ============= OVERVIEW METRICS =============

export const OVERVIEW_METRICS: Metric[] = [
  {
    key: 'active-users',
    label: 'Active users',
    value: '1.28M',
    higherIsBetter: true,
    deltas: {dd: 0.4, ww: 2.1, mm: 6.4, yy: 18.2},
    spark: spark(1, 1.1),
  },
  {
    key: 'new-users',
    label: 'New users',
    value: '184.2K',
    higherIsBetter: true,
    deltas: {dd: 1.2, ww: 3.8, mm: 9.1, yy: 24.6},
    spark: spark(2, 1.4),
  },
  {
    key: 'sessions',
    label: 'Sessions',
    value: '4.62M',
    higherIsBetter: true,
    deltas: {dd: 0.2, ww: 1.4, mm: 5.2, yy: 15.9},
    spark: spark(3, 0.9),
  },
  {
    key: 'avg-session',
    label: 'Avg. session',
    value: '6m 42s',
    higherIsBetter: true,
    deltas: {dd: -0.3, ww: 0.8, mm: 2.1, yy: -4.3},
    spark: spark(4, 0.3),
  },
  {
    key: 'pages-session',
    label: 'Pages / session',
    value: '5.3',
    higherIsBetter: true,
    deltas: {dd: 0.1, ww: -0.6, mm: 1.2, yy: 3.7},
    spark: spark(5, 0.4),
  },
  {
    key: 'bounce',
    label: 'Bounce rate',
    value: '38.6%',
    higherIsBetter: false,
    deltas: {dd: -0.2, ww: -1.1, mm: -2.4, yy: -6.8},
    spark: spark(6, -0.5),
  },
  {
    key: 'dau-mau',
    label: 'DAU / MAU',
    value: '52.1%',
    higherIsBetter: true,
    deltas: {dd: 0.3, ww: 1.0, mm: 3.2, yy: 8.4},
    spark: spark(7, 0.7),
  },
  {
    key: 'conversion',
    label: 'Conversion rate',
    value: '3.84%',
    higherIsBetter: true,
    deltas: {dd: -0.1, ww: 0.9, mm: 2.6, yy: 11.2},
    spark: spark(8, 0.6),
  },
  {
    key: 'activation',
    label: 'Activation rate',
    value: '61.4%',
    higherIsBetter: true,
    deltas: {dd: 0.2, ww: 1.3, mm: 4.1, yy: 12.7},
    spark: spark(9, 0.8),
  },
  {
    key: 'retention-30',
    label: '30-day retention',
    value: '27.4%',
    higherIsBetter: true,
    deltas: {dd: 0.1, ww: -0.4, mm: 1.8, yy: 5.3},
    spark: spark(10, -0.3),
  },
  {
    key: 'churn',
    label: 'Churn rate',
    value: '4.7%',
    higherIsBetter: false,
    deltas: {dd: -0.1, ww: -0.5, mm: -1.3, yy: -3.9},
    spark: spark(11, -0.6),
  },
  {
    key: 'load-time',
    label: 'Avg. load time',
    value: '1.4s',
    higherIsBetter: false,
    deltas: {dd: 0.2, ww: 0.6, mm: -2.2, yy: -8.1},
    spark: spark(12, 0.35),
  },
];

// Active-users trend: the desktop/mobile/tablet split across TREND_DAYS.
// Weekends swing traffic from desktop to mobile, and each day carries its own
// jitter plus the occasional spike, so the series reads like real telemetry.
export const ACTIVE_TREND = (() => {
  const out: {
    t: number;
    label: string;
    desktop: number;
    mobile: number;
    tablet: number;
  }[] = [];
  for (let i = 0; i < TREND_DAYS; i++) {
    const weekend = i % 7 === 5 || i % 7 === 6;
    const spike = noise(i, 61) > 0.88 ? 1 : 0;
    // Slopes are expressed as total drift across the window, so the shape
    // holds if TREND_DAYS changes.
    out.push({
      t: i,
      label: `Day ${i + 1}`,
      desktop: Math.round(
        520 +
          (i * 90) / TREND_DAYS +
          (weekend ? -110 : 20) +
          (noise(i, 11) - 0.5) * 80,
      ),
      mobile: Math.round(
        680 +
          (i * 150) / TREND_DAYS +
          (weekend ? 85 : -15) +
          (noise(i, 23) - 0.5) * 125 +
          spike * 130,
      ),
      tablet: Math.round(
        140 + (weekend ? 24 : -5) + (noise(i, 37) - 0.5) * 40 + spike * 18,
      ),
    });
  }
  return out;
})();

// Four evenly spaced labels (roughly month boundaries), derived so the axis
// stays readable if TREND_DAYS changes.
const ACTIVE_TICK_COUNT = 4;
export const ACTIVE_TICKS = Array.from({length: ACTIVE_TICK_COUNT}, (_, i) =>
  Math.round((i * (TREND_DAYS - 1)) / (ACTIVE_TICK_COUNT - 1)),
);

// ============= DEMOGRAPHICS =============

interface BreakdownSegment {
  label: string;
  value: number;
  color: string;
}

export const AGE_DATA: BreakdownSegment[] = [
  {label: '18–24', value: 26, color: COLORS.blue},
  {label: '25–34', value: 34, color: COLORS.teal},
  {label: '35–44', value: 21, color: COLORS.green},
  {label: '45–54', value: 12, color: COLORS.orange},
  {label: '55+', value: 7, color: COLORS.neutral},
];

export const GENDER_DATA: BreakdownSegment[] = [
  {label: 'Female', value: 48, color: COLORS.purple},
  {label: 'Male', value: 46, color: COLORS.blue},
  {label: 'Other / undisclosed', value: 6, color: COLORS.neutral},
];

export const DEVICE_DATA: BreakdownSegment[] = [
  {label: 'Mobile', value: 58, color: COLORS.blue},
  {label: 'Desktop', value: 34, color: COLORS.teal},
  {label: 'Tablet', value: 8, color: COLORS.orange},
];

export interface AcqRow extends Record<string, unknown> {
  id: string;
  channel: string;
  users: number;
  share: number;
  delta: number;
}

export const ACQUISITION: AcqRow[] = [
  {id: 'a1', channel: 'Organic search', users: 486200, share: 38, delta: 4.2},
  {id: 'a2', channel: 'Direct', users: 295400, share: 23, delta: 1.1},
  {id: 'a3', channel: 'Social', users: 217800, share: 17, delta: 8.6},
  {id: 'a4', channel: 'Referral', users: 141900, share: 11, delta: -2.3},
  {id: 'a5', channel: 'Email', users: 89200, share: 7, delta: 3.4},
  {id: 'a6', channel: 'Paid ads', users: 51300, share: 4, delta: -1.8},
];

export const ACQ_MAX = Math.max(...ACQUISITION.map(a => a.users));

// ============= FILTER OPTIONS =============

export const RANGE_OPTIONS = [
  {value: '7d', label: 'Last 7 days'},
  {value: '30d', label: 'Last 30 days'},
  {value: '90d', label: 'Last 90 days'},
];
export const SEGMENT_OPTIONS = [
  {value: 'all', label: 'All users'},
  {value: 'new', label: 'New users'},
  {value: 'returning', label: 'Returning users'},
];
export const DEVICE_OPTIONS = [
  {value: 'all', label: 'All devices'},
  {value: 'mobile', label: 'Mobile'},
  {value: 'desktop', label: 'Desktop'},
  {value: 'tablet', label: 'Tablet'},
];

export function formatNumber(n: number): string {
  return n.toLocaleString('en-US');
}
