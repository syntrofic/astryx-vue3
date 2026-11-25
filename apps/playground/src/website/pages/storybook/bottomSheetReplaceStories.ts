// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h, ref, watch, type VNodeChild} from 'vue';
import {CheckboxList, CheckboxListItem} from '@syntrofic/core/CheckboxList';
import {Divider} from '@syntrofic/core/Divider';
import {Popover} from '@syntrofic/core/Popover';
import {TextInput} from '@syntrofic/core/TextInput';
import {useToast} from '@syntrofic/core/Toast';
import {Tooltip} from '@syntrofic/core/Tooltip';
import {actions, body, button, heading, panel, radio, row, sheetSteps, sheetStory, stack, supporting, textLabel} from './sheetStorySupport';
import type {Fixture} from './storyCatalog';
import {replayNotificationSheet} from './bottomSheetStorySupport';

const secondary = {variant: 'secondary'} as const;
const divider = () => h(Divider);
const intro = (title: string, step: number) => stack([heading(title), supporting(`Step ${step} of 3`)], 1);

function setupNotifications(height: 'hug' | 'capped', hasScrim: boolean) {
  return () => {
    const flow = sheetSteps<'overview' | 'frequency' | 'channels'>();
    const frequency = ref('daily');
    const channels = ref([true, true, false]);
    return () => [
      button('Set up notifications', () => flow.set('overview')),
      panel({...flow.props('overview'), label: 'Set up notifications', height, hasScrim}, () => [
        intro('Set up notifications', 1), divider(),
        supporting('Stay informed about activity that matters without checking back throughout the day.'),
        stack([
          stack([textLabel('Important activity'), supporting('Know when someone mentions you or needs your attention.')], 1),
          stack([textLabel('Timely reminders'), supporting('Get a reminder before work reaches its due date.')], 1),
          stack([textLabel('Useful summaries'), supporting('Catch up on anything you may have missed.')], 1),
        ]),
        actions(button('Cancel', () => flow.set(null), secondary), button('Continue', () => flow.set('frequency'))),
      ], 4),
      panel({...flow.props('frequency'), label: 'Notification frequency', height, hasScrim}, () => [
        intro('How often?', 2), divider(),
        radio('Notification frequency', frequency.value, value => { frequency.value = value; },
          [['immediately', 'Immediately'], ['daily', 'Daily'], ['weekly', 'Weekly']]),
        actions(button('Back', () => flow.set('overview'), secondary), button('Continue', () => flow.set('channels'))),
      ], 4),
      panel({...flow.props('channels'), label: 'Notification channels', height, hasScrim}, () => [
        intro('Where should we notify you?', 3), divider(),
        supporting('Choose any combination. You can change these preferences later.'),
        h(CheckboxList, {label: 'Notification channels', isLabelHidden: true}, {
          default: () => ['Email', 'Push notifications', 'Text messages'].map((label, index) =>
            h(CheckboxListItem, {key: label, label, isChecked: channels.value[index],
              onCheck: (checked: boolean) => { channels.value[index] = checked; }})),
        }),
        actions(button('Back', () => flow.set('frequency'), secondary), button('Finish', () => flow.set(null))),
      ], 4),
    ];
  };
}

const openFlow = replayNotificationSheet();
const openFlowWithoutScrim = replayNotificationSheet(false);

function replaceStory(name: string, setup: () => () => VNodeChild, title?: string, play?: Fixture['play']) {
  return sheetStory(name, setup, {padding: 32, title, play});
}

function autofocus(name: string, hasScrim: boolean, title: string) {
  return replaceStory(name, () => {
    const flow = sheetSteps<'one' | 'two'>();
    const value = ref('');
    return () => [
      button('Open flow', () => flow.set('one')),
      panel({...flow.props('one'), label: 'Step one', hasScrim}, () => [
        heading('Step one'), actions(button('Continue', () => flow.set('two'))),
      ]),
      panel({...flow.props('two'), label: 'Step two', hasScrim}, () => [
        heading('Your name'),
        h(TextInput, {label: 'Name', value: value.value, hasAutoFocus: true,
          onChange: (next: string) => { value.value = next; }}),
        actions(button('Done', () => flow.set(null))),
      ]),
    ];
  }, title);
}

const stories: readonly Fixture[] = [
  replaceStory('HugContent', setupNotifications('hug', true), 'Hug content', openFlow),
  replaceStory('Capped', setupNotifications('capped', true), undefined, openFlow),
  replaceStory('NoScrim', setupNotifications('hug', false), 'No scrim', openFlowWithoutScrim),
  replaceStory('NarrowViewport', setupNotifications('hug', true), 'Narrow viewport', openFlow),
  replaceStory('NonModalOverLivePage', () => {
    const flow = sheetSteps<'one' | 'two'>();
    const toast = useToast();
    const raise = (where: string) => toast({body: `Toast from the ${where}`, isAutoHide: false});
    return () => stack([
      heading('Non-modal sheet over a live page', 2),
      supporting('The page stays interactive under a no-scrim sheet. A toast raised from the page or from the sheet paints above the sheet; a tooltip or popover opened from the sheet paints above it too.'),
      row([button('Open sheet', () => flow.set('one')), button('Toast from page', () => raise('page'), secondary)]),
      panel({...flow.props('one'), label: 'Step one', hasScrim: false}, () => [
        heading('Step one'),
        row([
          button('Toast from sheet', () => raise('sheet'), secondary),
          h(Tooltip, {content: 'A tip above the sheet'}, {default: () => button('Hover me', undefined, secondary)}),
          h(Popover, {label: 'Options'}, {
            default: () => button('Options', undefined, secondary), content: () => body('A popover above the sheet'),
          }),
        ]),
        actions(button('Continue', () => flow.set('two'))),
      ]),
      panel({...flow.props('two'), label: 'Step two', hasScrim: false}, () => [
        heading('Step two'), actions(button('Back', () => flow.set('one'), secondary), button('Done', () => flow.set(null))),
      ]),
    ]);
  }, 'Non-modal over a live page'),
  replaceStory('ModalFlowToasts', () => {
    const flow = sheetSteps<'one' | 'two'>();
    const toast = useToast();
    return () => [
      button('Open flow', () => flow.set('one')),
      panel({...flow.props('one'), label: 'Step one'}, () => [
        heading('Step one'), actions(
          button('Toast from step one', () => toast({body: 'Toast from step one', isAutoHide: false}), secondary),
          button('Continue', () => flow.set('two')),
        ),
      ]),
      panel({...flow.props('two'), label: 'Step two'}, () => [
        heading('Step two'), actions(button('Back', () => flow.set('one'), secondary), button('Done', () => flow.set(null))),
      ]),
    ];
  }, 'Modal flow with toasts (reversal keeps the outlet)'),
  autofocus('AutofocusReplace', true, 'Replace entry focuses the autofocus field'),
  autofocus('AutofocusReplaceNoScrim', false, 'Replace entry focuses the autofocus field (no scrim)'),
  replaceStory('Interstitial', () => {
    const step = ref<'form' | 'processing' | 'done' | null>(null);
    watch(step, (value, _, onCleanup) => {
      if (value !== 'processing') return;
      const timer = setTimeout(() => { step.value = 'done'; }, 300);
      onCleanup(() => clearTimeout(timer));
    });
    const props = (key: typeof step.value) => ({isOpen: step.value === key, onOpenChange: (open: boolean) => {
      if (!open && step.value === key) step.value = null;
    }});
    return () => [
      button('Open form', () => { step.value = 'form'; }),
      panel({...props('form'), label: 'Form'}, () => [
        heading('Form'), actions(button('Submit', () => { step.value = 'processing'; })),
      ]),
      panel({...props('processing'), label: 'Processing'}, () => [heading('Processing…'), body('Saving your changes.')]),
      panel({...props('done'), label: 'Done'}, () => [
        heading('Done'), actions(button('Close', () => { step.value = null; })),
      ]),
    ];
  }, 'Interstitial step advanced by code'),
  replaceStory('FinishClosesTwo', () => {
    const list = ref(false);
    const detail = ref(false);
    const done = ref(false);
    return () => [
      button('Open list', () => { list.value = true; }),
      panel({isOpen: done.value, onOpenChange: value => { done.value = value; }, label: 'Saved'}, () => [
        heading('Saved'), body('The list and the detail closed together; this is new.'),
        actions(button('Close', () => { done.value = false; })),
      ]),
      panel({isOpen: detail.value, onOpenChange: value => { detail.value = value; }, label: 'Detail'}, () => [
        heading('Detail'), actions(button('Back', () => { detail.value = false; }, secondary),
          button('Finish', () => { list.value = false; detail.value = false; done.value = true; })),
      ]),
      panel({isOpen: list.value, onOpenChange: value => { list.value = value; }, label: 'List', height: 'capped'}, () => [
        heading('List'), button('Open detail', () => { detail.value = true; }),
      ]),
    ];
  }, 'Finish closes two sheets and opens one'),
];

export default stories;
