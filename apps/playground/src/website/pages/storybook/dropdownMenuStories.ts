// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, ref, type CSSProperties, type PropType, type VNodeChild} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {Button, type ButtonProps} from '@syntrofic/core/Button';
import {
  DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuDivider, DropdownMenuGroup, DropdownMenuItem,
  DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSubMenu,
  type DropdownMenuItemData, type DropdownMenuItemProps, type DropdownMenuOption,
  type DropdownMenuSubMenuProps, type MenuItemIcon,
} from '@syntrofic/core/DropdownMenu';
import {IconButton} from '@syntrofic/core/IconButton';
import {RadioList, RadioListItem} from '@syntrofic/core/RadioList';
import {TextInput} from '@syntrofic/core/TextInput';
import {DeleteIcon, DownloadIcon, SearchIcon, SettingsIcon, ShareIcon, UserIcon} from '../../../templates/shared/templateIcons';
import {ArchiveBoxIcon, DocumentDuplicateIcon, DocumentPlusIcon, EllipsisHorizontalIcon, FolderPlusIcon, PencilIcon} from './dropdownMenuStoryIcons';
import type {Fixture} from './storyCatalog';
import {waitForStoryElement} from './storyInteractions';
import {openControlledDropdown, openDropdownStory} from './dropdownMenuSatelliteHelpers';

type DropdownMenuProps = InstanceType<typeof DropdownMenu>['$props'];
type StoryArgs = Pick<DropdownMenuProps, 'presentation' | 'isMenuOpen' | 'menuWidth' | 'placement' | 'alignment' | 'data-testid'>;
type Action = (label: string, value: unknown) => void;
type Setup = (args: StoryArgs, action: Action) => () => VNodeChild;
const availableArgs = {
  presentation: String as PropType<StoryArgs['presentation']>,
  isMenuOpen: {type: Boolean, default: undefined},
  menuWidth: [Number, String] as PropType<number | string>,
  placement: String as PropType<StoryArgs['placement']>,
  alignment: String as PropType<StoryArgs['alignment']>,
  'data-testid': String,
};
const options = {placement: ['above', 'below', 'start', 'end'], alignment: ['start', 'center', 'end']};
const gapRow: CSSProperties = {display: 'flex', gap: '16px'};
const centered: CSSProperties = {...gapRow, flexDirection: 'column', alignItems: 'center'};
const viewport: CSSProperties = {
  boxSizing: 'border-box', inlineSize: '100%', minBlockSize: '100dvh',
  padding: 'var(--spacing-4)', overflow: 'clip',
};
const edge: CSSProperties = {display: 'flex', justifyContent: 'flex-end'};

function story(
  name: string, setup: Setup,
  config: {title?: string; defaults?: StoryArgs; fullscreen?: boolean; pageFrame?: boolean; play?: Fixture['play']} = {},
): Fixture {
  return {
    name,
    title: config.title,
    layout: config.fullscreen ? 'fullscreen' : undefined,
    pageFrame: config.pageFrame,
    play: config.play,
    props: {'data-testid': '', ...config.defaults},
    argOptions: config.defaults?.presentation
      ? {...options, presentation: ['popover', 'bottom-sheet', 'adaptive']} : options,
    view: defineComponent({
      name: `DropdownMenuStory${name}`,
      props: availableArgs,
      emits: {action: (_label: string, _value: unknown) => true},
      setup(props, {emit}) {
        return setup(props, (label, value) => emit('action', label, value));
      },
    }),
  };
}

function menu(args: StoryArgs, props: DropdownMenuProps, rows?: () => VNodeChild, trigger?: DropdownMenuProps['renderTrigger']) {
  const testId = (args as StoryArgs & {dataTestid?: string}).dataTestid ?? args['data-testid'];
  return h(DropdownMenu, {
    ...props,
    ...(rows ? {} : {presentation: args.presentation ?? props.presentation}),
    isMenuOpen: props.isMenuOpen ?? args.isMenuOpen,
    menuWidth: args.menuWidth ?? props.menuWidth,
    placement: args.placement ?? props.placement,
    alignment: args.alignment ?? props.alignment,
    'data-testid': testId || undefined,
    renderTrigger: trigger,
  }, rows ? {default: rows} : undefined);
}

const basicLabels = ['Edit', 'Duplicate', 'Delete'];
const menuOptions = [{label: 'Option 1'}, {label: 'Option 2'}];
const divider: DropdownMenuOption = {type: 'divider'};
const clicked = (action: Action, label: string) => () => action('Select', label);
const choices = (labels: string[], action?: Action): DropdownMenuOption[] =>
  labels.map(label => ({label, onClick: action ? clicked(action, label) : undefined}));
const item = (label: string, action?: Action, props: Partial<DropdownMenuItemProps> = {}) =>
  h(DropdownMenuItem, {key: label, label, onClick: action ? clicked(action, label) : undefined, ...props});
const sub = (label: string, render: () => VNodeChild, props: Partial<DropdownMenuSubMenuProps> = {}) =>
  h(DropdownMenuSubMenu, {label, ...props}, {default: render});
const badge = (label: string) => h(Badge, {label});

function data(
  name: string, button: DropdownMenuProps['button'], items: (action: Action) => DropdownMenuOption[],
  extras: DropdownMenuProps = {}, title?: string,
) {
  return story(name, (args, action) => () => menu(args, {...extras, button, items: items(action)}), {
    title, defaults: {
      presentation: extras.presentation ?? 'popover', placement: extras.placement ?? 'below',
      alignment: extras.alignment ?? 'start', ...(extras.menuWidth !== undefined ? {menuWidth: extras.menuWidth} : {}),
    },
  });
}

const compoundDefaults: StoryArgs = {placement: 'below', alignment: 'start'};
const people = [
  ['Alice Johnson', 'alice.johnson@example.com'], ['Bob Smith', 'bob.smith@example.com'], ['Carol Williams', 'carol.williams@example.com'],
];
const describedPeople = (name: string) => story(name, (args, action) => () =>
  menu(args, {button: {label: 'Select User'}, menuWidth: 280}, () =>
    people.map(([label, description]) => item(label, action, {description, icon: UserIcon}))),
  {defaults: {...compoundDefaults, menuWidth: 280}});
const icons: Record<string, MenuItemIcon> = {
  Edit: PencilIcon, Duplicate: DocumentDuplicateIcon, Download: DownloadIcon, Delete: DeleteIcon,
  Share: ShareIcon, Archive: ArchiveBoxIcon, 'New File': DocumentPlusIcon, 'New Folder': FolderPlusIcon,
};
const iconItems = (labels: string[], action: Action): DropdownMenuItemData[] =>
  labels.map(label => ({label, icon: icons[label], onClick: clicked(action, label)}));
const actionButton = {label: 'Actions'};
const radioOptions = ([['a', 'Option A'], ['b', 'Option B']] as const);
function radioGroup(label: string, value: string, onChange: (value: string) => void,
  entries: readonly (readonly [string, string, string?])[]) {
  return h(DropdownMenuRadioGroup, {label, value, onChange}, {default: () =>
    entries.map(([value, label, description]) => h(DropdownMenuRadioItem, {key: value, value, label, description})),
  });
}

function actionPlay(label: string): NonNullable<Fixture['play']> {
  return async (canvas, signal) => { await openDropdownStory(canvas, signal, label); };
}

const submenuViewportPlay: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const parentMenu = await openDropdownStory(canvas, signal, 'Project actions');
  const flyoutTrigger = await waitForStoryElement(canvas, signal,
    () => parentMenu.querySelector<HTMLElement>('[role="menuitem"][aria-haspopup="menu"]'));
  flyoutTrigger.click();
  const submenu = await waitForStoryElement(canvas, signal, () => openControlledDropdown(flyoutTrigger));

  await waitForStoryElement(canvas, signal, () => {
    const parentRect = parentMenu.getBoundingClientRect();
    const submenuRect = submenu.getBoundingClientRect();
    const fitsBesideParent = submenuRect.right <= parentRect.left || submenuRect.left >= parentRect.right;
    return fitsBesideParent && parentRect.width > 0 && submenuRect.width > 0 ? submenu : undefined;
  });
};

const compactDrillInPlay: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const sheet = await openDropdownStory(canvas, signal, 'Project actions');
  if (!sheet.matches('dialog:modal')) throw new Error('The compact menu did not open its modal sheet');
  const drillIn = await waitForStoryElement(canvas, signal, () => {
    const row = Array.from(sheet.querySelectorAll('li')).find(item => item.textContent?.includes('Move to project'));
    return row?.querySelector('button');
  });
  drillIn.click();
  await waitForStoryElement(canvas, signal, () => Array.from(sheet.querySelectorAll('li'))
    .find(row => row.textContent?.includes('Apollo launch')));
};

const customTrigger = (label: string): NonNullable<DropdownMenuProps['renderTrigger']> =>
  trigger => h(IconButton, {...trigger, icon: h(EllipsisHorizontalIcon), label, variant: 'ghost'});
const projectActions = [
  {label: 'Edit project', description: 'Update the project details.', icon: PencilIcon},
  {label: 'Duplicate project', description: 'Create a copy of this project.', icon: DocumentDuplicateIcon},
  {label: 'Share project', description: 'Invite people to collaborate.', icon: ShareIcon},
  {label: 'Archive project', description: 'Move this project out of active work.', icon: ArchiveBoxIcon},
];
const destinations = [
  ['Apollo launch', 'Marketing'], ['Customer insights', 'Research'], ['Design systems', 'Platform'],
  ['Growth experiments', 'Product'], ['Incident review', 'Operations'], ['Mobile quality', 'Engineering'],
  ['Quarterly planning', 'Strategy'], ['Recruiting plan', 'People'], ['Security follow-up', 'Trust'], ['Website refresh', 'Brand'],
] as const;
const labels = ['Bug', 'Feature', 'Documentation', 'Design', 'Performance'];
const pickedRow = (label: string, picked: string[], onChange: (value: boolean) => void) =>
  h(DropdownMenuCheckboxItem, {key: label, label, value: picked.includes(label), onChange});

function drillIn(name: string, isForced: boolean, title: string) {
  return story(name, args => () => {
    const value = menu(args, {button: actionButton}, () => [
      item('Rename', undefined, {icon: PencilIcon}),
      sub('Move to', () => [
        item('Folder A'), item('Folder B'),
        sub('Archive', () => [item('2025'), item('2024')], {icon: ArchiveBoxIcon}),
      ], {icon: FolderPlusIcon, presentation: isForced ? 'drill-in' : 'adaptive'}),
      item('Delete', undefined, {icon: DeleteIcon}),
    ]);
    return isForced ? value : h('div', {'data-testid': 'drill-in-fixture', style: {padding: '16px'}}, [value]);
  }, {title, defaults: compoundDefaults});
}

function filterField(value: string, onChange: (next: string) => void) {
  return h(TextInput, {label: 'Filter labels', isLabelHidden: true, placeholder: 'Filter labels', value, onChange});
}

const stories: readonly Fixture[] = [
  data('Default', actionButton, action => choices(basicLabels, action)),
  data('WithIcons', {label: 'Actions', variant: 'primary'}, action =>
    iconItems(['Edit', 'Duplicate', 'Download', 'Delete'], action)),
  data('WithSections', {label: 'File', variant: 'ghost'}, action => [
    {type: 'section', title: 'Create', items: iconItems(['New File', 'New Folder'], action)},
    {type: 'section', title: 'Share', items: iconItems(['Share', 'Archive'], action)},
  ]),
  data('WithDividers', actionButton, action => [
    ...choices(['Edit', 'Duplicate'], action), divider, ...choices(['Delete'], action),
  ]),
  data('WithDisabledItems', actionButton, action => [
    ...choices(['Edit', 'Duplicate'], action), {label: 'Delete (disabled)', isDisabled: true},
  ]),
  data('DestructiveItem', actionButton, action => [
    {label: 'Edit', onClick: clicked(action, 'Edit')}, {label: 'Duplicate', icon: 'copy', onClick: clicked(action, 'Duplicate')},
    divider, {label: 'Delete', icon: 'close', variant: 'destructive', onClick: clicked(action, 'Delete')},
  ], {}, 'Destructive item'),
  story('Controlled', (args, action) => {
    const open = ref(false);
    return () => h('div', {style: centered}, [
      h('div', `Menu is ${open.value ? 'open' : 'closed'}`),
      menu(args, {button: {label: 'Controlled Menu'}, isMenuOpen: open.value,
        onOpenChange: value => { open.value = value; action('Open changed', value); },
        items: choices(['Item 1', 'Item 2', 'Item 3'], action)}),
    ]);
  }, {defaults: {presentation: 'popover', ...compoundDefaults}}),
  story('MountedOpen', args => {
    const open = ref(true);
    return () => menu(args, {button: {label: 'Sort'}, isMenuOpen: open.value, onOpenChange: value => { open.value = value; }},
      () => [item('Newest'), item('Oldest')]);
  }, {defaults: compoundDefaults}),
  data('CustomWidth', {label: 'Wide Menu'}, action => choices([
    'This is a longer option that needs more space', 'Another long option with extra text', 'Short one',
  ], action), {menuWidth: 300}),
  story('ButtonVariants', args => () => h('div', {style: {...gapRow, flexWrap: 'wrap'}}, [
    ...(['secondary', 'primary', 'ghost', 'destructive'] as const).map(variant => menu(args, {
      button: {label: variant[0].toUpperCase() + variant.slice(1), variant}, items: menuOptions,
    })),
  ]), {defaults: {presentation: 'popover', ...compoundDefaults}}),
  story('ButtonSizes', args => () => h('div', {style: {...gapRow, alignItems: 'center'}},
    ([['sm', 'Small'], ['md', 'Medium'], ['lg', 'Large']] as const).map(([size, label]) =>
      menu(args, {button: {label, size}, items: menuOptions})),
  ), {defaults: {presentation: 'popover', ...compoundDefaults}}),
  story('WithOnClick', (args, action) => {
    const count = ref(0);
    return () => h('div', {style: centered}, [
      h('div', `Button clicked ${count.value} times`),
      menu(args, {button: {label: 'Click Me'}, onClick: () => { count.value += 1; },
        items: choices(['Menu Item'], action)}),
    ]);
  }, {defaults: {presentation: 'popover', ...compoundDefaults}}),
  story('StaysOpenOnSelect', args => {
    const copied = ref(false);
    return () => menu(args, {button: {label: 'Session'}, onOpenChange: open => { if (!open) copied.value = false; },
      items: [
        {label: copied.value ? 'Copied' : 'Copy session ID', hasCloseOnSelect: false,
          icon: h(DocumentDuplicateIcon, {style: {width: '16px', height: '16px'}}), onClick: () => { copied.value = true; }},
        {label: 'Rename'}, {label: 'Delete', variant: 'destructive'},
      ]});
  }, {defaults: {presentation: 'popover', ...compoundDefaults}}),
  describedPeople('CustomItemRender'),
  story('IconOnly', (args, action) => () => h('div', {style: {...gapRow, alignItems: 'center'}}, [
    menu(args, {button: {label: 'More options', icon: h(EllipsisHorizontalIcon), variant: 'ghost', isIconOnly: true},
      items: iconItems(['Edit', 'Delete'], action)}),
    menu(args, {button: {label: 'Settings', icon: h(SettingsIcon), variant: 'secondary', isIconOnly: true},
      items: choices(['Preferences', 'Account'], action)}),
  ]), {defaults: {presentation: 'popover', ...compoundDefaults}}),
  story('IconWithLabel', (args, action) => () => menu(args, {
    button: {label: 'Settings', icon: h(SettingsIcon), variant: 'ghost'}, items: choices(['Preferences', 'Account'], action),
  }), {defaults: {presentation: 'popover', ...compoundDefaults}}),
  data('NoChevron', {label: 'Sort by: Name', variant: 'ghost'}, action => choices(['Name', 'Date', 'Size'], action), {hasChevron: false}),
  story('CompoundBasic', (args, action) => () => menu(args, {button: actionButton}, () => [
    item('Edit', action, {icon: PencilIcon}), item('Duplicate', action, {icon: DocumentDuplicateIcon}),
    h(DropdownMenuDivider), item('Delete', action, {icon: DeleteIcon}),
  ]), {defaults: compoundDefaults}),
  story('CompoundWithDisabled', (args, action) => () => menu(args, {button: {label: 'File Actions'}}, () => [
    item('Edit', action, {icon: PencilIcon}), item('Duplicate', action, {icon: DocumentDuplicateIcon}), h(DropdownMenuDivider),
    item('Delete (no permission)', undefined, {icon: DeleteIcon, isDisabled: true}),
  ]), {defaults: compoundDefaults}),
  story('CompoundConditional', (args, action) => {
    const canDelete = ref(false);
    return () => h('div', {style: centered}, [
      h('label', {style: {display: 'flex', gap: '8px', alignItems: 'center'}}, [
        h('input', {type: 'checkbox', checked: canDelete.value, onChange: (event: Event) => {
          canDelete.value = (event.target as HTMLInputElement).checked;
        }}),
        'Show delete option',
      ]),
      menu(args, {button: actionButton}, () => [
        item('Edit', action, {icon: PencilIcon}), item('Share', action, {icon: ShareIcon}),
        ...(canDelete.value ? [h(DropdownMenuDivider), item('Delete', action, {icon: DeleteIcon})] : []),
      ]),
    ]);
  }, {defaults: compoundDefaults}),
  describedPeople('CompoundWithDescriptions'),
  story('CompoundWithGroups', (args, action) => () => menu(args, {button: {label: 'Version'}}, () => [
    h(DropdownMenuGroup, {title: 'Version history'}, {default: () => [
      item('Restore this version', action, {icon: DownloadIcon}), item('Compare with current', action, {icon: DocumentDuplicateIcon}),
    ]}),
    h(DropdownMenuDivider),
    h(DropdownMenuGroup, {title: 'Add to message'}, {default: () => [
      item('As a link', action, {icon: ShareIcon}), item('As a snippet', action, {icon: DocumentPlusIcon}),
    ]}),
  ]), {defaults: compoundDefaults}),
  data('PlacementAbove', {label: 'Bottom toolbar menu'}, action => choices(basicLabels, action), {placement: 'above'}),
  data('AlignmentEnd', {label: 'Row actions'}, action => choices(basicLabels, action), {alignment: 'end', menuWidth: 220}),
  story('RTL', (args, action) => () => h('div', {style: {...gapRow, direction: 'rtl'}}, [
    menu(args, {button: {label: 'CSS direction: rtl'}, items: choices(basicLabels, action)}),
    h('div', {dir: 'ltr'}, [h('div', {dir: 'rtl'}, [
      menu(args, {button: {label: 'dir="rtl" attribute'}, items: choices(basicLabels, action)}),
    ])]),
  ]), {defaults: {presentation: 'popover', ...compoundDefaults}}),
  story('LabCheckboxItems', args => {
    const archived = ref(false);
    const drafts = ref(true);
    const sync = ref(true);
    return () => menu(args, {button: {label: 'View'}}, () => [
      h(DropdownMenuCheckboxItem, {label: 'Show archived', value: archived.value,
        onChange: (next: boolean) => { archived.value = next; }}),
      h(DropdownMenuCheckboxItem, {label: 'Show drafts', description: 'Include unpublished items', value: drafts.value,
        onChange: (next: boolean) => { drafts.value = next; }}),
      h(DropdownMenuCheckboxItem, {label: 'Sync folders', icon: ArchiveBoxIcon, value: sync.value,
        endContent: h('span', {'data-testid': 'dropdown-menu-checkbox-item-end-content'}, [badge('Beta')]),
        onChange: (next: boolean) => { sync.value = next; }}),
      h(DropdownMenuCheckboxItem, {label: 'Managed by your organization', value: true, isDisabled: true}),
    ]);
  }, {defaults: compoundDefaults, play: actionPlay('View')}),
  story('LabRadioGroup', args => {
    const sort = ref('newest');
    return () => menu(args, {button: {label: 'Sort'}}, () =>
      radioGroup('Sort by', sort.value, next => { sort.value = next; },
        [['newest', 'Newest'], ['oldest', 'Oldest'], ['az', 'Alphabetical', 'A → Z']]));
  }, {defaults: compoundDefaults}),
  story('LabSelectableSizes', args => {
    const small = ref('a');
    const large = ref('a');
    return () => h('div', {style: {...gapRow, gap: '24px'}}, [
      menu(args, {button: {label: 'Small menu', size: 'sm'}}, () =>
        radioGroup('Small', small.value, next => { small.value = next; }, radioOptions)),
      menu(args, {button: {label: 'Large menu', size: 'lg'}}, () =>
        radioGroup('Large', large.value, next => { large.value = next; }, radioOptions)),
    ]);
  }, {defaults: compoundDefaults}),
  story('Submenu', args => () => menu(args, {button: actionButton}, () => [
    item('Rename', undefined, {icon: PencilIcon}),
    sub('Move to', () => [item('Folder A'), item('Folder B'), item('Folder C')], {icon: FolderPlusIcon}),
    item('Delete', undefined, {icon: DeleteIcon}),
  ]), {defaults: compoundDefaults}),
  story('NestedSubmenu', args => () => menu(args, {button: {label: 'Share'}}, () => [
    item('Copy link', undefined, {icon: ShareIcon}),
    sub('Share to', () => [item('Email'), sub('Team', () => [item('Design'), item('Engineering')])]),
  ]), {defaults: compoundDefaults}),
  story('SubmenuAsyncSpinner', args => () => menu(args, {button: actionButton}, () => [
    item('Rename'), sub('Move to', () => item('Loading…', undefined, {isDisabled: true}), {hasSpinner: true}),
  ]), {defaults: compoundDefaults}),
  data('SubmenuDataDriven', actionButton, () => [
    {label: 'Rename'}, {label: 'Move to', icon: FolderPlusIcon, items: choices(['Folder A', 'Folder B'])},
    divider, {label: 'Delete'},
  ]),
  story('ModeParity', args => () => h('div', {style: {display: 'flex', gap: '160px', justifyContent: 'center'}}, [
    menu(args, {button: {label: 'Data mode'}, menuWidth: 220, items: [
      {label: 'Search', icon: SearchIcon, endContent: badge('⌘K')},
      {label: 'Duplicate', icon: DocumentDuplicateIcon, endContent: badge('⌘D')},
      divider, {label: 'Delete', icon: DeleteIcon, variant: 'destructive'},
    ]}),
    menu(args, {button: {label: 'Compound mode'}, menuWidth: 220}, () => [
      item('Search', undefined, {icon: SearchIcon, endContent: badge('⌘K')}),
      item('Duplicate', undefined, {icon: DocumentDuplicateIcon, endContent: badge('⌘D')}),
      h(DropdownMenuDivider), item('Delete', undefined, {icon: DeleteIcon, variant: 'destructive'}),
    ]),
  ]), {defaults: {presentation: 'popover', ...compoundDefaults, menuWidth: 220}}),
  projectSheet('ActionSheetPresentation', 'Presentation / action sheet', 'bottom-sheet', false),
  projectSheet('ActionSheetCustomTrigger', 'Presentation / action sheet, custom trigger', 'bottom-sheet', true),
  story('SectionedActionSheetPresentation', args => () => h('div', {style: viewport}, [
    menu(args, {button: {label: 'File actions'}, items: [
      {type: 'section', title: 'Create', items: choices(['New file', 'New folder'])},
      {type: 'section', title: 'Manage', items: choices(['Share file', 'Archive file'])},
    ]}),
  ]), {title: 'Presentation / sectioned action sheet', fullscreen: true, play: actionPlay('File actions'),
    defaults: {presentation: 'bottom-sheet', ...compoundDefaults}}),
  projectSheet('AdaptiveActionPresentation', 'Presentation / adaptive action menu', 'adaptive', false),
  compact('CompactDrillInPresentation', false),
  compact('CompactDrillInPresentationRTL', true),
  story('ViewportFit', args => () => h('div', {style: viewport}, [h('div', {style: edge}, [
    menu(args, {button: {label: 'Project actions'}, alignment: 'end', menuWidth: 640, items: [
      ...choices(['Rename project', 'Duplicate project', 'Share with external collaborators and reviewers']),
      divider, {label: 'Archive project'},
    ]}),
  ])]), {title: 'Readiness / viewport fit', fullscreen: true, play: actionPlay('Project actions'),
    defaults: {presentation: 'popover', placement: 'below', alignment: 'end', menuWidth: 640}}),
  story('TallContentOverflow', args => () => h('div', {style: viewport}, [
    menu(args, {button: {label: 'Move to project'}, menuWidth: 280}, () =>
      destinations.map(([label, description]) => item(label, undefined, {description}))),
  ]), {title: 'Readiness / tall content overflow', fullscreen: true, play: actionPlay('Move to project'),
    defaults: {...compoundDefaults, menuWidth: 280}}),
  // The canvas supplies its own viewport gutter so both 140px menus fit at 320px.
  story('SubmenuViewportFit', args => () => h('div', {style: viewport}, [h('div', {style: edge}, [
    menu(args, {button: {label: 'Project actions'}, alignment: 'end', menuWidth: 140}, () => [
      item('Rename'), sub('Move to', () => [item('Research'), item('Platform'), item('Engineering')], {menuWidth: 140}),
      item('Archive'),
    ]),
  ])]), {title: 'Readiness / submenu edge fit', fullscreen: true, pageFrame: true, play: submenuViewportPlay,
    defaults: {placement: 'below', alignment: 'end', menuWidth: 140}}),
  story('CustomTrigger', args => () => menu(args, {}, () => [
    item('Rename', undefined, {icon: PencilIcon}),
    item('Duplicate', undefined, {icon: DocumentDuplicateIcon}),
    item('Delete', undefined, {icon: DeleteIcon, variant: 'destructive'}),
  ], customTrigger('More actions')), {title: 'Custom trigger (any control)', defaults: compoundDefaults}),
  story('LinkRows', (args, action) => () => menu(args, {button: {label: 'Places'}}, () => [
    item('Profile', undefined, {icon: UserIcon, href: '/profile'}),
    item('Settings', action, {icon: SettingsIcon, href: '/settings'}),
    item('Help center', undefined, {icon: ShareIcon, description: 'Opens in a new tab',
      href: 'https://example.com/help', target: '_blank'}),
    h(DropdownMenuDivider), item('Delete', undefined, {icon: DeleteIcon, variant: 'destructive'}),
  ]), {title: 'Rows that navigate (href)', defaults: compoundDefaults}),
  drillIn('SubmenuDrillIn', true, 'Submenu / drill-in on a phone'),
  drillIn('SubmenuAdaptiveFixture', false, 'Submenu / adaptive fixture'),
  story('HeaderAndFooter', args => {
    const query = ref('');
    const created = ref(0);
    return () => [
      menu(args, {button: {label: 'Labels'}, header: filterField(query.value, next => { query.value = next; }),
        footer: h(Button, {label: 'Create label', variant: 'ghost', onClick: () => { created.value += 1; }})}, () => [
        ...labels.filter(label => label.toLowerCase().includes(query.value.trim().toLowerCase())).map(label => item(label)),
        sub('Move to', () => [item('Archive'), item('Backlog')]),
      ]),
      h('output', {'data-testid': 'created'}, String(created.value)),
    ];
  }, {defaults: compoundDefaults}),
  story('SubMenuHeaderAndFooter', args => {
    const query = ref('');
    const picked = ref(['Bug']);
    const created = ref(0);
    return () => h('div', {'data-testid': 'submenu-regions-fixture', style: {padding: '16px'}}, [
      menu(args, {button: {label: 'Session'}}, () => [
        item('Rename', undefined, {icon: PencilIcon}),
        sub('Labels', () => labels.filter(label => label.toLowerCase().includes(query.value.trim().toLowerCase())).map(label =>
          pickedRow(label, picked.value, checked => {
            picked.value = checked ? [...picked.value, label] : picked.value.filter(entry => entry !== label);
          })), {
          header: filterField(query.value, next => { query.value = next; }),
          footer: h(Button, {label: 'Create label', variant: 'ghost', onClick: () => { created.value += 1; }}),
        }),
        item('Delete', undefined, {icon: DeleteIcon}),
      ]),
      h('output', {'data-testid': 'picked'}, picked.value.join(', ')),
      h('output', {'data-testid': 'created'}, String(created.value)),
    ]);
  }, {title: 'Submenu / header and footer', defaults: compoundDefaults}),
  story('SubMenuHeaderChoice', args => {
    const match = ref('any');
    const picked = ref(['Bug']);
    return () => h('div', {'data-testid': 'submenu-choice-fixture', style: {padding: '16px'}}, [
      menu(args, {button: {label: 'Filters'}}, () => [
        item('Reset'),
        sub('Labels', () => labels.map(label => pickedRow(label, picked.value, checked => {
          picked.value = checked ? [...picked.value, label] : picked.value.filter(entry => entry !== label);
        })), {header: h(RadioList, {label: 'Match', value: match.value, onChange: (value: string) => { match.value = value; }}, {
          default: () => [
            h(RadioListItem, {label: 'Any label', value: 'any'}),
            h(RadioListItem, {label: 'All labels', value: 'all'}),
          ],
        })}),
      ]),
      h('output', {'data-testid': 'match'}, match.value),
    ]);
  }, {title: 'Submenu / header with a choice', defaults: compoundDefaults}),
  story('InClosedInFlowDialog', args => {
    const clicks = ref(0);
    return () => h('dialog', {style: {
      position: 'static', display: 'flex', alignItems: 'center', gap: 'var(--spacing-3)',
      margin: 0, padding: 'var(--spacing-4)',
    }}, [
      menu(args, {button: actionButton, onClick: () => { clicks.value += 1; }},
        () => [item('Rename'), item('Duplicate'), item('Delete')]),
      h('output', {'data-testid': 'clicks'}, String(clicks.value)),
    ]);
  }, {defaults: compoundDefaults}),
];

function projectSheet(
  name: string, title: string, presentation: 'bottom-sheet' | 'adaptive', useCustomTrigger: boolean,
) {
  return story(name, (args, action) => () => h('div', {style: viewport}, [
    menu(args, {
      button: useCustomTrigger ? undefined : {label: 'Project actions'},
      items: projectActions.map(item => ({...item, onClick: clicked(action, item.label)})),
    }, undefined, useCustomTrigger ? customTrigger('Project actions') : undefined),
  ]), {title, fullscreen: true, play: useCustomTrigger ? undefined : actionPlay('Project actions'),
    defaults: {presentation, ...compoundDefaults}});
}

function compact(name: string, rtl: boolean) {
  return story(name, args => () => h('div', {style: viewport, dir: rtl ? 'rtl' : undefined}, [
    menu(args, {button: {label: 'Project actions'}, items: [
      {label: 'Rename project', icon: PencilIcon},
      {label: 'Move to project', icon: FolderPlusIcon,
        items: destinations.slice(0, 4).map(([label, description]) => ({label, description, icon: FolderPlusIcon}))},
      {label: 'Archive project', icon: ArchiveBoxIcon},
    ]}),
  ]), {title: `Presentation / compact drill-in hierarchy${rtl ? ' / RTL' : ''}`, fullscreen: true,
    play: compactDrillInPlay, defaults: {presentation: 'bottom-sheet', ...compoundDefaults}});
}

export default stories;
