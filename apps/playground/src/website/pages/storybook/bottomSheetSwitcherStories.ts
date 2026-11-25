// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, onBeforeUnmount, ref, type VNode, type VNodeChild} from 'vue';
import {BottomSheet, BottomSheetSwitcher, type BottomSheetHeight} from '@syntrofic/core/BottomSheet';
import {Button, type ButtonVariant} from '@syntrofic/core/Button';
import {CheckboxList, CheckboxListItem} from '@syntrofic/core/CheckboxList';
import {Dialog, DialogHeader} from '@syntrofic/core/Dialog';
import {Divider} from '@syntrofic/core/Divider';
import {useAnnounce} from '@syntrofic/core/hooks';
import {HStack, Layout, LayoutContent, LayoutFooter, VStack} from '@syntrofic/core/Layout';
import {RadioList, RadioListItem} from '@syntrofic/core/RadioList';
import {Section} from '@syntrofic/core/Section';
import {Heading, Text} from '@syntrofic/core/Text';
import {TextInput} from '@syntrofic/core/TextInput';
import {useToast, type ToastDismissFn} from '@syntrofic/core/Toast';
import type {Fixture} from './storyCatalog';
import {replayNotificationSheet} from './bottomSheetStorySupport';

function button(label: string, onClick: () => void, variant?: ButtonVariant) {
  return h(Button, {label, onClick, variant});
}

function stack(gap: 1 | 2 | 3 | 4, children: VNodeChild[]) {
  return h(VStack, {gap}, {default: () => children});
}

function buttons(children: VNodeChild[], alignEnd = true) {
  return h(HStack, {gap: 2, hAlign: alignEnd ? 'end' : undefined}, {default: () => children});
}

function section(children: VNodeChild[]) {
  return h(Section, {padding: 4}, {default: () => stack(4, children)});
}

function heading(label: string) {
  return h(Heading, {level: 3}, {default: () => label});
}

function supporting(label: string) {
  return h(Text, {type: 'supporting', color: 'secondary'}, {default: () => label});
}

function stepTitle(label: string, description: string) {
  return stack(1, [heading(label), supporting(description)]);
}

function wizardStep(sheetId: string, label: string, height: BottomSheetHeight, children: VNodeChild[]) {
  return h(BottomSheet, {sheetId, label, height}, {default: () => section(children)});
}

const AnnounceButton = defineComponent({
  props: {
    label: {type: String, required: true},
    message: {type: String, required: true},
    variant: String,
    onContinue: Function,
  },
  setup(props) {
    const announce = useAnnounce();
    return () => button(props.label, () => {
      announce(props.message);
      props.onContinue?.();
    }, props.variant as ButtonVariant | undefined);
  },
});

function multiStep(height: BottomSheetHeight, hasScrim = true, hasResetDialog = false) {
  const active = ref<string | null>(null);
  const frequency = ref('daily');
  const resetOpen = ref(false);
  const email = ref(true);
  const push = ref(true);
  const sms = ref(false);
  const change = (next: string | null) => { active.value = next; };
  const changeReset = (next: boolean) => { resetOpen.value = next; };
  const overview = () => change('overview');
  const frequencyStep = () => change('frequency');
  const channelsStep = () => change('channels');
  const close = () => change(null);

  return () => [
    button('Set up notifications', overview),
    h(BottomSheetSwitcher, {activeSheet: active.value, onActiveSheetChange: change, hasScrim}, {default: () => [
      wizardStep('overview', 'Set up notifications', height, [
        stepTitle('Set up notifications', 'Step 1 of 3'),
        h(Divider),
        supporting('Stay informed about activity that matters without checking back throughout the day.'),
        stack(3, [
          ['Important activity', 'Know when someone mentions you or needs your attention.'],
          ['Timely reminders', 'Get a reminder before work reaches its due date.'],
          ['Useful summaries', 'Catch up on anything you may have missed.'],
        ].map(([label, description]) => stack(1, [
          h(Text, {type: 'label'}, {default: () => label}), supporting(description!),
        ]))),
        buttons([
          h(AnnounceButton, {label: 'Save draft', message: 'Draft saved', variant: 'ghost'}),
          button('Cancel', close, 'secondary'),
          h(AnnounceButton, {label: 'Continue', message: 'Overview saved', onContinue: frequencyStep}),
        ]),
      ]),
      wizardStep('frequency', 'Notification frequency', height, [
        stepTitle('How often?', 'Step 2 of 3'),
        h(Divider),
        h(RadioList, {
          label: 'Notification frequency', isLabelHidden: true, value: frequency.value,
          onChange: (value: string) => { frequency.value = value; },
        }, {default: () => [
          h(RadioListItem, {label: 'Immediately', value: 'immediately'}),
          h(RadioListItem, {label: 'Daily', value: 'daily'}),
          h(RadioListItem, {label: 'Weekly', value: 'weekly'}),
        ]}),
        buttons([
          hasResetDialog ? button('Reset', () => changeReset(true), 'secondary') : null,
          button('Back', overview, 'secondary'), button('Continue', channelsStep),
        ]),
      ]),
      hasResetDialog ? h(Dialog, {
        isOpen: resetOpen.value, onOpenChange: changeReset, purpose: 'form',
      }, {default: () => h(Layout, {
        header: h(DialogHeader, {title: 'Reset frequency?', onOpenChange: changeReset}),
        content: h(LayoutContent, {}, {default: () =>
          h(Text, {}, {default: () => 'Notifications go back to daily. You can choose again later.'}),
        }),
        footer: h(LayoutFooter, {}, {default: () => buttons([
          button('Keep', () => changeReset(false), 'secondary'),
          button('Reset to daily', () => { frequency.value = 'daily'; changeReset(false); }),
        ])}),
      })}) : null,
      wizardStep('channels', 'Notification channels', height, [
        stepTitle('Where should we notify you?', 'Step 3 of 3'),
        h(Divider),
        supporting('Choose any combination. You can change these preferences later.'),
        h(CheckboxList, {label: 'Notification channels', isLabelHidden: true}, {default: () => [
          h(CheckboxListItem, {label: 'Email', isChecked: email.value, onCheck: (next: boolean) => { email.value = next; }}),
          h(CheckboxListItem, {label: 'Push notifications', isChecked: push.value, onCheck: (next: boolean) => { push.value = next; }}),
          h(CheckboxListItem, {label: 'Text messages', isChecked: sms.value, onCheck: (next: boolean) => { sms.value = next; }}),
        ]}),
        buttons([button('Back', frequencyStep, 'secondary'), button('Finish', close)]),
      ]),
    ]}),
  ];
}

function persistentToast() {
  const toast = useToast();
  const dismiss = new Set<ToastDismissFn>();
  onBeforeUnmount(() => { for (const callback of dismiss) callback(); });
  return (body: string) => { dismiss.add(toast({body, isAutoHide: false})); };
}

function stacked(flowIsOver: boolean) {
  const settingsOpen = ref(false);
  const active = ref<string | null>(null);
  const helpOpen = ref(false);
  const showToast = persistentToast();
  const change = (next: string | null) => { active.value = next; };
  const settings = (next: boolean) => { settingsOpen.value = next; };
  const help = (next: boolean) => { helpOpen.value = next; };
  const overview = () => change('overview');
  const close = () => change(null);

  function flow() {
    return h(BottomSheetSwitcher, {activeSheet: active.value, onActiveSheetChange: change}, {default: () => [
      wizardStep('overview', 'Set up notifications', 'hug', [
        stepTitle('Set up notifications', 'Step 1 of 2'),
        buttons([
          button('Toast from step', () => showToast('Toast from the step'), 'ghost'),
          flowIsOver ? null : button('Help', () => help(true), 'secondary'),
          button('Cancel', close, 'secondary'),
          button('Continue', () => change('frequency')),
        ]),
      ]),
      wizardStep('frequency', 'Frequency', 'hug', [
        stepTitle('Frequency', 'Step 2 of 2'),
        buttons([button('Back', overview, 'secondary'), button('Done', close)]),
      ]),
    ]});
  }

  if (flowIsOver) {
    return () => [
      button('Open settings', () => settings(true)),
      h(BottomSheet, {isOpen: settingsOpen.value, onOpenChange: settings, label: 'Settings', height: 'capped'}, {
        default: () => [
          section([
            heading('Settings'),
            h(Text, {}, {default: () => 'A standalone sheet. The deprecated flow opened from here stacks on top of it; this sheet recedes and keeps the one scrim.'}),
            buttons([
              button('Set up notifications', overview),
              button('Close settings', () => settings(false), 'secondary'),
            ], false),
          ]),
          flow(),
        ],
      }),
    ];
  }

  return () => [
    button('Set up notifications', overview),
    flow(),
    h(BottomSheet, {isOpen: helpOpen.value, onOpenChange: help, label: 'Help', height: 'hug'}, {default: () =>
      section([
        heading('Help'),
        h(Text, {}, {default: () => "A standalone sheet opened from a step. The whole deprecated flow recedes beneath it as one level; this sheet's backdrop stays clear because the flow owns the stack's scrim."}),
        buttons([button('Got it', () => help(false))]),
      ]),
    }),
  ];
}

function typingOverFlow() {
  const active = ref<string | null>(null);
  const noteOpen = ref(false);
  const note = ref('');
  const showToast = persistentToast();
  let timer: ReturnType<typeof setTimeout> | undefined;
  onBeforeUnmount(() => clearTimeout(timer));
  const change = (next: string | null) => { active.value = next; };
  const setNoteOpen = (next: boolean) => { noteOpen.value = next; };
  const advance = () => change('frequency');

  function addNote() {
    setNoteOpen(true);
    timer ??= setTimeout(advance, 2000);
  }

  return () => [
    button('Set up notifications', () => change('overview')),
    h(BottomSheetSwitcher, {activeSheet: active.value, onActiveSheetChange: change}, {default: () => [
      wizardStep('overview', 'Set up notifications', 'hug', [
        heading('Set up notifications'),
        supporting('Step 1 of 2. Add a note, then type: the flow moves to step 2 on its own two seconds after the note opens.'),
        buttons([button('Add a note', addNote), button('Continue', advance, 'primary')]),
      ]),
      wizardStep('frequency', 'Notification frequency', 'hug', [
        heading('Notification frequency'), supporting('Step 2 of 2'),
        buttons([button('Done', () => change(null))]),
      ]),
    ]}),
    h(BottomSheet, {isOpen: noteOpen.value, onOpenChange: setNoteOpen, label: 'Note', height: 'hug'}, {
      default: () => section([
        heading('Note'),
        h(TextInput, {
          label: 'Note', value: note.value, hasAutoFocus: true,
          onChange: (next: string) => { note.value = next; },
        }),
        buttons([
          button('Toast from note', () => showToast('Note toast'), 'secondary'),
          button('Save', () => setNoteOpen(false)),
        ]),
      ]),
    }),
  ];
}

function removed(hasScrim: boolean) {
  const active = ref<string | null>(null);
  const change = (next: string | null) => { active.value = next; };
  return () => [
    button('Set up notifications', () => change('overview')),
    active.value != null ? h(BottomSheetSwitcher, {
      activeSheet: active.value, onActiveSheetChange: change, hasScrim,
    }, {default: () => h(BottomSheet, {sheetId: 'overview', label: 'Set up notifications', height: 'hug'}, {
      default: () => h(Section, {padding: 4}, {default: () =>
        buttons([button('Close by removing', () => change(null), 'secondary')]),
      }),
    })}) : null,
  ];
}

const openFlow = replayNotificationSheet();
const openFlowWithoutScrim = replayNotificationSheet(false);

function story(
  name: string,
  setup: () => () => VNodeChild[],
  title?: string,
  play?: Fixture['play'],
): Fixture {
  return {
    name,
    title,
    layout: 'fullscreen',
    play,
    view: defineComponent({
      name,
      setup() {
        const render = setup();
        return (): VNode => h('div', {style: {minHeight: '480px', padding: '32px'}}, render());
      },
    }),
  };
}

const fixtures: readonly Fixture[] = [
  story('HugContent', () => multiStep('hug'), 'Hug content', openFlow),
  story('Capped', () => multiStep('capped'), undefined, openFlow),
  story('NoScrim', () => multiStep('hug', false), 'No scrim', openFlowWithoutScrim),
  story('DialogFromStep', () => multiStep('hug', true, true), 'Dialog from a step', openFlow),
  story('NarrowViewport', () => multiStep('hug'), 'Narrow viewport', openFlow),
  story('StackedOverASheet', () => stacked(true), 'Stacked over a standalone sheet'),
  story('StackedUnderASheet', () => stacked(false), 'Stacked under a standalone sheet'),
  story('TypingOverAdvancingFlow', typingOverFlow, 'Typing in a sheet over a flow that advances from code'),
  story('RemovedWhileOpen', () => removed(true), 'Removed while open'),
  story('RemovedWhileOpenNoScrim', () => removed(false), 'Removed while open, no scrim'),
];

export default fixtures;
