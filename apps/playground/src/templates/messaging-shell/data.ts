// Official template demo data.
type Presence = 'online' | 'busy' | 'offline';

interface User {
  name: string;
}

export const USERS = {
  mira: {name: 'Mira Chen'},
  devon: {name: 'Devon Park'},
  sasha: {name: 'Sasha Ortiz'},
  you: {name: 'Riley Quinn'},
} satisfies Record<string, User>;

type UserId = keyof typeof USERS;

interface Channel {
  id: string;
  name: string;
  topic: string;
  unread: number;
}

export const CHANNELS: Channel[] = [
  {
    id: 'design-systems',
    name: 'design-systems',
    topic: 'Component APIs, tokens, and release coordination',
    unread: 0,
  },
  {
    id: 'frontend-guild',
    name: 'frontend-guild',
    topic: 'Cross-team frontend practices',
    unread: 4,
  },
  {
    id: 'releases',
    name: 'releases',
    topic: 'Release announcements and rollbacks',
    unread: 12,
  },
  {id: 'random', name: 'random', topic: 'Everything else', unread: 0},
];

interface DirectMessage {
  id: string;
  userId: UserId;
  presence: Presence;
  unread: number;
}

export const DIRECT_MESSAGES: DirectMessage[] = [
  {id: 'dm-mira', userId: 'mira', presence: 'online', unread: 0},
  {id: 'dm-devon', userId: 'devon', presence: 'busy', unread: 2},
  {id: 'dm-sasha', userId: 'sasha', presence: 'offline', unread: 0},
];

export const PRESENCE_VARIANT: Record<Presence, 'success' | 'error' | 'neutral'> = {
  online: 'success',
  busy: 'error',
  offline: 'neutral',
};

export const PRESENCE_LABEL: Record<Presence, string> = {
  online: 'Online',
  busy: 'Busy',
  offline: 'Offline',
};

/** One message group: consecutive bubbles from the same sender. */
export interface StreamMessage {
  id: string;
  userId: UserId;
  time: string;
  bubbles: string[];
}

export interface ThreadReply {
  id: string;
  userId: UserId;
  time: string;
  text: string;
}

/** Messages per conversation, keyed by channel or direct-message id. */
export const INITIAL_MESSAGES: Record<string, StreamMessage[]> = {
  'design-systems': [
    {
      id: 'm1',
      userId: 'mira',
      time: '2026-06-30T09:12:00',
      bubbles: [
        'Morning! The Timestamp component now supports a `system_date` format, worth switching the audit log over.',
        'I put the migration notes in the wiki under Decisions.',
      ],
    },
    {
      id: 'm2',
      userId: 'devon',
      time: '2026-06-30T09:15:00',
      bubbles: ['Nice. Does that unblock the incident console timeline work?'],
    },
    {
      id: 'm3',
      userId: 'you',
      time: '2026-06-30T09:17:00',
      bubbles: [
        'It does. I will pick that up after the template review.',
        'One question on the List density defaults: should channel sidebars use compact or balanced? The spec shows both.',
      ],
    },
    {
      id: 'm4',
      userId: 'sasha',
      time: '2026-06-30T09:24:00',
      bubbles: [
        'Heads up: the token sync job ran clean overnight, no drift between core and the theme packages.',
      ],
    },
    {
      id: 'm5',
      userId: 'mira',
      time: '2026-06-30T09:26:00',
      bubbles: ['Great, closing out the drift task then.'],
    },
  ],
  'frontend-guild': [
    {
      id: 'g1',
      userId: 'devon',
      time: '2026-06-30T08:40:00',
      bubbles: [
        'Guild sync moved to Thursday this week to avoid the release freeze.',
      ],
    },
    {
      id: 'g2',
      userId: 'you',
      time: '2026-06-30T08:44:00',
      bubbles: ['Works for me. The agenda doc is updated.'],
    },
  ],
  'dm-mira': [
    {
      id: 'd1',
      userId: 'mira',
      time: '2026-06-30T08:05:00',
      bubbles: ['Can you review the density note before standup?'],
    },
    {
      id: 'd2',
      userId: 'you',
      time: '2026-06-30T08:07:00',
      bubbles: ['On it, I will leave comments inline.'],
    },
  ],
  'dm-devon': [
    {
      id: 'd3',
      userId: 'devon',
      time: '2026-06-30T09:30:00',
      bubbles: [
        'Pushed the timeline fix to a branch.',
        'Want to pair on the review after lunch?',
      ],
    },
  ],
};

/** Thread replies, keyed by the message group they answer. */
export const INITIAL_THREADS: Record<string, ThreadReply[]> = {
  m3: [
    {
      id: 't1',
      userId: 'mira',
      time: '2026-06-30T09:19:00',
      text: 'Compact for navigation surfaces. Balanced is for content lists where descriptions carry weight.',
    },
    {
      id: 't2',
      userId: 'devon',
      time: '2026-06-30T09:21:00',
      text: 'Agreed. The sidebar rows here are a good reference implementation.',
    },
  ],
};

export const INITIAL_UNREAD: Record<string, number> = Object.fromEntries(
  [...CHANNELS, ...DIRECT_MESSAGES].map(item => [item.id, item.unread]),
);
