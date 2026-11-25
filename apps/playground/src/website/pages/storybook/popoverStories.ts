// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, reactive, ref, shallowRef, type VNodeChild} from 'vue';
import {Button, type ButtonProps} from '@syntrofic/core/Button';
import {CheckboxInput} from '@syntrofic/core/CheckboxInput';
import {Divider} from '@syntrofic/core/Divider';
import {Link} from '@syntrofic/core/Link';
import {List, ListItem} from '@syntrofic/core/List';
import {Popover, type PopoverProps, type PopoverTriggerRenderProps} from '@syntrofic/core/Popover';
import {ResizeHandle, useResizable} from '@syntrofic/core/Resizable';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {createSwipe} from '@syntrofic/core/Swipe';
import {Switch} from '@syntrofic/core/Switch';
import {Text} from '@syntrofic/core/Text';
import {TextInput} from '@syntrofic/core/TextInput';
import {Token} from '@syntrofic/core/Token';
import type {Fixture} from './storyCatalog';
import {openStoryOverlay, nativeStoryElement, overlayStory, storyHeading, storyText} from './overlayStoryHelpers';
import {MatchTriggerViewport, ProjectActionSurface, presentationChoices, TallContent} from './popoverProjectViews';

const button = (label: string, props: Omit<ButtonProps, 'label'> = {}) => h(Button, {...props, label});
const stack = (children: VNodeChild[], gap: 2 | 3 = 2) => h(VStack, {gap}, {default: () => children});
const row = (children: VNodeChild[]) => h(HStack, {gap: 2, hAlign: 'end'}, {default: () => children});

function popover(props: PopoverProps, trigger: () => VNodeChild, content: () => VNodeChild) {
  return h(Popover, {...props}, {default: trigger, content});
}

function info(title: string, copy: string, hasDivider = false, isFocusable = true) {
  return stack([storyHeading(title, isFocusable), hasDivider ? h(Divider) : null, storyText(copy)]);
}

const settingsRows = [
  {label: 'Notifications', description: 'Receive push notifications', value: true},
  {label: 'Dark mode', description: 'Use dark color theme', value: false},
  {label: 'Sounds', description: 'Play sounds for actions', value: true},
];

const SettingsStory = defineComponent({
  name: 'PopoverSettingsStory',
  inheritAttrs: false,
  emits: {action: (_label: string, _value: boolean) => true},
  setup(_, {attrs, emit}) {
    const values = ref(settingsRows.map(setting => setting.value));
    return () => h(Popover, {
      ...attrs,
      onOpenChange: (value: boolean) => emit('action', 'Open changed', value),
    }, {
      default: () => button('Settings'),
      content: () => stack([
        storyHeading('Settings'), h(Divider),
        ...settingsRows.map(({label, description}, index) => h(Switch, {
          key: label, label, description, value: values.value[index],
          onChange: (next: boolean) => { values.value[index] = next; emit('action', label, next); },
        })),
      ], 3),
    });
  },
});

const defaults = {active: true, archived: false, drafts: true, shared: false};
const filterLabels = {active: 'Active', archived: 'Archived', drafts: 'Drafts', shared: 'Shared with me'};
const FilterContent = defineComponent({
  name: 'PopoverFilterContent',
  emits: ['apply', 'action'],
  setup(_, {emit}) {
    const filters = reactive({...defaults});
    const keys = Object.keys(defaults) as (keyof typeof defaults)[];
    return () => stack([
      storyHeading('Filter by status'), h(Divider),
      ...keys.map(key => h(CheckboxInput, {
        key, label: filterLabels[key], value: filters[key],
        onChange: (next: boolean) => { filters[key] = next; emit('action', filterLabels[key], next); },
      })),
      h(Divider),
      row([
        button('Apply', {variant: 'primary', onClick: () => emit('apply')}),
        button('Reset', {variant: 'ghost', onClick: () => { Object.assign(filters, defaults); emit('action', 'Reset filters'); }}),
      ]),
    ], 3);
  },
});

const ResizablePanel = defineComponent({
  name: 'PopoverResizablePanel',
  setup() {
    const panel = useResizable({defaultSize: 120, minSize: 60, maxSize: 320});
    return () => h('div', {style: {display: 'flex', blockSize: '64px'}}, [
      h('section', {'aria-label': 'Resizable panel', style: {inlineSize: `${panel.size}px`, overflow: 'hidden'}}, [
        h(Text, {}, () => `${panel.size}px`),
      ]),
      h(ResizeHandle, {direction: 'horizontal', hasDivider: true, resizable: panel.props, label: 'Resize panel'}),
    ]);
  },
});

const messageSwipe = createSwipe({trailing: [
  {id: 'archive', label: 'Archive', onActivate: () => {}, variant: 'neutral'},
  {id: 'delete', label: 'Delete', onActivate: () => {}, variant: 'destructive'},
]});

const noteTips = [
  'Notes are shared with everyone on the project.', 'Mention a teammate to send them the note.',
  'Pin a note to keep it at the top of the list.', 'Notes older than a year are archived.',
  'Attach a file by dropping it on the note.', 'Use a short title: it is what the list shows.',
];

const popoverControls = {placement: 'below', alignment: 'start', isEnabled: true} satisfies PopoverProps;
const popoverFullscreenArgs = ['label', ...Object.keys(popoverControls)];
const DisabledPopoverStory = defineComponent({
  name: 'DisabledPopoverStory',
  inheritAttrs: false,
  setup(_, {attrs}) {
    return () => popover(attrs,
      () => h(Button, {label: 'Disabled popover', isDisabled: true}, () => 'Disabled'),
      () => storyText('This should not appear.'),
    );
  },
});

const stories: readonly Fixture[] = [
  {name: 'Default', view: SettingsStory, props: {...popoverControls, label: 'Settings', width: 280},
    fullscreenArgs: [...popoverFullscreenArgs, 'width']},
  overlayStory('OverPageControls', () => () => h(VStack, {gap: 4}, {default: () => [
    popover({placement: 'below', label: 'Settings', width: 240}, () => button('Settings'), () => storyText('Popover content')),
    h('div', {style: {blockSize: '120px'}}), h(ResizablePanel),
    h(List, {}, {default: () => ['Message 1', 'Message 2', 'Message 3'].map(label => h(ListItem, {
      key: label, label, onClick: () => {}, swipe: messageSwipe,
    }))}),
  ]})),
  overlayStory('ToggledByAnotherControl', action => {
    const open = ref(false);
    function setOpen(next: boolean) { open.value = next; action('Open changed', next); }
    return () => h(HStack, {gap: 3}, {default: () => [
      h(Popover, {isOpen: open.value, onOpenChange: setOpen, label: 'Details', width: 260, placement: 'below'}, {
        default: () => button('Details'),
        content: () => info('Details', 'The button beside the trigger also opens and closes this popover.'),
      }),
      button(open.value ? 'Hide details' : 'Show details', {variant: 'secondary', onClick: () => setOpen(!open.value)}),
    ]});
  }),
  overlayStory('FilterPanel', action => {
    const open = ref(false);
    return () => h(Popover, {
      placement: 'below', label: 'Filter', width: 240, isOpen: open.value, onOpenChange: (next: boolean) => { open.value = next; },
    }, {
      default: () => button('Filter'),
      content: () => h(FilterContent, {onApply: () => { open.value = false; action('Apply'); }, onAction: action}),
    });
  }),
  overlayStory('Confirmation', action => {
    const open = ref(false);
    function finish(label: string) { open.value = false; action(label); }
    return () => h(Popover, {
      placement: 'below', label: 'Confirm deletion', width: 300, isOpen: open.value,
      onOpenChange: (next: boolean) => { open.value = next; },
    }, {
      default: () => button('Delete project', {variant: 'destructive'}),
      content: () => stack([
        storyHeading('Delete project?'),
        storyText('This will permanently delete the project and all its data. This action cannot be undone.'),
        row([
          button('Delete', {variant: 'destructive', onClick: () => finish('Delete')}),
          button('Cancel', {variant: 'ghost', onClick: () => finish('Cancel')}),
        ]),
      ], 3),
    });
  }),
  overlayStory('AnchorRef', () => {
    const anchor = shallowRef<HTMLElement | null>(null);
    return () => [
      h(Button, {ref: value => { anchor.value = nativeStoryElement(value); }, label: 'Anchor button'}),
      h(Popover, {anchorRef: anchor, label: 'Sibling popover', width: 260, placement: 'below'}, {
        content: () => info('Sibling mode', 'This popover uses anchorRef to attach to the button as a sibling, without wrapping it.'),
      }),
    ];
  }),
  overlayStory('Above', () => () => h('div', {style: {paddingTop: '200px'}}, [
    popover({placement: 'above', label: 'Info', width: 260}, () => button('Shortcuts'), () => stack([
      storyHeading('Keyboard shortcuts'), h(Divider),
      ...[['⌘K', 'Command palette'], ['⌘/', 'Toggle sidebar'], ['⌘.', 'Quick actions']].map(([key, label]) =>
        h(HStack, {key, gap: 3}, {default: () => [h(Text, {type: 'body', weight: 'bold'}, () => key), storyText(label)]}),
      ),
    ])),
  ])),
  {name: 'Disabled', view: DisabledPopoverStory,
    props: {...popoverControls, label: 'Disabled popover', isEnabled: false}, fullscreenArgs: popoverFullscreenArgs},
  overlayStory('TokenTrigger', () => () => popover({placement: 'below', label: 'Token options', width: 220},
    () => h(Token, {label: 'Status: Active', icon: 'filter'}),
    () => info('Filter options', 'The token automatically renders as a button via context.', true),
  )),
  overlayStory('LinkTrigger', () => () => popover({placement: 'below', label: 'Link actions', width: 220},
    () => h(Link, {}, () => 'More options'),
    () => info('Quick actions', 'Link without href renders as a button, suitable for triggers.', true),
  )),
  overlayStory('RenderProp', () => () => h(Popover, {placement: 'below', label: 'Custom trigger', width: 260}, {
    trigger: (trigger: PopoverTriggerRenderProps) => h('button', {
      ...trigger, type: 'button', style: {padding: '8px 16px', border: '1px dashed currentColor', borderRadius: '4px', background: 'transparent', cursor: 'pointer'},
    }, 'Custom trigger element'),
    content: () => info('Custom trigger', 'The render prop gives full control over the trigger element.', true),
  })),
  {name: 'MatchTriggerViewportFit', title: 'Match-trigger viewport fit', view: MatchTriggerViewport, layout: 'fullscreen', play: openStoryOverlay('Match-trigger viewport evidence')},
  {name: 'TallContentOverflow', title: 'Tall content overflow', view: TallContent, layout: 'fullscreen', play: openStoryOverlay('Move to project')},
  overlayStory('ReadOnlyDialogFocus', () => () => popover({placement: 'below', label: 'Deployment status'},
    () => button('View deployment status'),
    () => info('Deployment status', 'The latest production deployment completed successfully.', false, false),
  ), {title: 'Read-only dialog focus', layout: 'fullscreen', play: openStoryOverlay('Deployment status')}),
  overlayStory('TriggerInteractionEvidence', () => () => popover({placement: 'below', label: 'Interaction evidence'},
    () => button('Open interaction evidence'),
    () => info('Interaction evidence', 'Opened by trigger activation. Try Escape, outside press, and focus return.'),
  ), {title: 'Trigger Interaction Evidence', layout: 'fullscreen', play: openStoryOverlay('Interaction evidence')}),
  overlayStory('KeyboardAvoidance', action => {
    const title = ref('');
    const query = ref('');
    return () => h('div', {style: {padding: '16px'}}, [
      popover({label: 'Add a note', width: 320}, () => button('Add note'), () => stack([
        storyHeading('Add a note'),
        h(TextInput, {label: 'Title', placeholder: 'Short title', value: title.value, onChange: (next: string) => { title.value = next; }}),
        h(Divider), ...noteTips.map(storyText),
        button('Save note', {variant: 'primary', onClick: () => action('Save note', title.value)}),
      ], 3)),
      h('div', {style: {marginTop: '16px', maxWidth: '320px'}}, [
        h(TextInput, {label: 'Search notes', placeholder: 'Search', value: query.value, onChange: (next: string) => { query.value = next; }}),
      ]),
    ]);
  }, {title: 'Keyboard Avoidance', layout: 'fullscreen'}),
  {name: 'KeepPopoverPresentation', title: 'Keep Popover Presentation', view: ProjectActionSurface,
    props: {presentation: 'popover'}, layout: 'fullscreen', play: openStoryOverlay('Project actions')},
  {name: 'BottomSheetPresentationOption', title: 'BottomSheet Presentation Option', view: ProjectActionSurface,
    props: {presentation: 'bottom-sheet'}, layout: 'fullscreen', play: openStoryOverlay('Project actions', 'bottom-sheet')},
  overlayStory('AdaptivePresentation', action => () => h('div', {style: {padding: '16px'}}, [
    popover({label: 'Filter by status', presentation: 'adaptive', width: 280}, () => button('Filter'),
      () => h(FilterContent, {onAction: action})),
  ]), {title: 'Adaptive Presentation', layout: 'fullscreen'}),
  {name: 'AdaptivePopoverRecipe', title: 'Adaptive Popover Recipe', view: ProjectActionSurface,
    props: {presentation: 'popover', touchPresentation: 'bottom-sheet'}, argOptions: presentationChoices,
    layout: 'fullscreen', play: openStoryOverlay('Project actions', 'either')},
];

export default stories;
