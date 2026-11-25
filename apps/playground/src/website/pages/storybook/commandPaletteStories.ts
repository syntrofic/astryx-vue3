// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Storybook v0.7.17 (MIT).
import {defineComponent, h, Fragment, onUnmounted, ref, watch, type VNodeChild} from 'vue';
import {Button, CommandPalette, CommandPaletteFooter, CommandPaletteGroup, CommandPaletteInput, Icon, createStaticSource,
  type CommandPaletteProps, type IconName, type SearchSource, type SearchableItem} from '@syntrofic/core';
import {Theme} from '@syntrofic/core/theme';
import type {Fixture} from './storyCatalog';
import {delayedSource, groupHeadingTheme, inlinePalette, matrixPanel, matrixStyle, paletteStory} from './commandPaletteStoryHelpers';

const standard = [
  {id: 'home', label: 'Home'}, {id: 'settings', label: 'Settings'}, {id: 'profile', label: 'Profile'},
  {id: 'dashboard', label: 'Dashboard'}, {id: 'help', label: 'Help'},
];
const grouped = [
  {id: 'home', label: 'Home', auxiliaryData: {group: 'Navigation'}},
  {id: 'settings', label: 'Settings', auxiliaryData: {group: 'Navigation'}},
  {id: 'profile', label: 'Profile', auxiliaryData: {group: 'Navigation'}},
  {id: 'new-file', label: 'New File', auxiliaryData: {group: 'Actions'}},
  {id: 'save', label: 'Save', auxiliaryData: {group: 'Actions'}},
  {id: 'export', label: 'Export', auxiliaryData: {group: 'Actions'}},
];
type RichData = {icon?: IconName; group?: string; shortcut?: string; keywords?: string[]};
const rich: SearchableItem<RichData>[] = [
  {id: 'dashboard', label: 'Go to Dashboard', auxiliaryData: {icon: 'menu', group: 'Navigation'}},
  {id: 'settings', label: 'Open Settings', auxiliaryData: {icon: 'wrench', group: 'Navigation', shortcut: '⌘,'}},
  {id: 'profile', label: 'View Profile', auxiliaryData: {icon: 'info', group: 'Navigation'}},
  {id: 'dark-mode', label: 'Toggle Dark Mode', auxiliaryData: {group: 'Actions', keywords: ['theme', 'appearance']}},
  {id: 'new-file', label: 'Create New File', auxiliaryData: {group: 'Actions', shortcut: '⌘N'}},
  {id: 'search', label: 'Search Files', auxiliaryData: {icon: 'search', group: 'Actions', shortcut: '⌘P'}},
];
const rowStyle = {display: 'flex', alignItems: 'center', gap: '8px', flex: 1};
function renderRich(item: SearchableItem) {
  const data = item.auxiliaryData as RichData | undefined;
  return h('span', {style: rowStyle}, [
    data?.icon ? h(Icon, {icon: data.icon, size: 'sm'}) : null,
    h('span', {style: {flex: 1}}, item.label),
    data?.shortcut ? h('span', {style: {fontSize: '12px', opacity: .5}}, data.shortcut) : null,
  ]);
}

type PaletteSlots = Readonly<Record<string, () => VNodeChild>>;
function launcher(name: string, button: string, createSource: () => SearchSource, props: Partial<CommandPaletteProps> = {}, slots: PaletteSlots = {}): Fixture {
  return {name, view: defineComponent({
    name: `CommandPalette${name}`,
    setup() {
      const open = ref(false);
      const source = createSource();
      onUnmounted(() => source.cancel?.());
      return () => h(Fragment, null, [
        h(Button, {label: button, onClick: () => { open.value = true; }}),
        h(CommandPalette, {...props, isOpen: open.value, onOpenChange: value => { open.value = value; }, searchSource: source}, slots),
      ]);
    },
  })};
}
const picker = defineComponent({
  setup() {
    const open = ref(false);
    const theme = ref('light');
    const source = createStaticSource(['Light', 'Dark', 'System'].map(label => ({id: label.toLowerCase(), label})));
    return () => [
      h(Button, {label: `Theme: ${theme.value}`, onClick: () => { open.value = true; }}),
      h(CommandPalette, {
        isOpen: open.value, onOpenChange: value => { open.value = value; }, searchSource: source, value: theme.value,
        onValueChange: value => { theme.value = value; open.value = false; },
        renderItem: (item, selected) => h('span', {style: rowStyle}, [
          h('span', {style: {flex: 1}}, item.label), selected ? h(Icon, {icon: 'check', size: 'sm'}) : null,
        ]),
      }),
    ];
  },
});
const recent = [{id: 'settings', label: 'Settings'}, {id: 'profile', label: 'Profile'}];
const all = [...recent, {id: 'setup-billing', label: 'Set up billing'}, {id: 'set-status', label: 'Set status'}, {id: 'help', label: 'Help'}];
const replaced = defineComponent({
  setup() {
    const open = ref(false);
    const loaded = ref(false);
    const recentSource = createStaticSource(recent);
    const allSource = createStaticSource(all);
    watch(open, (value, _, onCleanup) => {
      if (!value) {
        loaded.value = false;
        return;
      }
      const timer = setTimeout(() => { loaded.value = true; }, 1500);
      onCleanup(() => clearTimeout(timer));
    });
    return () => [
      h(Button, {label: 'Open Command Palette', onClick: () => {open.value = true;}}),
      h(CommandPalette, {
        isOpen: open.value, onOpenChange: value => {open.value = value;},
        searchSource: loaded.value ? allSource : recentSource,
      }),
    ];
  },
});
const matrixGrouped = createStaticSource(grouped.filter(item => ['home', 'settings', 'save', 'export'].includes(item.id)));
const empty = createStaticSource([]);
const never: SearchSource = {
  bootstrap: () => new Promise<SearchableItem[]>(() => {}),
  search: () => new Promise<SearchableItem[]>(() => {}),
};
const matrixCommon = {role: 'region', width: '100%', maxHeight: 420};
const emptyContent = (text: string) => h('span', [text, h('a', {href: '#new-command'}, 'Create a command')]);
const themed = groupHeadingTheme('command-palette-group-heading-demo');
const groups = ['Files', 'Actions', 'Navigation', 'Settings', 'Recent'];
const keywordCommands = [
  {id: 'home', label: 'Home'},
  {id: 'dark-mode', label: 'Toggle Dark Mode', auxiliaryData: {aliases: ['theme', 'appearance']}},
  {id: 'font-size', label: 'Change Font Size', auxiliaryData: {aliases: ['text', 'zoom']}},
];
const stories: readonly Fixture[] = [
  launcher('Default', 'Open Command Palette', () => createStaticSource(standard)),
  launcher('AutoGrouped', 'Open Grouped', () => createStaticSource(grouped)),
  launcher('WithRenderItem', 'Open Rich Palette', () => createStaticSource(rich, {keywords: item => item.auxiliaryData?.keywords ?? []}), {renderItem: renderRich}),
  {name: 'Picker', view: picker},
  launcher('AsyncSearch', 'Open File Search', () => delayedSource([
    {id: 'readme', label: 'README.md'}, {id: 'package', label: 'package.json'}, {id: 'tsconfig', label: 'tsconfig.json'},
    {id: 'index', label: 'src/index.ts'}, {id: 'app', label: 'src/App.tsx'},
  ], 400), {emptyBootstrapText: 'Type a filename to search', emptySearchText: 'No files found'}, {
    input: () => h(CommandPaletteInput, {label: 'Search files', placeholder: 'Search files...'}),
  }),
  {name: 'SourceReplacedWhileOpen', view: replaced},
  launcher('BuiltInStrings', 'Open', () => delayedSource(standard.slice(0, 3), 600)),
  launcher('WithKeywords', "Open (try 'theme')", () => createStaticSource(keywordCommands, {keywords: item => item.auxiliaryData?.aliases ?? []})),
  launcher('ManyItems', 'Open (50 items)', () => createStaticSource(Array.from({length: 50}, (_, i) => ({
    id: `item-${i}`, label: `Item ${i + 1}`, auxiliaryData: {group: groups[i % groups.length]},
  })))),
  launcher('CustomFooter', 'Open', () => createStaticSource(standard.slice(0, 2)), {}, {
    footer: () => h(CommandPaletteFooter, null, {default: () => h('span', 'Pro tip: use ⌘K to open anywhere')}),
  }),
  paletteStory('ThemedGroupHeading', () => h(Theme, {theme: themed, mode: 'light'}, {
    default: () => h(CommandPaletteGroup, {heading: 'Suggestions'}, {
      default: () => ['Home', 'Settings', 'Profile'].map(label => h('div', {key: label}, label)),
    }),
  })),
  paletteStory('AuditMatrix', () => h('div', {'data-command-palette-audit-matrix': '', style: matrixStyle}, [
    matrixPanel('Grouped results', inlinePalette(matrixGrouped, {...matrixCommon, label: 'Grouped command palette', value: 'settings'})),
    matrixPanel('Empty bootstrap', inlinePalette(empty, {...matrixCommon, label: 'Empty command palette',
      emptyBootstrapText: emptyContent('No commands yet. '), emptySearchText: emptyContent('No matching commands. ')})),
    matrixPanel('Pending bootstrap', inlinePalette(never, {...matrixCommon, label: 'Pending command palette'})),
  ])),
];
export default stories;
