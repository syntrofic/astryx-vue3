// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Core/TreeList in Astryx Storybook v0.7.17 (MIT).

import {defineComponent, h, onMounted, onUnmounted, ref, type VNodeChild} from 'vue';
import {Badge, Button, TreeList, VStack, rtlStyles, type TreeListItemData, type TreeListProps} from '@syntrofic/core';
import {Theme, defineTheme} from '@syntrofic/core/theme';
import type {Fixture} from './storyCatalog';
import {waitForStoryElement} from './storyInteractions';

const noop = () => {};
const documentIcon = 'M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25A2.25 2.25 0 0 0 6 4.5v15a2.25 2.25 0 0 0 2.25 2.25h9a2.25 2.25 0 0 0 2.25-2.25v-5.25Z M10.5 2.25h.75a8.25 8.25 0 0 1 8.25 8.25v3.75';
const folderIcon = 'M2.25 12.75V12A2.25 2.25 0 0 1 4.5 9.75h15A2.25 2.25 0 0 1 21.75 12v.75m-19.5 0V6A2.25 2.25 0 0 1 4.5 3.75h3.879a1.5 1.5 0 0 1 1.06.44l1.372 1.37a1.5 1.5 0 0 0 1.06.44H19.5a2.25 2.25 0 0 1 2.25 2.25v4.5m-19.5 0V18A2.25 2.25 0 0 0 4.5 20.25h15A2.25 2.25 0 0 0 21.75 18v-5.25';
const cogIcon = 'M10.7 2.7h2.6l.7 2.3 1.5.9 2.4-.6 1.8 1.8-.6 2.4.9 1.5 2.3.7v2.6l-2.3.7-.9 1.5.6 2.4-1.8 1.8-2.4-.6-1.5.9-.7 2.3h-2.6l-.7-2.3-1.5-.9-2.4.6-1.8-1.8.6-2.4-.9-1.5-2.3-.7v-2.6l2.3-.7.9-1.5-.6-2.4 1.8-1.8 2.4.6 1.5-.9.7-2.3Z M15 13a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z';
function icon(path: string, directional = false) {
  return h('svg', {width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', class: directional ? rtlStyles.mirror : undefined}, [h('path', {d: path})]);
}
const leaf = (id: string, label: string, props: Partial<TreeListItemData> = {}): TreeListItemData => ({id, label, onClick: noop, ...props});

function fileTree(components = false, publicFolder = false): TreeListItemData[] {
  return [
    {id: 'src', label: 'src', isExpanded: true, children: [
      {id: 'components', label: 'components', isExpanded: components, children: [
        leaf('button', 'Button.tsx'), leaf('card', 'Card.tsx'), leaf('list', 'List.tsx'),
      ]},
      leaf('app', 'App.tsx'), leaf('index', 'index.tsx'),
    ]},
    {id: 'public', label: 'public', isExpanded: publicFolder, children: [
      leaf('favicon', 'favicon.ico'), leaf('index-html', 'index.html'),
    ]},
    leaf('pkg', 'package.json'), leaf('readme', 'README.md'),
  ];
}

const guideItems: TreeListItemData[] = [
  {id: 'root', label: 'Project', isExpanded: true, children: [
    {id: 'src', label: 'src', isExpanded: true, children: [
      {id: 'app', label: 'App.tsx'}, {id: 'index', label: 'index.tsx'},
    ]},
    {id: 'pkg', label: 'package.json'},
  ]},
];
const selectedItems = (label = 'About'): TreeListItemData[] => [
  {id: 'nav', label: 'Navigation', isExpanded: true, children: [
    leaf('home', 'Home'), leaf('about', label, {isSelected: true}), leaf('contact', 'Contact'),
  ]},
];
const tree = (props: TreeListProps) => h(TreeList, props);
const chevronTheme = defineTheme({
  name: 'tree-list-chevron-demo',
  components: {'tree-list-chevron': {base: {color: 'var(--color-accent)'}, 'state:expanded': {color: 'var(--color-success)'}}},
});
const labelTheme = defineTheme({
  name: 'tree-list-item-label-demo',
  components: {'tree-list-item-label': {selected: {fontWeight: 'var(--font-weight-bold)', color: 'var(--color-accent)'}}},
});
const hiddenGuidesTheme = defineTheme({
  name: 'tree-list-guide-hidden-demo',
  components: {'tree-list-guide': {base: {display: 'none'}}},
});
const guideTheme = defineTheme({
  name: 'tree-list-guide-demo',
  components: {'tree-list-guide': {base: {backgroundColor: 'var(--color-accent)'}}},
});
function themed(theme: ReturnType<typeof defineTheme>, items: TreeListItemData[]) {
  return h(Theme, {theme, mode: 'light'}, {default: () => tree({items})});
}
function args(name: string, props: TreeListProps): Fixture {
  return {
    name, view: TreeList, props: {density: 'balanced', variant: 'lineGuides', ...props},
    argOptions: {density: ['compact', 'balanced', 'spacious'], variant: ['lineGuides', 'noGuides']},
  };
}
function composition(name: string, render: () => VNodeChild, title?: string): Fixture {
  return {name, title, view: defineComponent({name: `TreeList${name}`, setup: () => render})};
}

const CollapseFocus = defineComponent({
  name: 'TreeListCollapseFocus',
  setup() {
    const isExpanded = ref(true);
    function keydown(event: KeyboardEvent) {
      if (event.key === '[') isExpanded.value = !isExpanded.value;
    }
    onMounted(() => document.addEventListener('keydown', keydown));
    onUnmounted(() => document.removeEventListener('keydown', keydown));
    return () => h(VStack, {gap: 2}, {default: () => [
      tree({'aria-label': 'Files', items: [
        {id: 'readme', label: 'README.md'},
        {id: 'src', label: 'src', isExpanded: isExpanded.value, children: [{id: 'index', label: 'index.ts'}]},
      ]}),
      h(Button, {label: 'Elsewhere', variant: 'secondary'}),
    ]});
  },
});

const replayCollapseFocus: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const doc = canvas.ownerDocument;
  const view = doc.defaultView;
  if (!view) throw new Error('Expected a TreeList canvas window');
  const row = (id: string) => canvas.querySelector<HTMLElement>(`[role="treeitem"][data-tree-id="${id}"]`);
  const toggleBranch = () => (doc.activeElement ?? canvas).dispatchEvent(
    new view.KeyboardEvent('keydown', {key: '[', bubbles: true, cancelable: true}),
  );

  const child = await waitForStoryElement(canvas, signal, () => row('index'));
  child.focus();
  toggleBranch();
  const branch = await waitForStoryElement(canvas, signal, () => {
    const src = row('src');
    return !row('index') && doc.activeElement === src ? src : undefined;
  });
  if (branch.tabIndex !== 0 || row('readme')?.tabIndex !== -1) {
    throw new Error('Expected the collapsed branch to hold the tree’s tab stop');
  }

  toggleBranch();
  await waitForStoryElement(canvas, signal, () => row('index'));
  const elsewhere = await waitForStoryElement(canvas, signal, () =>
    Array.from(canvas.querySelectorAll('button')).find(button => button.textContent?.trim() === 'Elsewhere'),
  );
  elsewhere.focus();
  toggleBranch();
  await waitForStoryElement(canvas, signal, () =>
    !row('index') && doc.activeElement === elsewhere ? elsewhere : undefined,
  );
};

const stories: readonly Fixture[] = [
  args('Basic', {items: fileTree()}),
  composition('WithContentBelow', () => h(VStack, {gap: 4}, {default: () => [
    tree({items: fileTree()}), h(Button, {label: 'Open folder', onClick: noop}),
  ]})),
  args('FullyExpanded', {items: fileTree(true, true)}),
  args('WithIcons', {items: [
    {id: 'src', label: 'src', isExpanded: true, startContent: icon(folderIcon), children: [
      leaf('app', 'App.tsx', {startContent: icon(documentIcon)}),
      leaf('index', 'index.tsx', {startContent: icon(documentIcon)}),
    ]},
    leaf('pkg', 'package.json', {startContent: icon(documentIcon)}),
  ]}),
  args('WithHeader', {items: fileTree(), header: h('strong', 'Project Files')}),
  args('Compact', {items: fileTree(true), density: 'compact'}),
  args('Spacious', {items: fileTree(), density: 'spacious'}),
  args('TopAligned', {items: fileTree(true, true)}),
  args('Interactive', {items: [
    {id: 'settings', label: 'Settings', isExpanded: true, startContent: icon(cogIcon),
      onClick: () => window.alert('Settings'), children: [
        leaf('general', 'General', {onClick: () => window.alert('General settings')}),
        leaf('advanced', 'Advanced', {onClick: () => window.alert('Advanced settings')}),
      ]},
    {id: 'docs', label: 'Documentation', href: '#', endContent: icon('m9 18 6-6-6-6', true)},
  ]}),
  args('WithEndContent', {items: [
    {id: 'inbox', label: 'Inbox', isExpanded: true, endContent: h(Badge, {label: '3'}), children: [
      leaf('unread', 'Unread', {endContent: h(Badge, {label: '3'})}), leaf('starred', 'Starred'),
    ]},
    leaf('sent', 'Sent'), leaf('drafts', 'Drafts', {endContent: h(Badge, {label: '1'})}),
  ]}),
  args('DisabledItems', {items: [
    {id: 'active', label: 'Active Section', isExpanded: true, children: [
      leaf('item1', 'Available Item'), leaf('item2', 'Disabled Item', {isDisabled: true}),
    ]},
    leaf('disabled-parent', 'Disabled Parent', {isDisabled: true}),
  ]}),
  args('SelectedItems', {items: selectedItems()}),
  composition('ThemedChevron', () => themed(chevronTheme, [
    {id: 'root', label: 'Expanded branch (accent → success)', isExpanded: true, children: [
      leaf('leaf-1', 'Leaf 1'),
      {id: 'nested', label: 'Collapsed branch (accent)', children: [leaf('leaf-2', 'Leaf 2')]},
    ]},
  ])),
  composition('ThemedItemLabel', () => themed(labelTheme, selectedItems('About (selected — bold accent label)'))),
  composition('HiddenGuides', () => themed(hiddenGuidesTheme, guideItems)),
  composition('ThemedGuides', () => themed(guideTheme, guideItems)),
  composition('Variants', () => h('div', {style: {display: 'flex', gap: '48px', alignItems: 'flex-start'}},
    (['lineGuides', 'noGuides'] as const).map(variant => h('div', {key: variant}, [
      h('div', {style: {marginBottom: '8px', fontWeight: 600}}, variant === 'lineGuides' ? 'lineGuides (default)' : variant),
      tree({items: guideItems, variant}),
    ])))),
  args('NoGuides', {items: guideItems, variant: 'noGuides'}),
  {name: 'CollapseFocus', title: 'Collapse Focus', view: CollapseFocus, play: replayCollapseFocus},
];

export default stories;
