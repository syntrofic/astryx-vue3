// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, ref, type VNodeChild} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {Dialog, DialogHeader} from '@syntrofic/core/Dialog';
import {Link} from '@syntrofic/core/Link';
import {RadioList, RadioListItem, type RadioListProps} from '@syntrofic/core/RadioList';
import {overlayStory, type OverlayStoryAction} from './overlayStoryHelpers';
import {storyFragmentHref, type Fixture} from './storyCatalog';
import {waitForStoryElement} from './storyInteractions';

const stack = {display: 'flex', flexDirection: 'column'} as const;
const notification = 'Notification preference';
const options = (...items: [string, string, string?][]) =>
  items.map(([label, value, description]) => h(RadioListItem, {key: value, label, value, description}));
const notificationOptions = () => options(['Email', 'email'], ['SMS', 'sms'], ['Push notification', 'push']);
const storyLink = (fragment: string, label: string) => h(Link, {href: storyFragmentHref(fragment)}, () => label);
const radioControls = {
  isLabelHidden: false, description: '', orientation: 'vertical', isDisabled: false,
  disabledMessage: undefined, isRequired: false, isOptional: false, value: '',
} satisfies Partial<RadioListProps>;

function groupStory(
  name: string,
  props: RadioListProps,
  renderItems: () => VNodeChild = notificationOptions,
  title?: string,
  play?: Fixture['play'],
): Fixture {
  return {
    name,
    title, play,
    props: {...radioControls, ...props},
    argOptions: {orientation: ['vertical', 'horizontal']},
    fullscreenArgs: ['label', ...Object.keys(radioControls)],
    view: defineComponent({
      name: `RadioListStory${name}`,
      inheritAttrs: false,
      emits: {action: (_label: string, _value: string, _field: string) => true},
      setup(_, {attrs, emit}) {
        return () => h(RadioList, {
          ...attrs,
          label: String(attrs.label ?? props.label),
          onChange: next => emit('action', 'Change', next, 'value'),
        }, {default: renderItems});
      },
    }),
  };
}

function renderGroup(props: RadioListProps, items: () => VNodeChild, action: OverlayStoryAction) {
  const value = ref(props.value ?? '');
  return () => h(RadioList, {...props, value: value.value, onChange: next => {
    value.value = next;
    action(props.label, next);
  }}, {default: items});
}

function selectionBetweenControls(action: OverlayStoryAction) {
  const renderRadioList = renderGroup({label: notification, value: 'sms'}, notificationOptions, action);
  return () => h('div', {style: {...stack, gap: '16px'}}, [
    h(Button, {label: 'Before'}), renderRadioList(), h(Button, {label: 'After'}),
  ]);
}

function radioTabReplay(inDialog = false): NonNullable<Fixture['play']> {
  return async (canvas, signal) => {
    const doc = canvas.ownerDocument;
    const view = doc.defaultView;
    if (!view) throw new Error('Expected a RadioList canvas window');
    const root = inDialog
      ? await waitForStoryElement(canvas, signal, () => doc.querySelector('dialog[open]'))
      : canvas;
    const group = await waitForStoryElement(canvas, signal, () => root.querySelector('[role="radiogroup"]'));
    const radios = Array.from(group.querySelectorAll<HTMLInputElement>('input[type="radio"]'));
    const email = radios.find(radio => radio.value === 'email');
    const sms = radios.find(radio => radio.value === 'sms');
    const push = radios.find(radio => radio.value === 'push');
    const getButton = (label: string) =>
      Array.from(root.querySelectorAll('button')).find(button => button.textContent?.trim() === label);
    const before = getButton('Before');
    const after = getButton('After');
    if (radios.length !== 3 || !email || !sms || !push || !before || !after ||
        !sms.checked || email.checked || push.checked || !sms.name || radios.some(radio => radio.name !== sms.name)) {
      throw new Error('Expected SMS to be the selected member of one native radio group');
    }
    const saved = radios.map(radio => radio.getAttribute('tabindex'));
    for (const [focused, next, shiftKey] of [[email, after, false], [push, before, true]] as const) {
      focused.focus();
      if (doc.activeElement !== focused) throw new Error('Expected the script-focused radio');
      const tab = new view.KeyboardEvent('keydown', {key: 'Tab', shiftKey, bubbles: true, cancelable: true});
      focused.dispatchEvent(tab);
      // Synthetic key events have no native Tab default action.
      if (tab.defaultPrevented || radios.some(radio => radio !== focused && radio.tabIndex !== -1)) {
        throw new Error('Expected Tab to remain native with the other radios temporarily skipped');
      }
      next.focus();
      await waitForStoryElement(canvas, signal, () =>
        doc.activeElement === next && radios.every((radio, index) => radio.getAttribute('tabindex') === saved[index])
          ? next : undefined,
      );
    }
    if (!sms.checked || email.checked || push.checked) throw new Error('Tab altered the group selection');
  };
}

const replayDisabledRadioGroup: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const group = await waitForStoryElement(canvas, signal, () => canvas.querySelector('[role="radiogroup"]'));
  const radios = Array.from(group.querySelectorAll<HTMLInputElement>('input[type="radio"]'));
  if (group.getAttribute('aria-disabled') !== 'true' || !radios.length || radios.some(radio => !radio.disabled)) {
    throw new Error('Expected the disabled radio group and its native controls to expose their disabled state');
  }
  const checked = radios.find(radio => radio.checked);
  for (const radio of radios) radio.click();
  if (radios.find(radio => radio.checked) !== checked) throw new Error('A disabled radio changed selection');
};

const fixtures: readonly Fixture[] = [
  groupStory('Default', {label: notification}),
  groupStory('WithDescription', {label: notification, description: 'Choose how you would like to be notified'},
    () => options(['Email', 'email', 'Receive notifications via email'],
      ['SMS', 'sms', 'Standard messaging rates apply'], ['Push notification', 'push', 'Instant alerts on your device'])),
  groupStory('RichContent', {
    label: 'Plan', value: 'pro',
    description: 'A Vue slot label or description can carry links and other rich content. Nested controls keep their own behavior without selecting the option.',
  }, () => [
    h(RadioListItem, {label: 'Starter', value: 'starter'}, {
      description: () => ['Free forever. ', storyLink('pricing', 'Compare plans')],
    }),
    h(RadioListItem, {ariaLabel: 'Pro', value: 'pro'}, {
      label: () => ['Pro ', storyLink('pro-details', 'details'), ' ', h(Badge, {label: 'Popular'})],
      description: () => ['$12 per seat. ', storyLink('pricing', 'See what is included')],
      'end-content': () => h('span', {'data-testid': 'radio-end-content'}, '$12/mo'),
    }),
  ]),
  groupStory('Horizontal', {label: 'Size', orientation: 'horizontal'},
    () => options(['Small', 'sm'], ['Medium', 'md'], ['Large', 'lg'])),
  groupStory('Disabled', {label: notification, value: 'email', isDisabled: true},
    notificationOptions, undefined, replayDisabledRadioGroup),
  groupStory('DisabledItem', {label: notification}, () => [
    h(RadioListItem, {label: 'Email', value: 'email'}),
    h(RadioListItem, {label: 'SMS', value: 'sms', isDisabled: true}),
    h(RadioListItem, {label: 'Push notification', value: 'push'}),
  ]),
  groupStory('Required', {label: notification, isRequired: true}),
  groupStory('Optional', {label: notification, isOptional: true}),
  groupStory('WithErrorStatus', {label: notification, isRequired: true,
    status: {type: 'error', message: 'Please select a notification method'}}),
  groupStory('WithStartContent', {label: notification}, () => ([
    ['Email', 'email', '📧'], ['SMS', 'sms', '💬'], ['Push notification', 'push', '🔔'],
  ] as const).map(([label, value, emoji]) => h(RadioListItem, {key: value, label, value}, {
    'start-content': () => h('span', emoji),
  }))),
  groupStory('WithEndContent', {label: 'Plan'}, () => ([
    ['Free', 'free', '$0/mo', '#0D8626'], ['Pro', 'pro', '$9/mo', '#0064E0'],
    ['Enterprise', 'enterprise', 'Custom', '#5B08D8'],
  ] as const).map(([label, value, price, color]) => h(RadioListItem, {key: value, label, value}, {
    'end-content': () => h('span', {style: {color}}, price),
  }))),
  overlayStory('AllVariations', action => {
    const pair = () => options(['Option A', 'a'], ['Option B', 'b']);
    const unselected = renderGroup({label: 'Unselected'}, pair, action);
    const selected = renderGroup({label: 'Pre-selected', value: 'email'},
      () => options(['Email', 'email'], ['SMS', 'sms']), action);
    const described = renderGroup({label: 'With descriptions'},
      () => options(['Email', 'email', 'Delivered to your inbox'], ['SMS', 'sms', 'Standard rates apply']), action);
    const horizontal = renderGroup({label: 'Horizontal', value: 'sm', orientation: 'horizontal'},
      () => options(['S', 'sm'], ['M', 'md'], ['L', 'lg']), action);
    return () => h('div', {style: {...stack, gap: '24px', maxWidth: '400px'}}, [
      unselected(), selected(),
      h(RadioList, {label: 'Disabled group', isDisabled: true, value: ''}, {default: pair}),
      described(), horizontal(),
      h(RadioList, {label: 'With error', value: '', isRequired: true,
        status: {type: 'error', message: 'Please select an option'}}, {default: pair}),
    ]);
  }),
  groupStory('DisabledWithMessage', {label: notification, value: 'email', isDisabled: true,
    disabledMessage: 'Upgrade your account to change preferences'}),
  groupStory('PressedState', {label: notification, value: 'email'}, () => [
    h(RadioListItem, {label: 'Email — selected, press and hold', value: 'email'}),
    h(RadioListItem, {ariaLabel: 'SMS — press and hold', value: 'sms'}, {
      label: () => [h('span', {'data-testid': 'radio-row-press-target'}, 'SMS — press and hold'), ' ',
        storyLink('details', 'Details — independent link')],
    }),
    h(RadioListItem, {label: 'Push — disabled, no pressed state', value: 'push', isDisabled: true}),
  ], 'Pressed state'),
  overlayStory('TabLeavesGroup', selectionBetweenControls, {play: radioTabReplay()}),
  overlayStory('TabLeavesGroupInDialog', action => {
    const open = ref(true);
    const selection = selectionBetweenControls(action);
    const onOpenChange = (next: boolean) => {
      open.value = next;
      action('Open changed', next);
    };
    return () => h(Dialog, {isOpen: open.value, onOpenChange}, {default: () => [
      h(DialogHeader, {title: 'Notifications', onOpenChange}),
      h('div', {style: {padding: '24px'}}, [selection()]),
    ]});
  }, {play: radioTabReplay(true)}),
];

export default fixtures;
