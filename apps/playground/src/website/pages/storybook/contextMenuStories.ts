// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h, ref, type VNodeChild} from 'vue';
import {
  ContextMenu, ContextMenuCheckboxItem, ContextMenuItem, ContextMenuRadioGroup, ContextMenuRadioItem,
  type ContextMenuProps, type ContextMenuOption,
} from '@syntrofic/core/ContextMenu';
import {Divider} from '@syntrofic/core/Divider';
import {DeleteIcon, DownloadIcon, ShareIcon} from '../../../templates/shared/templateIcons';
import {ClipboardDocumentIcon, ClipboardIcon, ScissorsIcon} from './buttonGroupStoryIcons';
import {DocumentDuplicateIcon, PencilIcon} from './dropdownMenuStoryIcons';
import {contextArea, menuAction, menuDivider, openContextMenuForReplay, replayContextMenu} from './menuStorySupport';
import {overlayStory, type OverlayStoryAction} from './overlayStoryHelpers';
import {waitForStoryElement} from './storyInteractions';
import type {Fixture} from './storyCatalog';

const editItems = (action: OverlayStoryAction, withIcons = false) => [
  menuAction(action, 'Cut', withIcons ? ScissorsIcon : undefined),
  menuAction(action, 'Copy', withIcons ? ClipboardDocumentIcon : undefined),
  menuAction(action, 'Paste', withIcons ? ClipboardIcon : undefined),
];
const docArea = 'Long-press or right-click for document actions';
const centered = {layout: 'centered'} as const;

function dataStory(
  name: string, items: (action: OverlayStoryAction) => ContextMenuOption[],
  area = 'Right-click this area', props: ContextMenuProps = {},
  options: Pick<Fixture, 'title' | 'layout' | 'play'> = centered,
): Fixture {
  return overlayStory(name, action => () => {
    const menu = h(ContextMenu, {...props, items: items(action)}, {default: () => contextArea(area)});
    return options.layout === 'fullscreen' ? h('div', {style: {padding: '16px'}}, [menu]) : menu;
  }, {...centered, ...options});
}

function menuContent(area: string, props: ContextMenuProps, contents: () => VNodeChild) {
  return h(ContextMenu, {...props}, {default: () => contextArea(area), 'menu-content': contents});
}

const openSheetSubmenu: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const sheet = await openContextMenuForReplay(canvas, signal, 'bottom-sheet-submenu-context-menu', 'bottom-sheet');
  function findAction(label: string) {
    return Array.from(sheet.querySelectorAll<HTMLElement>('[role="menuitem"], button'))
      .find(element => element.textContent?.trim() === label && element.getClientRects().length > 0);
  }
  const share = await waitForStoryElement(canvas, signal, () => findAction('Share'));
  share.click();
  await waitForStoryElement(canvas, signal, () =>
    sheet.matches(':modal') && findAction('Copy link') && findAction('Email') ? sheet : undefined);
};

const stories: readonly Fixture[] = [
  dataStory('Default', action => editItems(action)),
  dataStory('PointerPresentation', action => [
    menuAction(action, 'Edit', PencilIcon), menuAction(action, 'Duplicate', DocumentDuplicateIcon), menuDivider,
    menuAction(action, 'Delete', DeleteIcon, {variant: 'destructive'}),
  ], 'Right-click for document actions', {'data-testid': 'pointer-context-menu', label: 'Document actions'},
  {title: 'Presentation / pointer menu', play: replayContextMenu('pointer-context-menu', 'pointer')}),
  dataStory('WithIcons', action => [...editItems(action, true), menuDivider, menuAction(action, 'Delete', DeleteIcon)], 'Right-click for actions'),
  dataStory('DestructiveItem', action => [
    menuAction(action, 'Rename'), menuAction(action, 'Duplicate', ClipboardDocumentIcon), menuDivider,
    menuAction(action, 'Delete', DeleteIcon, {variant: 'destructive'}),
  ], 'Right-click for actions', {}, {title: 'Destructive item'}),
  dataStory('WithSections', action => [
    {type: 'section', title: 'Edit', items: editItems(action, true)},
    {type: 'section', title: 'Share', items: [menuAction(action, 'Share', ShareIcon), menuAction(action, 'Download', DownloadIcon)]},
  ], 'Right-click for grouped actions'),
  dataStory('WithDividers', action => [menuAction(action, 'Edit'), menuAction(action, 'Duplicate'), menuDivider, menuAction(action, 'Delete')]),
  dataStory('WithDisabledItems', action => [
    menuAction(action, 'Edit', PencilIcon), menuAction(action, 'Duplicate', DocumentDuplicateIcon),
    menuAction(action, 'Delete (no permission)', DeleteIcon, {isDisabled: true}),
  ]),
  dataStory('CustomWidth', action => [
    menuAction(action, 'This is a longer option that needs more space', undefined, {onClick: () => action('Option 1')}),
    menuAction(action, 'Another long option', undefined, {onClick: () => action('Option 2')}),
    menuAction(action, 'Short', undefined, {onClick: () => action('Option 3')}),
  ], 'Right-click for wide menu', {menuWidth: 280}),
  dataStory('SmallSize', action => editItems(action), 'Right-click for compact menu', {size: 'sm'}),
  dataStory('Disabled', action => editItems(action).slice(0, 2), 'Right-click shows native menu (disabled)', {isDisabled: true}),
  overlayStory('CompoundBasic', action => () => menuContent('Right-click for compound menu', {}, () => [
    h(ContextMenuItem, menuAction(action, 'Edit', PencilIcon)),
    h(ContextMenuItem, menuAction(action, 'Duplicate', DocumentDuplicateIcon)), h(Divider),
    h(ContextMenuItem, menuAction(action, 'Delete', DeleteIcon)),
  ]), centered),
  overlayStory('CompoundWithDescriptions', action => () => menuContent('Right-click for detailed menu', {menuWidth: 280}, () => [
    h(ContextMenuItem, menuAction(action, 'Edit', PencilIcon, {description: 'Modify this item'})),
    h(ContextMenuItem, menuAction(action, 'Share', ShareIcon, {description: 'Share with others'})), h(Divider),
    h(ContextMenuItem, menuAction(action, 'Delete', DeleteIcon, {description: 'Permanently remove'})),
  ]), centered),
  overlayStory('WithSelectableItems', action => {
    const sort = ref('name');
    const hidden = ref(false);
    const preview = ref(true);
    return () => menuContent('Right-click for selectable items', {menuWidth: 220}, () => [
      h(ContextMenuItem, menuAction(action, 'Rename', PencilIcon)), h(Divider),
      h(ContextMenuRadioGroup, {label: 'Sort by', value: sort.value,
        onChange: (next: string) => { sort.value = next; action('Sort by', next); }}, {
        default: () => ['name', 'date', 'size'].map(value => h(ContextMenuRadioItem, {key: value, value, label: `Sort by ${value}`})),
      }),
      h(Divider),
      h(ContextMenuCheckboxItem, {label: 'Show hidden files', value: hidden.value,
        onChange: (next: boolean) => { hidden.value = next; action('Show hidden files', next); }}),
      h(ContextMenuCheckboxItem, {label: 'Show preview pane', value: preview.value,
        onChange: (next: boolean) => { preview.value = next; action('Show preview pane', next); }}),
    ]);
  }, centered),
  dataStory('BottomSheetPresentation', action => [
    menuAction(action, 'Edit', PencilIcon), menuAction(action, 'Duplicate', DocumentDuplicateIcon), menuAction(action, 'Share', ShareIcon),
    menuAction(action, 'Delete', DeleteIcon, {variant: 'destructive'}),
  ], docArea, {'data-testid': 'bottom-sheet-context-menu', presentation: 'bottom-sheet', label: 'Document actions'},
  {title: 'Presentation / BottomSheet', layout: 'fullscreen', play: replayContextMenu('bottom-sheet-context-menu', 'bottom-sheet')}),
  dataStory('AdaptivePresentation', action => [
    menuAction(action, 'Edit', PencilIcon), menuAction(action, 'Share', ShareIcon), menuAction(action, 'Delete', DeleteIcon, {variant: 'destructive'}),
  ], docArea, {presentation: 'adaptive', label: 'Document actions'}, {title: 'Presentation / adaptive', layout: 'fullscreen'}),
  overlayStory('InlineTrigger', action => {
    function reference(code: string, label: string, href: string) {
      return h(ContextMenu, {label, triggerAs: 'span', items: [menuAction(action, 'Open'), menuAction(action, 'Copy link')]}, {
        default: () => h('a', {href}, code),
      });
    }
    return () => h('p', {style: {maxWidth: '480px', lineHeight: 1.6}}, [
      'The regression was tracked in ', reference('T123', 'Task actions', '/tasks/123'), ' and fixed by ',
      reference('D456', 'Diff actions', '/diff/456'), ' the same afternoon.',
    ]);
  }, {layout: 'centered', title: 'Inline trigger in prose (triggerAs)'}),
  overlayStory('InScrollContainer', action => () => h('div', {
    'data-testid': 'context-menu-scroller', tabindex: 0, role: 'region', 'aria-label': 'Scrolling content',
    style: {width: '320px', height: '160px', overflowY: 'auto'},
  }, [
    h('p', {style: {height: '240px', margin: 0}}, 'Scroll down to the area.'),
    h(ContextMenu, {items: editItems(action)}, {default: () => contextArea('Right-click this area')}),
  ]), {layout: 'centered', title: 'Inside a scroll container'}),
  dataStory('BottomSheetSubmenu', action => [
    menuAction(action, 'Edit', PencilIcon),
    menuAction(action, 'Share', ShareIcon, {items: [menuAction(action, 'Copy link'), menuAction(action, 'Email')]}),
  ], docArea, {'data-testid': 'bottom-sheet-submenu-context-menu', presentation: 'bottom-sheet', label: 'Document actions'},
  {layout: 'fullscreen', title: 'Presentation / BottomSheet submenu', play: openSheetSubmenu}),
];

export default stories;
