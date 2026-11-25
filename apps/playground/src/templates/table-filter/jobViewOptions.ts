export const densities = [
  {value: 'compact', label: 'Compact'},
  {value: 'balanced', label: 'Balanced'},
  {value: 'spacious', label: 'Spacious'},
];
export const groupings = [
  {value: 'none', label: 'None'},
  {value: 'status', label: 'Status'},
  {value: 'priority', label: 'Priority'},
  {value: 'technician', label: 'Technician'},
  {value: 'customer', label: 'Customer'},
];
export const edges = [
  {
    key: 'stickyStart',
    label: 'First columns',
    options: [
      {value: 'none', label: 'None'},
      {value: 'one', label: 'First column'},
      {value: 'two', label: 'First two columns'},
    ],
  },
  {
    key: 'stickyEnd',
    label: 'Last columns',
    options: [
      {value: 'none', label: 'None'},
      {value: 'one', label: 'Last column'},
      {value: 'two', label: 'Last two columns'},
    ],
  },
] as const;
