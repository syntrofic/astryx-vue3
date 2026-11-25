// Copyright (c) Meta Platforms, Inc. and affiliates.

type Severity = 'sev1' | 'sev2' | 'sev3';
export type Status = 'investigating' | 'mitigated' | 'resolved';

interface TimelineEvent {
  at: string;
  label: string;
  detail: string;
}

export interface Incident extends Record<string, unknown> {
  id: string;
  title: string;
  service: string;
  severity: Severity;
  status: Status;
  commander: string;
  startedAt: string;
  impact: string;
  timeline: TimelineEvent[];
}

// Deterministic fixtures: fixed ISO timestamps, no clocks, no randomness.
export const INCIDENTS: Incident[] = [
  {
    id: 'INC-2417',
    title: 'Checkout API elevated 5xx rate',
    service: 'checkout-api',
    severity: 'sev1',
    status: 'investigating',
    commander: 'Priya Raman',
    startedAt: '2026-06-30T21:14:00Z',
    impact: '12% of checkout requests failing in us-east',
    timeline: [
      {
        at: '2026-06-30T21:14:00Z',
        label: 'Incident declared',
        detail: 'Paging monitor: checkout-api 5xx > 5% for 10m',
      },
      {
        at: '2026-06-30T21:19:00Z',
        label: 'Commander assigned',
        detail: 'Priya Raman took command',
      },
      {
        at: '2026-06-30T21:31:00Z',
        label: 'Suspect identified',
        detail: 'Deploy 8f31c2 correlates with error onset',
      },
    ],
  },
  {
    id: 'INC-2416',
    title: 'Search indexing lag above 30 minutes',
    service: 'search-indexer',
    severity: 'sev2',
    status: 'investigating',
    commander: 'Marcus Webb',
    startedAt: '2026-06-30T19:42:00Z',
    impact: 'New listings not searchable; stale results served',
    timeline: [
      {
        at: '2026-06-30T19:42:00Z',
        label: 'Incident declared',
        detail: 'Indexing lag alarm crossed 30m threshold',
      },
      {
        at: '2026-06-30T20:05:00Z',
        label: 'Mitigation attempted',
        detail: 'Doubled indexer worker pool; lag still climbing',
      },
    ],
  },
  {
    id: 'INC-2415',
    title: 'Webhook delivery retries exhausting queue',
    service: 'webhooks',
    severity: 'sev3',
    status: 'investigating',
    commander: 'Ana Duarte',
    startedAt: '2026-06-30T18:20:00Z',
    impact: 'Third-party webhook delivery delayed up to 15m',
    timeline: [
      {
        at: '2026-06-30T18:20:00Z',
        label: 'Incident declared',
        detail: 'Queue depth alarm on webhook-delivery',
      },
    ],
  },
  {
    id: 'INC-2414',
    title: 'Payments settlement job stalled',
    service: 'payments',
    severity: 'sev1',
    status: 'mitigated',
    commander: 'Priya Raman',
    startedAt: '2026-06-30T14:03:00Z',
    impact: 'Settlement batch delayed; no customer-visible impact',
    timeline: [
      {
        at: '2026-06-30T14:03:00Z',
        label: 'Incident declared',
        detail: 'Settlement job heartbeat missed twice',
      },
      {
        at: '2026-06-30T14:26:00Z',
        label: 'Mitigated',
        detail: 'Job restarted on standby worker; batch draining',
      },
    ],
  },
  {
    id: 'INC-2413',
    title: 'CDN cache hit ratio degraded in eu-west',
    service: 'edge-cdn',
    severity: 'sev2',
    status: 'mitigated',
    commander: 'Tom Okafor',
    startedAt: '2026-06-30T11:47:00Z',
    impact: 'Origin load 3x baseline; p95 latency +180ms in EU',
    timeline: [
      {
        at: '2026-06-30T11:47:00Z',
        label: 'Incident declared',
        detail: 'Cache hit ratio dropped below 80%',
      },
      {
        at: '2026-06-30T12:12:00Z',
        label: 'Mitigated',
        detail: 'Rolled back cache-key config change',
      },
    ],
  },
  {
    id: 'INC-2412',
    title: 'Login rate limiting misfiring for SSO users',
    service: 'auth',
    severity: 'sev2',
    status: 'resolved',
    commander: 'Ana Duarte',
    startedAt: '2026-06-29T22:31:00Z',
    impact: 'SSO users intermittently blocked at login',
    timeline: [
      {
        at: '2026-06-29T22:31:00Z',
        label: 'Incident declared',
        detail: 'Support surge: SSO login failures',
      },
      {
        at: '2026-06-29T23:02:00Z',
        label: 'Mitigated',
        detail: 'Raised limiter threshold for SSO IdP ranges',
      },
      {
        at: '2026-06-30T09:15:00Z',
        label: 'Resolved',
        detail: 'Limiter keying fixed to per-user; monitors green 8h',
      },
    ],
  },
  {
    id: 'INC-2411',
    title: 'Notification digests sent twice',
    service: 'notifications',
    severity: 'sev3',
    status: 'resolved',
    commander: 'Marcus Webb',
    startedAt: '2026-06-29T08:12:00Z',
    impact: 'Duplicate daily digest for ~40k users',
    timeline: [
      {
        at: '2026-06-29T08:12:00Z',
        label: 'Incident declared',
        detail: 'Duplicate-send reports from support',
      },
      {
        at: '2026-06-29T10:40:00Z',
        label: 'Resolved',
        detail: 'Dedup key restored in scheduler; backfill verified',
      },
    ],
  },
];

export const STATUS_ORDER: Status[] = ['investigating', 'mitigated', 'resolved'];

export const STATUS_LABEL: Record<Status, string> = {
  investigating: 'Investigating',
  mitigated: 'Mitigated',
  resolved: 'Resolved',
};

/** The status the inspector's next-step button moves an incident to. */
export const NEXT_STATUS: Record<Status, Status> = {
  investigating: 'mitigated',
  mitigated: 'resolved',
  resolved: 'investigating',
};

export const NEXT_ACTION_LABEL: Record<Status, string> = {
  investigating: 'Mark mitigated',
  mitigated: 'Resolve',
  resolved: 'Reopen',
};

export const STATUS_TOKEN_COLOR: Record<Status, 'red' | 'yellow' | 'green'> = {
  investigating: 'red',
  mitigated: 'yellow',
  resolved: 'green',
};

export const SEVERITY_DOT: Record<Severity, 'error' | 'warning' | 'neutral'> = {
  sev1: 'error',
  sev2: 'warning',
  sev3: 'neutral',
};

const SERVICE_VALUES = [
  {value: 'checkout-api', label: 'checkout-api'},
  {value: 'search-indexer', label: 'search-indexer'},
  {value: 'webhooks', label: 'webhooks'},
  {value: 'payments', label: 'payments'},
  {value: 'edge-cdn', label: 'edge-cdn'},
  {value: 'auth', label: 'auth'},
  {value: 'notifications', label: 'notifications'},
];

const SEVERITY_VALUES = [
  {value: 'sev1', label: 'SEV1'},
  {value: 'sev2', label: 'SEV2'},
  {value: 'sev3', label: 'SEV3'},
];

export const fieldDefs = [
  {key: 'title', type: 'string', label: 'Title'},
  {key: 'service', type: 'enum', label: 'Service', enumValues: SERVICE_VALUES},
  {
    key: 'severity',
    type: 'enum',
    label: 'Severity',
    enumValues: SEVERITY_VALUES,
  },
  {key: 'commander', type: 'string', label: 'Commander'},
] as const;
