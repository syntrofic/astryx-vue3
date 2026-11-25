// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h, type CSSProperties} from 'vue';
import {Button} from '@syntrofic/core/Button';
import type {DropdownMenuOption} from '@syntrofic/core/DropdownMenu';
import {MoreMenu, type MoreMenuProps} from '@syntrofic/core/MoreMenu';
import {DeleteIcon, DownloadIcon, SettingsIcon, ShareIcon} from '../../../templates/shared/templateIcons';
import {DocumentDuplicateIcon, PencilIcon} from './dropdownMenuStoryIcons';
import {menuAction, menuDivider} from './menuStorySupport';
import {openStoryOverlay, overlayStory, type OverlayStoryAction} from './overlayStoryHelpers';
import type {Fixture} from './storyCatalog';

const centered = {layout: 'centered'} as const;
const toolbar: CSSProperties = {display: 'flex', alignItems: 'center', gap: '16px'};
const documentActions = (action: OverlayStoryAction, includeDivider = true) => [
  menuAction(action, 'Edit', PencilIcon), menuAction(action, 'Duplicate', DocumentDuplicateIcon),
  ...(includeDivider ? [menuDivider] : [menuAction(action, 'Share', ShareIcon)]),
  menuAction(action, 'Delete', DeleteIcon, includeDivider ? {} : {variant: 'destructive'}),
];

function dataStory(
  name: string, items: (action: OverlayStoryAction) => DropdownMenuOption[],
  props: Omit<MoreMenuProps, 'items'> = {}, options: Pick<Fixture, 'title' | 'layout' | 'play'> = centered,
): Fixture {
  return overlayStory(name, action => () => {
    const menu = h(MoreMenu, {...props, items: items(action)});
    return options.layout === 'fullscreen'
      ? h('div', {style: {padding: '16px', display: 'flex', justifyContent: 'flex-end'}}, [menu])
      : menu;
  }, {...centered, ...options});
}

const stories: readonly Fixture[] = [
  dataStory('Default', action => ['Edit', 'Duplicate', 'Delete'].map(label => menuAction(action, label))),
  dataStory('WithIcons', action => [
    menuAction(action, 'Edit', PencilIcon), menuAction(action, 'Duplicate', DocumentDuplicateIcon),
    menuAction(action, 'Download', DownloadIcon), menuAction(action, 'Share', ShareIcon),
  ]),
  dataStory('WithDividers', documentActions),
  dataStory('WithSections', action => [
    {type: 'section', title: 'Actions', items: [menuAction(action, 'Edit', PencilIcon), menuAction(action, 'Duplicate', DocumentDuplicateIcon)]},
    {type: 'section', title: 'Danger zone', items: [menuAction(action, 'Delete', DeleteIcon)]},
  ], {label: 'Document actions'}),
  dataStory('SmallSize', action => [menuAction(action, 'Edit', PencilIcon), menuDivider, menuAction(action, 'Delete', DeleteIcon)], {
    size: 'sm', label: 'Row actions',
  }),
  overlayStory('Variants', action => () => h('div', {style: toolbar}, [
    h(MoreMenu, {variant: 'ghost', label: 'Ghost variant', items: [menuAction(action, 'Action')]}),
    h(MoreMenu, {variant: 'secondary', label: 'Secondary variant', items: [menuAction(action, 'Action')]}),
    h(MoreMenu, {variant: 'primary', label: 'Primary variant', items: [menuAction(action, 'Action')]}),
  ]), centered),
  dataStory('Disabled', action => [menuAction(action, 'Edit'), menuAction(action, 'Delete')], {isDisabled: true}),
  overlayStory('InToolbar', action => () => h('div', {style: {...toolbar, gap: '8px'}}, [
    h(Button, {label: 'Save', variant: 'primary', onClick: () => action('Save')}),
    h(Button, {label: 'Preview', variant: 'secondary', onClick: () => action('Preview')}),
    h(MoreMenu, {label: 'More actions', items: [
      menuAction(action, 'Export', DownloadIcon), menuAction(action, 'Share', ShareIcon), menuDivider,
      menuAction(action, 'Delete', DeleteIcon),
    ]}),
  ]), centered),
  dataStory('BottomSheetPresentation', action => documentActions(action, false), {
    presentation: 'bottom-sheet', label: 'Project actions',
  }, {layout: 'fullscreen', title: 'Presentation / BottomSheet', play: openStoryOverlay('Project actions', 'bottom-sheet')}),
  dataStory('AdaptivePresentation', action => [
    menuAction(action, 'Edit', PencilIcon), menuAction(action, 'Share', ShareIcon), menuAction(action, 'Delete', DeleteIcon, {variant: 'destructive'}),
  ], {presentation: 'adaptive', label: 'Project actions'}, {layout: 'fullscreen', title: 'Presentation / adaptive'}),
  dataStory('CustomItemRendering', action => [
    menuAction(action, 'Alice Johnson', undefined, {onClick: () => action('Alice')}),
    menuAction(action, 'Bob Smith', undefined, {onClick: () => action('Bob')}),
    menuAction(action, 'Carol Williams', undefined, {onClick: () => action('Carol')}),
  ], {label: 'User actions'}),
  dataStory('WithDisabledItems', action => [
    menuAction(action, 'Edit', PencilIcon), menuAction(action, 'Duplicate', DocumentDuplicateIcon, {isDisabled: true}),
    menuDivider, menuAction(action, 'Delete', DeleteIcon, {isDisabled: true}),
  ]),
  overlayStory('Alignment', action => () => h('div', {
    style: {display: 'flex', gap: '240px', justifyContent: 'center', paddingBlock: '120px'},
  }, [
    h(MoreMenu, {label: 'Start aligned', items: documentActions(action)}),
    h(MoreMenu, {label: 'End aligned', alignment: 'end', items: documentActions(action)}),
  ])),
  overlayStory('CustomIcon', action => () => h('div', {style: toolbar}, [
    h(MoreMenu, {label: 'Settings', icon: h(SettingsIcon), items: [
      menuAction(action, 'Preferences'), menuAction(action, 'Account'), menuAction(action, 'Logout'),
    ]}),
    h(MoreMenu, {label: 'Edit options', icon: h(PencilIcon), items: [menuAction(action, 'Edit title'), menuAction(action, 'Edit description')]}),
  ]), centered),
];

export default stories;
