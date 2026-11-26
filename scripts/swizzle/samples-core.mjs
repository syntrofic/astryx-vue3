// Copyright (c) Meta Platforms, Inc. and affiliates.

// Vue equivalents of the Core samples in pinned Astryx's
// packages/cli/test/swizzle-proof/samples.mjs. The runner serializes each
// function into an isolated consumer, so references must be local or injected.
export const coreSamples = {
  core__AlertDialog: (C, copied, pkg, h, ref) => h({
    setup() {
      const open = ref(true);
      return () => h(C, {isOpen: open.value, onOpenChange: value => { open.value = value; },
        title: 'Delete file?', description: 'This cannot be undone.', actionLabel: 'Delete',
        onAction: () => { open.value = false; }});
    },
  }),
  core__BottomSheet: (C, _copied, _pkg, h) => h('section', [
    h('p', 'Project filters'),
    h(C, {label: 'Filter projects', isOpen: true, onOpenChange() {}}, () => h('p', 'Choose a status')),
  ]),
  core__CommandPalette: (C, copied, pkg, h) => {
    const items = [{id: 'open', label: 'Open file'}, {id: 'save', label: 'Save file'}];
    return h(C, {isOpen: true, isInline: true, onOpenChange() {},
      searchSource: {
        search: query => items.filter(item => item.label.toLowerCase().includes(String(query).toLowerCase())),
        bootstrap: () => items,
        cancel() {},
      }});
  },
  core__Heading: (C, copied, pkg, h) => h(C, {level: 2}, () => 'Section title'),
  core__HStack: (C, _copied, _pkg, h) =>
    h(C, {gap: 2}, () => [h('span', 'First'), h('span', 'Second')]),
  core__Kbd: (C, copied, pkg, h) => h(C, {keys: 'mod+k'}),
  core__Markdown: (C, _copied, _pkg, h) => h(C, {children: 'A **formatted** paragraph.'}),
  core__SelectableCard: (C, copied, pkg, h) =>
    h(C, {label: 'Standard shipping', isSelected: false, onChange() {}}),
  core__Toast: (C, copied, pkg, h) => h(C, {body: 'Changes saved', onDismiss() {}}),
  core__Toolbar: (C, copied, pkg, h) => h(C, {
    label: 'Table actions', size: 'sm',
    startContent: h(pkg.TabList, {value: 'overview', onChange() {}}, () => [
      h(pkg.Tab, {label: 'Overview', value: 'overview'}),
      h(pkg.Tab, {label: 'Details', value: 'details'}),
    ]),
    endContent: h(pkg.Button, {label: 'Export'}),
  }),
  core__ComplexSelector: (C, copied, pkg, h) => h(C,
    {label: 'Assignee', value: 'ada', onChange() {}, triggerLabel: 'Ada'},
    ({value, close}) => h('button', {type: 'button', onClick: close}, 'Pick ' + value)),
  core__Chat: (C, copied, pkg, h) => h(copied.ChatMessage, {sender: 'user'},
    () => h(copied.ChatMessageBubble, {}, () => 'Hello')),
  core__Indicator: (C, copied, pkg, h) => h(copied.CheckboxIndicator, {isChecked: true}),
  core__Layer: (C, copied, pkg, h) => h(copied.LayerProvider, {}, () =>
    h(copied.Tooltip, {content: 'Hint'}, () => h(pkg.Button, {label: 'Hover'}))),
  core__NavMenu: (C, copied, pkg, h) => h(copied.NavHeadingMenu, {label: 'Products'}, () =>
    h(copied.NavHeadingMenuItem, {label: 'Overview', href: '#'})),
  core__Resizable: (C, copied, pkg, h) => h({
    setup() {
      const resizable = copied.useResizable({defaultSize: copied.percent(50)});
      return () => h(copied.ResizeHandle, {resizable, label: 'Resize'});
    },
  }),
  core__SnapPaging: (C, copied, pkg, h) => h({
    setup() {
      const paging = copied.useSnapPaging();
      return () => h(pkg.Carousel, {label: 'Photos', hasSnap: paging}, () => [
        h('div', 'One'), h('div', 'Two'),
      ]);
    },
  }),
  core__Swipe: (C, copied, pkg, h) => h(pkg.Item, {
    label: 'Inbox',
    swipe: copied.createSwipe({trailing: [{id: 'archive', label: 'Archive', onActivate() {}}]}),
  }),
  core__CheckboxList: (C, copied, pkg, h) => {
    const Item = copied.CheckboxListItem ?? pkg.CheckboxListItem;
    return h(C, {label: 'Export formats'}, () => [
      h(Item, {label: 'CSV'}), h(Item, {label: 'PDF'}),
    ]);
  },
  core__DateInput: (C, copied, pkg, h) => h(C, {label: 'Start date'}),
  core__DateRangeInput: (C, copied, pkg, h) => h(C, {label: 'Trip dates', value: null, onChange() {}}),
  core__DateTimeInput: (C, copied, pkg, h) => h(C, {label: 'Meeting', onChange() {}}),
  core__Drawer: (C, copied, pkg, h) => h(C,
    {isOpen: true, label: 'Details', onOpenChange() {}},
    () => h(copied.DrawerHeader ?? pkg.DrawerHeader, {title: 'Details'})),
  core__FieldStatus: (C, copied, pkg, h) =>
    h(C, {type: 'error', message: 'Enter a valid email.'}),
  core__FileInput: (C, copied, pkg, h) => h(C, {label: 'Attachment', value: null, onChange() {}}),
  core__IconButton: (C, copied, pkg, h) => h(C, {
    label: 'Settings', icon: h('svg', {viewBox: '0 0 16 16', width: 16, height: 16, 'aria-hidden': true},
      [h('circle', {cx: 8, cy: 8, r: 6})]),
  }),
  core__InfoTip: (C, copied, pkg, h) => h(C, {content: 'Totals include tax.'}),
  core__InputGroup: (C, copied, pkg, h) => h(C, {label: 'Price'}, () => [
    h(copied.InputGroupText ?? pkg.InputGroupText, {}, () => '$'),
    h(copied.TextInput ?? pkg.TextInput, {label: 'Amount', value: '12.00', onChange() {}}),
  ]),
  core__Lightbox: (C, copied, pkg, h) => h(C, {
    isOpen: true, onOpenChange() {},
    media: {
      src: 'data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20viewBox=%220%200%20640%20480%22%3E%3Crect%20width=%22640%22%20height=%22480%22%20fill=%22%23467592%22/%3E%3C/svg%3E',
      alt: 'Blue image',
    },
  }),
  core__MultiSelector: (C, copied, pkg, h) => h(C, {
    label: 'Teams', value: ['design'], onChange() {},
    options: [{value: 'design', label: 'Design'}, {value: 'engineering', label: 'Engineering'}],
  }),
  core__NavIcon: (C, copied, pkg, h) => h(C, {
    icon: h('svg', {viewBox: '0 0 16 16', width: 16, height: 16, 'aria-hidden': true},
      [h('circle', {cx: 8, cy: 8, r: 6})]),
  }),
  core__NumberInput: (C, copied, pkg, h) => h(C, {label: 'Quantity', value: 3, onChange() {}}),
  core__Outline: (C, copied, pkg, h) => h('section', [
    h(C, {items: [{id: 'example-heading', label: 'Example', level: 2}]}),
    h('h2', {id: 'example-heading'}, 'Example'),
  ]),
  core__Pagination: (C, copied, pkg, h) => h(C, {page: 2, totalPages: 8, onChange() {}}),
  core__PowerSearch: (C, copied, pkg, h) => h(C, {
    label: 'Search issues', filters: [], onChange() {},
    config: {name: 'issues', fields: [
      {key: 'title', label: 'Title', operators: [{key: 'contains', label: 'Contains', value: {type: 'string'}}]},
    ]},
  }),
  core__RadioList: (C, copied, pkg, h) => {
    const Item = copied.RadioListItem ?? pkg.RadioListItem;
    return h(C, {label: 'Shipping', value: 'standard', onChange() {}}, () => [
      h(Item, {label: 'Standard', value: 'standard'}),
      h(Item, {label: 'Express', value: 'express'}),
    ]);
  },
  core__SegmentedControl: (C, copied, pkg, h) => {
    const Item = copied.SegmentedControlItem ?? pkg.SegmentedControlItem;
    return h(C, {label: 'View', value: 'grid', onChange() {}}, () => [
      h(Item, {label: 'Grid', value: 'grid'}), h(Item, {label: 'List', value: 'list'}),
    ]);
  },
  core__StatusDot: (C, copied, pkg, h) => h(C, {variant: 'success', label: 'Online'}),
  core__TabList: (C, copied, pkg, h) => {
    const Item = copied.Tab ?? pkg.Tab;
    return h(C, {value: 'overview', onChange() {}}, () => [
      h(Item, {label: 'Overview', value: 'overview'}), h(Item, {label: 'Details', value: 'details'}),
    ]);
  },
  core__Tooltip: (C, _copied, pkg, h) =>
    h(C, {content: 'Additional information'}, () => h(pkg.Button, {label: 'More information'})),
  core__TimeInput: (C, copied, pkg, h) => h(C, {label: 'Start time'}),
  core__Token: (C, copied, pkg, h) => h(C, {label: 'Design'}),
  core__TreeList: (C, _copied, _pkg, h) => h(C, {
    label: 'Files',
    items: [{id: 'docs', label: 'Documents', isExpanded: true,
      children: [{id: 'readme', label: 'Readme'}]}],
  }),
  core__Tokenizer: (C, copied, pkg, h) => {
    const items = [
      {id: 'design', label: 'Design'}, {id: 'engineering', label: 'Engineering'},
      {id: 'research', label: 'Research'},
    ];
    return h(C, {label: 'Teams', value: [items[0]], onChange() {},
      searchSource: {
        search: query => items.filter(item => item.label.toLowerCase().includes(String(query).toLowerCase())),
        bootstrap: () => items,
        cancel() {},
      }});
  },
  core__Typeahead: (C, copied, pkg, h) => {
    const items = [
      {id: 'design', label: 'Design'}, {id: 'engineering', label: 'Engineering'},
      {id: 'research', label: 'Research'},
    ];
    return h(C, {label: 'Team', value: null, onChange() {},
      searchSource: {
        search: query => items.filter(item => item.label.toLowerCase().includes(String(query).toLowerCase())),
        bootstrap: () => items,
        cancel() {},
      }});
  },
};
