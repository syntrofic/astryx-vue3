// Copyright (c) Meta Platforms, Inc. and affiliates.

export interface AccountRecord extends Record<string, unknown> {
  id: string;
  /** Direction and strength of the account's drift, as a daily fraction. Feeds
   * the generated history, so an account's chart and its Change agree. */
  trend: number;
}

// Pinned locale keeps the rendered output identical in every environment.
const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

export function money(cents: number): string {
  return currency.format(cents / 100);
}

export function sum<T>(rows: T[], pick: (row: T) => number): number {
  return rows.reduce((total, row) => total + pick(row), 0);
}

export const RANGE_IDS = ['1W', '1M', '3M', 'YTD', '1Y'] as const;
export type RangeId = (typeof RANGE_IDS)[number];

/** Pinned so the generated series, the axis labels and the "as of" dates are
 * the same on every render and in every environment. */
const TODAY = Date.UTC(2025, 8, 30);

const RANGE_DAYS: Record<RangeId, number> = {
  '1W': 7,
  '1M': 30,
  '3M': 90,
  // Days elapsed in the pinned year, so YTD means what it says on this date.
  YTD: 273,
  '1Y': 365,
};

const SERIES_DAYS = RANGE_DAYS['1Y'];

const dayFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});

export function dayLabel(daysAgo: number): string {
  const date = new Date(TODAY);
  date.setUTCDate(date.getUTCDate() - daysAgo);
  return dayFormat.format(date);
}

/** FNV-1a over the account id, so each account's walk is its own but stable. */
function seedFrom(id: string): number {
  let hash = 2166136261;
  for (let index = 0; index < id.length; index++) {
    hash ^= id.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * A year of daily values ending at the account's current figure.
 *
 * Built backwards from today so the last point is always the real number on
 * the row — the alternative is a series that drifts to something close to it
 * and a table that disagrees with its own chart. xorshift rather than
 * `Math.random` because a template that renders differently on the server and
 * the client is a hydration error waiting to happen.
 */
function historyFor<T extends AccountRecord>(
  rows: T[],
  pick: (row: T) => number,
  volatility: number,
): Array<[string, number[]]> {
  return rows.map(row => {
    let state = seedFrom(row.id) || 1;
    const random = () => {
      state ^= state << 13;
      state ^= state >>> 17;
      state ^= state << 5;
      return ((state >>> 0) % 10000) / 10000 - 0.5;
    };

    const series = new Array<number>(SERIES_DAYS);
    let value = pick(row);
    series[SERIES_DAYS - 1] = value;
    for (let day = SERIES_DAYS - 2; day >= 0; day--) {
      value /= 1 + row.trend + random() * volatility;
      series[day] = Math.max(1, Math.round(value));
    }
    return [row.id, series];
  });
}

export function windowOf(id: string, range: RangeId): number[] {
  return HISTORY[id].slice(-RANGE_DAYS[range]);
}

/**
 * The Change column is a percentage, not an amount. Four groups whose headline
 * figures span two orders of magnitude cannot be compared in dollars — a
 * $5,000 move is most of a vendor card and a rounding error on the treasury
 * sweep. A percentage is the one form of "how much did this move" that means
 * the same thing in every one of these tables, which is what makes it worth a
 * column in all four.
 */
export function changePercentOf(id: string, range: RangeId): number {
  const points = windowOf(id, range);
  const start = points[0];
  if (start === 0) {
    return 0;
  }
  return ((points[points.length - 1] - start) / Math.abs(start)) * 100;
}

export const percentFormat = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

interface BankAccount extends AccountRecord {
  name: string;
  institution: string;
  mask: string;
  kind: 'Checking' | 'Savings' | 'Money market';
  availableCents: number;
}

export const BANK_ACCOUNTS: BankAccount[] = [
  {
    id: 'bank-1',
    name: 'Operating',
    institution: 'First Meridian Bank',
    mask: '••4417',
    kind: 'Checking',
    availableCents: 84_215_600,
    trend: 0.00022,
  },
  {
    id: 'bank-2',
    name: 'Payroll',
    institution: 'First Meridian Bank',
    mask: '••8830',
    kind: 'Checking',
    availableCents: 21_940_800,
    trend: 0.00004,
  },
  {
    id: 'bank-3',
    name: 'Tax reserve',
    institution: 'Harborline Credit Union',
    mask: '••1265',
    kind: 'Savings',
    availableCents: 47_500_000,
    trend: 0.00009,
  },
  {
    id: 'bank-4',
    name: 'Treasury sweep',
    institution: 'Northgate Financial',
    mask: '••7702',
    kind: 'Money market',
    availableCents: 132_800_000,
    trend: 0.00033,
  },
];


interface CreditCardAccount extends AccountRecord {
  name: string;
  issuer: string;
  mask: string;
  balanceCents: number;
  limitCents: number;
}

export const CREDIT_CARDS: CreditCardAccount[] = [
  {
    id: 'card-1',
    name: 'Corporate — Engineering',
    issuer: 'Meridian Business Card',
    mask: '••2041',
    balanceCents: 4_182_300,
    limitCents: 15_000_000,
    trend: 0.00042,
  },
  {
    id: 'card-2',
    name: 'Corporate — Travel',
    issuer: 'Meridian Business Card',
    mask: '••6688',
    balanceCents: 9_640_500,
    limitCents: 12_000_000,
    trend: 0.00071,
  },
  {
    id: 'card-3',
    name: 'Vendor payments',
    issuer: 'Northgate Commercial',
    mask: '••3319',
    balanceCents: 1_205_000,
    limitCents: 25_000_000,
    trend: -0.00018,
  },
];


interface ProcessorAccount extends AccountRecord {
  name: string;
  merchantId: string;
  pendingPayoutCents: number;
  feesMtdCents: number;
}

export const PROCESSORS: ProcessorAccount[] = [
  {
    id: 'proc-1',
    name: 'Stripe',
    merchantId: 'acct_1Qf82LmR',
    pendingPayoutCents: 18_442_900,
    feesMtdCents: 612_400,
    trend: 0.00058,
  },
  {
    id: 'proc-2',
    name: 'PayPal Commerce',
    merchantId: 'MRC-88214-XT',
    pendingPayoutCents: 3_218_650,
    feesMtdCents: 148_900,
    trend: -0.00024,
  },
  {
    id: 'proc-3',
    name: 'Adyen',
    merchantId: 'AD-NORTHWIND-01',
    pendingPayoutCents: 7_905_100,
    feesMtdCents: 233_050,
    trend: 0.00031,
  },
];


interface InvestmentAccount extends AccountRecord {
  name: string;
  custodian: string;
  marketValueCents: number;
  costBasisCents: number;
}

export const INVESTMENTS: InvestmentAccount[] = [
  {
    id: 'inv-1',
    name: 'Short-duration treasuries',
    custodian: 'Northgate Asset Management',
    marketValueCents: 245_180_000,
    costBasisCents: 240_000_000,
    trend: 0.00012,
  },
  {
    id: 'inv-2',
    name: 'Corporate bond ladder',
    custodian: 'Northgate Asset Management',
    marketValueCents: 98_420_000,
    costBasisCents: 100_000_000,
    trend: -0.00006,
  },
  {
    id: 'inv-3',
    name: 'Money market fund',
    custodian: 'Harborline Capital',
    marketValueCents: 61_050_000,
    costBasisCents: 61_000_000,
    trend: 0.00003,
  },
];


const HISTORY: Record<string, number[]> = Object.fromEntries([
  ...historyFor(BANK_ACCOUNTS, account => account.availableCents, 0.014),
  ...historyFor(CREDIT_CARDS, card => card.balanceCents, 0.016),
  ...historyFor(PROCESSORS, processor => processor.pendingPayoutCents, 0.04),
  ...historyFor(INVESTMENTS, account => account.marketValueCents, 0.008),
]);

