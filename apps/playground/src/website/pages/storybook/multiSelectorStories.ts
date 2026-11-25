// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h, nextTick, ref, type CSSProperties} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Icon} from '@syntrofic/core/Icon';
import {IconButton} from '@syntrofic/core/IconButton';
import {InputGroup, InputGroupText} from '@syntrofic/core/InputGroup';
import {InternationalizationProvider} from '@syntrofic/core/i18n';
import {MultiSelector, type MultiSelectorChange, type MultiSelectorProps, type MultiSelectorOptionType} from '@syntrofic/core/MultiSelector';
import {VStack} from '@syntrofic/core/Stack';
import {TextInput} from '@syntrofic/core/TextInput';
import {defineTheme, Theme} from '@syntrofic/core/theme';
import {overlayStory, type OverlayStoryAction} from './overlayStoryHelpers';
import {waitForStoryElement} from './storyInteractions';
import type {Fixture} from './storyCatalog';

const columns = ['Name', 'Email', 'Role', 'Status', 'Created'];
const shortColumns = columns.slice(0, 3);
const statuses = ['Active', 'Inactive', 'Pending', 'Archived'];
const fruits = ['Apple', 'Banana', 'Orange'];
const error = {type: 'error', message: 'Select at least one column'} as const;
const column: CSSProperties = {display: 'flex', flexDirection: 'column', gap: '16px', width: '300px'};
const toolbar: CSSProperties = {display: 'flex', alignItems: 'center', gap: '8px', width: 'max-content'};

const multiSelectorControls = {
  isLabelHidden: false, description: undefined, placeholder: undefined, size: 'md', variant: 'input',
  presentation: 'popover', triggerDisplay: 'count', isDisabled: false, isReadOnly: false,
  disabledMessage: undefined, isOptional: false, isRequired: false, hasSelectAll: false, hasSearch: false,
} satisfies Partial<MultiSelectorProps>;
const argsStories = new Set(['Default', 'ReadOnly', 'Clearable']);

function single(name: string, props: MultiSelectorProps): Fixture {
  const hasArgs = argsStories.has(name);
  return {
    name,
    props: {...(hasArgs ? multiSelectorControls : {}), value: [], ...props},
    controlled: {onChange: 'value'},
    fullscreenArgs: hasArgs
      ? ['label', ...Object.keys(multiSelectorControls), ...(props.hasClear === undefined ? [] : ['hasClear'])]
      : undefined,
  };
}

function bind(props: MultiSelectorProps, action: OverlayStoryAction) {
  const value = ref(props.value ?? []);
  return () => h(MultiSelector, {
    ...props, value: value.value,
    onChange: (next: string[]) => { value.value = next; action(props.label, next); },
  });
}

function fields(name: string, props: MultiSelectorProps[], style: CSSProperties = column): Fixture {
  return overlayStory(name, action => {
    const render = props.map(field => bind(field, action));
    return () => h('div', {style}, render.map(field => field()));
  });
}

const permissionGroups: MultiSelectorOptionType[] = [
  {type: 'section', title: 'Read', options: [
    {value: 'read_posts', label: 'Read posts'}, {value: 'read_comments', label: 'Read comments'}, {value: 'read_users', label: 'Read users'},
  ]},
  {type: 'section', title: 'Write', options: [
    {value: 'write_posts', label: 'Write posts'}, {value: 'write_comments', label: 'Write comments'},
  ]},
];

const toolbarColumns = {
  label: 'Columns', isLabelHidden: true, size: 'md', options: columns, value: ['Name', 'Email'],
  triggerDisplay: 'labels', placeholder: 'Columns',
} satisfies MultiSelectorProps;

async function secondaryWidthReplay(canvas: HTMLElement, signal: AbortSignal) {
  const document = canvas.ownerDocument;
  const view = document.defaultView;
  if (!view) throw new Error('Missing story document');
  await document.fonts.ready;
  const trigger = await waitForStoryElement(canvas, signal, () => canvas.querySelector<HTMLElement>('[role="combobox"]'));
  const root = canvas.querySelector<HTMLElement>('.astryx-multi-selector[data-variant="secondary"]');
  if (!root) throw new Error('Missing secondary selector');
  const width = root.getBoundingClientRect().width;
  if (Math.abs(width - 180) >= 0.5) throw new Error('The secondary selector is not 180 px wide');
  trigger.click();
  const role = await waitForStoryElement(canvas, signal, () =>
    Array.from(document.querySelectorAll<HTMLElement>('[role="listbox"] [role="option"]')).find(
      option => option.textContent?.trim() === 'Role' && option.getClientRects().length > 0,
    ));
  role.click();
  await nextTick();
  await waitForStoryElement(canvas, signal, () => Math.abs(root.getBoundingClientRect().width - width) < 0.5 ? root : undefined);
  (document.activeElement ?? trigger).dispatchEvent(new view.KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
  trigger.blur();
}

const compactTheme = defineTheme({name: 'multi-selector-compact-sizing', tokens: {
  '--spacing-5': '10px', '--size-element-sm': '24px', '--size-element-md': '28px', '--size-element-lg': '32px',
}});
const sizes = ['sm', 'md', 'lg'] as const;
const compactStates = ['plain', 'start', 'option', 'status', 'tooltip', 'clear', 'loading', 'readonly'] as const;
const iconTheme = defineTheme({name: 'multi-selector-icon-demo', components: {
  'input-clear-icon': {base: {
    width: '12px', height: '12px', fontSize: '12px', color: 'var(--color-icon-secondary)',
    ':hover': {color: 'var(--color-accent)'},
  }},
  'multi-selector-indicator-icon': {
    base: {width: '14px', height: '14px', fontSize: '14px', color: 'var(--color-icon-secondary)'},
    'state:expanded': {color: 'var(--color-accent)'},
  },
}});

async function sizeReplay(canvas: HTMLElement, signal: AbortSignal) {
  const view = canvas.ownerDocument.defaultView;
  if (!view) throw new Error('Missing size story document');
  await canvas.ownerDocument.fonts.ready;
  if (signal.aborted) return;
  const roots = canvas.querySelectorAll<HTMLElement>('.astryx-multi-selector');
  if (roots.length !== 27) throw new Error(`Expected 27 selectors, found ${roots.length}`);
  for (const root of roots) {
    const expected = Number.parseFloat(view.getComputedStyle(root).getPropertyValue(`--size-element-${root.dataset.size}`));
    if (!Number.isFinite(expected) || Math.abs(root.getBoundingClientRect().height - expected) >= 0.05) {
      throw new Error(`Selector height differs from its size token: ${root.textContent?.trim() ?? ''}`);
    }
  }
}

function editIcon(label: string, edit?: () => void) {
  return h(IconButton, {
    label: `Edit ${label}`, icon: h(Icon, {icon: 'moreHorizontal'}), variant: 'ghost', size: 'sm',
    tooltip: edit ? `Edit ${label}` : undefined, onClick: edit,
  });
}

function inContainer(name: string, tabindex: number): Fixture {
  return overlayStory(name, action => {
    const notes = ref('');
    const select = bind({label: 'Fruits', options: ['Apple', 'Banana', 'Cherry']}, action);
    return () => h('div', {tabindex, 'data-testid': 'focusable-container', style: {padding: '32px'}}, [
      h(VStack, {gap: 4}, {default: () => [
        h(TextInput, {label: 'Notes', value: notes.value, onChange: (value: string) => { notes.value = value; }}),
        h('button', {type: 'button', tabindex: -1}, 'Next tab'), select(),
      ]}),
    ]);
  });
}

const stories: readonly Fixture[] = [
  single('Default', {label: 'Columns', options: columns, value: ['Role', 'Created'], placeholder: 'Select columns...'}),
  single('ReadOnly', {label: 'Assigned teams', options: ['Design', 'Engineering', 'Marketing'], value: ['Design', 'Engineering'],
    hasClear: true, hasSearch: true, htmlName: 'teams', triggerDisplay: 'labels', isReadOnly: true}),
  single('BottomSheetPresentation', {label: 'Teams', options: ['Design', 'Engineering', 'Marketing', 'Operations'],
    hasSelectAll: true, presentation: 'bottom-sheet'}),
  single('Sections', {label: 'Permissions', options: permissionGroups, placeholder: 'Select permissions...'}),
  single('SearchableSections', {label: 'Permissions', options: permissionGroups, placeholder: 'Select permissions...', hasSearch: true}),
  single('SelectAll', {label: 'Columns', options: [...columns, 'Updated'], hasSelectAll: true, placeholder: 'Select columns...'}),
  single('Searchable', {label: 'Countries', options: [
    'United States', 'United Kingdom', 'Canada', 'Australia', 'Germany', 'France', 'Japan', 'Brazil', 'India', 'Mexico',
  ], hasSearch: true, hasSelectAll: true, placeholder: 'Select countries...'}),
  fields('EmptyStates', [
    {label: 'No options (default)', options: []},
    {label: 'No options (custom)', options: [], emptyText: 'No countries loaded yet'},
    {label: 'Search for xyz (custom)', options: ['Canada', 'France', 'Japan'], hasSearch: true, emptySearchText: 'Nothing matches that country'},
    {label: 'Loading (no message)', options: [], isLoading: true},
  ]),
  fields('TriggerModes', [
    {label: 'Count (default)', options: columns, value: ['Name', 'Email'], triggerDisplay: 'count'},
    {label: 'Labels', options: columns, value: ['Name', 'Email', 'Role'], triggerDisplay: 'labels'},
    {label: 'Badges', options: columns, value: columns, triggerDisplay: 'badges', maxBadges: 3},
  ]),
  single('DisabledItems', {label: 'Roles', options: [
    {value: 'admin', label: 'Admin', disabled: true}, {value: 'editor', label: 'Editor'},
    {value: 'viewer', label: 'Viewer'}, {value: 'guest', label: 'Guest'},
  ], value: ['admin'], hasSelectAll: true, placeholder: 'Select roles...'}),
  single('DisabledWithMessage', {label: 'Columns', options: columns, isDisabled: true,
    disabledMessage: 'Select a table before choosing columns', placeholder: 'Select columns...'}),
  overlayStory('GhostVariant', action => {
    const showColumns = bind({...toolbarColumns, variant: 'ghost'}, action);
    const filters = bind({label: 'Status', isLabelHidden: true, variant: 'ghost', size: 'md', options: statuses, value: ['Active'],
      triggerDisplay: 'labels', placeholder: 'Status', status: {type: 'warning', message: 'Some filters hide archived rows'}, statusVariant: 'tooltip'}, action);
    return () => h('div', {style: toolbar}, [
      h(Button, {label: 'Refresh', variant: 'ghost'}), showColumns(), filters(), h(Button, {label: 'Export', variant: 'ghost'}),
    ]);
  }),
  overlayStory('SecondaryVariant', action => {
    const select = bind({...toolbarColumns, variant: 'secondary', width: 180}, action);
    return () => h('div', {style: toolbar}, [
      h(Button, {label: 'Refresh', variant: 'secondary'}), select(), h(Button, {label: 'Export', variant: 'secondary'}),
    ]);
  }, {play: secondaryWidthReplay}),
  overlayStory('SecondaryInInputGroup', () => () => h('div', {
    'data-secondary-input-group-matrix': '', style: {display: 'grid', gap: '16px', width: '320px'},
  }, ['first', 'middle', 'last'].map(position => h(InputGroup, {key: position, label: `Secondary ${position}`, isLabelHidden: true}, {
    default: () => [
      ...(position === 'first' ? [] : [h(InputGroupText, {}, () => '#')]),
      h(MultiSelector, {label: `Columns ${position}`, isLabelHidden: true, variant: 'secondary', options: shortColumns, value: ['Name'], onChange: () => {}}),
      ...(position === 'last' ? [] : [h(InputGroupText, {}, () => 'cols')]),
    ],
  })))),
  fields('Status', [
    {label: 'Error', options: shortColumns, status: {type: 'error', message: 'Please select at least one column'}, placeholder: 'Select...'},
    {label: 'Warning', options: shortColumns, value: ['Email'], status: {type: 'warning', message: 'Email column has issues'}},
    {label: 'Success', options: shortColumns, value: ['Name', 'Email'], status: {type: 'success'}},
  ]),
  overlayStory('Sizes', action => {
    const base = [
      {label: 'Small', size: 'sm', placeholder: 'Small (28px)'},
      {label: 'Medium', size: 'md', placeholder: 'Medium (32px)'},
      {label: 'Large', size: 'lg', placeholder: 'Large (36px)'},
    ] as const;
    const normal = base.map(props => bind({...props, options: shortColumns}, action));
    return () => h('div', {style: column}, [
      ...normal.map(render => render()),
      h(Theme, {theme: compactTheme}, {default: () => sizes.map(size => h('div', {
        key: size, style: {display: 'grid', gap: '8px'},
      }, compactStates.map(state => h(MultiSelector, {
        key: state, size, label: `Compact ${size} ${state}`,
        options: [{value: 'name', label: 'Name', icon: state === 'option' ? 'search' : undefined}],
        value: ['name'], onChange: () => {}, startIcon: state === 'start' ? 'search' : undefined,
        status: state === 'status' || state === 'tooltip' ? {type: 'warning', message: 'Check selection'} : undefined,
        statusVariant: state === 'tooltip' ? 'tooltip' : 'attached', hasClear: state === 'clear',
        isLoading: state === 'loading', isReadOnly: state === 'readonly',
      }))))}),
    ]);
  }, {play: sizeReplay}),
  fields('FormComposition', [
    {label: 'Visible columns', description: 'Choose which columns to display in the table', options: [
      ...columns.slice(0, 4).map(label => ({value: label.toLowerCase(), label})), {value: 'created', label: 'Created at'},
    ], value: ['name', 'email'], hasSelectAll: true, isRequired: true, triggerDisplay: 'labels'},
    {label: 'Status filter', description: 'Filter by status', options: statuses, isOptional: true, triggerDisplay: 'badges', placeholder: 'All statuses'},
  ]),
  single('ColumnVisibility', {label: 'Columns', isLabelHidden: true,
    options: [...columns, 'Updated', 'Actions'].map(label => ({value: label.toLowerCase(), label})),
    value: ['name', 'email', 'role', 'status'], hasSelectAll: true, hasSearch: true, triggerDisplay: 'count', placeholder: 'Columns'}),
  single('Clearable', {label: 'Technologies', placeholder: 'Select technologies...', options: [
    {value: 'react', label: 'React'}, {value: 'typescript', label: 'TypeScript'}, {value: 'stylex', label: 'StyleX'}, {value: 'vitest', label: 'Vitest'},
  ], value: ['react', 'typescript'], hasClear: true}),
  fields('StatusVariantComparison', [
    {label: 'Attached (default)', options: shortColumns, status: error, placeholder: 'Select...'},
    {label: 'Detached', options: shortColumns, status: error, statusVariant: 'detached', placeholder: 'Select...'},
  ], {...column, gap: '24px'}),
  overlayStory('ThemedIcons', action => {
    const render = bind({label: 'Icons themed (accent on hover/open)', options: fruits, value: ['Apple', 'Banana'], hasClear: true}, action);
    return () => h(Theme, {theme: iconTheme, mode: 'light'}, {default: render});
  }),
  single('EndIndicatorPosition', {label: 'Columns', options: columns.slice(0, 4), value: ['Name', 'Email'], indicatorPosition: 'end', isDefaultOpen: true}),
  overlayStory('CreateFromQuery', action => {
    const options = ref([{value: 'bug', label: 'Bug'}, {value: 'feature', label: 'Feature'}, {value: 'docs', label: 'Docs'}]);
    const value = ref(['bug']);
    function change(next: string[], details?: MultiSelectorChange) {
      if (details?.type === 'create') options.value.push({value: details.query, label: details.query});
      value.value = next;
      action('Selection', next);
    }
    return () => h(MultiSelector, {label: 'Labels', options: options.value, value: value.value, onChange: change,
      hasSearch: true, hasCreate: true, triggerDisplay: 'badges', isDefaultOpen: true});
  }),
  overlayStory('RowActions', action => {
    const value = ref(['feature']);
    const lastEdited = ref('');
    function option(value: string, label: string, editable = false) {
      return {value, label, action: editable ? editIcon(label, () => { lastEdited.value = label; action('Edit', label); }) : undefined};
    }
    return () => [
      h(MultiSelector, {label: 'Labels', options: [
        {type: 'section', title: 'Type', options: [option('feature', 'Feature'), option('bug', 'Bug', true), option('docs', 'Docs'), option('review', 'Design review', true)]},
        {type: 'section', title: 'Priority', options: [option('p0', 'P0', true), option('p1', 'P1', true)]},
      ], value: value.value, onChange: (next: string[]) => { value.value = next; action('Selection', next); },
      hasSearch: true, hasSelectAll: true, hasClear: true, triggerDisplay: 'badges', isDefaultOpen: true}),
      h('output', {'data-testid': 'last-edited'}, lastEdited.value),
    ];
  }),
  overlayStory('RowActionsRtl', action => {
    const select = bind({label: 'Labels', options: [
      {value: 'bug', label: 'Bug', action: editIcon('Bug')}, {value: 'feature', label: 'Feature'},
    ], isDefaultOpen: true}, action);
    return () => h(InternationalizationProvider, {locale: 'en', dir: 'rtl'}, {default: () => h('div', {dir: 'rtl'}, [select()])});
  }),
  inContainer('InsideFocusableContainer', -1),
  inContainer('InsideTabStopContainer', 0),
];

export default stories;
