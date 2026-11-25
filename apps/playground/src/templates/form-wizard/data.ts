// Data transcribed from the CLI form-wizard page.
export const STEPS = [
  {label: 'Workspace'},
  {label: 'Team', isOptional: true},
  {label: 'Plan'},
  {label: 'Review'},
];

export const REGIONS = [
  {value: 'us-east', label: 'US East (N. Virginia)'},
  {value: 'us-west', label: 'US West (Oregon)'},
  {value: 'eu-central', label: 'EU Central (Frankfurt)'},
  {value: 'ap-southeast', label: 'Asia Pacific (Singapore)'},
];

export const ROLE_LABELS: Record<string, string> = {
  admin: 'Admin',
  member: 'Member',
  guest: 'Guest',
};

export const PLANS = [
  {
    id: 'starter',
    label: 'Starter',
    pricePerSeat: 0,
    seatLimit: 5,
    description: 'Up to 5 members, 3 projects, community support.',
  },
  {
    id: 'growth',
    label: 'Growth',
    pricePerSeat: 24,
    seatLimit: 250,
    description: 'Unlimited projects, integrations, and standard support.',
  },
  {
    id: 'scale',
    label: 'Scale',
    pricePerSeat: 48,
    seatLimit: 2000,
    description: 'Advanced controls, a 99.9% SLA, and a dedicated CSM.',
  },
];

export const ADDONS = [
  {
    id: 'sso',
    label: 'SSO / SAML',
    price: 3,
    description: 'Single sign-on through Okta, Entra ID, or Google.',
  },
  {
    id: 'audit',
    label: 'Audit log export',
    price: 2,
    description: 'Stream workspace audit events to your SIEM.',
  },
  {
    id: 'support',
    label: 'Priority support',
    price: 6,
    description: 'Four-hour response target, 24/5.',
  },
];

// Reserved slugs the backend would reject; checked client-side so the user
// finds out while typing rather than after pressing Create.
export const TAKEN_SLUGS = ['admin', 'app', 'api', 'northwind', 'support'];
