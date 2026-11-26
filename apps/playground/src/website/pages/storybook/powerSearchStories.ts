// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from the pinned Astryx PowerSearch stories.

import {defineComponent, h, shallowRef, type VNodeChild} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {TextInput} from '@syntrofic/core/TextInput';
import {
  PowerSearch,
  type PowerSearchConfig,
  type PowerSearchFilter,
  type PowerSearchComponents,
  type PowerSearchProps,
  type PowerSearchTokenProps,
  type PowerSearchEditorProps,
  resolveOperatorLabel,
} from '@syntrofic/core/PowerSearch';
import {HStack} from '@syntrofic/core/Stack';
import {Token} from '@syntrofic/core/Token';
import type {SearchableItem, SearchSource} from '@syntrofic/core/Typeahead';
import {
  MagnifyingGlassIcon,
  nearFullTokenRow,
  defaultFiltersBesideSearch,
  tokenRowWhenRestingStylesWin,
} from './powerSearchStorySupport';
import type {Fixture} from './storyCatalog';

type SearchArgs = Partial<PowerSearchProps>;
const powerSearchControls = {
  placeholder: undefined, isDisabled: false, disabledMessage: undefined, isReadOnly: false,
  hasClear: true, maxTokenLength: 40, maxSearchResults: 10, maxOperatorMenuItems: undefined,
  menuWidth: undefined, popoverSaveButtonLabel: undefined, size: 'md',
} satisfies SearchArgs;

function fixture(
  name: string,
  setup: (args: SearchArgs) => () => VNodeChild,
  options: {
    title?: string;
    args?: Fixture['props'];
    decorator?: Record<string, unknown>;
    rtl?: boolean;
    viewport?: Fixture['viewport'];
    play?: Fixture['play'];
    fixedControls?: readonly (keyof typeof powerSearchControls)[];
  } = {},
): Fixture {
  const controls = Object.keys(powerSearchControls) as (keyof typeof powerSearchControls)[];
  const editable = controls.filter(control => !options.fixedControls?.includes(control));
  const defaults = options.args && Object.fromEntries(editable.map(control => [control, powerSearchControls[control]]));
  return {
    name,
    title: options.title,
    props: defaults && {...defaults, ...options.args},
    fullscreenArgs: defaults ? editable : undefined,
    viewport: options.viewport,
    play: options.play,
    view: defineComponent({
      name: `PowerSearchStory${name}`,
      inheritAttrs: false,
      setup(_, {attrs}) {
        const render = setup(attrs as SearchArgs);
        return () =>
          h('div', {style: {display: 'grid', gridTemplateColumns: 'minmax(0, 600px)'}}, [
            options.decorator || options.rtl
              ? h('div', {...options.decorator, dir: options.rtl ? 'rtl' : undefined}, [render()])
              : render(),
          ]);
      },
    }),
  };
}

const statusValues = [
  {value: 'open', label: 'Open'},
  {value: 'in_progress', label: 'In Progress'},
  {value: 'review', label: 'In Review'},
  {value: 'closed', label: 'Closed'},
  {value: 'blocked', label: 'Blocked'},
];

const priorityValues = [
  {value: 'p0', label: 'P0 - Critical'},
  {value: 'p1', label: 'P1 - High'},
  {value: 'p2', label: 'P2 - Medium'},
  {value: 'p3', label: 'P3 - Low'},
];

const tagValues = [
  {value: 'bug', label: 'Bug'},
  {value: 'feature', label: 'Feature'},
  {value: 'docs', label: 'Documentation'},
  {value: 'perf', label: 'Performance'},
  {value: 'security', label: 'Security'},
  {value: 'ux', label: 'UX'},
  {value: 'infra', label: 'Infrastructure'},
];

const users: SearchableItem[] = [
  {
    id: 'user-1',
    label: 'Alice Johnson',
    auxiliaryData: {photo: 'https://i.pravatar.cc/150?u=alice'},
  },
  {
    id: 'user-2',
    label: 'Bob Smith',
    auxiliaryData: {photo: 'https://i.pravatar.cc/150?u=bob'},
  },
  {
    id: 'user-3',
    label: 'Charlie Brown',
    auxiliaryData: {photo: 'https://i.pravatar.cc/150?u=charlie'},
  },
  {
    id: 'user-4',
    label: 'Diana Prince',
    auxiliaryData: {photo: 'https://i.pravatar.cc/150?u=diana'},
  },
  {
    id: 'user-5',
    label: 'Eve Williams',
    auxiliaryData: {photo: 'https://i.pravatar.cc/150?u=eve'},
  },
  {
    id: 'user-6',
    label: 'Frank Miller',
    auxiliaryData: {photo: 'https://i.pravatar.cc/150?u=frank'},
  },
];

const userSource: SearchSource = {
  search: (query: string) =>
    users.filter((u) => u.label.toLowerCase().includes(query.toLowerCase())),
  bootstrap: () => users,
};

const basicConfig: PowerSearchConfig = {
  name: 'BasicSearch',
  fields: [
    {
      key: 'status',
      label: 'Status',
      defaultOperator: 'is',
      operators: [
        {
          key: 'is',
          label: 'is',
          value: {type: 'enum', values: statusValues},
        },
        {
          key: 'is_not',
          label: 'is not',
          value: {type: 'enum', values: statusValues},
        },
      ],
    },
    {
      key: 'title',
      label: 'Title',
      defaultOperator: 'contains',
      operators: [
        {key: 'contains', label: 'contains', value: {type: 'string'}},
        {
          key: 'not_contains',
          label: 'does not contain',
          value: {type: 'string'},
        },
      ],
    },
    {
      key: 'priority',
      label: 'Priority',
      defaultOperator: 'is',
      operators: [
        {
          key: 'is',
          label: 'is',
          value: {type: 'enum', values: priorityValues},
        },
      ],
    },
  ],
};

const fullConfig: PowerSearchConfig = {
  name: 'FullSearch',
  fields: [
    {
      key: 'status',
      label: 'Status',
      defaultOperator: 'any_of',
      operators: [
        {
          key: 'any_of',
          label: 'is any of',
          value: {type: 'enum_list', values: statusValues},
        },
        {
          key: 'none_of',
          label: 'is none of',
          value: {type: 'enum_list', values: statusValues},
        },
      ],
    },
    {
      key: 'title',
      label: 'Title',
      defaultOperator: 'contains',
      operators: [
        {key: 'contains', label: 'contains', value: {type: 'string'}},
        {
          key: 'not_contains',
          label: 'does not contain',
          value: {type: 'string'},
        },
      ],
    },
    {
      key: 'priority',
      label: 'Priority',
      defaultOperator: 'is',
      operators: [
        {
          key: 'is',
          label: 'is',
          value: {type: 'enum', values: priorityValues},
        },
      ],
    },
    {
      key: 'assignee',
      label: 'Assignee',
      defaultOperator: 'any_of',
      typeaheadAliases: ['owner', 'assigned'],
      operators: [
        {
          key: 'any_of',
          label: 'is any of',
          value: {type: 'entity_list', searchSource: userSource},
        },
        {
          key: 'none_of',
          label: 'is none of',
          value: {type: 'entity_list', searchSource: userSource},
        },
      ],
    },
    {
      key: 'tags',
      label: 'Tags',
      defaultOperator: 'include',
      operators: [
        {
          key: 'include',
          label: 'include',
          value: {type: 'enum_list', values: tagValues},
        },
        {
          key: 'exclude',
          label: 'exclude',
          value: {type: 'enum_list', values: tagValues},
        },
      ],
    },
    {
      key: 'line_count',
      label: 'Line count',
      defaultOperator: 'gt',
      operators: [
        {
          key: 'gt',
          label: 'is greater than',
          value: {
            type: 'integer',
            minValue: 0,
            maxValue: 10000,
            units: 'lines',
          },
        },
        {
          key: 'lt',
          label: 'is less than',
          value: {
            type: 'integer',
            minValue: 0,
            maxValue: 10000,
            units: 'lines',
          },
        },
      ],
    },
    {
      key: 'cost',
      label: 'Cost',
      defaultOperator: 'gt',
      operators: [
        {
          key: 'gt',
          label: '>',
          value: {type: 'float', minValue: 0, maxValue: 100000, units: 'USD'},
        },
        {
          key: 'lt',
          label: '<',
          value: {type: 'float', minValue: 0, maxValue: 100000, units: 'USD'},
        },
      ],
    },
    {
      key: 'created',
      label: 'Created',
      defaultOperator: 'after',
      operators: [
        {
          key: 'after',
          label: 'is after',
          value: {type: 'date_absolute', isDateOnly: true},
        },
        {
          key: 'newer_than',
          label: 'is newer than',
          value: {
            type: 'date_relative',
            isPastAllowed: true,
            isFutureAllowed: false,
          },
        },
        {
          key: 'between',
          label: 'is between',
          value: {type: 'date_range'},
        },
      ],
    },
    {
      key: 'ids',
      label: 'ID',
      defaultOperator: 'in',
      operators: [{key: 'in', label: 'is any of', value: {type: 'string_list'}}],
    },
    {
      key: 'unread',
      label: 'Unread only',
      defaultOperator: 'yes',
      operators: [{key: 'yes', label: '', value: {type: 'empty'}}],
    },
  ],
};

function simpleField(
  key: string,
  label: string,
  group?: string,
): PowerSearchConfig['fields'][number] {
  return {
    key,
    label,
    group,
    defaultOperator: 'contains',
    operators: [
      {key: 'contains', label: 'contains', value: {type: 'string'}},
      {
        key: 'not_contains',
        label: 'does not contain',
        value: {type: 'string'},
      },
    ],
  };
}

const issueTrackerPeople: SearchableItem[] = Array.from({length: 25}, (_, index) => ({
  id: `person-${index + 1}`,
  label: `Person ${String(index + 1).padStart(2, '0')}`,
}));

const issueTrackerPeopleSource: SearchSource = {
  search: (query) =>
    issueTrackerPeople.filter((person) => person.label.toLowerCase().includes(query.toLowerCase())),
  bootstrap: () => issueTrackerPeople,
};

function peopleField(key: string, label: string): PowerSearchConfig['fields'][number] {
  return {
    key,
    label,
    group: 'People',
    defaultOperator: 'any_of',
    operators: [
      {
        key: 'any_of',
        label: 'is any of',
        value: {type: 'entity_list', searchSource: issueTrackerPeopleSource},
      },
    ],
  };
}

const issueTrackerConfig: PowerSearchConfig = {
  name: 'IssueTrackerSearch',
  fields: [
    {
      key: 'status',
      label: 'Status',
      defaultOperator: 'any_of',
      operators: [
        {
          key: 'any_of',
          label: 'is any of',
          value: {type: 'enum_list', values: statusValues},
        },
      ],
    },
    {
      key: 'priority',
      label: 'Priority',
      defaultOperator: 'is',
      operators: [{key: 'is', label: 'is', value: {type: 'enum', values: priorityValues}}],
    },
    simpleField('title', 'Title'),
    simpleField('labels', 'Labels'),
    peopleField('owner', 'Owner'),
    peopleField('creator', 'Creator'),
    peopleField('subscriber', 'Subscriber'),
    peopleField('reviewer', 'Reviewer'),
    simpleField('project', 'Project', 'Planning'),
    simpleField('milestone', 'Milestone', 'Planning'),
    simpleField('sprint', 'Sprint', 'Planning'),
    simpleField('estimate', 'Estimate', 'Planning'),
    {
      key: 'due_date',
      label: 'Due date',
      group: 'Planning',
      defaultOperator: 'before',
      operators: [
        {
          key: 'before',
          label: 'is before',
          value: {type: 'date_absolute', isDateOnly: true},
        },
      ],
    },
    {
      key: 'created',
      label: 'Created',
      group: 'Activity',
      defaultOperator: 'after',
      operators: [
        {
          key: 'after',
          label: 'is after',
          value: {type: 'date_absolute', isDateOnly: true},
        },
      ],
    },
    {
      key: 'updated',
      label: 'Updated',
      group: 'Activity',
      defaultOperator: 'after',
      operators: [
        {
          key: 'after',
          label: 'is after',
          value: {type: 'date_absolute', isDateOnly: true},
        },
      ],
    },
    {
      key: 'comment_count',
      label: 'Comment count',
      group: 'Activity',
      defaultOperator: 'gt',
      operators: [
        {
          key: 'gt',
          label: 'is greater than',
          value: {type: 'integer', minValue: 0},
        },
      ],
    },
    simpleField('linked_items', 'Linked items', 'Activity'),
  ],
};

const DefaultRender: (args: SearchArgs) => () => VNodeChild = (args) => {
  const filtersState = shallowRef<PowerSearchFilter[]>([]);
  const setFilters = (next: typeof filtersState.value) => {
    filtersState.value = next;
  };
  return () => {
    const filters = filtersState.value;
    return h(PowerSearch, {
      ...args,
      config: basicConfig,
      filters: filters,
      onChange: (newFilters) => setFilters([...newFilters]),
    });
  };
};

const DefaultOptions = {
  args: {
    placeholder: 'Search by status, title, priority...',
  },
};

const WithPresetFiltersRender: (args: SearchArgs) => () => VNodeChild = (args) => {
  const filtersState = shallowRef<PowerSearchFilter[]>([
    {field: 'status', operator: 'is', value: {type: 'enum', value: 'open'}},
    {
      field: 'priority',
      operator: 'is',
      value: {type: 'enum', value: 'p1'},
    },
  ]);
  const setFilters = (next: typeof filtersState.value) => {
    filtersState.value = next;
  };
  return () => {
    const filters = filtersState.value;
    return h(PowerSearch, {
      ...args,
      config: basicConfig,
      filters: filters,
      onChange: (newFilters) => setFilters([...newFilters]),
    });
  };
};

const WithPresetFiltersOptions = {
  title: 'Pre-set Filters',
  args: {
    placeholder: 'Add more filters...',
  },
};

const NearFullTokenRowRender: (args: SearchArgs) => () => VNodeChild = (args) => {
  const filtersState = shallowRef<PowerSearchFilter[]>([
    {field: 'status', operator: 'is', value: {type: 'enum', value: 'open'}},
    {
      field: 'priority',
      operator: 'is',
      value: {type: 'enum', value: 'p1'},
    },
    {
      field: 'title',
      operator: 'contains',
      value: {type: 'string', value: 'aaaaaaaaaaaaa'},
    },
  ]);
  const setFilters = (next: typeof filtersState.value) => {
    filtersState.value = next;
  };
  return () => {
    const filters = filtersState.value;
    return h(PowerSearch, {
      ...args,
      config: basicConfig,
      filters: filters,
      onChange: (newFilters) => setFilters([...newFilters]),
    });
  };
};

const NearFullTokenRowOptions = {
  title: 'Near-full Token Row',
  decorator: {style: {inlineSize: 'min(100%, 558px)'}},
  args: {
    placeholder: 'Add more filters...',
  },
  play: nearFullTokenRow,
};

const NearFullTokenRowRTLOptions = {
  rtl: true,
  ...NearFullTokenRowOptions,
  title: 'Near-full Token Row (RTL)',
};

const tokenRowGuardFilters: PowerSearchFilter[] = [
  {field: 'status', operator: 'is', value: {type: 'enum', value: 'open'}},
  {field: 'priority', operator: 'is', value: {type: 'enum', value: 'p1'}},
  {
    field: 'title',
    operator: 'contains',
    value: {type: 'string', value: 'release notes'},
  },
];

const DefaultFiltersBesideSearchRender: (args: SearchArgs) => () => VNodeChild = (args) => {
  const filtersState = shallowRef(tokenRowGuardFilters);
  const setFilters = (next: typeof filtersState.value) => {
    filtersState.value = next;
  };
  return () => {
    const filters = filtersState.value;
    return h('div', {style: {width: '600px'}}, [
      h(PowerSearch, {
        ...args,
        config: basicConfig,
        filters: filters,
        onChange: (newFilters) => setFilters([...newFilters]),
      }),
    ]);
  };
};

const DefaultFiltersBesideSearchOptions = {
  title: 'Default filters beside the search input',
  args: {
    placeholder: 'Add more filters...',
  },
  play: defaultFiltersBesideSearch,
};

const DefaultFiltersBesideSearchRTLOptions = {
  rtl: true,
  ...DefaultFiltersBesideSearchOptions,
  title: 'Default filters beside the search input (RTL)',
};

const TokenRowWhenRestingStylesWinRender: (args: SearchArgs) => () => VNodeChild = (args) => {
  const filtersState = shallowRef(tokenRowGuardFilters.slice(0, 2));
  const setFilters = (next: typeof filtersState.value) => {
    filtersState.value = next;
  };
  return () => {
    const filters = filtersState.value;
    return h('div', {style: {width: '600px'}}, [
      h(PowerSearch, {
        ...args,
        config: basicConfig,
        filters: filters,
        onChange: (newFilters) => setFilters([...newFilters]),
      }),
    ]);
  };
};

const TokenRowWhenRestingStylesWinOptions = {
  title: 'Token row when resting styles win',
  args: {
    placeholder: 'Add more filters...',
  },
  play: tokenRowWhenRestingStylesWin,
};

const FullFeaturedRender: (args: SearchArgs) => () => VNodeChild = (args) => {
  const filtersState = shallowRef<PowerSearchFilter[]>([]);
  const setFilters = (next: typeof filtersState.value) => {
    filtersState.value = next;
  };
  return () => {
    const filters = filtersState.value;
    return h('div', null, [
      h(PowerSearch, {
        ...args,
        config: fullConfig,
        filters: filters,
        onChange: (newFilters, _changeType, _index) => {
          setFilters([...newFilters]);
        },
      }),
      filters.length > 0 &&
        h(
          'pre',
          {
            style: {
              marginTop: '16px',
              padding: '12px',
              backgroundColor: '#f5f5f5',
              borderRadius: '8px',
              fontSize: '12px',
              overflow: 'auto',
            },
          },
          [JSON.stringify(filters, null, 2)],
        ),
    ]);
  };
};

const FullFeaturedOptions = {
  title: 'Full Featured (All Field Types)',
  args: {
    placeholder: 'Search...',
  },
  decorator: {style: {width: '700px'}},
};

const IssueTrackerRender: (args: SearchArgs) => () => VNodeChild = (args) => {
  const filtersState = shallowRef<PowerSearchFilter[]>([]);
  const setFilters = (next: typeof filtersState.value) => {
    filtersState.value = next;
  };
  return () => {
    const filters = filtersState.value;
    return h(PowerSearch, {
      ...args,
      config: issueTrackerConfig,
      filters: filters,
      onChange: (newFilters) => setFilters([...newFilters]),
    });
  };
};

const IssueTrackerOptions = {
  title: 'Issue Tracker (Grouped Fields)',
  args: {
    placeholder: 'Filter issues...',
    hasAutoFocus: true,
    maxSearchResults: 2,
    maxOperatorMenuItems: 2,
    menuWidth: 700,
    presentation: 'popover',
  },
  decorator: {style: {width: '500px', minHeight: '420px'}},
};

const WithEnumListFiltersRender: (args: SearchArgs) => () => VNodeChild = (args) => {
  const filtersState = shallowRef<PowerSearchFilter[]>([
    {
      field: 'status',
      operator: 'any_of',
      value: {type: 'enum_list', value: ['open', 'in_progress']},
    },
    {
      field: 'tags',
      operator: 'include',
      value: {type: 'enum_list', value: ['bug', 'security']},
    },
  ]);
  const setFilters = (next: typeof filtersState.value) => {
    filtersState.value = next;
  };
  return () => {
    const filters = filtersState.value;
    return h(PowerSearch, {
      ...args,
      config: fullConfig,
      filters: filters,
      onChange: (newFilters) => setFilters([...newFilters]),
    });
  };
};

const WithEnumListFiltersOptions = {
  title: 'Multi-value Filters',
  args: {
    placeholder: 'Add more filters...',
  },
  decorator: {style: {width: '700px'}},
};

const WithEntityFiltersRender: (args: SearchArgs) => () => VNodeChild = (args) => {
  const filtersState = shallowRef<PowerSearchFilter[]>([
    {
      field: 'assignee',
      operator: 'any_of',
      value: {
        type: 'entity_list',
        value: [
          {id: 'user-1', label: 'Alice Johnson'},
          {id: 'user-3', label: 'Charlie Brown'},
        ],
      },
    },
  ]);
  const setFilters = (next: typeof filtersState.value) => {
    filtersState.value = next;
  };
  return () => {
    const filters = filtersState.value;
    return h(PowerSearch, {
      ...args,
      config: fullConfig,
      filters: filters,
      onChange: (newFilters) => setFilters([...newFilters]),
    });
  };
};

const WithEntityFiltersOptions = {
  title: 'Entity Filters',
  args: {
    placeholder: 'Add more filters...',
  },
  decorator: {style: {width: '700px'}},
};

const WithNumericFiltersRender: (args: SearchArgs) => () => VNodeChild = (args) => {
  const filtersState = shallowRef<PowerSearchFilter[]>([
    {
      field: 'line_count',
      operator: 'gt',
      value: {type: 'integer', value: 100},
    },
    {
      field: 'cost',
      operator: 'lt',
      value: {type: 'float', value: 500.5},
    },
  ]);
  const setFilters = (next: typeof filtersState.value) => {
    filtersState.value = next;
  };
  return () => {
    const filters = filtersState.value;
    return h(PowerSearch, {
      ...args,
      config: fullConfig,
      filters: filters,
      onChange: (newFilters) => setFilters([...newFilters]),
    });
  };
};

const WithNumericFiltersOptions = {
  title: 'Numeric Filters',
  args: {
    placeholder: 'Add more filters...',
  },
  decorator: {style: {width: '700px'}},
};

const WithDateFiltersRender: (args: SearchArgs) => () => VNodeChild = (args) => {
  const filtersState = shallowRef<PowerSearchFilter[]>([
    {
      field: 'created',
      operator: 'between',
      value: {
        type: 'date_range',
        value: {
          start: {
            type: 'ABSOLUTE',
            unixSeconds: Date.parse('2026-01-05T00:00:00Z') / 1000,
          },
          end: {
            type: 'ABSOLUTE',
            unixSeconds: Date.parse('2026-01-07T00:00:00Z') / 1000,
          },
        },
      },
    },
  ]);
  const setFilters = (next: typeof filtersState.value) => {
    filtersState.value = next;
  };
  return () => {
    const filters = filtersState.value;
    return h(PowerSearch, {
      ...args,
      config: fullConfig,
      filters: filters,
      onChange: (newFilters) => setFilters([...newFilters]),
    });
  };
};

const WithDateFiltersOptions = {
  title: 'Date Filters',
  args: {
    placeholder: 'Add more filters...',
  },
  decorator: {style: {width: '700px'}},
};

const WithEmptyFilterRender: (args: SearchArgs) => () => VNodeChild = (args) => {
  const filtersState = shallowRef<PowerSearchFilter[]>([
    {field: 'unread', operator: 'yes', value: {type: 'empty'}},
  ]);
  const setFilters = (next: typeof filtersState.value) => {
    filtersState.value = next;
  };
  return () => {
    const filters = filtersState.value;
    return h(PowerSearch, {
      ...args,
      config: fullConfig,
      filters: filters,
      onChange: (newFilters) => setFilters([...newFilters]),
    });
  };
};

const WithEmptyFilterOptions = {
  title: 'Boolean / Empty Filters',
  args: {
    placeholder: 'Add more filters...',
  },
  decorator: {style: {width: '700px'}},
};

const ReadOnlyRender: (args: SearchArgs) => () => VNodeChild = (args) => {
  const filters: PowerSearchFilter[] = [
    {field: 'status', operator: 'is', value: {type: 'enum', value: 'open'}},
    {
      field: 'priority',
      operator: 'is',
      value: {type: 'enum', value: 'p0'},
    },
  ];
  return () => {
    return h(PowerSearch, {
      ...args,
      config: basicConfig,
      filters: filters,
      onChange: () => {},
      isReadOnly: true,
    });
  };
};

const ReadOnlyOptions = {
  title: 'Read Only',
  fixedControls: ['isReadOnly'] as const,
  args: {
    placeholder: 'Search...',
  },
};

const DisabledRender: (args: SearchArgs) => () => VNodeChild = (args) => {
  const filters: PowerSearchFilter[] = [
    {field: 'status', operator: 'is', value: {type: 'enum', value: 'open'}},
  ];
  return () => {
    return h(PowerSearch, {
      ...args,
      config: basicConfig,
      filters: filters,
      onChange: () => {},
      isDisabled: true,
    });
  };
};

const DisabledOptions = {
  fixedControls: ['isDisabled'] as const,
  args: {
    placeholder: 'Search...',
  },
};

const WithErrorRender: (args: SearchArgs) => () => VNodeChild = (args) => {
  const filtersState = shallowRef<PowerSearchFilter[]>([]);
  const setFilters = (next: typeof filtersState.value) => {
    filtersState.value = next;
  };
  return () => {
    const filters = filtersState.value;
    return h(PowerSearch, {
      ...args,
      config: basicConfig,
      filters: filters,
      onChange: (newFilters) => setFilters([...newFilters]),
      status: {type: 'error', message: 'Invalid filter combination'},
    });
  };
};

const WithErrorOptions = {
  title: 'With Error Status',
  args: {
    placeholder: 'Search...',
  },
};

const WithWarningRender: (args: SearchArgs) => () => VNodeChild = (args) => {
  const filtersState = shallowRef<PowerSearchFilter[]>([
    {
      field: 'title',
      operator: 'contains',
      value: {type: 'string', value: 'test'},
    },
  ]);
  const setFilters = (next: typeof filtersState.value) => {
    filtersState.value = next;
  };
  return () => {
    const filters = filtersState.value;
    return h(PowerSearch, {
      ...args,
      config: basicConfig,
      filters: filters,
      onChange: (newFilters) => setFilters([...newFilters]),
      status: {type: 'warning', message: 'Broad search may be slow'},
    });
  };
};

const WithWarningOptions = {
  title: 'With Warning Status',
  args: {
    placeholder: 'Search...',
  },
};

const ManyFiltersRender: (args: SearchArgs) => () => VNodeChild = (args) => {
  const filtersState = shallowRef<PowerSearchFilter[]>([
    {
      field: 'status',
      operator: 'any_of',
      value: {type: 'enum_list', value: ['open', 'in_progress']},
    },
    {field: 'priority', operator: 'is', value: {type: 'enum', value: 'p1'}},
    {
      field: 'title',
      operator: 'contains',
      value: {type: 'string', value: 'login'},
    },
    {
      field: 'assignee',
      operator: 'any_of',
      value: {
        type: 'entity_list',
        value: [{id: 'user-1', label: 'Alice Johnson'}],
      },
    },
    {
      field: 'tags',
      operator: 'include',
      value: {type: 'enum_list', value: ['bug']},
    },
    {
      field: 'line_count',
      operator: 'gt',
      value: {type: 'integer', value: 50},
    },
    {
      field: 'created',
      operator: 'after',
      value: {
        type: 'date_absolute',
        unixSeconds: Math.floor(new Date('2025-06-01').getTime() / 1000),
      },
    },
  ]);
  const setFilters = (next: typeof filtersState.value) => {
    filtersState.value = next;
  };
  return () => {
    const filters = filtersState.value;
    return h(PowerSearch, {
      ...args,
      config: fullConfig,
      filters: filters,
      onChange: (newFilters) => setFilters([...newFilters]),
    });
  };
};

const ManyFiltersOptions = {
  title: 'Many Filters',
  args: {
    placeholder: 'Add more filters...',
  },
  decorator: {style: {width: '800px'}},
};

const WithOnChangeTrackingRender: (args: SearchArgs) => () => VNodeChild = (args) => {
  const filtersState = shallowRef<PowerSearchFilter[]>([]);
  const setFilters = (next: typeof filtersState.value) => {
    filtersState.value = next;
  };
  const logState = shallowRef<string[]>([]);
  const setLog = (next: typeof logState.value | ((previous: string[]) => string[])) => {
    logState.value = typeof next === 'function' ? next(logState.value) : next;
  };
  return () => {
    const filters = filtersState.value;
    const log = logState.value;
    return h('div', null, [
      h(PowerSearch, {
        ...args,
        config: basicConfig,
        filters: filters,
        onChange: (newFilters, changeType, index) => {
          setFilters([...newFilters]);
          setLog((prev) => [
            ...prev,
            `${changeType} at index ${index} (${newFilters.length} filters total)`,
          ]);
        },
      }),
      log.length > 0 &&
        h(
          'div',
          {
            style: {
              marginTop: '16px',
              padding: '12px',
              backgroundColor: '#f5f5f5',
              borderRadius: '8px',
              fontSize: '12px',
              maxHeight: '200px',
              overflow: 'auto',
            },
          },
          [
            h('strong', null, ['Change log:']),
            h('ul', {style: {margin: '4px 0', paddingInlineStart: '20px'}}, [
              log.map((entry, i) => h('li', {key: i}, [entry])),
            ]),
          ],
        ),
    ]);
  };
};

const WithOnChangeTrackingOptions = {
  title: 'Change Tracking',
  args: {
    placeholder: 'Try adding, editing, and removing filters...',
  },
};

const nestedConfig: PowerSearchConfig = {
  name: 'NestedSearch',
  fields: [
    {
      key: 'status',
      label: 'Status',
      defaultOperator: 'is',
      operators: [
        {
          key: 'is',
          label: 'is',
          value: {type: 'enum', values: statusValues},
        },
        {
          key: 'is_not',
          label: 'is not',
          value: {type: 'enum', values: statusValues},
        },
      ],
    },
    {
      key: 'title',
      label: 'Title',
      defaultOperator: 'contains',
      operators: [{key: 'contains', label: 'contains', value: {type: 'string'}}],
    },
    {
      key: 'priority',
      label: 'Priority',
      defaultOperator: 'is',
      operators: [
        {
          key: 'is',
          label: 'is',
          value: {type: 'enum', values: priorityValues},
        },
      ],
    },
    {
      key: 'or_group',
      label: 'Any of (OR)',
      defaultOperator: 'match_any',
      operators: [{key: 'match_any', label: 'match any', value: {type: 'nested'}}],
    },
    {
      key: 'and_group',
      label: 'All of (AND)',
      defaultOperator: 'match_all',
      operators: [{key: 'match_all', label: 'match all', value: {type: 'nested'}}],
    },
  ],
};

const WithNestedFiltersRender: (args: SearchArgs) => () => VNodeChild = (args) => {
  const filtersState = shallowRef<PowerSearchFilter[]>([
    {
      field: 'or_group',
      operator: 'match_any',
      value: {
        type: 'nested',
        value: [
          {
            field: 'status',
            operator: 'is',
            value: {type: 'enum', value: 'open'},
          },
          {
            field: 'status',
            operator: 'is',
            value: {type: 'enum', value: 'in_progress'},
          },
        ],
      },
    },
    {
      field: 'priority',
      operator: 'is',
      value: {type: 'enum', value: 'p0'},
    },
    {
      field: 'and_group',
      operator: 'match_all',
      value: {
        type: 'nested',
        value: [
          {
            field: 'title',
            operator: 'contains',
            value: {type: 'string', value: 'login'},
          },
          {
            field: 'status',
            operator: 'is_not',
            value: {type: 'enum', value: 'closed'},
          },
        ],
      },
    },
  ]);
  const setFilters = (next: typeof filtersState.value) => {
    filtersState.value = next;
  };
  return () => {
    const filters = filtersState.value;
    return h('div', null, [
      h(PowerSearch, {
        ...args,
        config: nestedConfig,
        filters: filters,
        onChange: (newFilters) => setFilters([...newFilters]),
      }),
      filters.length > 0 &&
        h(
          'pre',
          {
            style: {
              marginTop: '16px',
              padding: '12px',
              backgroundColor: '#f5f5f5',
              borderRadius: '8px',
              fontSize: '12px',
              overflow: 'auto',
            },
          },
          [JSON.stringify(filters, null, 2)],
        ),
    ]);
  };
};

const WithNestedFiltersOptions = {
  title: 'Nested Filters',
  args: {
    placeholder: 'Add filters...',
  },
  decorator: {style: {width: '700px'}},
};

const contentSearchConfig: PowerSearchConfig = {
  name: 'ContentSearch',
  contentSearchFieldKey: 'title',
  fields: [
    {
      key: 'title',
      label: 'Title',
      defaultOperator: 'contains',
      operators: [
        {key: 'contains', label: 'contains', value: {type: 'string'}},
        {
          key: 'not_contains',
          label: 'does not contain',
          value: {type: 'string'},
        },
      ],
    },
    {
      key: 'status',
      label: 'Status',
      defaultOperator: 'is',
      operators: [
        {
          key: 'is',
          label: 'is',
          value: {type: 'enum', values: statusValues},
        },
        {
          key: 'is_not',
          label: 'is not',
          value: {type: 'enum', values: statusValues},
        },
      ],
    },
    {
      key: 'priority',
      label: 'Priority',
      defaultOperator: 'is',
      operators: [
        {
          key: 'is',
          label: 'is',
          value: {type: 'enum', values: priorityValues},
        },
      ],
    },
  ],
};

const WithContentSearchFieldKeyRender: (args: SearchArgs) => () => VNodeChild = (args) => {
  const filtersState = shallowRef<PowerSearchFilter[]>([]);
  const setFilters = (next: typeof filtersState.value) => {
    filtersState.value = next;
  };
  return () => {
    const filters = filtersState.value;
    return h('div', null, [
      h(PowerSearch, {
        ...args,
        config: contentSearchConfig,
        filters: filters,
        onChange: (newFilters) => setFilters([...newFilters]),
      }),
      filters.length > 0 &&
        h(
          'pre',
          {
            style: {
              marginTop: '16px',
              padding: '12px',
              backgroundColor: '#f5f5f5',
              borderRadius: '8px',
              fontSize: '12px',
              overflow: 'auto',
            },
          },
          [JSON.stringify(filters, null, 2)],
        ),
    ]);
  };
};

const WithContentSearchFieldKeyOptions = {
  title: 'Content Search Field Key',
  args: {
    placeholder: 'Type to search by title, or pick a field...',
  },
};

const SizeVariantsRender: (args: SearchArgs) => () => VNodeChild = (args) => {
  const smFiltersState = shallowRef<PowerSearchFilter[]>([
    {field: 'status', operator: 'is', value: {type: 'enum', value: 'open'}},
  ]);
  const setSmFilters = (next: typeof smFiltersState.value) => {
    smFiltersState.value = next;
  };
  const mdFiltersState = shallowRef<PowerSearchFilter[]>([
    {field: 'status', operator: 'is', value: {type: 'enum', value: 'open'}},
  ]);
  const setMdFilters = (next: typeof mdFiltersState.value) => {
    mdFiltersState.value = next;
  };
  const lgFiltersState = shallowRef<PowerSearchFilter[]>([
    {field: 'status', operator: 'is', value: {type: 'enum', value: 'open'}},
  ]);
  const setLgFilters = (next: typeof lgFiltersState.value) => {
    lgFiltersState.value = next;
  };
  return () => {
    const smFilters = smFiltersState.value;
    const mdFilters = mdFiltersState.value;
    const lgFilters = lgFiltersState.value;
    return h('div', {style: {display: 'flex', flexDirection: 'column', gap: '16px'}}, [
      h(PowerSearch, {
        label: 'Small (28px)',
        config: basicConfig,
        filters: smFilters,
        onChange: (newFilters) => setSmFilters([...newFilters]),
        placeholder: 'Small size',
        size: 'sm',
      }),
      h(PowerSearch, {
        label: 'Medium (32px)',
        config: basicConfig,
        filters: mdFilters,
        onChange: (newFilters) => setMdFilters([...newFilters]),
        placeholder: 'Medium size (default)',
        size: 'md',
      }),
      h(PowerSearch, {
        label: 'Large (36px)',
        config: basicConfig,
        filters: lgFilters,
        onChange: (newFilters) => setLgFilters([...newFilters]),
        placeholder: 'Large size',
        size: 'lg',
      }),
    ]);
  };
};

const WithStartIconRender: (args: SearchArgs) => () => VNodeChild = (args) => {
  const filtersState = shallowRef<PowerSearchFilter[]>([]);
  const setFilters = (next: typeof filtersState.value) => {
    filtersState.value = next;
  };
  return () => {
    const filters = filtersState.value;
    return h(PowerSearch, {
      ...args,
      config: basicConfig,
      filters: filters,
      onChange: (newFilters) => setFilters([...newFilters]),
      startIcon: MagnifyingGlassIcon,
    });
  };
};

const WithStartIconOptions = {
  title: 'With Start Icon',
  args: {
    label: 'Search',
    isLabelHidden: true,
    placeholder: 'Search...',
  },
};

const WithResultCountRender: (args: SearchArgs) => () => VNodeChild = (args) => {
  const filtersState = shallowRef<PowerSearchFilter[]>([
    {field: 'status', operator: 'is', value: {type: 'enum', value: 'open'}},
  ]);
  const setFilters = (next: typeof filtersState.value) => {
    filtersState.value = next;
  };
  return () => {
    const filters = filtersState.value;
    return h(PowerSearch, {
      ...args,
      config: basicConfig,
      filters: filters,
      onChange: (newFilters) => setFilters([...newFilters]),
      resultCount: 1234,
      startIcon: MagnifyingGlassIcon,
    });
  };
};

const WithResultCountOptions = {
  title: 'With Result Count',
  args: {
    label: 'Search',
    isLabelHidden: true,
    placeholder: 'Search...',
  },
};

const WithEndContentPowerSearchRender: (args: SearchArgs) => () => VNodeChild = (args) => {
  const filtersState = shallowRef<PowerSearchFilter[]>([]);
  const setFilters = (next: typeof filtersState.value) => {
    filtersState.value = next;
  };
  return () => {
    const filters = filtersState.value;
    return h(PowerSearch, {
      ...args,
      config: basicConfig,
      filters: filters,
      onChange: (newFilters) => setFilters([...newFilters]),
      resultCount: 42,
      endContent: h(Button, {
        label: 'Save',
        variant: 'primary',
        size: 'sm',
        style: {height: '20px'},
      }),
    });
  };
};

const WithEndContentPowerSearchOptions = {
  title: 'With End Content and Result Count',
  args: {
    label: 'Search',
    isLabelHidden: true,
    placeholder: 'Search...',
    size: 'lg',
  },
};

const overflowFilters: PowerSearchFilter[] = [
  {
    field: 'status',
    operator: 'any_of',
    value: {type: 'enum_list', value: ['open', 'in_progress']},
  },
  {field: 'priority', operator: 'is', value: {type: 'enum', value: 'p1'}},
  {
    field: 'title',
    operator: 'contains',
    value: {type: 'string', value: 'login'},
  },
  {
    field: 'assignee',
    operator: 'any_of',
    value: {
      type: 'entity_list',
      value: [{id: 'user-1', label: 'Alice Johnson'}],
    },
  },
  {
    field: 'tags',
    operator: 'include',
    value: {type: 'enum_list', value: ['bug']},
  },
];

const OverflowInlineRender: (args: SearchArgs) => () => VNodeChild = (args) => {
  const filtersState = shallowRef<PowerSearchFilter[]>(overflowFilters);
  const setFilters = (next: typeof filtersState.value) => {
    filtersState.value = next;
  };
  return () => {
    const filters = filtersState.value;
    return h('div', null, [
      h(PowerSearch, {
        ...args,
        config: fullConfig,
        filters: filters,
        onChange: (newFilters) => setFilters([...newFilters]),
        tokenOverflowBehavior:
          'unfocusedInline' as unknown as PowerSearchProps['tokenOverflowBehavior'],
        presentation: 'popover',
      }),
      h('p', {style: {marginTop: '8px'}}, [
        'This text will shift down when the search bar expands on focus.',
      ]),
    ]);
  };
};

const OverflowInlineOptions = {
  title: 'Overflow Inline',
  args: {
    placeholder: 'Add more filters...',
  },
};

const OverflowLayerRender: (args: SearchArgs) => () => VNodeChild = (args) => {
  const filtersState = shallowRef<PowerSearchFilter[]>(overflowFilters);
  const setFilters = (next: typeof filtersState.value) => {
    filtersState.value = next;
  };
  return () => {
    const filters = filtersState.value;
    return h('div', null, [
      h(PowerSearch, {
        ...args,
        config: fullConfig,
        filters: filters,
        onChange: (newFilters) => setFilters([...newFilters]),
        tokenOverflowBehavior: 'unfocusedLayer',
        presentation: 'popover',
      }),
      h('p', {style: {marginTop: '8px'}}, [
        'This text should not shift when the search bar expands on focus.',
      ]),
    ]);
  };
};

const OverflowLayerOptions = {
  title: 'Overflow Layer',
  args: {
    placeholder: 'Add more filters...',
  },
};

function StatusToken({
  filter,
  field,
  operator,
  maxLength: _maxLength,
  onClick,
  onRemove,
  isDisabled,
}: PowerSearchTokenProps) {
  const value = filter.value.type === 'enum' ? filter.value.value : '?';
  const colors: Record<string, string> = {
    open: '#22c55e',
    in_progress: '#3b82f6',
    review: '#a855f7',
    closed: '#6b7280',
    blocked: '#ef4444',
  };
  return h(Token, {
    label: `${field.label}: ${resolveOperatorLabel(operator)}`,
    endContent: h('span', {style: {fontWeight: 600, color: colors[value] ?? 'inherit'}}, [value]),
    onClick: onClick
      ? (e: MouseEvent) => {
          e.stopPropagation();
          onClick();
        }
      : undefined,
    onRemove: onRemove,
    isDisabled: isDisabled,
  });
}

function CustomIntegerEditor({
  config: _config,
  filter,
  mode: _mode,
  onSave,
  onCancel,
  saveButtonLabel: _saveButtonLabel,
  isReadOnly,
}: PowerSearchEditorProps) {
  const current = filter.value?.type === 'integer' ? filter.value.value : 50;
  return h('div', {style: {padding: '16px'}}, [
    h('p', {style: {margin: '0 0 12px', fontSize: '13px'}}, [
      'Custom range editor for integer fields:',
    ]),
    h(
      HStack,
      {gap: 2, vAlign: 'center'},
      {
        default: () => [
          h('input', {
            type: 'range',
            min: 0,
            max: 1000,
            value: current,
            onInput: (e: Event) => {
              if (filter.operator == null) {
                return;
              }
              onSave({
                field: filter.field,
                operator: filter.operator,
                value: {type: 'integer', value: Number((e.target as HTMLInputElement).value)},
              });
            },
            style: {flex: 1},
            disabled: isReadOnly,
          }),
          h('span', {style: {fontSize: '12px', whiteSpace: 'nowrap'}}, [current]),
        ],
      },
    ),
    h(
      'div',
      {style: {marginTop: '12px', display: 'flex', gap: '8px', justifyContent: 'flex-end'}},
      [h('button', {onClick: onCancel}, ['Cancel'])],
    ),
  ]);
}

const customComponents: PowerSearchComponents = {
  enum: {Token: StatusToken},
  integer: {Editor: CustomIntegerEditor},
};

const WithCustomComponentsRender: (args: SearchArgs) => () => VNodeChild = (args) => {
  const filtersState = shallowRef<PowerSearchFilter[]>([
    {field: 'status', operator: 'is', value: {type: 'enum', value: 'open'}},
    {
      field: 'line_count',
      operator: 'gt',
      value: {type: 'integer', value: 200},
    },
  ]);
  const setFilters = (next: typeof filtersState.value) => {
    filtersState.value = next;
  };
  return () => {
    const filters = filtersState.value;
    return h('div', null, [
      h(PowerSearch, {
        ...args,
        config: fullConfig,
        filters: filters,
        onChange: (newFilters) => setFilters([...newFilters]),
        components: customComponents,
      }),
      h('p', {style: {marginTop: '16px', fontSize: '13px', color: 'var(--color-text-secondary)'}}, [
        h('strong', null, ['Custom overrides:']),
        ' Status tokens show colored text (custom Token). Integer fields use a range slider editor (custom Editor).',
      ]),
    ]);
  };
};

const WithCustomComponentsOptions = {
  title: 'Custom Components Map',
  args: {placeholder: 'Search with custom components...'},
  decorator: {style: {width: '700px'}},
};

const DisabledWithMessageRender: (args: SearchArgs) => () => VNodeChild = (args) => {
  const filters: PowerSearchFilter[] = [
    {field: 'status', operator: 'is', value: {type: 'enum', value: 'open'}},
  ];
  return () => {
    return h(PowerSearch, {
      ...args,
      config: basicConfig,
      filters: filters,
      onChange: () => {},
      isDisabled: true,
      disabledMessage: 'You need edit access to search',
    });
  };
};

const DisabledWithMessageOptions = {
  fixedControls: ['isDisabled', 'disabledMessage'] as const,
  args: {
    placeholder: 'Search...',
  },
};

const StatusVariantComparisonRender: (args: SearchArgs) => () => VNodeChild = (args) => {
  const aState = shallowRef<PowerSearchFilter[]>([]);
  const setA = (next: typeof aState.value) => {
    aState.value = next;
  };
  const bState = shallowRef<PowerSearchFilter[]>([]);
  const setB = (next: typeof bState.value) => {
    bState.value = next;
  };
  const cState = shallowRef<PowerSearchFilter[]>([]);
  const setC = (next: typeof cState.value) => {
    cState.value = next;
  };
  return () => {
    const a = aState.value;
    const b = bState.value;
    const c = cState.value;
    return h(
      'div',
      {style: {display: 'flex', flexDirection: 'column', gap: '24px', width: '400px'}},
      [
        h(PowerSearch, {
          config: basicConfig,
          filters: a,
          onChange: (newFilters) => setA([...newFilters]),
          isLabelHidden: false,
          label: 'Attached (default)',
          status: {type: 'error', message: 'Add at least one filter'},
        }),
        h(PowerSearch, {
          config: basicConfig,
          filters: b,
          onChange: (newFilters) => setB([...newFilters]),
          isLabelHidden: false,
          label: 'Detached',
          status: {type: 'error', message: 'Add at least one filter'},
          statusVariant: 'detached',
        }),
        h(PowerSearch, {
          config: basicConfig,
          filters: c,
          onChange: (newFilters) => setC([...newFilters]),
          isLabelHidden: false,
          label: 'Tooltip',
          status: {type: 'error', message: 'Add at least one filter'},
          statusVariant: 'tooltip',
        }),
      ],
    );
  };
};

const PhoneFrame = (_: unknown, {slots}: {slots: {default?: () => VNodeChild}}) =>
  h('div', {style: {width: '390px', maxWidth: '100%'}}, [slots.default?.()]);

function FilterDump({filters}: {filters: ReadonlyArray<PowerSearchFilter>}) {
  if (filters.length === 0) {
    return null;
  }
  return h(
    'pre',
    {
      style: {
        marginTop: '16px',
        padding: '12px',
        borderRadius: '8px',
        fontSize: '12px',
        overflow: 'auto',
        maxWidth: '390px',
      },
    },
    [JSON.stringify(filters, null, 2)],
  );
}

const sheetPresetFilters: ReadonlyArray<PowerSearchFilter> = [
  {
    field: 'status',
    operator: 'any_of',
    value: {type: 'enum_list', value: ['open', 'in_progress']},
  },
  {field: 'priority', operator: 'is', value: {type: 'enum', value: 'p1'}},
  {
    field: 'created',
    operator: 'after',
    value: {type: 'date_absolute', unixSeconds: 1710039600},
  },
];

const SheetPresentationRender: (args: SearchArgs) => () => VNodeChild = (args) => {
  const filtersState = shallowRef<ReadonlyArray<PowerSearchFilter>>(sheetPresetFilters);
  const setFilters = (next: typeof filtersState.value) => {
    filtersState.value = next;
  };
  return () => {
    const filters = filtersState.value;
    return h(PhoneFrame, null, {
      default: () => [
        h(PowerSearch, {
          ...args,
          config: fullConfig,
          filters: filters,
          onChange: (next) => setFilters(next),
          resultCount: Math.max(1, Math.round(240 / (filters.length + 1))),
          timezoneID: 'America/Los_Angeles',
          presentation: 'bottom-sheet',
        }),
        h(FilterDump, {filters: filters}),
      ],
    });
  };
};

const SheetPresentationOptions = {
  title: 'Bottom sheet (forced)',
  viewport: {width: 414, height: 896},
};

const AdaptivePresentationRender: (args: SearchArgs) => () => VNodeChild = (args) => {
  const filtersState = shallowRef<ReadonlyArray<PowerSearchFilter>>(sheetPresetFilters);
  const setFilters = (next: typeof filtersState.value) => {
    filtersState.value = next;
  };
  return () => {
    const filters = filtersState.value;
    return h(PhoneFrame, null, {
      default: () => [
        h(PowerSearch, {
          ...args,
          config: fullConfig,
          filters: filters,
          onChange: (next) => setFilters(next),
          timezoneID: 'America/Los_Angeles',
        }),
        h(FilterDump, {filters: filters}),
      ],
    });
  };
};

const AdaptivePresentationOptions = {title: 'Adaptive (default)'};

const SheetPresentationContentSearchRender: (args: SearchArgs) => () => VNodeChild = (args) => {
  const filtersState = shallowRef<ReadonlyArray<PowerSearchFilter>>([]);
  const setFilters = (next: typeof filtersState.value) => {
    filtersState.value = next;
  };
  return () => {
    const filters = filtersState.value;
    return h(PhoneFrame, null, {
      default: () => [
        h(PowerSearch, {
          ...args,
          config: contentSearchConfig,
          filters: filters,
          onChange: (next) => setFilters(next),
          placeholder: 'Search issues…',
          presentation: 'bottom-sheet',
        }),
        h(FilterDump, {filters: filters}),
      ],
    });
  };
};

const SheetPresentationContentSearchOptions = {
  title: 'Bottom sheet with content search',
  viewport: {width: 414, height: 896},
};

const SheetPresentationLongPlaceholderRender: (args: SearchArgs) => () => VNodeChild = (args) => {
  const filtersState = shallowRef<ReadonlyArray<PowerSearchFilter>>([]);
  const setFilters = (next: typeof filtersState.value) => {
    filtersState.value = next;
  };
  return () => {
    const filters = filtersState.value;
    return h('div', {style: {display: 'grid', gridTemplateColumns: 'minmax(0, 360px)'}}, [
      h(PowerSearch, {
        config: fullConfig,
        filters: filters,
        onChange: (next) => setFilters(next),
        placeholder: 'Filter issues by title, assignee, status, label or date...',
        resultCount: 128,
        presentation: 'bottom-sheet',
      }),
    ]);
  };
};

const SheetPresentationLongPlaceholderOptions = {title: 'Bottom sheet with a long placeholder'};

const SheetPresentationStatesRender: (args: SearchArgs) => () => VNodeChild = (args) => {
  const filtersState = shallowRef<ReadonlyArray<PowerSearchFilter>>(sheetPresetFilters);
  const setFilters = (next: typeof filtersState.value) => {
    filtersState.value = next;
  };
  return () => {
    const filters = filtersState.value;
    return h(PhoneFrame, null, {
      default: () => [
        h('div', {style: {display: 'flex', flexDirection: 'column', gap: '24px'}}, [
          h(PowerSearch, {
            config: fullConfig,
            filters: filters,
            onChange: (next) => setFilters(next),
            label: 'Read-only filters',
            isLabelHidden: false,
            isReadOnly: true,
            resultCount: 42,
            presentation: 'bottom-sheet',
          }),
          h(PowerSearch, {
            config: fullConfig,
            filters: filters,
            onChange: (next) => setFilters(next),
            label: 'Disabled filters',
            isLabelHidden: false,
            isDisabled: true,
            disabledMessage: 'Pick a project first',
            presentation: 'bottom-sheet',
          }),
          h(PowerSearch, {
            config: fullConfig,
            filters: filters,
            onChange: (next) => setFilters(next),
            label: 'With a status',
            isLabelHidden: false,
            status: {type: 'error', message: 'Add at least one filter'},
            startIcon: MagnifyingGlassIcon,
            presentation: 'bottom-sheet',
          }),
        ]),
      ],
    });
  };
};

const SheetPresentationStatesOptions = {
  title: 'Bottom sheet states',
  viewport: {width: 414, height: 896},
};

const realisticRegions = Array.from({length: 60}, (_, index) => ({
  value: `region_${index + 1}`,
  label: `Region ${String(index + 1).padStart(2, '0')} · ${((index * 7919) % 9000).toLocaleString(
    'en-US',
  )} items`,
}));

const realisticStages = [
  'Draft',
  'Submitted',
  'In triage',
  'Accepted',
  'In progress',
  'Blocked by dependency',
  'In review',
  'Ready to release',
  'Released',
  'Won’t do',
  'Archived',
].map((label, index) => ({value: `stage_${index}`, label}));

const realisticOwnerSource: SearchSource = {
  search: async (query: string) => {
    await new Promise((resolve) => setTimeout(resolve, 150));
    return users.filter((user) => user.label.toLowerCase().includes(query.toLowerCase()));
  },
  bootstrap: () => users,
};

const realisticTagSource: SearchSource = {
  search: (query: string) =>
    tagValues
      .filter((tag) => tag.label.toLowerCase().includes(query.toLowerCase()))
      .map((tag) => ({id: tag.value, label: tag.label})),
  bootstrap: () => tagValues.map((tag) => ({id: tag.value, label: tag.label})),
};

function RealisticCodeEditor({
  value,
  onChange,
  placeholder,
  isDisabled,
}: {
  value: string | null;
  onChange: (value: string | null) => void;
  placeholder: string;
  isDisabled?: boolean;
}) {
  return h(TextInput, {
    label: 'Code',
    isLabelHidden: true,
    value: value ?? '',
    placeholder: placeholder,
    isDisabled: isDisabled,
    width: '100%',
    onChange: (next) => onChange(next === '' ? null : next.toUpperCase()),
  });
}

const realisticTextOperators: PowerSearchConfig['fields'][number]['operators'] = [
  {key: 'contains', label: 'contains', value: {type: 'string'}},
  {key: 'not_contains', label: 'does not contain', value: {type: 'string'}},
  {key: 'is', label: 'is exactly', value: {type: 'string'}},
  {key: 'is_not', label: 'is not exactly', value: {type: 'string'}},
  {key: 'starts', label: 'starts with', value: {type: 'string'}},
  {key: 'ends', label: 'ends with', value: {type: 'string'}},
  {key: 'any', label: 'is any of', value: {type: 'string_list'}},
  {key: 'none', label: 'is none of', value: {type: 'string_list'}},
  {key: 'set', label: 'is set', value: {type: 'empty'}},
  {key: 'unset', label: 'is not set', value: {type: 'empty'}},
];

function realisticNumberOperators(
  type: 'integer' | 'float',
  units?: string,
): PowerSearchConfig['fields'][number]['operators'] {
  const value = {type, minValue: 0, units} as const;
  return [
    {key: 'eq', label: 'equals', value},
    {key: 'ne', label: 'does not equal', value},
    {key: 'gt', label: 'is greater than', value},
    {key: 'gte', label: 'is at least', value},
    {key: 'lt', label: 'is less than', value},
    {key: 'lte', label: 'is at most', value},
    {key: 'set', label: 'is set', value: {type: 'empty'}},
    {key: 'unset', label: 'is not set', value: {type: 'empty'}},
  ];
}

const realisticConfig: PowerSearchConfig = {
  name: 'RealisticSearch',
  fields: [
    {
      key: 'title',
      label: 'Title',
      group: 'Basics',
      defaultOperator: 'contains',
      operators: realisticTextOperators,
    },
    {
      key: 'stage',
      label: 'Stage',
      group: 'Basics',
      description: 'Where the item is in its workflow, from draft to archived.',
      operators: [
        {
          key: 'is',
          label: 'is',
          value: {type: 'enum', values: realisticStages},
        },
        {
          key: 'is_not',
          label: 'is not',
          value: {type: 'enum', values: realisticStages},
        },
        {
          key: 'any',
          label: 'is any of',
          value: {type: 'enum_list', values: realisticStages},
        },
        {
          key: 'none',
          label: 'is none of',
          value: {type: 'enum_list', values: realisticStages},
        },
        {key: 'set', label: 'is set', value: {type: 'empty'}},
        {key: 'unset', label: 'is not set', value: {type: 'empty'}},
      ],
    },
    {
      key: 'priority',
      label: 'Priority',
      group: 'Basics',
      operators: [
        {key: 'is', label: 'is', value: {type: 'enum', values: priorityValues}},
        {
          key: 'is_not',
          label: 'is not',
          value: {type: 'enum', values: priorityValues},
        },
        {
          key: 'any',
          label: 'is any of',
          value: {type: 'enum_list', values: priorityValues},
        },
        {
          key: 'none',
          label: 'is none of',
          value: {type: 'enum_list', values: priorityValues},
        },
      ],
    },
    {
      key: 'region',
      label: 'Primary delivery region',
      group: 'Basics',
      operators: [
        {
          key: 'is',
          label: 'is',
          value: {type: 'enum', values: realisticRegions},
        },
        {
          key: 'any',
          label: 'is any of',
          value: {type: 'enum_list', values: realisticRegions},
        },
        {
          key: 'none',
          label: 'is none of',
          value: {type: 'enum_list', values: realisticRegions},
        },
      ],
    },
    {
      key: 'owner',
      label: 'Owner',
      group: 'People',
      operators: [
        {
          key: 'any',
          label: 'is any of',
          value: {type: 'entity_list', searchSource: realisticOwnerSource},
        },
        {
          key: 'none',
          label: 'is none of',
          value: {type: 'entity_list', searchSource: realisticOwnerSource},
        },
        {key: 'set', label: 'is set', value: {type: 'empty'}},
        {key: 'unset', label: 'is not set', value: {type: 'empty'}},
      ],
    },
    {
      key: 'reviewer',
      label: 'Reviewer (searches as you type)',
      group: 'People',
      operators: [
        {
          key: 'is',
          label: 'is',
          value: {type: 'string', searchSource: realisticOwnerSource},
        },
        {
          key: 'is_not',
          label: 'is not',
          value: {type: 'string', searchSource: realisticOwnerSource},
        },
      ],
    },
    {
      key: 'labels',
      label: 'Labels',
      group: 'People',
      operators: [
        {
          key: 'include',
          label: 'include',
          value: {
            type: 'string_list',
            searchSource: realisticTagSource,
            isArbitraryStringAllowed: true,
          },
        },
        {
          key: 'exclude',
          label: 'exclude',
          value: {
            type: 'string_list',
            searchSource: realisticTagSource,
            isArbitraryStringAllowed: true,
          },
        },
      ],
    },
    {
      key: 'estimate',
      label: 'Estimate',
      group: 'Numbers',
      operators: realisticNumberOperators('integer', 'points'),
    },
    {
      key: 'budget',
      label: 'Approved budget',
      group: 'Numbers',
      description: 'The amount approved at the last planning review, in US dollars.',
      operators: realisticNumberOperators('float', 'USD'),
    },
    {
      key: 'created',
      label: 'Created',
      group: 'Dates',
      operators: [
        {
          key: 'on',
          label: 'is on',
          value: {type: 'date_absolute', isDateOnly: true},
        },
        {
          key: 'before',
          label: 'is before',
          value: {type: 'date_absolute', isDateOnly: true},
        },
        {
          key: 'after',
          label: 'is after',
          value: {type: 'date_absolute', isDateOnly: true},
        },
        {
          key: 'within',
          label: 'is within the last',
          value: {
            type: 'date_relative',
            isPastAllowed: true,
            isFutureAllowed: false,
          },
        },
        {key: 'between', label: 'is between', value: {type: 'date_range'}},
        {key: 'set', label: 'is set', value: {type: 'empty'}},
      ],
    },
    {
      key: 'due',
      label: 'Due',
      group: 'Dates',
      operators: [
        {
          key: 'before',
          label: 'is before',
          value: {type: 'date_absolute', isDateOnly: false},
        },
        {
          key: 'after',
          label: 'is after',
          value: {type: 'date_absolute', isDateOnly: false},
        },
        {
          key: 'next',
          label: 'is within the next',
          value: {
            type: 'date_relative',
            isPastAllowed: false,
            isFutureAllowed: true,
          },
        },
        {key: 'unset', label: 'is not set', value: {type: 'empty'}},
      ],
    },
    {
      key: 'window',
      label: 'Maintenance window',
      group: 'Dates',
      operators: [{key: 'between', label: 'is between', value: {type: 'date_range'}}],
    },
    {
      key: 'start_time',
      label: 'Daily start time',
      group: 'Dates',
      operators: [
        {key: 'before', label: 'is before', value: {type: 'time'}},
        {key: 'after', label: 'is after', value: {type: 'time'}},
      ],
    },
    {
      key: 'code',
      label: 'Cost center code',
      group: 'Other',
      operators: [
        {
          key: 'is',
          label: 'is',
          value: {
            type: 'custom',
            Editor: RealisticCodeEditor,
            getString: (value) => value,
          },
        },
      ],
    },
    {
      key: 'flagged',
      label: 'Flagged for follow-up only',
      group: 'Other',
      operators: [{key: 'yes', label: '', value: {type: 'empty'}}],
    },
    {
      key: 'notes',
      label: 'Notes',
      group: 'Other',
      defaultOperator: 'contains',
      operators: realisticTextOperators.slice(0, 6),
    },
    {
      key: 'any_of_group',
      label: 'Any of these conditions',
      group: 'Other',
      operators: [
        {key: 'match_any', label: 'match any', value: {type: 'nested'}},
        {key: 'match_all', label: 'match all', value: {type: 'nested'}},
      ],
    },
  ],
};

const realisticPresetFilters: ReadonlyArray<PowerSearchFilter> = [
  {
    field: 'stage',
    operator: 'any',
    value: {type: 'enum_list', value: ['stage_1', 'stage_4', 'stage_6']},
  },
  {field: 'priority', operator: 'is', value: {type: 'enum', value: 'p1'}},
];

const SheetPresentationRealisticConfigRender: (args: SearchArgs) => () => VNodeChild = (args) => {
  const filtersState = shallowRef<ReadonlyArray<PowerSearchFilter>>(realisticPresetFilters);
  const setFilters = (next: typeof filtersState.value) => {
    filtersState.value = next;
  };
  return () => {
    const filters = filtersState.value;
    return h(PhoneFrame, null, {
      default: () => [
        h(PowerSearch, {
          ...args,
          config: realisticConfig,
          filters: filters,
          onChange: (next) => setFilters(next),
          timezoneID: 'America/Los_Angeles',
          presentation: 'bottom-sheet',
        }),
        h(FilterDump, {filters: filters}),
      ],
    });
  };
};

const SheetPresentationRealisticConfigOptions = {
  title: 'Sheet presentation · realistic config',
  viewport: {width: 414, height: 896},
};

const stories: readonly Fixture[] = [
  fixture('Default', DefaultRender, DefaultOptions),
  fixture('WithPresetFilters', WithPresetFiltersRender, WithPresetFiltersOptions),
  fixture('NearFullTokenRow', NearFullTokenRowRender, NearFullTokenRowOptions),
  fixture('NearFullTokenRowRTL', NearFullTokenRowRender, NearFullTokenRowRTLOptions),
  fixture(
    'DefaultFiltersBesideSearch',
    DefaultFiltersBesideSearchRender,
    DefaultFiltersBesideSearchOptions,
  ),
  fixture(
    'DefaultFiltersBesideSearchRTL',
    DefaultFiltersBesideSearchRender,
    DefaultFiltersBesideSearchRTLOptions,
  ),
  fixture(
    'TokenRowWhenRestingStylesWin',
    TokenRowWhenRestingStylesWinRender,
    TokenRowWhenRestingStylesWinOptions,
  ),
  fixture('FullFeatured', FullFeaturedRender, FullFeaturedOptions),
  fixture('IssueTracker', IssueTrackerRender, IssueTrackerOptions),
  fixture('WithEnumListFilters', WithEnumListFiltersRender, WithEnumListFiltersOptions),
  fixture('WithEntityFilters', WithEntityFiltersRender, WithEntityFiltersOptions),
  fixture('WithNumericFilters', WithNumericFiltersRender, WithNumericFiltersOptions),
  fixture('WithDateFilters', WithDateFiltersRender, WithDateFiltersOptions),
  fixture('WithEmptyFilter', WithEmptyFilterRender, WithEmptyFilterOptions),
  fixture('ReadOnly', ReadOnlyRender, ReadOnlyOptions),
  fixture('Disabled', DisabledRender, DisabledOptions),
  fixture('WithError', WithErrorRender, WithErrorOptions),
  fixture('WithWarning', WithWarningRender, WithWarningOptions),
  fixture('ManyFilters', ManyFiltersRender, ManyFiltersOptions),
  fixture('WithOnChangeTracking', WithOnChangeTrackingRender, WithOnChangeTrackingOptions),
  fixture('WithNestedFilters', WithNestedFiltersRender, WithNestedFiltersOptions),
  fixture(
    'WithContentSearchFieldKey',
    WithContentSearchFieldKeyRender,
    WithContentSearchFieldKeyOptions,
  ),
  fixture('SizeVariants', SizeVariantsRender),
  fixture('WithStartIcon', WithStartIconRender, WithStartIconOptions),
  fixture('WithResultCount', WithResultCountRender, WithResultCountOptions),
  fixture(
    'WithEndContentPowerSearch',
    WithEndContentPowerSearchRender,
    WithEndContentPowerSearchOptions,
  ),
  fixture('OverflowInline', OverflowInlineRender, OverflowInlineOptions),
  fixture('OverflowLayer', OverflowLayerRender, OverflowLayerOptions),
  fixture('WithCustomComponents', WithCustomComponentsRender, WithCustomComponentsOptions),
  fixture('DisabledWithMessage', DisabledWithMessageRender, DisabledWithMessageOptions),
  fixture('StatusVariantComparison', StatusVariantComparisonRender),
  fixture('SheetPresentation', SheetPresentationRender, SheetPresentationOptions),
  fixture('AdaptivePresentation', AdaptivePresentationRender, AdaptivePresentationOptions),
  fixture(
    'SheetPresentationContentSearch',
    SheetPresentationContentSearchRender,
    SheetPresentationContentSearchOptions,
  ),
  fixture(
    'SheetPresentationLongPlaceholder',
    SheetPresentationLongPlaceholderRender,
    SheetPresentationLongPlaceholderOptions,
  ),
  fixture('SheetPresentationStates', SheetPresentationStatesRender, SheetPresentationStatesOptions),
  fixture(
    'SheetPresentationRealisticConfig',
    SheetPresentationRealisticConfigRender,
    SheetPresentationRealisticConfigOptions,
  ),
];
export default stories;
