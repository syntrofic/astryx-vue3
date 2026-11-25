// The library fixtures are the default. Recipes compose fixtures with their real
// parents or replace a fixture whose normal SSR state intentionally renders empty.
const c = (component, props = {}, children) => ({
  component, props, ...(children === undefined ? {} : {slots: {default: children}}),
});
const tag = (tag, children, attrs) => ({tag, attrs, slots: {default: children}});
const fixture = (fixture, props = {}) => ({fixture, props});
const photo = '/website/hero/neutral-headphones.webp';
const menu = items => c('DropdownMenu', {button: {label: 'Actions', size: 'sm'}, items});
const radioItems = [c('DropdownMenuRadioItem', {label: 'Newest', value: 'newest'}),
  c('DropdownMenuRadioItem', {label: 'Oldest', value: 'oldest'})];
const radioGroup = (items = radioItems) => c('DropdownMenuRadioGroup',
  {label: 'Sort by', value: 'newest', $bind: {onChange: 'value'}, hasCloseOnSelect: false}, items);
const headerRow = c('TableRow', {}, [c('TableHeaderCell', {}, 'Name'), c('TableHeaderCell', {}, 'Role')]);
const bodyRow = c('TableRow', {}, [c('TableCell', {}, 'Ada'), c('TableCell', {}, 'Designer')]);
const table = (...rows) => tag('table', rows, {class: 's-preview-table'});
const step = (label, index) => c('Step', {label, step: index});
const options = ['Design', 'Engineering', 'Content'];
const search = {searchSource: {$search: options}};
const selected = {value: 'design'};
const radio = c('RadioListItem', {label: 'Design', ...selected});
const sideNav = children => c('SideNav', {label: 'Workspace'}, children);
const topNav = children => c('TopNav', {label: 'Workspace'}, children);
const command = children => c('CommandPaletteList', {}, children);
const result = c('CommandPaletteItem', {value: 'settings'}, 'Settings');
const demoButton = (label, variant = 'secondary') => c('Button', {label, variant, size: 'sm'});
const dialogBody = tag('div', 'Update your notification settings.', {class: 's-preview-copy'});

export const recipes = {
  AppShell: c('AppShell', {height: 'auto', topNav: 'Workspace'}, tag('div', 'Project overview', {class: 's-preview-panel'})),
  AvatarGroup: c('AvatarGroup', {}, [
    c('Avatar', {name: 'Ada Lovelace', size: 'sm'}), c('Avatar', {name: 'Grace Hopper', size: 'sm'}),
    c('AvatarGroupOverflow', {count: 2}),
  ]),
  AvatarStatusDot: c('Avatar', {name: 'Ada Lovelace', size: 'lg'}, undefined),
  BaseTypeahead: c('BaseTypeahead', {...search, placeholder: 'Find a team'}),
  ButtonGroup: c('ButtonGroup', {label: 'Actions'}, [demoButton('Back'), demoButton('Save', 'primary')]),
  BottomSheet: {$trigger: 'Open sheet', node: c('BottomSheet', {label: 'Preferences'}, dialogBody)},
  BottomSheetSwitcher: {$trigger: 'Open sheet', node: c(
    'BottomSheetSwitcher', {activeSheet: 'preview', $openProp: 'activeSheet'},
    c('BottomSheet', {label: 'Preferences', sheetId: 'preview'}, dialogBody),
  )},
  Carousel: c('Carousel', {}, [
    tag('div', 'Overview', {class: 's-preview-panel'}), tag('div', 'Activity', {class: 's-preview-panel'}),
  ]),
  ChatComposer: fixture('placeholder', {onSubmit: '$noop'}),
  ChatComposerInput: fixture('controlled-value', {$bind: {onChange: 'value'}}),
  ChatDictationButton: c('ChatDictationButton', {dictation: {$dictation: true}}),
  ChatLayout: c('ChatLayout', {composer: 'Reply…'}, c('ChatMessageBubble', {}, 'Ready to review?')),
  ChatLayoutScrollButton: fixture('visible'),
  ChatMessageList: c('ChatMessageList', {}, [
    c('ChatMessage', {sender: 'assistant'}, 'How can I help?'),
    c('ChatMessage', {sender: 'user'}, 'Show project updates.'),
  ]),
  ChatMessageMetadata: fixture('timestamp-footer-status'),
  ChatSendButton: c('ChatSendButton', {isDisabled: false, onSend: '$noop'}),
  ChatTokenizedText: fixture('with-tokens'),
  ChatToolCalls: fixture('single-complete'),
  CheckboxList: c('CheckboxList', {label: 'Notifications'}, [
    c('CheckboxListItem', {label: 'Email', value: 'email'}),
    c('CheckboxListItem', {label: 'Push', value: 'push'}),
  ]),
  CheckboxListItem: c('CheckboxList', {label: 'Notifications', value: ['email']},
    c('CheckboxListItem', {label: 'Email', value: 'email'})),
  CodeBlock: c('CodeBlock', {code: 'const greeting = "Hello";', language: 'javascript'}),
  CommandPalette: {$trigger: 'Search commands', node: c('CommandPalette', search)},
  CommandPaletteInput: c('CommandPaletteInput', {hasAutoFocus: false, label: 'Search commands'}),
  CommandPaletteGroup: command(c('CommandPaletteGroup', {heading: 'Navigation'}, result)),
  CommandPaletteList: command([result, c('CommandPaletteItem', {value: 'account'}, 'Account')]),
  ComplexSelector: c('ComplexSelector', {
    label: 'Size', value: 'Medium', children: {$choices: ['Small', 'Medium', 'Large']},
  }),
  ContextMenu: c('ContextMenu', {items: [{label: 'Copy'}, {label: 'Rename'}]},
    tag('button', 'Right-click for actions', {type: 'button', class: 's-preview-simple-trigger'})),
  Dialog: {$trigger: 'Open dialog', node: c('Dialog', {'aria-label': 'Preferences'}, [c('DialogHeader', {title: 'Preferences'}), dialogBody])},
  AlertDialog: {$trigger: 'Open alert', node: c('AlertDialog', {
    title: 'Remove item?', description: 'This removes the item from your list.', actionLabel: 'Remove',
    cancelLabel: 'Cancel', onAction: '$close',
  })},
  Drawer: {$trigger: 'Open drawer', node: c('Drawer', {label: 'Preferences'}, dialogBody)},
  DropdownMenuDivider: menu([{label: 'Edit'}, {type: 'divider'}, {label: 'Duplicate'}]),
  DropdownMenuGroup: c('DropdownMenuGroup', {title: 'Version history'}, [
    c('DropdownMenuItem', {label: 'View changes'}), c('DropdownMenuItem', {label: 'Restore snapshot'}),
  ]),
  DropdownMenuRadioGroup: radioGroup(),
  DropdownMenuRadioItem: radioGroup([radioItems[0]]),
  DropdownMenuSubMenu: menu([{label: 'Share', items: [{label: 'Copy link'}]}]),
  Field: c('Field', {label: 'Email', inputID: '$id'},
    tag('input', undefined, {id: '$id', type: 'email', placeholder: 'name@example.com', class: 's-preview-field'})),
  FieldLabel: [c('FieldLabel', {label: 'Email', inputID: '$id'}),
    tag('input', undefined, {id: '$id', type: 'email', class: 's-preview-field'})],
  GridSpan: c('Grid', {columns: 3, gap: 1},
    [c('GridSpan', {columns: 2}, tag('div', 'Spans 2 columns', {class: 's-preview-panel'})),
      tag('div', '1', {class: 's-preview-panel'})]),
  InputGroup: c('InputGroup', {label: 'Price'}, [
    c('InputGroupText', {}, '$'), c('TextInput', {label: 'Amount', isLabelHidden: true, placeholder: '0.00'}),
  ]),
  InternationalizationProvider: c('InternationalizationProvider', {locale: 'fr'}, c('Timestamp', {value: '2026-02-19T17:00:00.000Z', format: 'date'})),
  Lightbox: {$trigger: 'Open image', node: c('Lightbox', {media: {src: photo, alt: 'Headphones'}})},
  LinkProvider: c('LinkProvider', {component: {$link: true}}, c('Link', {href: '#/docs/getting-started'}, 'Read the guide')),
  MediaTheme: tag('div', c('MediaTheme', {mode: 'dark'}, c('Text', {}, 'Media caption')), {class: 's-preview-media'}),
  MobileNav: {$trigger: 'Open navigation', node: c('MobileNav', {header: 'Workspace'}, [
    c('TopNavItem', {label: 'Home'}), c('TopNavItem', {label: 'Settings'}),
  ])},
  Overlay: c('Overlay', {content: 'Headphones', isOpen: true, position: 'bottom'},
    tag('img', undefined, {src: photo, alt: 'Headphones', class: 's-preview-image'})),
  Pagination: c('Pagination', {page: 3, totalPages: 6, $bind: {onChange: 'page'}}),
  Popover: c('Popover', {content: 'More about this project', label: 'Project details'}, demoButton('Details')),
  RadioListItem: c('RadioList', {label: 'Department', ...selected}, [
    radio, c('RadioListItem', {label: 'Engineering', value: 'engineering'}),
  ]),
  SelectableCard: fixture('unselected', {$bind: {'onUpdate:isSelected': 'isSelected'}}),
  SegmentedControlItem: c('SegmentedControl', {label: 'View', value: 'list'}, [
    c('SegmentedControlItem', {label: 'List', value: 'list'}), c('SegmentedControlItem', {label: 'Grid', value: 'grid'}),
  ]),
  SideNav: sideNav([c('SideNavHeading', {heading: 'Workspace'}), c('SideNavItem', {label: 'Overview'})]),
  SideNavCollapseButton: c('SideNav', {collapsible: {hasCollapseButton: false}}, [
    c('SideNavCollapseButton'), c('SideNavItem', {label: 'Overview', icon: 'home'}),
  ]),
  SideNavItem: c('SideNavItem', {label: 'Home', href: '#/'}),
  SideNavSection: sideNav(c('SideNavSection', {title: 'Workspace'}, [
    c('SideNavItem', {label: 'Overview'}), c('SideNavItem', {label: 'Projects'}),
  ])),
  Step: c('Stepper', {activeStep: 1}, [step('Account', 0), step('Review', 1)]),
  Stepper: c('Stepper', {activeStep: 1, $bind: {onStepClick: 'activeStep'}}, [step('Account', 0), step('Review', 1)]),
  TabMenu: c('TabList', {value: 'activity'}, [
    c('Tab', {label: 'Overview', value: 'overview'}),
    c('TabMenu', {label: 'More', options: [{label: 'Activity', value: 'activity'}, {label: 'Settings', value: 'settings'}]}),
  ]),
  TableBody: table(c('TableBody', {}, bodyRow)),
  TableCell: table(c('TableBody', {}, c('TableRow', {}, c('TableCell', {}, 'Ada Lovelace')))),
  TableFooter: table(c('TableBody', {}, bodyRow), c('TableFooter', {}, c('TableRow', {}, c('TableCell', {}, '1 result')))),
  TableHeader: table(c('TableHeader', {}, headerRow), c('TableBody', {}, bodyRow)),
  TableHeaderCell: table(c('TableHeader', {}, headerRow)),
  TableRow: table(c('TableBody', {}, bodyRow)),
  TableSelectionToolbar: c('TableSelectionToolbar', {selection: {hasSelection: true, selectedCount: 2}, startContent: 'Select rows'}),
  Theme: c('Theme', {theme: {$theme: true}, mode: 'dark'}, c('Card', {padding: 3}, c('Text', {}, 'Dark theme'))),
  Thumbnail: fixture('image-with-alt', {src: photo, alt: 'Headphones'}),
  Toast: fixture('info-default', {isAutoHide: false, onDismiss: '$noop'}),
  ToggleButtonGroup: c('ToggleButtonGroup', {label: 'View', type: 'single', value: 'grid'}, [
    c('ToggleButton', {label: 'Grid', value: 'grid'}), c('ToggleButton', {label: 'List', value: 'list'}),
  ]),
  Tokenizer: fixture('default', search),
  Toolbar: c('Toolbar', {label: 'Actions', size: 'sm'}, undefined),
  TopNav: topNav([c('TopNavHeading', {heading: 'Workspace'}), c('TopNavItem', {label: 'Overview'})]),
  TopNavMenu: topNav(c('TopNavMenu', {label: 'Products', items: [{title: 'Analytics'}, {title: 'Reports'}]})),
  TopNavMegaMenu: topNav(c('TopNavMegaMenu', {label: 'Products', items: 'Analytics', featured: 'Reports'})),
  Typeahead: fixture('default', search),
  VisuallyHidden: tag('button', ['✓', c('VisuallyHidden', {}, 'Verified')], {type: 'button', class: 's-preview-simple-trigger'}),
};

// Scoped slots preserve the component API on composite examples.
recipes.AvatarStatusDot.slots = {status: c('AvatarStatusDot')};
recipes.Toolbar.slots = {start: [demoButton('Search'), demoButton('Filter')]};
