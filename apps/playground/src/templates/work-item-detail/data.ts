// Records transcribed from the CLI template.
export const STATUS_OPTIONS = [
  {
    value: 'todo',
    label: 'To Do',
    status: 'neutral',
  },
  {
    value: 'in_progress',
    label: 'In Progress',
    status: 'accent',
  },
  {
    value: 'in_review',
    label: 'In Review',
    status: 'warning',
  },
  {
    value: 'done',
    label: 'Done',
    status: 'success',
  },
] as const;

export const ASSIGNEE_OPTIONS = [
  {
    value: 'priya-shah',
    label: 'Priya Shah',
  },
  {
    value: 'marcus-chen',
    label: 'Marcus Chen',
  },
  {
    value: 'sofia-alvarez',
    label: 'Sofia Alvarez',
  },
];

export const PRIORITY_OPTIONS = [
  {value: 'high', label: 'High', badge: 'red'},
  {value: 'mid', label: 'Mid', badge: 'orange'},
  {value: 'low', label: 'Low', badge: 'yellow'},
  {value: 'none', label: 'None', badge: 'neutral'},
] as const;

export const LABEL_OPTIONS = [
  {id: 'onboarding', label: 'Onboarding', color: 'purple'},
  {id: 'q1-goal', label: 'Q1 goal', color: 'blue'},
  {id: 'growth', label: 'Growth', color: 'green'},
] as const;

export const SUBTASKS = [
  {
    id: 1,
    title: 'Audit current onboarding flow and note friction points',
    isDone: true,
    assignee: 'Priya Shah',
    due: '2026-03-04',
  },
  {
    id: 2,
    title: 'Interview five recent sign-ups about their first-run experience',
    isDone: true,
    assignee: 'Marcus Chen',
    due: '2026-03-06',
  },
  {
    id: 3,
    title: 'Draft revised welcome sequence with three variants',
    isDone: false,
    assignee: 'Priya Shah',
    due: '2026-03-11',
  },
  {
    id: 4,
    title: 'Review copy with content design and legal',
    isDone: false,
    assignee: 'Sofia Alvarez',
    due: '2026-03-13',
  },
  {
    id: 5,
    title: 'Ship variant A to 10% of new accounts and measure activation',
    isDone: false,
    assignee: 'Marcus Chen',
    due: '2026-03-18',
  },
];

export const ATTACHMENTS = [
  {
    id: 'audit-notes',
    kind: 'link',
    title: 'Onboarding audit notes',
    subtitle: 'docs.example.com',
    href: '#',
  },
  {
    id: 'funnel-dashboard',
    kind: 'link',
    title: 'Sign-up funnel dashboard',
    subtitle: 'analytics.example.com',
    href: '#',
  },
  {
    id: 'welcome-screen',
    kind: 'image',
    title: 'welcome-screen-v3.png',
    subtitle: '1.4 MB · Added 2 days ago',
    href: '#',
  },
  {
    id: 'transcripts',
    kind: 'file',
    title: 'Interview transcripts.pdf',
    subtitle: '820 KB · Added 3 days ago',
    href: '#',
  },
];

export const HEADER_ACTIONS = [
  {label: 'Watch', icon: 'EyeIcon'},
  {label: 'Share', icon: 'ShareIcon'},
  {label: 'Notify', icon: 'NotificationIcon'},
];

export const WATCHERS = [
  'Priya Shah',
  'Marcus Chen',
  'Sofia Alvarez',
  'Jordan Blake',
  'Lin Wei',
  'Aisha Okafor',
];

export const LINKED_ITEMS = [
  {id: 'PLT-238', title: 'Track activation rate by acquisition channel'},
  {id: 'PLT-241', title: 'Welcome email A/B test — copy variants'},
];

export const ACTIVITY = [
  {
    id: 1,
    kind: 'event',
    author: 'Sofia Alvarez',
    time: '2026-03-02T14:12:00Z',
    body: 'created this task',
  },
  {
    id: 2,
    kind: 'comment',
    author: 'Priya Shah',
    time: '2026-03-03T09:41:00Z',
    body: 'Finished the audit — three biggest friction points are the account form length, the empty first-run dashboard, and the tour tooltip cluster on step two. Full notes in the linked doc.',
  },
  {
    id: 3,
    kind: 'event',
    author: 'Marcus Chen',
    time: '2026-03-03T15:20:00Z',
    body: 'changed status from To Do to In Progress',
  },
  {
    id: 4,
    kind: 'comment',
    author: 'Marcus Chen',
    time: '2026-03-04T10:05:00Z',
    body: 'Interviews wrapped. A consistent theme: people expect a personalized starting workspace and get an empty one. Suggest we scope a template step into variant A.',
  },
  {
    id: 5,
    kind: 'event',
    author: 'Sofia Alvarez',
    time: '2026-03-04T16:48:00Z',
    body: 'assigned this task to Priya Shah',
  },
] as const;

export type WorkLabel = (typeof LABEL_OPTIONS)[number];

export interface WorkItemFields {
  status: string | null;
  assignee: string | null;
  priority: string | null;
  labels: WorkLabel[];
}
