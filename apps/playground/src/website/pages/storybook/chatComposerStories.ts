// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, nextTick, onBeforeUnmount, ref, type VNode, type VNodeChild} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {ChatComposer, ChatComposerDrawer, ChatComposerInput, ChatSendButton, type ChatComposerInputHandle, type ChatComposerProps} from '@syntrofic/core/Chat';
import {Dialog} from '@syntrofic/core/Dialog';
import {List, ListItem} from '@syntrofic/core/List';
import {ProgressBar} from '@syntrofic/core/ProgressBar';
import {SegmentedControl, SegmentedControlItem} from '@syntrofic/core/SegmentedControl';
import {Text} from '@syntrofic/core/Text';
import {Token} from '@syntrofic/core/Token';
import {atSign, mic, paperclip} from './chatStoryIcons';
import {pressChatStoryControl} from './chatInputStoryHelpers';
import type {Fixture} from './storyCatalog';
import {story} from './tableSatelliteStoryHelpers';

const noop = () => {};
const log = (value: string) => console.log('Submit:', value);
function sendAlert(value: string) {
  log(value);
  alert(`Sent: ${value}`);
}
type Slots = Record<string, () => VNodeChild>;
function composer(props: Partial<ChatComposerProps> & {'data-testid'?: string} = {}, slots?: Slots) {
  return h(ChatComposer, {onSubmit: log, ...props}, slots);
}
function frame(children: VNodeChild[]) {
  return h('div', {style: {boxSizing: 'border-box', maxWidth: '100%', padding: '40px', width: '680px'}}, children);
}
function centered(name: string, setup: () => () => VNodeChild) {
  return story(name, () => {
    const content = setup();
    return () => frame([content()]);
  }, {layout: 'centered'});
}
function staticStory(name: string, render: () => VNodeChild) {
  return centered(name, () => render);
}
function action(label: string, icon: () => VNode, size: 'sm' | 'md' = 'sm') {
  return h(Button, {label, variant: 'ghost', size, icon: icon(), isIconOnly: true});
}
const headerContext = () => h(ProgressBar, {label: 'Context window', value: 3, isLabelHidden: true});
function attachments(labels: string[], count?: number) {
  return h(ChatComposerDrawer, {count}, {default: () =>
    labels.map(label => h(Token, {label, key: label, onRemove: noop})),
  });
}
function streaming(name: string, initial: boolean, duration?: number, props: Partial<ChatComposerProps> = {}, slots?: Slots) {
  return centered(name, () => {
    const active = ref(initial);
    let timer: ReturnType<typeof setTimeout> | undefined;
    onBeforeUnmount(() => clearTimeout(timer));
    return () => composer({
      ...props, isStopShown: active.value,
      onSubmit(value) {
        log(value);
        active.value = true;
        if (duration) {
          clearTimeout(timer);
          timer = setTimeout(() => { active.value = false; }, duration);
        }
      },
      onStop() {
        if (name !== 'FullFeatured') console.log('Stopped');
        clearTimeout(timer);
        active.value = false;
      },
    }, slots);
  });
}

const feedback = centered('Feedback', () => {
  const selected = ref<string | null>(null);
  const options = [['A', 'Yes'], ['B', 'Yes, and don’t ask again for `git add` commands'],
    ['C', 'No, and tell me what to do differently']];
  return () => composer({onSubmit(value) {
    console.log('Submit:', value, '| Answer:', selected.value);
    alert(`Sent: "${value}"\nAnswer: ${selected.value}`);
  }}, {
    drawer: () => h(ChatComposerDrawer, {count: 1, label: 'User feedback requested'}, {default: () =>
      h('div', {style: {width: '100%'}}, [h(List, {}, {default: () => [
        h(ListItem, {label: h(Text, {weight: 'bold'}, {default: () => 'Do you want to proceed?'})}),
        ...options.map(([key, label]) => h(ListItem, {key, label, isSelected: key === selected.value,
          startContent: h(Badge, {variant: key === selected.value ? 'info' : 'neutral', label: key}),
          onClick: () => { selected.value = key!; },
        })),
      ]})]),
    }),
  });
});

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
const disabledStreamingNarrow = story('DisabledStreamingNarrow', () => {
  const requests = ref(0);
  return () => frame([h('div', {'data-testid': 'disabled-streaming-fixture', 'data-stop-requests': requests.value}, [
    composer({'data-testid': 'disabled-streaming-composer', onSubmit: noop, onStop: () => { requests.value += 1; },
      isDisabled: true, isStopShown: true, placeholder: ''}),
  ])]);
}, {
  title: 'Readiness / disabled streaming on narrow viewport',
  layout: 'fullscreen',
  async play(canvas, signal) {
    if (signal.aborted) return;
    const node = canvas.querySelector<HTMLElement>('[data-testid="disabled-streaming-composer"]');
    const view = canvas.ownerDocument.defaultView;
    assert(node && view, 'Expected the disabled composer fixture');
    const bounds = node.getBoundingClientRect();
    assert(bounds.left >= 0 && bounds.right <= view.innerWidth && node.scrollWidth <= node.clientWidth,
      'Expected the disabled composer to stay within the viewport');
    const stop = Array.from(node.querySelectorAll<HTMLButtonElement>('button')).find(button =>
      (button.getAttribute('aria-label') ?? button.textContent?.trim()) === 'Stop');
    assert(stop, 'Expected a reachable Stop action');
    const stopBounds = stop.getBoundingClientRect();
    const hit = node.ownerDocument.elementFromPoint(
      stopBounds.left + stopBounds.width / 2, stopBounds.top + stopBounds.height / 2,
    );
    assert(hit && stop.contains(hit), 'The Stop action is covered at its pointer target');
    pressChatStoryControl(stop);
    await nextTick();
    if (signal.aborted) return;
    assert(canvas.querySelector('[data-testid="disabled-streaming-fixture"]')?.getAttribute('data-stop-requests') === '1',
      'Expected Stop to be handled once while editing is disabled');
  },
});

const keyedDialog = centered('BehindAKeyedDialog', () => {
  const open = ref(false);
  const draft = ref('');
  const selected = ref('a');
  const setOpen = (value: boolean) => { open.value = value; };
  const setDraft = (value: string) => { draft.value = value; };
  return () => [
    h(Button, {label: 'Open dialog', onClick: () => setOpen(true)}),
    composer({value: draft.value, onChange: setDraft, onSubmit: noop}, {
      input: () => h(ChatComposerInput, {label: 'Chat input', value: draft.value, onChange: setDraft}),
    }),
    h(Dialog, {key: String(open.value), isOpen: open.value, 'aria-label': 'Example dialog', onOpenChange: setOpen}, {
      default: () => [
        h(SegmentedControl, {label: 'Options', value: selected.value, onChange: (value: string) => { selected.value = value; }}, {
          default: () => [h(SegmentedControlItem, {value: 'a', label: 'A'}), h(SegmentedControlItem, {value: 'b', label: 'B'})],
        }),
        h(Button, {label: 'Close dialog', onClick: () => setOpen(false)}),
      ],
    }),
  ];
});

const errorStatus = {type: 'error', message: 'Failed to send message. Please try again.'} as const;
export default [
  staticStory('Simplest', () => composer({onSubmit: sendAlert})),
  centered('EnterBehavior', () => {
    const input = ref<ChatComposerInputHandle | null>(null);
    const coarse = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;
    return () => composer({}, {
      input: () => h(ChatComposerInput, {
        ref: input,
        placeholder: coarse ? 'Enter inserts a newline on touch — use Send' : 'Enter sends; Shift+Enter for a newline',
        enterKeyHint: coarse ? 'enter' : 'send',
        onKeyDown(event) {
          if (!coarse || event.key !== 'Enter' || event.shiftKey || event.isComposing || event.keyCode === 229) return;
          event.preventDefault();
          input.value?.insertText('\n');
        },
      }),
    });
  }),
  streaming('WithStreaming', true),
  staticStory('WithFooterActions', () => composer({}, {
    'footer-actions': () => h(Button, {label: 'GPT-4', variant: 'ghost', size: 'md'}),
    'send-actions': () => action('Microphone', mic, 'md'),
  })),
  staticStory('WithAttachments', () => composer({}, {
    drawer: () => attachments(['report.pdf', 'data.csv']),
    'header-actions': () => action('Attach file', paperclip), 'header-context': headerContext,
  })),
  streaming('FullFeatured', false, 3000, {placeholder: 'Ask me anything...'}, {
    drawer: () => attachments(['design-spec.pdf']),
    'header-actions': () => [action('Mention', atSign), action('Attach file', paperclip)],
    'header-context': headerContext,
    'footer-actions': () => ['Auto', 'Settings'].map(label => h(Button, {key: label, label, variant: 'ghost', size: 'md'})),
    'send-actions': () => action('Microphone', mic, 'md'),
  }),
  staticStory('Disabled', () => h('div', {role: 'group', 'aria-disabled': 'true'}, [
    composer({onSubmit: noop, isDisabled: true, placeholder: 'Composer is disabled'}),
  ])),
  staticStory('WithManyAttachments', () => composer({}, {
    drawer: () => attachments(['new_feature_prd.docx', '2026_roadmap.docx', 'user_flow.pdf',
      'launch_plan.docx', 'user_feedback.csv', 'kpis.csv'], 6),
  })),
  staticStory('WithError', () => composer({status: errorStatus})),
  staticStory('WithStatusTop', () => composer({statusPosition: 'top', status: {type: 'warning', message: 'Context window is 90% full.'}})),
  staticStory('WithStatusBottom', () => composer({status: errorStatus})),
  staticStory('DefaultSendButton', () => composer({onSubmit: sendAlert, placeholder: 'Type to enable the send button...'})),
  staticStory('CustomSendButton', () => composer({}, {
    'send-button': () => h(ChatSendButton, {size: 'sm', onSend: () => alert('Custom send!')}),
  })),
  streaming('SendStopToggle', false, 5000, {placeholder: 'Send a message to start streaming...'}),
  feedback,
  staticStory('Flat', () => composer({elevation: 'none'})),
  disabledStreamingNarrow,
  story('NarrowFooterActions', () => () => frame([composer({
    'data-testid': 'narrow-footer-composer', onSubmit: noop, placeholder: 'Ask anything',
  }, {'footer-actions': () => ['Research mode', 'Attach files', 'Settings'].map(label =>
    h(Button, {key: label, label, variant: 'ghost', size: 'md'})),
  })]), {title: 'Readiness / footer actions on narrow viewport', layout: 'fullscreen'}),
  keyedDialog,
] satisfies readonly Fixture[];
