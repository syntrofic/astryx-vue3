// Copyright (c) Meta Platforms, Inc. and affiliates.

export type Modality = 'text' | 'image' | 'audio' | 'video' | 'document';

export const MODALITY_ORDER: Modality[] = [
  'text',
  'image',
  'audio',
  'video',
  'document',
];

export const MODALITY_LABEL: Record<Modality, string> = {
  text: 'Text',
  image: 'Image',
  audio: 'Audio',
  video: 'Video',
  document: 'Document',
};

/** One model's specs, stated once. Every cell in the table derives from here. */
export interface Model {
  id: string;
  name: string;
  provider: string;
  /** Context window in tokens. */
  context: number;
  /** Maximum tokens in a single response. */
  maxOutput: number;
  cutoff: string;
  inputModalities: Modality[];
  outputModalities: Modality[];
  hasOpenWeights: boolean;
  /** USD per million input tokens. */
  inputPrice: number;
  /** USD per million output tokens. */
  outputPrice: number;
  /** USD per million cached input tokens. */
  cachedPrice: number;
  /** Output tokens per second, median. */
  speed: number;
  /** Time to first token, seconds. */
  latency: number;
  mmlu: number;
  humanEval: number;
  math: number;
  /** Requests per minute at the default tier. */
  rateLimit: number;
  hasStreaming: boolean;
  hasTools: boolean;
  hasFineTuning: boolean;
}

export const MODELS: Model[] = [
  {
    id: 'atlas-4-flash',
    name: 'Atlas 4 Flash',
    provider: 'Northwind',
    context: 1_000_000,
    maxOutput: 65_536,
    cutoff: 'Mar 2026',
    inputModalities: ['text', 'image'],
    outputModalities: ['text'],
    hasOpenWeights: false,
    inputPrice: 0.1,
    outputPrice: 0.4,
    cachedPrice: 0.025,
    speed: 186,
    latency: 0.28,
    mmlu: 78.4,
    humanEval: 84.1,
    math: 71.2,
    rateLimit: 4_000,
    hasStreaming: true,
    hasTools: true,
    hasFineTuning: true,
  },
  {
    id: 'atlas-4-pro',
    name: 'Atlas 4 Pro',
    provider: 'Northwind',
    context: 2_000_000,
    maxOutput: 131_072,
    cutoff: 'Mar 2026',
    inputModalities: ['text', 'image', 'audio', 'document'],
    outputModalities: ['text', 'audio'],
    hasOpenWeights: false,
    inputPrice: 1.25,
    outputPrice: 5.0,
    cachedPrice: 0.31,
    speed: 74,
    latency: 0.62,
    mmlu: 88.7,
    humanEval: 93.4,
    math: 89.1,
    rateLimit: 1_000,
    hasStreaming: true,
    hasTools: true,
    hasFineTuning: false,
  },
  {
    id: 'meridian-2-5-flash',
    name: 'Meridian 2.5 Flash',
    provider: 'Calder Labs',
    context: 1_048_576,
    maxOutput: 8_192,
    cutoff: 'Jan 2026',
    inputModalities: ['text', 'image', 'video'],
    outputModalities: ['text'],
    hasOpenWeights: false,
    inputPrice: 0.075,
    outputPrice: 0.3,
    cachedPrice: 0.019,
    speed: 214,
    latency: 0.24,
    mmlu: 76.9,
    humanEval: 81.7,
    math: 68.4,
    rateLimit: 2_000,
    hasStreaming: true,
    hasTools: true,
    hasFineTuning: true,
  },
  {
    id: 'meridian-2-5-pro',
    name: 'Meridian 2.5 Pro',
    provider: 'Calder Labs',
    context: 2_097_152,
    maxOutput: 65_536,
    cutoff: 'Jan 2026',
    inputModalities: ['text', 'image', 'audio', 'video', 'document'],
    outputModalities: ['text', 'image', 'audio'],
    hasOpenWeights: false,
    inputPrice: 1.25,
    outputPrice: 10.0,
    cachedPrice: 0.31,
    speed: 62,
    latency: 0.71,
    mmlu: 89.3,
    humanEval: 92.8,
    math: 91.6,
    rateLimit: 360,
    hasStreaming: true,
    hasTools: true,
    hasFineTuning: false,
  },
  {
    id: 'orion-mini-3',
    name: 'Orion Mini 3',
    provider: 'Halcyon',
    context: 262_144,
    maxOutput: 32_768,
    cutoff: 'Nov 2025',
    inputModalities: ['text'],
    outputModalities: ['text'],
    hasOpenWeights: true,
    inputPrice: 0.05,
    outputPrice: 0.2,
    cachedPrice: 0.012,
    speed: 248,
    latency: 0.19,
    mmlu: 71.2,
    humanEval: 74.6,
    math: 58.9,
    rateLimit: 8_000,
    hasStreaming: true,
    hasTools: true,
    hasFineTuning: true,
  },
  {
    id: 'orion-3-ultra',
    name: 'Orion 3 Ultra',
    provider: 'Halcyon',
    context: 524_288,
    maxOutput: 65_536,
    cutoff: 'Nov 2025',
    inputModalities: ['text', 'image', 'document'],
    outputModalities: ['text', 'image'],
    hasOpenWeights: true,
    inputPrice: 0.9,
    outputPrice: 2.7,
    cachedPrice: 0.22,
    speed: 96,
    latency: 0.48,
    mmlu: 85.1,
    humanEval: 89.2,
    math: 82.3,
    rateLimit: 1_200,
    hasStreaming: true,
    hasTools: true,
    hasFineTuning: true,
  },
  {
    id: 'kestrel-v4-turbo',
    name: 'Kestrel V4 Turbo',
    provider: 'Sable AI',
    context: 400_000,
    maxOutput: 16_384,
    cutoff: 'Feb 2026',
    inputModalities: ['text', 'image', 'document'],
    outputModalities: ['text'],
    hasOpenWeights: false,
    inputPrice: 0.3,
    outputPrice: 1.2,
    cachedPrice: 0.075,
    speed: 142,
    latency: 0.33,
    mmlu: 82.6,
    humanEval: 87.3,
    math: 77.8,
    rateLimit: 3_000,
    hasStreaming: true,
    hasTools: true,
    hasFineTuning: false,
  },
  {
    id: 'kestrel-v4-lite',
    name: 'Kestrel V4 Lite',
    provider: 'Sable AI',
    context: 128_000,
    maxOutput: 8_192,
    cutoff: 'Feb 2026',
    inputModalities: ['text'],
    outputModalities: ['text'],
    hasOpenWeights: false,
    inputPrice: 0.04,
    outputPrice: 0.16,
    cachedPrice: 0.01,
    speed: 265,
    latency: 0.17,
    mmlu: 68.4,
    humanEval: 70.1,
    math: 54.2,
    rateLimit: 10_000,
    hasStreaming: true,
    hasTools: false,
    hasFineTuning: false,
  },
];

export const MODEL_BY_ID = new Map(MODELS.map(model => [model.id, model]));

export const DEFAULT_SLOTS = [
  'atlas-4-flash',
  'meridian-2-5-flash',
  'kestrel-v4-turbo',
];

/** Below two columns there is nothing left to compare against. */
export const MIN_SLOTS = 2;

// ============= FORMATTING =============

// Pinned locale keeps the rendered output identical in every environment.
export const decimal = new Intl.NumberFormat('en-US', {maximumFractionDigits: 1});
export const whole = new Intl.NumberFormat('en-US', {maximumFractionDigits: 0});
const compact = new Intl.NumberFormat('en-US', {
  notation: 'compact',
  maximumFractionDigits: 2,
});
const price = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 3,
});

// ============= CRITERIA =============

type GroupKey =
  | 'Overview'
  | 'Pricing'
  | 'Performance'
  | 'Availability'
  | 'Benchmarks'
  | 'Limits';

// Availability sits with performance rather than after the benchmarks: whether
// a service stayed up is an operational fact about running it, and it belongs
// beside speed and latency instead of below the leaderboard scores.
export const GROUP_ORDER: GroupKey[] = [
  'Overview',
  'Pricing',
  'Performance',
  'Availability',
  'Benchmarks',
  'Limits',
];

/**
 * A cell is a number when it can be ranked, and a string or boolean when it
 * cannot. `better` is only meaningful on the numeric ones, which is why
 * `bestByRow` ignores every other kind rather than trying to order them.
 */
type CellValue = number | string | boolean;

export interface SpecRow extends Record<string, unknown> {
  id: string;
  /**
   * Carries its own unit, because the label column is one line per row. A
   * second line under the label is the obvious place to put "per 1M tokens",
   * and it is what makes rows different heights — which is precisely what
   * defeats a vertical scan down a column.
   */
  label: string;
  group: GroupKey;
  /** Omitted when the values differ without one being better. */
  better?: 'higher' | 'lower';
  get: (model: Model) => CellValue;
  /** Numbers only; strings render as-is and booleans render as a check. */
  format?: (value: number) => string;
  /** Trails the value in supporting text, e.g. "tokens" or "/1M". */
  unit?: string;
  /** Draws the value as a proportion of 100 alongside the number. */
  isScore?: boolean;
}

export const SPEC_ROWS: SpecRow[] = [
  {
    id: 'provider',
    group: 'Overview',
    label: 'Provider',
    get: m => m.provider,
  },
  {
    id: 'context',
    group: 'Overview',
    label: 'Context window',
    unit: 'tokens',
    better: 'higher',
    get: m => m.context,
    format: v => compact.format(v),
  },
  {
    id: 'max-output',
    group: 'Overview',
    label: 'Max output',
    unit: 'tokens',
    better: 'higher',
    get: m => m.maxOutput,
    format: v => compact.format(v),
  },
  {
    id: 'cutoff',
    group: 'Overview',
    label: 'Knowledge cutoff',
    get: m => m.cutoff,
  },
  {
    id: 'input-modalities',
    group: 'Overview',
    label: 'Input modalities',
    // Drawn in MODALITY_ORDER, not in the order the model happens to list, so
    // the glyphs line up slot for slot across every column and down both rows.
    get: m => m.inputModalities.join(', '),
  },
  {
    id: 'output-modalities',
    group: 'Overview',
    label: 'Output modalities',
    get: m => m.outputModalities.join(', '),
  },
  {
    id: 'open-weights',
    group: 'Overview',
    label: 'Open weights',
    get: m => m.hasOpenWeights,
  },
  {
    id: 'input-price',
    group: 'Pricing',
    label: 'Input',
    unit: '/1M',
    better: 'lower',
    get: m => m.inputPrice,
    format: v => price.format(v),
  },
  {
    id: 'output-price',
    group: 'Pricing',
    label: 'Output',
    unit: '/1M',
    better: 'lower',
    get: m => m.outputPrice,
    format: v => price.format(v),
  },
  {
    id: 'cached-price',
    group: 'Pricing',
    label: 'Cached input',
    unit: '/1M',
    better: 'lower',
    get: m => m.cachedPrice,
    format: v => price.format(v),
  },
  {
    // Derived from the two rows above, on the 3:1 read-to-write split typical of
    // chat traffic. A blended figure is the only honest way to rank two prices
    // at once, and deriving it means it cannot fall out of step with them.
    id: 'blended-price',
    group: 'Pricing',
    label: 'Blended (3:1)',
    unit: '/1M',
    better: 'lower',
    get: m => (m.inputPrice * 3 + m.outputPrice) / 4,
    format: v => price.format(v),
  },
  {
    id: 'speed',
    group: 'Performance',
    label: 'Output speed',
    better: 'higher',
    unit: 'tok/s',
    get: m => m.speed,
    format: v => whole.format(v),
  },
  {
    id: 'latency',
    group: 'Performance',
    label: 'Time to first token',
    better: 'lower',
    unit: 'sec',
    get: m => m.latency,
    format: v => decimal.format(v),
  },
  {
    id: 'mmlu',
    group: 'Benchmarks',
    label: 'MMLU-Pro',
    better: 'higher',
    get: m => m.mmlu,
    format: v => decimal.format(v),
    isScore: true,
  },
  {
    id: 'human-eval',
    group: 'Benchmarks',
    label: 'HumanEval',
    better: 'higher',
    get: m => m.humanEval,
    format: v => decimal.format(v),
    isScore: true,
  },
  {
    id: 'math',
    group: 'Benchmarks',
    label: 'MATH',
    better: 'higher',
    get: m => m.math,
    format: v => decimal.format(v),
    isScore: true,
  },
  {
    id: 'rate-limit',
    group: 'Limits',
    label: 'Rate limit',
    better: 'higher',
    unit: '/min',
    get: m => m.rateLimit,
    format: v => whole.format(v),
  },
  {
    id: 'streaming',
    group: 'Limits',
    label: 'Streaming',
    get: m => m.hasStreaming,
  },
  {
    id: 'tools',
    group: 'Limits',
    label: 'Function calling',
    get: m => m.hasTools,
  },
  {
    id: 'fine-tuning',
    group: 'Limits',
    label: 'Fine-tuning',
    get: m => m.hasFineTuning,
  },
  {
    id: 'usage',
    // The window is named in the label rather than under it: this column
    // carries labels only, and a per-cell caption would repeat five times.
    group: 'Availability',
    label: 'Uptime (30d)',
    get: m => m.name,
  },
];

// ============= COLUMNS =============

export const SPEC_COLUMN_WIDTH = 220;
/**
 * The floor a model column may not shrink past, not its width. The columns are
 * proportional so three of them fill the table instead of stranding a third of
 * the page as dead space, and the minimum is what turns the eighth column into
 * a horizontal scroll rather than eight unreadable slivers.
 */
export const MODEL_COLUMN_MIN_WIDTH = 236;

/**
 * One line of `large` text (17px on a 24px leading). Every cell reserves it,
 * whether it holds a figure, an icon or a dash, so rows in a section stay the
 * same height and the eye can travel across a row without stepping.
 */
export const CELL_CONTENT_HEIGHT = 24;

export const UPTIME_DAYS = 30;

/** The window ends on a fixed date so the template renders identically forever. */
const UPTIME_END = new Date('2026-09-07T00:00:00Z');

/**
 * Deterministic daily uptime. An xorshift keyed on the model id gives each
 * service its own incident history — one that never wobbles next to one that
 * had a bad week — without a snapshot file or a seed that moves between
 * renders.
 *
 * The shape is deliberately lopsided, the way a real status page is: most days
 * are clean, a dip is uncommon, and a genuine outage is rare. A uniform spread
 * would read as noise and tell the reader nothing.
 */
export function dailyUptime(seed: number, days: number): number[] {
  let state = seed || 1;
  const next = () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return Math.abs(state % 1000) / 1000;
  };
  // One draw decides how rough this model's month was, so the columns differ
  // the way the rest of the table does: a reader scanning the row should see
  // that one service held all month and another did not.
  const rough = next();
  const outageOdds = 0.01 + rough * 0.05;
  const degradedOdds = outageOdds + 0.03 + rough * 0.09;

  const out: number[] = [];
  for (let i = 0; i < days; i++) {
    const roll = next();
    if (roll < outageOdds) {
      // A real incident: minutes to hours of downtime in the day.
      out.push(96.5 + next() * 2.4);
    } else if (roll < degradedOdds) {
      // Degraded — elevated errors or latency, not a full outage.
      out.push(99.0 + next() * 0.9);
    } else {
      out.push(99.95 + next() * 0.05);
    }
  }
  return out;
}

export function hashId(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) {
    h = (h << 5) - h + id.charCodeAt(i);
  }
  return h;
}

export function dayDate(index: number): Date {
  const d = new Date(UPTIME_END);
  d.setUTCDate(d.getUTCDate() - (UPTIME_DAYS - 1 - index));
  return d;
}

export const dayFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});

export const uptimeFormat = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Three states, not a gradient. Uptime is read as a verdict — did it hold, did
 * it wobble, did it fall over — and a continuous ramp between 96% and 100%
 * would make every day look mid. The thresholds are the ones the SLA is
 * written against.
 */
export function uptimeStatus(value: number): {
  color: string;
  status: string;
} {
  if (value >= 99.95) {
    return {
      color: 'var(--color-text-success)',
      status: 'Operational',
    };
  }
  if (value >= 99) {
    return {
      color: 'var(--color-text-warning)',
      status: 'Degraded',
    };
  }
  return {
    color: 'var(--color-text-error)',
    status: 'Outage',
  };
}

