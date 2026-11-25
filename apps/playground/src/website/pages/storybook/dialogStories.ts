// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h, ref, type VNodeChild} from 'vue';
import {BottomSheet} from '@syntrofic/core/BottomSheet';
import {Button, type ButtonVariant} from '@syntrofic/core/Button';
import {Dialog, type DialogProps} from '@syntrofic/core/Dialog';
import {VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {TextArea} from '@syntrofic/core/TextArea';
import {TextInput} from '@syntrofic/core/TextInput';
import {dialogActions, dialogLayout, dialogState, dialogStory, dialogText} from './dialogStorySupport';
import type {Fixture} from './storyCatalog';

type FooterAction = {label: string; variant: ButtonVariant; completes?: boolean};
interface Example {
  opener: string;
  title: string;
  subtitle?: string;
  variant?: ButtonVariant;
  options?: Omit<DialogProps, 'isOpen'>;
  content: string | (() => VNodeChild);
  actions: FooterAction[];
  completion?: string;
}

const close = [{label: 'Close', variant: 'primary'}] satisfies FooterAction[];
const confirm = (label: string): FooterAction[] => [
  {label: 'Cancel', variant: 'secondary'},
  {label, variant: 'primary'},
];
const required: Example = {
  opener: 'Open Required Modal', title: 'Accept Terms', variant: 'destructive', options: {purpose: 'required'},
  content: 'This is a required modal. You cannot dismiss it by clicking outside or pressing Escape. You must complete the action.',
  actions: [{label: 'I Accept', variant: 'primary', completes: true}], completion: '✓ Terms accepted',
};
const form: Example = {
  opener: 'Open Form Modal', title: 'Edit Profile', options: {purpose: 'form', width: 500},
  content: 'This modal uses purpose="form". Clicking outside won’t close it (to prevent accidental data loss), but you can still press Escape. Try clicking outside vs pressing Escape.',
  actions: confirm('Save'),
};
const info: Example = {
  opener: 'Open Info Modal', title: 'Information', options: {purpose: 'info'},
  content: 'This modal uses purpose="info" (default). You can close it by clicking outside, pressing Escape, or using the button.',
  actions: [{label: 'Got it', variant: 'primary'}],
};

function exampleView(config: Example, action: Parameters<typeof dialogState>[0]) {
  const state = dialogState(action);
  const completed = ref(false);
  return () => [
    state.opener(config.opener, config.variant ?? 'secondary'),
    completed.value ? h(Text, {type: 'body', color: 'primary', style: {marginTop: '12px'}}, () => config.completion) : null,
    state.render(() => dialogLayout({
      title: config.title, subtitle: config.subtitle,
      onOpenChange: config.options?.purpose === 'required' ? undefined : state.set,
    }, () => typeof config.content === 'function' ? config.content() : dialogText(config.content),
    () => dialogActions(...config.actions.map(({label, variant, completes}) => h(Button, {
      key: label, label, variant,
      onClick: () => {
        if (completes) completed.value = true;
        state.close();
      },
    })))), config.options),
  ];
}

const example = (name: string, config: Example) => dialogStory(name, action => {
  const render = exampleView(config, action);
  return () => config.completion === '✓ Item deleted (demo)'
    ? h('div', {style: {display: 'flex', flexDirection: 'column', gap: '12px'}}, render())
    : render();
});

const paragraphStart = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris';
function longContent(length: number, fullscreen = false) {
  return h('div', {style: {display: 'flex', flexDirection: 'column', gap: '12px'}}, [
    fullscreen ? dialogText('This modal takes up the entire viewport. The width, maxHeight, and position props are ignored in fullscreen mode.') : null,
    ...Array.from({length}, (_, index) => h(Text, {key: index, type: 'body'}, () =>
      `${index + 1}. ${paragraphStart}${fullscreen ? '.' : ' nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.'}`,
    )),
  ]);
}

function readiness(name: string, size: 'wide' | 'narrow') {
  const wide = size === 'wide';
  const title = wide ? 'Wide viewport dialog' : 'Narrow viewport dialog';
  const summary = wide ? 'Wide viewport reference: the requested 400px surface is preserved.'
    : 'Narrow viewport reference: the surface clamps to the frame and wraps labels/content.';
  return dialogStory(name, () => () => h('div', {style: {width: wide ? '720px' : '320px', maxWidth: '100%'}}, [
    h(Text, {type: 'supporting', color: 'secondary'}, () => summary),
    h(Dialog, {isOpen: true, isInline: true, width: 400, onOpenChange: () => {}}, {default: () =>
      dialogLayout({title, onOpenChange: () => {}}, () =>
        dialogText('This dialog keeps long content inside the surface. Resize or compare the frame to confirm text wraps instead of forcing horizontal overflow.'),
      () => h('div', {style: {display: 'flex', justifyContent: 'end', gap: 'var(--spacing-2)', flexWrap: 'wrap'}}, [
        h(Button, {label: 'Cancel', variant: 'secondary'}),
        h(Button, {label: 'Save changes', variant: 'primary'}),
      ])),
    }),
  ]), `Readiness / ${size} viewport`);
}

function presentation(name: string, kind: 'dialog' | 'fullscreen' | 'bottom-sheet', title: string) {
  return dialogStory(name, action => {
    const state = dialogState(action);
    const status = ref('Active');
    const notes = ref('');
    const footer = () => dialogActions(
      h(Button, {label: 'Cancel', variant: 'secondary', onClick: state.close}),
      h(Button, {label: 'Apply', variant: 'primary', onClick: state.close}),
    );
    if (kind === 'bottom-sheet') {
      const open = ref(false);
      const set = (next: boolean) => {
        open.value = next;
        action('Open changed', next);
      };
      return () => [
        h(Button, {label: 'Open Bottom Sheet', onClick: () => set(true)}),
        h(BottomSheet, {label: 'Filter results', isOpen: open.value, onOpenChange: set, purpose: 'info', height: 'hug', padding: 0}, {
          default: () => h(VStack, {gap: 4, style: {padding: 'var(--spacing-4)'}}, {default: () => [
            h(Heading, {level: 3}, () => 'Filter results'),
            h(Text, {type: 'supporting', color: 'secondary'}, () =>
              'Use Bottom Sheet for lightweight contextual actions, pickers, or filters. Its purpose contract controls Escape, scrim click, and swipe dismissal.'),
            ...['Active', 'Archived', 'Owned by me'].map(label => h(Button, {key: label, label, variant: 'secondary'})),
            dialogActions(h(Button, {label: 'Cancel', variant: 'secondary', onClick: () => set(false)}),
              h(Button, {label: 'Apply', variant: 'primary', onClick: () => set(false)})),
          ]}),
        }),
      ];
    }
    return () => [
      state.opener(kind === 'fullscreen' ? 'Open fullscreen Dialog' : 'Open Dialog'),
      state.render(() => dialogLayout({
        title: kind === 'fullscreen' ? 'Edit workflow details' : 'Confirm status change', onOpenChange: state.set,
      }, () => kind === 'fullscreen' ? h(VStack, {gap: 4}, {default: () => [
        h(Text, {type: 'supporting', color: 'secondary'}, () =>
          'These deterministic examples compare presentation choices. The adaptive recipe uses BottomSheet only after explicit touchPresentation opt-in and matching touch-oriented conditions.'),
        h(TextInput, {label: 'Status', value: status.value, onChange: (value: string) => { status.value = value; }}),
        h(TextArea, {label: 'Notes', rows: 6, value: notes.value, onChange: (value: string) => { notes.value = value; }}),
      ]}) : dialogText('Keep Dialog for centered, focused tasks and confirmations. It stays the default presentation on every device.'),
      footer), {purpose: 'form', variant: kind === 'fullscreen' ? 'fullscreen' : 'standard'}),
    ];
  }, `Mobile presentation alternatives / ${title}`);
}

const stories: readonly Fixture[] = [
  example('Default', {
    opener: 'Open Modal', title: 'Modal Title',
    content: 'This is a modal using the native <dialog> element with Layout for structured content. Click outside or press Escape to close.',
    actions: confirm('Confirm'),
  }),
  example('WithSubtitle', {
    opener: 'Open Modal with Subtitle', title: 'Edit User Profile', subtitle: 'Make changes to your account settings',
    content: 'The subtitle appears below the title in smaller, secondary text. It provides additional context about the dialog’s purpose.',
    actions: confirm('Save Changes'),
  }),
  example('CustomWidth', {
    opener: 'Open Wide Modal (600px)', title: 'Wide Modal', options: {width: 600},
    content: 'This modal has a custom width of 600px.', actions: close,
  }),
  example('Fullscreen', {
    opener: 'Open Fullscreen Modal', title: 'Fullscreen Modal', options: {variant: 'fullscreen'},
    content: () => longContent(30, true), actions: close,
  }),
  example('PurposeRequired', required),
  example('PurposeForm', form),
  example('PurposeInfo', info),
  example('CustomPosition', {
    opener: 'Open Positioned Modal', title: 'Positioned Modal', options: {position: {top: 100, end: 20}, width: 350},
    content: 'This modal is positioned at top: 100px, end: 20px instead of being centered.', actions: close,
  }),
  example('LogicalPosition', {
    opener: 'Open Logically-Positioned Modal', title: 'Logically-Positioned Modal',
    options: {position: {top: 100, start: 20}, width: 350},
    content: 'Positioned with the logical `start: 20` offset (maps to inset-inline-start). It hugs the inline-start edge — the left in LTR, the right in RTL — instead of a fixed physical side. Prefer `start`/`end` over the deprecated `left`/`right`.',
    actions: close,
  }),
  example('ScrollingContent', {
    opener: 'Open Scrolling Modal', title: 'Terms and Conditions', options: {maxHeight: '50vh'},
    content: () => longContent(20), actions: [{label: 'Decline', variant: 'secondary'}, {label: 'Accept', variant: 'primary'}],
  }),
  example('ConfirmationDialog', {
    opener: 'Delete Item', title: 'Confirm Delete', variant: 'destructive', options: {width: 350, purpose: 'form'},
    content: 'Are you sure you want to delete this item? This action cannot be undone.', completion: '✓ Item deleted (demo)',
    actions: [{label: 'Cancel', variant: 'secondary'}, {label: 'Delete', variant: 'destructive', completes: true}],
  }),
  dialogStory('AllPurposes', action => {
    const renders = [required, form, info].map(config => exampleView(config, action));
    return () => h('div', {style: {display: 'flex', gap: '12px', flexWrap: 'wrap'}}, renders.flatMap(render => render()));
  }),
  dialogStory('AutoFocusInput', action => {
    const state = dialogState(action);
    const value = ref('');
    return () => [
      state.opener('Open Dialog', 'secondary'),
      state.render(() => dialogLayout({title: 'Auto-focused Input', onOpenChange: state.set}, () =>
        h(TextInput, {label: 'Name', placeholder: 'This input is focused on mount', value: value.value,
          onChange: (next: string) => { value.value = next; }, hasAutoFocus: true}))),
    ];
  }),
  dialogStory('NestedDialogs', action => {
    const first = dialogState(action, 'First dialog changed');
    const second = dialogState(action, 'Second dialog changed');
    return () => [
      first.opener('Open First Dialog', 'secondary'),
      first.render(() => dialogLayout({
        title: 'First Dialog', subtitle: 'This is the dialog underneath', onOpenChange: first.set,
      }, () => dialogText('Open the second dialog to stack it on top. Notice how its backdrop dims this one, focus moves into it, and a single Escape returns you here rather than closing everything.'),
      () => dialogActions(h(Button, {label: 'Close', variant: 'secondary', onClick: first.close}),
        second.opener('Open Second Dialog', 'primary'))), {width: 480}),
      second.render(() => dialogLayout({
        title: 'Second Dialog', subtitle: 'Stacked on top of the first', onOpenChange: second.set,
      }, () => dialogText('This dialog sits on top of the first. Focus is trapped here until it closes, and pressing Escape or Close reveals the first dialog again.'),
      () => dialogActions(h(Button, {label: 'Back', variant: 'primary', onClick: second.close}))), {width: 360}),
    ];
  }),
  readiness('ReadinessWideViewport', 'wide'),
  readiness('ReadinessNarrowViewport', 'narrow'),
  dialogStory('HeaderEndEdgeCompensation', () => () => h(VStack, {gap: 4}, {default: () =>
    ([false, true] as const).map(inline => h(Dialog, {key: String(inline), isOpen: true, isInline: true, width: 400}, {
      default: () => dialogLayout({
        title: inline ? 'Inline-only end-content compensation' : 'Automatic end-content compensation',
        endContent: h(Button, {label: 'Help', variant: 'ghost'}),
        endContentEdgeCompensation: inline ? 'inline' : undefined, onOpenChange: () => {},
      }, () => dialogText(inline
        ? 'The anatomy-targeted prop keeps logical inline-end alignment while leaving the slot inside the header’s block edges.'
        : 'Omission preserves the released block and logical inline-end compensation whenever the close action renders.')),
    })),
  }), 'Header / end edge compensation'),
  presentation('MobilePresentationKeepDialog', 'dialog', 'keep Dialog'),
  presentation('MobilePresentationFullscreenDialog', 'fullscreen', 'fullscreen Dialog'),
  presentation('MobilePresentationBottomSheet', 'bottom-sheet', 'BottomSheet'),
];

export default stories;
