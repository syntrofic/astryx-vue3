// Copyright (c) Meta Platforms, Inc. and affiliates.

// Types
type MemberRole = 'owner' | 'admin' | 'editor' | 'viewer';
type MemberStatus = 'active' | 'invited' | 'suspended';

export interface MemberRow extends Record<string, unknown> {
  id: string;
  name: string;
  email: string;
  role: MemberRole;
  team: string;
  status: MemberStatus;
  lastActive: string;
  lastActiveISO: string;
}

export const ROLE_LABEL: Record<MemberRole, string> = {
  owner: 'Owner',
  admin: 'Admin',
  editor: 'Editor',
  viewer: 'Viewer',
};

// Roles sort by how much access they grant, not alphabetically.
const ROLE_RANK: Record<MemberRole, number> = {
  owner: 0,
  admin: 1,
  editor: 2,
  viewer: 3,
};

export const ROLE_ORDER: MemberRole[] = ['owner', 'admin', 'editor', 'viewer'];

export const STATUS_LABEL: Record<MemberStatus, string> = {
  active: 'Active',
  invited: 'Invited',
  suspended: 'Suspended',
};

export const STATUS_DOT_VARIANT: Record<
  MemberStatus,
  'success' | 'warning' | 'neutral'
> = {
  active: 'success',
  invited: 'warning',
  suspended: 'neutral',
};

const STATUS_RANK: Record<MemberStatus, number> = {
  active: 0,
  invited: 1,
  suspended: 2,
};

// Mock data matching a workspace member roster
export const initialMembers: MemberRow[] = [
  {
    id: '1',
    name: 'Olivia Martin',
    email: 'olivia.martin@example.com',
    role: 'owner',
    team: 'Leadership',
    status: 'active',
    lastActive: 'Today',
    lastActiveISO: '2025-07-08',
  },
  {
    id: '2',
    name: 'Jackson Lee',
    email: 'jackson.lee@example.com',
    role: 'admin',
    team: 'Platform',
    status: 'active',
    lastActive: 'Today',
    lastActiveISO: '2025-07-08',
  },
  {
    id: '3',
    name: 'Isabella Nguyen',
    email: 'isabella.nguyen@example.com',
    role: 'editor',
    team: 'Design',
    status: 'active',
    lastActive: 'Yesterday',
    lastActiveISO: '2025-07-07',
  },
  {
    id: '4',
    name: 'William Kim',
    email: 'william.kim@example.com',
    role: 'editor',
    team: 'Platform',
    status: 'active',
    lastActive: 'Jul 5',
    lastActiveISO: '2025-07-05',
  },
  {
    id: '5',
    name: 'Sofia Davis',
    email: 'sofia.davis@example.com',
    role: 'viewer',
    team: 'Marketing',
    status: 'invited',
    lastActive: 'Never',
    lastActiveISO: '',
  },
  {
    id: '6',
    name: 'Mia Wilson',
    email: 'mia.wilson@example.com',
    role: 'admin',
    team: 'Design',
    status: 'active',
    lastActive: 'Jul 6',
    lastActiveISO: '2025-07-06',
  },
  {
    id: '7',
    name: 'Lucas Brown',
    email: 'lucas.brown@example.com',
    role: 'editor',
    team: 'Mobile',
    status: 'suspended',
    lastActive: 'Jun 2',
    lastActiveISO: '2025-06-02',
  },
  {
    id: '8',
    name: 'Ethan Jones',
    email: 'ethan.jones@example.com',
    role: 'editor',
    team: 'Mobile',
    status: 'active',
    lastActive: 'Jul 3',
    lastActiveISO: '2025-07-03',
  },
  {
    id: '9',
    name: 'Ava Taylor',
    email: 'ava.taylor@example.com',
    role: 'viewer',
    team: 'Finance',
    status: 'active',
    lastActive: 'Jun 28',
    lastActiveISO: '2025-06-28',
  },
  {
    id: '10',
    name: 'Noah Garcia',
    email: 'noah.garcia@example.com',
    role: 'editor',
    team: 'Platform',
    status: 'active',
    lastActive: 'Today',
    lastActiveISO: '2025-07-08',
  },
  {
    id: '11',
    name: 'Emma Rodriguez',
    email: 'emma.rodriguez@example.com',
    role: 'viewer',
    team: 'Support',
    status: 'invited',
    lastActive: 'Never',
    lastActiveISO: '',
  },
  {
    id: '12',
    name: 'Liam Patel',
    email: 'liam.patel@example.com',
    role: 'admin',
    team: 'Security',
    status: 'active',
    lastActive: 'Yesterday',
    lastActiveISO: '2025-07-07',
  },
  {
    id: '13',
    name: 'Charlotte Chen',
    email: 'charlotte.chen@example.com',
    role: 'editor',
    team: 'Marketing',
    status: 'active',
    lastActive: 'Jul 1',
    lastActiveISO: '2025-07-01',
  },
  {
    id: '14',
    name: 'James Okafor',
    email: 'james.okafor@example.com',
    role: 'viewer',
    team: 'Finance',
    status: 'suspended',
    lastActive: 'May 19',
    lastActiveISO: '2025-05-19',
  },
  {
    id: '15',
    name: 'Amelia Novak',
    email: 'amelia.novak@example.com',
    role: 'editor',
    team: 'Support',
    status: 'active',
    lastActive: 'Jul 4',
    lastActiveISO: '2025-07-04',
  },
  {
    id: '16',
    name: 'Henry Silva',
    email: 'henry.silva@example.com',
    role: 'viewer',
    team: 'Security',
    status: 'active',
    lastActive: 'Jun 30',
    lastActiveISO: '2025-06-30',
  },
];

// Comparators for the columns whose display value does not sort correctly as
// text. Every comparator sorts ascending; the table flips it for descending.
export const comparators = {
  role: (a: MemberRow, b: MemberRow) => ROLE_RANK[a.role] - ROLE_RANK[b.role],
  status: (a: MemberRow, b: MemberRow) =>
    STATUS_RANK[a.status] - STATUS_RANK[b.status],
  lastActive: (a: MemberRow, b: MemberRow) =>
    a.lastActiveISO.localeCompare(b.lastActiveISO),
};
