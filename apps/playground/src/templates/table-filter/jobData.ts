// Copyright (c) Meta Platforms, Inc. and affiliates.
// Service-job fixtures from the Astryx CLI table-filter template.
import type {PowerSearchFilter} from '@syntrofic/core/PowerSearch';

type JobStatus =
  'scheduled' | 'in_progress' | 'on_hold' | 'overdue' | 'completed';
type Priority = 'urgent' | 'high' | 'normal';

/** The authored shape. Dates are derived on load, so they live on ServiceJob. */
interface SeedJob {
  id: string;
  summary: string;
  customer: string;
  address: string;
  technician: string;
  status: JobStatus;
  priority: Priority;
  /** ISO timestamp — the column sorts on this, so it stays a string. */
  scheduledAt: string;
  /** Quote in whole dollars, kept numeric so it sorts and filters. */
  quoted: number;
  equipment: string;
}

export interface ServiceJob extends SeedJob, Record<string, unknown> {
  /**
   * The same instant as scheduledAt, as a Date. Power search rejects a string
   * date outright, so the date filters read this field while the column reads
   * the string above.
   */
  scheduledOn: Date;
}

/**
 * The hue variants, not the semantic ones. `warning` and `error` paint a solid
 * fill straight from --color-warning / --color-error, and a theme is free to
 * tune those as ink for text rather than as a surface — the neutral theme does,
 * so Overdue comes out a muddy maroon block. The hue variants read their own
 * background/text pair, which is a tint in every theme, so a column of these
 * stays legible wherever the page is themed. Red is left to carry the one state
 * worth chasing.
 *
 * On hold is grey because nothing is wrong with it — the work is parked, not
 * late — and a colour there would pull the eye off the row that is.
 *
 * The happy path walks the hue wheel in the direction the work travels:
 * Scheduled blue, In progress teal, Completed green. Teal is the stop between
 * the other two, so the ramp reads as progress rather than as three unrelated
 * tags.
 */
export const STATUS_META: Record<
  JobStatus,
  {
    label: string;
    badge: 'neutral' | 'blue' | 'teal' | 'green' | 'red';
  }
> = {
  scheduled: {label: 'Scheduled', badge: 'blue'},
  in_progress: {label: 'In progress', badge: 'teal'},
  on_hold: {label: 'On hold', badge: 'neutral'},
  overdue: {label: 'Overdue', badge: 'red'},
  completed: {label: 'Completed', badge: 'green'},
};

/**
 * Priority is a three-step ramp read down a column, which is what a dot is for:
 * the eye picks out the reds without reading a word. Normal is neutral, so a
 * table of ordinary work is quiet.
 */
export const PRIORITY_META: Record<
  Priority,
  {label: string; dot: 'neutral' | 'warning' | 'error'}
> = {
  urgent: {label: 'Urgent', dot: 'error'},
  high: {label: 'High', dot: 'warning'},
  normal: {label: 'Normal', dot: 'neutral'},
};

/** Primary detail-pane action per state — keeps the panel feeling like a tool. */
export const NEXT_ACTION: Record<JobStatus, string> = {
  scheduled: 'Dispatch technician',
  in_progress: 'Mark complete',
  on_hold: 'Check parts order',
  overdue: 'Reschedule',
  completed: 'Create follow-up',
};

// Active work first, then recent completed jobs referenced as site history.
const seedJobs: SeedJob[] = [
  {
    id: 'SJ-2148',
    summary: 'No cooling — rooftop unit 3',
    customer: 'Harborview Grand Hotel',
    address: '1200 Harbor Blvd, Bayside',
    technician: 'Luis Camarena',
    status: 'in_progress',
    priority: 'urgent',
    scheduledAt: '2026-07-02T08:00:00Z',
    quoted: 1480,
    equipment: 'Trane RTU-3, 25-ton (2019)',
  },
  {
    id: 'SJ-2147',
    summary: 'Quarterly preventive maintenance',
    customer: 'Northgate Dental Group',
    address: '88 Northgate Mall, Suite 210',
    technician: 'Dana Whitfield',
    status: 'scheduled',
    priority: 'normal',
    scheduledAt: '2026-07-02T10:30:00Z',
    quoted: 420,
    equipment: 'Carrier split system, 5-ton',
  },
  {
    id: 'SJ-2146',
    summary: 'Walk-in freezer overshooting setpoint',
    customer: 'Beacon Street Bistro',
    address: '412 Beacon St',
    technician: 'Marcus Osei',
    status: 'on_hold',
    priority: 'high',
    scheduledAt: '2026-07-01T13:00:00Z',
    quoted: 2150,
    equipment: 'Kolpak walk-in, Copeland compressor',
  },
  {
    id: 'SJ-2145',
    summary: 'Thermostat replacement, suite 400',
    customer: 'Pinnacle Property Mgmt',
    address: '500 Commerce Tower, Floor 4',
    technician: 'Dana Whitfield',
    status: 'scheduled',
    priority: 'normal',
    scheduledAt: '2026-07-02T14:00:00Z',
    quoted: 310,
    equipment: 'Honeywell T6 Pro (2 units)',
  },
  {
    id: 'SJ-2144',
    summary: 'Boiler pilot fails to stay lit',
    customer: 'Elm & 5th Lofts',
    address: '501 Elm St',
    technician: 'Luis Camarena',
    status: 'overdue',
    priority: 'high',
    scheduledAt: '2026-07-01T09:00:00Z',
    quoted: 760,
    equipment: 'Weil-McLain CGa boiler (2011)',
  },
  {
    id: 'SJ-2143',
    summary: 'Condenser coil cleaning',
    customer: 'Riverside Athletic Club',
    address: '9 Riverside Way',
    technician: 'Priya Raman',
    status: 'scheduled',
    priority: 'normal',
    scheduledAt: '2026-07-03T07:30:00Z',
    quoted: 540,
    equipment: 'Lennox RTU, 20-ton (2018)',
  },
  {
    id: 'SJ-2142',
    summary: 'Intermittent short cycling',
    customer: 'Harborview Grand Hotel',
    address: '1200 Harbor Blvd, Bayside',
    technician: 'Marcus Osei',
    status: 'on_hold',
    priority: 'high',
    scheduledAt: '2026-07-01T15:30:00Z',
    quoted: 890,
    equipment: 'Trane RTU-1, 25-ton (2019)',
  },
  {
    id: 'SJ-2141',
    summary: 'Emergency steam leak, basement',
    customer: 'Elm & 5th Lofts',
    address: '501 Elm St',
    technician: 'Priya Raman',
    status: 'in_progress',
    priority: 'urgent',
    scheduledAt: '2026-07-01T06:00:00Z',
    quoted: 3200,
    equipment: 'Weil-McLain CGa boiler (2011)',
  },
  {
    id: 'SJ-2140',
    summary: 'Annual fire damper inspection',
    customer: 'Pinnacle Property Mgmt',
    address: '500 Commerce Tower, Floor 4',
    technician: 'Dana Whitfield',
    status: 'scheduled',
    priority: 'normal',
    scheduledAt: '2026-07-06T09:00:00Z',
    quoted: 1250,
    equipment: 'Building-wide duct network',
  },
  {
    id: 'SJ-2139',
    summary: 'Ice machine not producing',
    customer: 'Beacon Street Bistro',
    address: '412 Beacon St',
    technician: 'Luis Camarena',
    status: 'overdue',
    priority: 'urgent',
    scheduledAt: '2026-06-30T11:00:00Z',
    quoted: 680,
    equipment: 'Hoshizaki KM-660, air cooled',
  },
  {
    id: 'SJ-2138',
    summary: 'Makeup air unit rebalancing',
    customer: 'Northgate Dental Group',
    address: '88 Northgate Mall, Suite 210',
    technician: 'Priya Raman',
    status: 'scheduled',
    priority: 'normal',
    scheduledAt: '2026-07-07T13:00:00Z',
    quoted: 495,
    equipment: 'Greenheck MAU, 4000 CFM',
  },
  {
    id: 'SJ-2137',
    summary: 'Chiller low refrigerant alarm',
    customer: 'Summit Medical Plaza',
    address: '77 Summit Ridge Rd',
    technician: 'Marcus Osei',
    status: 'in_progress',
    priority: 'urgent',
    scheduledAt: '2026-07-01T08:30:00Z',
    quoted: 4100,
    equipment: 'Daikin air-cooled chiller, 80-ton',
  },
  {
    id: 'SJ-2136',
    summary: 'VAV box actuator replacement',
    customer: 'Summit Medical Plaza',
    address: '77 Summit Ridge Rd',
    technician: 'Dana Whitfield',
    status: 'scheduled',
    priority: 'high',
    scheduledAt: '2026-07-03T10:00:00Z',
    quoted: 720,
    equipment: 'Titus VAV, zones 12–15',
  },
  {
    id: 'SJ-2135',
    summary: 'Exhaust fan bearing noise',
    customer: 'Riverside Athletic Club',
    address: '9 Riverside Way',
    technician: 'Luis Camarena',
    status: 'on_hold',
    priority: 'normal',
    scheduledAt: '2026-06-30T14:30:00Z',
    quoted: 380,
    equipment: 'Greenheck exhaust fan, pool deck',
  },
  {
    id: 'SJ-2134',
    summary: 'Humidifier control board fault',
    customer: 'Summit Medical Plaza',
    address: '77 Summit Ridge Rd',
    technician: 'Priya Raman',
    status: 'overdue',
    priority: 'high',
    scheduledAt: '2026-06-29T09:30:00Z',
    quoted: 1340,
    equipment: 'DriSteem steam humidifier',
  },
  {
    id: 'SJ-2133',
    summary: 'Rooftop economizer stuck closed',
    customer: 'Northgate Dental Group',
    address: '88 Northgate Mall, Suite 210',
    technician: 'Marcus Osei',
    status: 'scheduled',
    priority: 'normal',
    scheduledAt: '2026-07-08T08:00:00Z',
    quoted: 610,
    equipment: 'Carrier split system, 5-ton',
  },
  {
    id: 'SJ-2132',
    summary: 'Hot water recirculation pump seized',
    customer: 'Elm & 5th Lofts',
    address: '501 Elm St',
    technician: 'Dana Whitfield',
    status: 'in_progress',
    priority: 'high',
    scheduledAt: '2026-07-01T12:00:00Z',
    quoted: 950,
    equipment: 'Taco 007 circulator',
  },
  {
    id: 'SJ-2131',
    summary: 'Split system quote, new tenant build',
    customer: 'Pinnacle Property Mgmt',
    address: '500 Commerce Tower, Floor 4',
    technician: 'Priya Raman',
    status: 'scheduled',
    priority: 'normal',
    scheduledAt: '2026-07-09T11:00:00Z',
    quoted: 8600,
    equipment: 'Proposed: Mitsubishi VRF, 6 zones',
  },
  {
    id: 'SJ-2101',
    summary: 'Compressor contactor replacement',
    customer: 'Harborview Grand Hotel',
    address: '1200 Harbor Blvd, Bayside',
    technician: 'Marcus Osei',
    status: 'completed',
    priority: 'high',
    scheduledAt: '2026-06-24T09:00:00Z',
    quoted: 640,
    equipment: 'Trane RTU-3, 25-ton (2019)',
  },
  {
    id: 'SJ-2095',
    summary: 'Pool dehumidifier service',
    customer: 'Riverside Athletic Club',
    address: '9 Riverside Way',
    technician: 'Dana Whitfield',
    status: 'completed',
    priority: 'normal',
    scheduledAt: '2026-06-22T08:00:00Z',
    quoted: 720,
    equipment: 'Seresco NP series dehumidifier',
  },
  {
    id: 'SJ-2088',
    summary: 'Refrigerant leak diagnostic',
    customer: 'Beacon Street Bistro',
    address: '412 Beacon St',
    technician: 'Luis Camarena',
    status: 'completed',
    priority: 'normal',
    scheduledAt: '2026-06-18T11:00:00Z',
    quoted: 390,
    equipment: 'Kolpak walk-in, Copeland compressor',
  },
  {
    id: 'SJ-2081',
    summary: 'Chiller annual certification',
    customer: 'Summit Medical Plaza',
    address: '77 Summit Ridge Rd',
    technician: 'Priya Raman',
    status: 'completed',
    priority: 'high',
    scheduledAt: '2026-06-15T07:00:00Z',
    quoted: 2450,
    equipment: 'Daikin air-cooled chiller, 80-ton',
  },
  {
    id: 'SJ-2067',
    summary: 'RTU belt and filter service',
    customer: 'Pinnacle Property Mgmt',
    address: '500 Commerce Tower, Floor 4',
    technician: 'Dana Whitfield',
    status: 'completed',
    priority: 'normal',
    scheduledAt: '2026-06-12T08:30:00Z',
    quoted: 280,
    equipment: 'York RTU, 15-ton (2016)',
  },
  {
    id: 'SJ-2044',
    summary: 'Cooling tower fan bearing replacement',
    customer: 'Harborview Grand Hotel',
    address: '1200 Harbor Blvd, Bayside',
    technician: 'Marcus Osei',
    status: 'completed',
    priority: 'high',
    scheduledAt: '2026-05-28T07:30:00Z',
    quoted: 1120,
    equipment: 'BAC cooling tower, cell 2',
  },
  {
    id: 'SJ-2019',
    summary: 'Spring maintenance visit',
    customer: 'Northgate Dental Group',
    address: '88 Northgate Mall, Suite 210',
    technician: 'Dana Whitfield',
    status: 'completed',
    priority: 'normal',
    scheduledAt: '2026-04-15T10:00:00Z',
    quoted: 420,
    equipment: 'Carrier split system, 5-ton',
  },
];

const DAY_MS = 86_400_000;

/** Read once at load, so a preset's filter value stays referentially stable. */
const NOW_MS = Date.now();

/**
 * The authored dates are fixed, so they slide into the past as this template
 * ages and an "Upcoming" filter would match nothing. Shifting the whole set on
 * load keeps the backlog straddling today, with the newest job about three
 * weeks out.
 */
const DATE_SHIFT_MS =
  NOW_MS +
  21 * DAY_MS -
  Math.max(...seedJobs.map(j => Date.parse(j.scheduledAt)));

/**
 * A job in the past can't still be waiting to happen, and one from months ago
 * isn't still under way, so an authored status only survives where the shifted
 * date still supports it.
 */
function statusForDate(authored: JobStatus, when: number): JobStatus {
  if (when > NOW_MS) {
    return 'scheduled';
  }
  // Recently missed work is still chaseable; anything older has been closed
  // out one way or another.
  const isRecent = when > NOW_MS - 45 * DAY_MS;
  if (authored === 'scheduled') {
    return isRecent ? 'overdue' : 'completed';
  }
  if (authored === 'in_progress' && !isRecent) {
    return 'completed';
  }
  return authored;
}

/**
 * The authored rows are cycled backwards through the calendar into a longer
 * backlog, so the infinite scroll below has several batches to fetch. A real
 * screen gets this from its Relay connection instead.
 */
export const allJobs: ServiceJob[] = Array.from({length: 5}, (_, cycle) =>
  seedJobs.map((job, index) => {
    // The per-row term decorrelates the cycles, so repeat visits to the same
    // site spread across the calendar instead of stacking up next to each
    // other once the table sorts by date.
    const cycleDays = cycle === 0 ? 0 : cycle * 37 + ((index * 13) % 29);
    const when =
      Date.parse(job.scheduledAt) + DATE_SHIFT_MS - cycleDays * DAY_MS;
    const scheduledOn = new Date(when);
    return {
      ...job,
      id:
        cycle === 0
          ? job.id
          : `SJ-${1999 - (cycle - 1) * seedJobs.length - index}`,
      status: statusForDate(job.status, when),
      scheduledAt: scheduledOn.toISOString(),
      scheduledOn,
      quoted: cycle === 0 ? job.quoted : job.quoted + ((index * 17) % 9) * 10,
    };
  }),
).flat();

const TECHNICIANS = Array.from(new Set(allJobs.map(j => j.technician))).sort();
const CUSTOMERS = Array.from(new Set(allJobs.map(j => j.customer))).sort();

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

/**
 * UTC-based formatters, so the fixed fixtures render identically everywhere.
 * A locale-aware Timestamp would shift these by the viewer's offset and then
 * disagree with the table column beside it.
 */
function formatTime(iso: string): string {
  const d = new Date(iso);
  const hours = d.getUTCHours();
  const minutes = String(d.getUTCMinutes()).padStart(2, '0');
  const suffix = hours < 12 ? 'am' : 'pm';
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${hour12}:${minutes}${suffix}`;
}

export function formatDate(iso: string, withYear = false): string {
  const d = new Date(iso);
  const base = `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
  return withYear ? `${base}, ${d.getUTCFullYear()}` : base;
}

export const formatScheduled = (iso: string) =>
  `${formatDate(iso)}, ${formatTime(iso)}`;

export const formatMoney = (amount: number) => `$${amount.toLocaleString('en-US')}`;

// =============================================================================
// Filter configuration
//
// One config backs both the token list and power search, so the two are always
// describing the same filter array.
// =============================================================================

export const fieldDefs = [
  {key: 'summary', type: 'string', label: 'Summary'},
  {
    key: 'customer',
    type: 'enum',
    label: 'Customer',
    enumValues: CUSTOMERS.map(v => ({value: v, label: v})),
  },
  {
    key: 'technician',
    type: 'enum',
    label: 'Technician',
    enumValues: TECHNICIANS.map(v => ({value: v, label: v})),
  },
  {
    key: 'status',
    type: 'enum',
    label: 'Status',
    enumValues: (Object.keys(STATUS_META) as JobStatus[]).map(v => ({
      value: v,
      label: STATUS_META[v].label,
    })),
  },
  {
    key: 'priority',
    type: 'enum',
    label: 'Priority',
    enumValues: (Object.keys(PRIORITY_META) as Priority[]).map(v => ({
      value: v,
      label: PRIORITY_META[v].label,
    })),
  },
  {key: 'quoted', type: 'number', label: 'Quote'},
  {key: 'scheduledOn', type: 'date', label: 'Scheduled'},
] as const;

/** Bounds for the quote range slider, snapped outward to round money. */
export const QUOTE_MIN = 0;
export const QUOTE_MAX =
  Math.ceil(Math.max(...allJobs.map(j => j.quoted)) / 500) * 500;
export const QUOTE_STEP = 100;

export const MULTI_FILTER_FIELDS: ReadonlyArray<{
  key: string;
  label: string;
  options: ReadonlyArray<{value: string; label: string}>;
}> = [
  {
    key: 'status',
    label: 'Status',
    options: (Object.keys(STATUS_META) as JobStatus[]).map(v => ({
      value: v,
      label: STATUS_META[v].label,
    })),
  },
  {
    key: 'customer',
    label: 'Customer',
    options: CUSTOMERS.map(v => ({value: v, label: v})),
  },
  {
    key: 'technician',
    label: 'Technician',
    options: TECHNICIANS.map(v => ({value: v, label: v})),
  },
];

/**
 * A canned filter offered as a one-click toggle, with field, operator and value
 * all fixed up front. Each preset owns a field no other control in the bar
 * touches — a preset on status or priority would fight the dropdown that also
 * writes that field, since one clause per field is all either can express.
 */
export const PRESET_FILTERS: ReadonlyArray<{
  key: string;
  label: string;
  filter: PowerSearchFilter;
}> = [
  {
    key: 'upcoming',
    label: 'Upcoming',
    filter: {
      field: 'scheduledOn',
      operator: 'after',
      value: {type: 'date_absolute', unixSeconds: Math.floor(NOW_MS / 1000)},
    },
  },
];

/** Human-readable value for a filter chip label. */
export const VALUE_LABELS: Record<string, string> = {
  ...Object.fromEntries(
    (Object.keys(STATUS_META) as JobStatus[]).map(k => [
      k,
      STATUS_META[k].label,
    ]),
  ),
  ...Object.fromEntries(
    (Object.keys(PRIORITY_META) as Priority[]).map(k => [
      k,
      PRIORITY_META[k].label,
    ]),
  ),
};

// =============================================================================
export type Density = 'compact' | 'balanced' | 'spacious';
export type StickyEdge = 'none' | 'one' | 'two';
/** Field the rows section under. 'none' leaves the table flat. */
export type GroupField = 'none' | 'status' | 'priority' | 'technician' | 'customer';

export function groupKeyOf(job: ServiceJob, field: GroupField): string {
  if (field === 'none') {
    return '';
  }
  const stored = String(job[field]);
  return VALUE_LABELS[stored] ?? stored;
}

/**
 * Section order per field. Without it the sections would come out in whatever
 * order the active sort happened to surface them, so status and priority take
 * their canonical severity order and the two name fields stay alphabetical.
 *
 * Listed as labels, because that is what groupKeyOf produces and these have to
 * match it to rank anything.
 */
export const GROUP_ORDERS: Record<GroupField, string[]> = {
  none: [],
  status: Object.keys(STATUS_META).map(k => VALUE_LABELS[k] ?? k),
  priority: Object.keys(PRIORITY_META).map(k => VALUE_LABELS[k] ?? k),
  technician: TECHNICIANS,
  customer: CUSTOMERS,
};

export const COLUMN_LABELS: Record<string, string> = {
  summary: 'Job',
  customer: 'Customer',
  technician: 'Technician',
  status: 'Status',
  priority: 'Priority',
  scheduledAt: 'Scheduled',
  quoted: 'Quote',
  equipment: 'Equipment',
  address: 'Address',
};

export const ALL_COLUMN_KEYS = [
  'summary',
  'customer',
  'technician',
  'status',
  'priority',
  'scheduledAt',
  'quoted',
  'equipment',
  'address',
];
const DEFAULT_COLUMN_KEYS = [
  'summary',
  'customer',
  'technician',
  'status',
  'priority',
  'scheduledAt',
  'quoted',
];

export interface ViewState {
  columnKeys: string[];
  density: Density;
  stickyStart: StickyEdge;
  stickyEnd: StickyEdge;
  grouping: GroupField;
}

export const INITIAL_VIEW: ViewState = {
  columnKeys: DEFAULT_COLUMN_KEYS,
  density: 'balanced',
  stickyStart: 'one',
  stickyEnd: 'none',
  grouping: 'customer',
};

/**
 * The screen opens on open work — every status except Completed. Landing on a
 * list of closed jobs is a poor first impression, and an unfiltered table
 * shows the filter bar in its resting state, which hides the chip, the result
 * count and Clear all behind a click. The saved-view baseline is the same set,
 * so the template arrives already demonstrating what it is for.
 */
export const INITIAL_FILTERS: PowerSearchFilter[] = [
  {
    field: 'status',
    operator: 'is_any_of',
    value: {
      type: 'enum_list',
      value: (Object.keys(STATUS_META) as JobStatus[]).filter(
        status => status !== 'completed',
      ),
    },
  },
];

/**
 * Severity order for the enum columns, because their labels do not sort into
 * it. Alphabetically Priority runs High, Normal, Urgent — which files the rows
 * that matter in the middle. Rank is what a reader means by "sort by
 * priority", so the comparator reaches for this before falling back to a
 * string compare.
 */
export const SORT_RANKS: Record<string, Record<string, number>> = {
  priority: {urgent: 0, high: 1, normal: 2},
  status: {overdue: 0, on_hold: 1, in_progress: 2, scheduled: 3, completed: 4},
};

export const PAGE_SIZE = 15;

export interface SavedView {
  id: string;
  name: string;
  filters: PowerSearchFilter[];
  /** Columns, density, sticky edges and grouping as they were when saved. */
  view: ViewState;
}

export const INITIAL_SAVED_VIEWS: SavedView[] = [
  {
    id: 'needs-dispatch',
    name: 'Needs dispatch',
    filters: [
      {
        field: 'status',
        operator: 'is',
        value: {type: 'enum', value: 'scheduled'},
      },
    ],
    view: INITIAL_VIEW,
  },
  {
    id: 'luis-open',
    name: "Luis's jobs",
    filters: [
      {
        field: 'technician',
        operator: 'is',
        value: {type: 'enum', value: 'Luis Camarena'},
      },
    ],
    // Technician is redundant once every row is Luis, and the shape of the day
    // is what this view is for, so it drops that column and groups by status.
    view: {
      ...INITIAL_VIEW,
      columnKeys: DEFAULT_COLUMN_KEYS.filter(k => k !== 'technician'),
      grouping: 'status',
    },
  },
  {
    id: 'high-value',
    name: 'High value',
    filters: [
      {
        // Same operator the range slider writes, so loading this view moves
        // the slider's low thumb instead of leaving it looking untouched.
        field: 'quoted',
        operator: 'greater_than_or_equal',
        value: {type: 'integer', value: 1000},
      },
    ],
    // Money is the point here, so the quote column is pinned to the end edge
    // and the rows tighten up to get more of them under the eye at once.
    view: {...INITIAL_VIEW, density: 'compact', stickyEnd: 'one'},
  },
];

// =============================================================================
