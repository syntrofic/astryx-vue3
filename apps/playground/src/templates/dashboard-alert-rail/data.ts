// Demo data from @astryxdesign/cli, dashboard-alert-rail.
import type {StatusDotVariant} from '@syntrofic/core/StatusDot';

export type TimeWindow = '1h' | '1d' | '7d';
export type Environment = 'production' | 'staging' | 'development';
export type HealthStatus = 'healthy' | 'warning' | 'critical';
type MetricKey = 'p50' | 'p95' | 'p99' | 'useast' | 'uswest' | 'euwest';

type SeriesPoint = Record<MetricKey, number> & {
  t: number;
  label: string;
};

interface WindowSeries {
  points: SeriesPoint[];
  ticks: number[];
  tickLabels: Record<number, string>;
}

export const STATUS_STROKE: Record<HealthStatus, string> = {
  healthy: 'var(--color-text-success)',
  warning: 'var(--color-text-warning)',
  critical: 'var(--color-text-error)',
};

export const STATUS_DOT: Record<HealthStatus, StatusDotVariant> = {
  healthy: 'success',
  warning: 'warning',
  critical: 'error',
};

// Accessible label wherever a StatusDot is the only carrier of state.
export const STATUS_LABEL: Record<HealthStatus, string> = {
  healthy: 'Healthy',
  warning: 'Degraded',
  critical: 'Down',
};

export const SEVERITY_RANK: Record<HealthStatus, number> = {
  critical: 0,
  warning: 1,
  healthy: 2,
};

// ============= DETERMINISTIC TIME-SERIES =============

// Staging and dev carry a fraction of prod's load, and run leaner with it.
export const ENV_FACTOR: Record<Environment, number> = {
  production: 1,
  staging: 0.16,
  development: 0.04,
};

export const ENV_LATENCY_FACTOR: Record<Environment, number> = {
  production: 1,
  staging: 0.82,
  development: 0.7,
};

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

// Pseudo-noise in [0, 1) — a hash, not a PRNG, so every render is identical.
function hashNoise(i: number, seed: number): number {
  const x = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

// Signed jitter in [-1, 1) — the per-sample wobble every real metric carries.
function jitter(i: number, seed: number): number {
  return hashNoise(i, seed) * 2 - 1;
}

// Sparse heavy-tail burst in [0, 1], zero most of the time: metrics sit near
// baseline and occasionally kick rather than wandering smoothly.
function burstAt(i: number, seed: number, rate: number): number {
  const gate = hashNoise(i, seed);
  if (gate < 1 - rate) {
    return 0;
  }
  const t = (gate - (1 - rate)) / rate;
  return t * t;
}

// A diurnal baseline under constant jitter, punctuated by sparse bursts, with a
// sustained latency spike mid-window to match the SEV2 alert in the rail.
function buildWindow(kind: TimeWindow): WindowSeries {
  const config: Record<
    TimeWindow,
    {n: number; stepSec: number; cycles: number}
  > = {
    '1h': {n: 120, stepSec: 30, cycles: 1.2},
    '1d': {n: 144, stepSec: 600, cycles: 2},
    '7d': {n: 168, stepSec: 3600, cycles: 7},
  };
  const {n, stepSec, cycles} = config[kind];
  const points: SeriesPoint[] = [];
  const spikeCenter = Math.round(n * 0.62);
  const spikeWidth = Math.max(3, Math.round(n * 0.05));

  for (let i = 0; i < n; i++) {
    const phase = (i / n) * Math.PI * 2 * cycles;
    const diurnal = Math.sin(phase);
    const diurnal2 = Math.sin(phase + 1.1);
    const diurnal3 = Math.sin(phase + 2.3);

    const dist = Math.abs(i - spikeCenter);
    const spike = dist <= spikeWidth ? (1 - dist / (spikeWidth + 1)) * 170 : 0;

    // A real slowdown hits the whole distribution, hardest at the tail.
    const burst = burstAt(i, 3.1, 0.14);
    const p50 = 46 + 9 * diurnal + spike * 0.15 + burst * 11 + jitter(i, 1) * 4;
    const p95 =
      158 + 38 * diurnal + spike * 0.6 + burst * 58 + jitter(i, 2) * 15;
    const p99 =
      312 + 88 * diurnal + spike * 1.6 + burst * 195 + jitter(i, 3) * 38;

    // Deploys and outages move every region together.
    const pulse = burstAt(i, 7.3, 0.18) - burstAt(i, 9.7, 0.12);
    const useast = 9200 + 2600 * diurnal + pulse * 1500 + jitter(i, 11) * 520;
    const uswest = 6100 + 1500 * diurnal2 + pulse * 900 + jitter(i, 13) * 380;
    const euwest = 3900 + 1200 * diurnal3 + pulse * 620 + jitter(i, 17) * 260;

    const totalMin = Math.floor((i * stepSec) / 60);
    let label: string;
    if (kind === '7d') {
      label = DAY_LABELS[Math.floor(totalMin / (60 * 24)) % 7];
    } else {
      const hh = Math.floor(totalMin / 60) % 24;
      const mm = totalMin % 60;
      label = `${pad2(hh)}:${pad2(mm)}`;
    }

    points.push({
      t: i,
      label,
      p50: Math.round(p50),
      p95: Math.round(p95),
      p99: Math.round(p99),
      useast: Math.round(useast),
      uswest: Math.round(uswest),
      euwest: Math.round(euwest),
    });
  }

  // A fixed handful of ticks, so dense sampling can't crowd the axis.
  const ticks: number[] = [];
  if (kind === '7d') {
    const perDay = Math.round((60 * 60 * 24) / stepSec);
    for (let d = 0; d < 7; d++) {
      ticks.push(d * perDay);
    }
  } else {
    for (let k = 0; k < 6; k++) {
      ticks.push(Math.round((k / 5) * (n - 1)));
    }
  }
  const tickLabels: Record<number, string> = {};
  for (const tk of ticks) {
    tickLabels[tk] = points[Math.min(tk, points.length - 1)]?.label ?? '';
  }

  return {points, ticks, tickLabels};
}

export const SERIES: Record<TimeWindow, WindowSeries> = {
  '1h': buildWindow('1h'),
  '1d': buildWindow('1d'),
  '7d': buildWindow('7d'),
};

// ============= KPI DATA (per environment) =============

interface Kpi {
  key: string;
  label: string;
  value: string;
  status: HealthStatus;
  statusLabel: string;
  delta: string;
  /** Whether the delta direction is a good thing — drives the arrow + color. */
  deltaPositive: boolean;
}

export const KPI_BY_ENV: Record<Environment, Kpi[]> = {
  production: [
    {
      key: 'health',
      label: 'Overall health',
      value: '98.6%',
      status: 'healthy',
      statusLabel: 'Healthy',
      delta: '+0.3%',
      deltaPositive: true,
    },
    {
      key: 'error',
      label: 'Error rate',
      value: '1.84%',
      status: 'warning',
      statusLabel: 'Elevated',
      delta: '+0.9%',
      deltaPositive: false,
    },
    {
      key: 'latency',
      label: 'p99 latency',
      value: '512 ms',
      status: 'warning',
      statusLabel: 'Above target',
      delta: '+84 ms',
      deltaPositive: false,
    },
    {
      key: 'availability',
      label: 'Availability',
      value: '99.98%',
      status: 'healthy',
      statusLabel: 'Operational',
      delta: '+0.01%',
      deltaPositive: true,
    },
  ],
  staging: [
    {
      key: 'health',
      label: 'Overall health',
      value: '99.4%',
      status: 'healthy',
      statusLabel: 'Healthy',
      delta: '+0.1%',
      deltaPositive: true,
    },
    {
      key: 'error',
      label: 'Error rate',
      value: '0.42%',
      status: 'healthy',
      statusLabel: 'Nominal',
      delta: '-0.2%',
      deltaPositive: true,
    },
    {
      key: 'latency',
      label: 'p99 latency',
      value: '338 ms',
      status: 'healthy',
      statusLabel: 'Within target',
      delta: '-12 ms',
      deltaPositive: true,
    },
    {
      key: 'availability',
      label: 'Availability',
      value: '99.95%',
      status: 'healthy',
      statusLabel: 'Operational',
      delta: '0.00%',
      deltaPositive: true,
    },
  ],
  development: [
    {
      key: 'health',
      label: 'Overall health',
      value: '96.1%',
      status: 'warning',
      statusLabel: 'Flaky',
      delta: '-1.8%',
      deltaPositive: false,
    },
    {
      key: 'error',
      label: 'Error rate',
      value: '3.10%',
      status: 'critical',
      statusLabel: 'High',
      delta: '+1.4%',
      deltaPositive: false,
    },
    {
      key: 'latency',
      label: 'p99 latency',
      value: '274 ms',
      status: 'healthy',
      statusLabel: 'Within target',
      delta: '-30 ms',
      deltaPositive: true,
    },
    {
      key: 'availability',
      label: 'Availability',
      value: '99.20%',
      status: 'warning',
      statusLabel: 'Degraded',
      delta: '-0.6%',
      deltaPositive: false,
    },
  ],
};

// 120 samples per KPI, tail-sliced to the active window so it ends "now".
export const SPARKLINES: Record<string, number[]> = {
  // prettier-ignore
  health: [97.6, 97.6, 97.7, 97.6, 98, 97.4, 96.5, 97.3, 97.3, 97, 97, 97.6, 96.8, 97.2, 91.7, 92.2, 95, 96.3, 96.5, 96.4, 96.8, 95.9, 96.7, 96.7, 96.4, 97.1, 97, 97, 96.1, 96.7, 96, 95.7, 96.9, 97.3, 96.1, 95.8, 96.9, 96.2, 96.6, 96.7, 97.2, 92.7, 96.5, 97.2, 96.5, 95.8, 96, 97.4, 96.8, 96.9, 96.4, 96.9, 97.3, 96.2, 97.3, 96.2, 97, 97.3, 89.5, 90.1, 91.8, 95.1, 96.4, 97.7, 97.2, 97.8, 97, 97.5, 97.1, 98, 96.8, 96.8, 97.7, 97.7, 96.8, 97.2, 93.2, 95.3, 97.2, 97.7, 97.3, 98.2, 97.6, 97.3, 97, 97.4, 96.5, 98, 96.9, 97.1, 96.5, 96.4, 97.6, 87.4, 90, 94.1, 97.1, 97.1, 97.5, 97.6, 96.9, 96.9, 96.8, 96.5, 95.8, 96.7, 96.7, 97.2, 91.7, 91.5, 92.3, 95.3, 96.9, 97.4, 96.8, 97.9, 97.5, 98.3, 97.9, 98.6],
  // prettier-ignore
  error: [0.62, 0.64, 0.98, 0.82, 0.86, 0.83, 1.02, 1.29, 1.24, 2.41, 1.57, 0.96, 0.91, 1.43, 1.36, 1.16, 1.33, 0.95, 1.18, 1.3, 1.48, 1.05, 1.41, 1.06, 1.03, 1.36, 1, 3.71, 2.85, 1.7, 1.41, 1.29, 1.35, 1.35, 1.19, 1.27, 1.2, 0.91, 0.95, 1.06, 1.26, 1.28, 1.19, 1.09, 2.21, 1.52, 0.83, 0.94, 1.17, 0.81, 1.11, 1.24, 1.18, 0.76, 1.09, 1.08, 1.22, 1.02, 1, 5.18, 4.39, 3.74, 2.23, 1, 1.3, 1.53, 1.42, 1.16, 1.18, 1.52, 1.45, 1.34, 3.13, 2.1, 1.66, 1.74, 1.69, 1.33, 1.43, 1.73, 1.73, 1.51, 1.63, 1.55, 1.56, 1.74, 2, 1.46, 5.44, 4.33, 2.3, 1.99, 1.77, 1.82, 1.98, 1.86, 1.88, 1.51, 1.42, 1.82, 1.71, 3.88, 2.22, 1.72, 1.65, 1.64, 1.42, 1.69, 1.39, 1.81, 1.66, 1.3, 1.32, 1.75, 6.22, 5.03, 2.35, 1.39, 1.25, 1.84],
  // prettier-ignore
  latency: [322, 371, 287, 357, 313, 353, 320, 617, 421, 363, 377, 399, 350, 401, 421, 420, 430, 365, 401, 797, 635, 477, 365, 412, 380, 421, 380, 411, 393, 401, 436, 378, 376, 569, 389, 419, 417, 342, 347, 376, 385, 347, 393, 328, 328, 367, 304, 871, 812, 707, 411, 317, 316, 367, 331, 320, 354, 349, 326, 309, 323, 631, 396, 306, 295, 293, 355, 334, 324, 372, 1012, 850, 489, 355, 324, 346, 353, 406, 365, 362, 377, 348, 437, 423, 664, 437, 397, 413, 402, 427, 404, 438, 491, 479, 447, 500, 440, 903, 776, 555, 476, 506, 439, 461, 502, 496, 485, 474, 470, 503, 1198, 1080, 930, 609, 456, 507, 426, 451, 427, 512],
  // prettier-ignore
  availability: [99.891, 99.956, 99.885, 99.964, 99.882, 99.92, 99.696, 99.897, 99.913, 99.948, 99.918, 99.942, 99.921, 99.928, 99.94, 99.902, 99.551, 99.853, 99.853, 99.891, 99.887, 99.926, 99.912, 99.911, 99.739, 99.873, 99.877, 99.85, 99.844, 99.895, 99.854, 99.851, 99.912, 99.426, 99.593, 99.821, 99.851, 99.928, 99.767, 99.852, 99.854, 99.866, 99.87, 99.929, 99.856, 99.925, 99.672, 99.882, 99.926, 99.865, 99.944, 99.941, 99.807, 99.91, 99.892, 99.922, 99.937, 99.338, 99.491, 99.743, 99.925, 99.871, 99.95, 99.909, 99.949, 99.687, 99.844, 99.911, 99.93, 99.882, 99.894, 99.536, 99.833, 99.867, 99.927, 99.88, 99.883, 99.926, 99.895, 99.653, 99.827, 99.906, 99.941, 99.893, 99.863, 99.916, 99.781, 99.885, 99.846, 99.896, 99.876, 99.485, 99.534, 99.738, 99.832, 99.241, 99.321, 99.422, 99.698, 99.828, 99.824, 99.837, 99.828, 99.61, 99.761, 99.878, 99.843, 99.845, 99.529, 99.75, 99.838, 99.83, 99.423, 99.728, 99.817, 99.827, 99.811, 99.871, 99.925, 99.98],
};

// ============= DRILL-DOWN ROWS =============

export interface HostRow {
  id: string;
  service: string;
  environment: Environment;
  region: string;
  instances: number;
  rpm: number;
  errorRate: number;
  p99: number;
  status: HealthStatus;
}

export const HOST_ROWS: HostRow[] = [
  {
    id: '1',
    service: 'checkout-api',
    environment: 'production',
    region: 'us-east-1',
    instances: 24,
    rpm: 9240,
    errorRate: 2.1,
    p99: 512,
    status: 'warning',
  },
  {
    id: '2',
    service: 'checkout-api',
    environment: 'production',
    region: 'us-west-2',
    instances: 18,
    rpm: 6110,
    errorRate: 0.3,
    p99: 214,
    status: 'healthy',
  },
  {
    id: '3',
    service: 'checkout-api',
    environment: 'production',
    region: 'eu-west-1',
    instances: 12,
    rpm: 3980,
    errorRate: 0.4,
    p99: 236,
    status: 'healthy',
  },
  {
    id: '4',
    service: 'search-indexer',
    environment: 'production',
    region: 'us-east-1',
    instances: 16,
    rpm: 4120,
    errorRate: 5.8,
    p99: 1180,
    status: 'critical',
  },
  {
    id: '5',
    service: 'search-indexer',
    environment: 'production',
    region: 'ap-southeast-1',
    instances: 8,
    rpm: 2040,
    errorRate: 0.9,
    p99: 342,
    status: 'healthy',
  },
  {
    id: '6',
    service: 'payments',
    environment: 'production',
    region: 'us-east-1',
    instances: 20,
    rpm: 5310,
    errorRate: 0.2,
    p99: 188,
    status: 'healthy',
  },
  {
    id: '7',
    service: 'payments',
    environment: 'production',
    region: 'eu-west-1',
    instances: 10,
    rpm: 2760,
    errorRate: 0.2,
    p99: 205,
    status: 'healthy',
  },
  {
    id: '8',
    service: 'edge-cdn',
    environment: 'production',
    region: 'eu-west-1',
    instances: 30,
    rpm: 14820,
    errorRate: 1.6,
    p99: 402,
    status: 'warning',
  },
  {
    id: '9',
    service: 'auth',
    environment: 'production',
    region: 'us-west-2',
    instances: 14,
    rpm: 4530,
    errorRate: 0.1,
    p99: 96,
    status: 'healthy',
  },
  {
    id: '10',
    service: 'notifications',
    environment: 'production',
    region: 'ap-southeast-1',
    instances: 6,
    rpm: 1210,
    errorRate: 0.5,
    p99: 268,
    status: 'healthy',
  },
  {
    id: '11',
    service: 'checkout-api',
    environment: 'staging',
    region: 'us-east-1',
    instances: 3,
    rpm: 420,
    errorRate: 0.4,
    p99: 198,
    status: 'healthy',
  },
  {
    id: '12',
    service: 'search-indexer',
    environment: 'staging',
    region: 'us-east-1',
    instances: 2,
    rpm: 180,
    errorRate: 1.1,
    p99: 356,
    status: 'warning',
  },
  {
    id: '13',
    service: 'checkout-api',
    environment: 'development',
    region: 'us-west-2',
    instances: 1,
    rpm: 44,
    errorRate: 3.2,
    p99: 274,
    status: 'warning',
  },
  {
    id: '14',
    service: 'auth',
    environment: 'development',
    region: 'us-west-2',
    instances: 1,
    rpm: 38,
    errorRate: 6.4,
    p99: 512,
    status: 'critical',
  },
];

// ============= ALERTS =============

type AlertState = 'firing' | 'acknowledged' | 'resolved';

interface Alert {
  id: string;
  severity: HealthStatus;
  title: string;
  service: string;
  at: string;
  state: AlertState;
}

export const ALERT_STATE_TOKEN: Record<
  AlertState,
  {label: string; color: 'red' | 'yellow' | 'green'}
> = {
  firing: {label: 'Firing', color: 'red'},
  acknowledged: {label: 'Ack', color: 'yellow'},
  resolved: {label: 'Resolved', color: 'green'},
};

export const ALERTS: Alert[] = [
  {
    id: 'AL-8842',
    severity: 'critical',
    title: 'search-indexer 5xx rate above 5%',
    service: 'search-indexer · us-east-1',
    at: '2026-06-30T21:14:00Z',
    state: 'firing',
  },
  {
    id: 'AL-8841',
    severity: 'warning',
    title: 'checkout-api p99 latency above 500ms',
    service: 'checkout-api · us-east-1',
    at: '2026-06-30T21:02:00Z',
    state: 'firing',
  },
  {
    id: 'AL-8840',
    severity: 'warning',
    title: 'edge-cdn cache hit ratio degraded',
    service: 'edge-cdn · eu-west-1',
    at: '2026-06-30T20:41:00Z',
    state: 'acknowledged',
  },
  {
    id: 'AL-8839',
    severity: 'critical',
    title: 'auth error rate spike in dev cluster',
    service: 'auth · us-west-2',
    at: '2026-06-30T20:18:00Z',
    state: 'acknowledged',
  },
  {
    id: 'AL-8838',
    severity: 'warning',
    title: 'notifications queue depth climbing',
    service: 'notifications · ap-southeast-1',
    at: '2026-06-30T19:55:00Z',
    state: 'firing',
  },
  {
    id: 'AL-8837',
    severity: 'warning',
    title: 'payments settlement job heartbeat missed',
    service: 'payments · us-east-1',
    at: '2026-06-30T18:30:00Z',
    state: 'resolved',
  },
];

export const ALERT_ORDER: AlertState[] = ['firing', 'acknowledged', 'resolved'];

// ============= SHARED CHART PIECES =============

interface ChartLine {
  key: MetricKey;
  name: string;
  color: string;
}

const BLUE = 'var(--color-data-categorical-blue, #0171E3)';
const ORANGE = 'var(--color-data-categorical-orange, #EB6E00)';
const PURPLE = 'var(--color-data-categorical-purple, #6B1EFD)';
const TEAL = 'var(--color-data-categorical-teal, #08A3A3)';

export const LATENCY_LINES: ChartLine[] = [
  {key: 'p50', name: 'p50', color: BLUE},
  {key: 'p95', name: 'p95', color: ORANGE},
  {key: 'p99', name: 'p99', color: PURPLE},
];

export const TRAFFIC_LINES: ChartLine[] = [
  {key: 'useast', name: 'us-east-1', color: BLUE},
  {key: 'uswest', name: 'us-west-2', color: TEAL},
  {key: 'euwest', name: 'eu-west-1', color: ORANGE},
];

export const UPTIME_DAYS = 90;

type UptimeStatus = 'operational' | 'degraded' | 'down';

// Mirrors `uptimeStyles` below — the legend needs values, the bars need static
// StyleX rules. Keep the two in sync by hand.
export const UPTIME_COLOR: Record<UptimeStatus, string> = {
  operational: 'var(--color-success, #0D8626)',
  degraded: 'var(--color-warning, #E9AF08)',
  down: 'var(--color-error, #E3193B)',
};

export const UPTIME_LABEL: Record<UptimeStatus, string> = {
  operational: 'Operational',
  degraded: 'Partial degradation',
  down: 'Downtime',
};

export const UPTIME_ORDER: UptimeStatus[] = ['operational', 'degraded', 'down'];

// Percentage of the day served — a down day is a partial outage, not 24h lost.
const DAY_UPTIME: Record<UptimeStatus, number> = {
  operational: 100,
  degraded: 98.4,
  down: 82,
};

// How much rougher each environment's history runs than production's.
const UPTIME_ENV_RISK: Record<Environment, number> = {
  production: 1,
  staging: 1.6,
  development: 3,
};

// An unhealthy service didn't get there in a day; its record reads worse.
const UPTIME_STATUS_RISK: Record<HealthStatus, number> = {
  healthy: 1,
  warning: 3.5,
  critical: 7,
};

// The strip's last bar has to agree with what the rest of the page reports.
const UPTIME_TODAY: Record<HealthStatus, UptimeStatus> = {
  healthy: 'operational',
  warning: 'degraded',
  critical: 'down',
};

interface ServiceUptime {
  service: string;
  status: HealthStatus;
  days: UptimeStatus[];
  uptime: number;
  degradedDays: number;
  downDays: number;
}

// Stable per service, so a history doesn't reshuffle as the roster is filtered.
function seedForService(service: string): number {
  let h = 7;
  for (let i = 0; i < service.length; i++) {
    h = (h * 31 + service.charCodeAt(i)) % 9973;
  }
  return h;
}

export function buildUptime(
  service: string,
  environment: Environment,
  status: HealthStatus,
): ServiceUptime {
  const seed = seedForService(service);
  const risk = UPTIME_ENV_RISK[environment] * UPTIME_STATUS_RISK[status];

  // Fixed quotas rather than a per-day coin flip: over 90 draws the variance of
  // independent rolls swamps the risk signal. The ±40% wobble keeps same-status
  // peers from rendering identically without reordering the bands.
  const downWobble = 0.6 + 0.8 * hashNoise(seed, 3.7);
  const degradedWobble = 0.6 + 0.8 * hashNoise(seed, 5.9);
  const downCount = Math.round(
    UPTIME_DAYS * Math.min(0.09, 0.005 * risk) * downWobble,
  );
  const degradedCount = Math.round(
    UPTIME_DAYS * Math.min(0.32, 0.02 * risk) * degradedWobble,
  );

  const ranked = [...Array(UPTIME_DAYS).keys()].sort(
    (a, b) => hashNoise(b, seed) - hashNoise(a, seed),
  );
  const days: UptimeStatus[] = new Array(UPTIME_DAYS).fill('operational');
  for (let k = 0; k < downCount; k++) {
    days[ranked[k]] = 'down';
  }
  for (let k = downCount; k < downCount + degradedCount; k++) {
    days[ranked[k]] = 'degraded';
  }
  days[UPTIME_DAYS - 1] = UPTIME_TODAY[status];

  // Per-service, not per-day: a per-day wobble averages out to the same figure
  // for every service, leaving equal-quota peers showing an identical number.
  const cleanDay = DAY_UPTIME.operational - 0.02 - hashNoise(seed, 11.3) * 0.06;

  let served = 0;
  let degradedDays = 0;
  let downDays = 0;
  for (let i = 0; i < UPTIME_DAYS; i++) {
    const day = days[i];
    if (day === 'operational') {
      served += cleanDay - hashNoise(i, seed + 1) * 0.02;
    } else {
      served += DAY_UPTIME[day];
      if (day === 'degraded') {
        degradedDays++;
      } else {
        downDays++;
      }
    }
  }

  return {
    service,
    status,
    days,
    uptime: served / UPTIME_DAYS,
    degradedDays,
    downDays,
  };
}

// Index 0 is the oldest day, UPTIME_DAYS - 1 is today.
export function dayLabel(i: number): string {
  const ago = UPTIME_DAYS - 1 - i;
  if (ago === 0) {
    return 'Today';
  }
  return ago === 1 ? 'Yesterday' : `${ago} days ago`;
}

export const ENV_OPTIONS = [
  {value: 'production', label: 'Production'},
  {value: 'staging', label: 'Staging'},
  {value: 'development', label: 'Development'},
];

export const REGION_OPTIONS = [
  {value: 'all', label: 'All regions'},
  {value: 'us-east-1', label: 'us-east-1'},
  {value: 'us-west-2', label: 'us-west-2'},
  {value: 'eu-west-1', label: 'eu-west-1'},
  {value: 'ap-southeast-1', label: 'ap-southeast-1'},
];

// Layout height="fill" is height:100%, which needs a definite height the host's
// <html>/<body> don't set. Without this the rail grows instead of scrolling.

export const SPARK_LEN: Record<TimeWindow, number> = {'1h': 60, '1d': 90, '7d': 120};
