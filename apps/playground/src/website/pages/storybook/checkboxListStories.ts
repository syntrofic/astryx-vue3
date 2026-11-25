// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, nextTick, onBeforeUnmount, ref, type VNode, type VNodeChild} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {Card} from '@syntrofic/core/Card';
import {CheckboxInput} from '@syntrofic/core/CheckboxInput';
import {CheckboxList, CheckboxListItem, type CheckboxListItemProps, type CheckboxListProps} from '@syntrofic/core/CheckboxList';
import {ClickableCard} from '@syntrofic/core/ClickableCard';
import {Link} from '@syntrofic/core/Link';
import {List} from '@syntrofic/core/List';
import type {Fixture} from './storyCatalog';
import {waitForStoryElement} from './storyInteractions';

type Report = (value: string[]) => void;
type Group = Omit<CheckboxListProps, 'value' | 'onChange'>;
type Row = Partial<CheckboxListItemProps>;

const notification = {label: 'Notification preferences'};
const noop = () => {};

function row(label: string, value?: string, props: Row = {}) {
  return h(CheckboxListItem, {label, value, ...props, key: value ?? label});
}

function choiceList(props: CheckboxListProps, rows: () => VNodeChild) {
  return h(CheckboxList, props, {default: rows});
}

function simpleRows(sms: Row = {}) {
  return [row('Email', 'email'), row('SMS', 'sms', sms), row('Push notification', 'push')];
}

function story(name: string, setup: (report: Report) => () => VNode, title?: string): Fixture {
  return {
    name, title,
    view: defineComponent({
      name,
      emits: ['action'],
      setup(_props, {emit}) { return setup(value => emit('action', 'Selection changed', value)); },
    }),
  };
}

async function notificationGroup(canvas: HTMLElement, signal: AbortSignal) {
  return waitForStoryElement(canvas, signal, () =>
    Array.from(canvas.querySelectorAll<HTMLElement>('[role="group"][aria-labelledby]')).find(group => {
      const label = group.getAttribute('aria-labelledby');
      return label && canvas.ownerDocument.getElementById(label)?.textContent?.trim() === notification.label;
    }),
  );
}

const playDisabled: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const group = await notificationGroup(canvas, signal);
  const inputs = Array.from(group.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'));
  if (!inputs.length || group.getAttribute('aria-disabled') !== 'true') {
    throw new Error('Expected a disabled Notification preferences group');
  }
  const before = inputs.map(input => input.checked);
  inputs.forEach(input => input.click());
  await nextTick();
  if (signal.aborted) return;
  if (inputs.some((input, index) => input.checked !== before[index])) {
    throw new Error('Activating an option changed the disabled group’s selection');
  }
};

const playErrorStatus: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const group = await notificationGroup(canvas, signal);
  const inputs = Array.from(group.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'));
  if (!inputs.length || inputs.some(input => input.getAttribute('aria-invalid') !== 'true')) {
    throw new Error('Expected every checkbox in the group to expose the error status');
  }
};

const checkboxControls = {
  isLabelHidden: false, description: undefined, density: 'balanced',
  hasDividers: false, isDisabled: false, disabledMessage: undefined,
} satisfies Partial<Group>;

function collection(name: string, props: Group, rows: () => VNodeChild = simpleRows, initial: string[] = [], play?: Fixture['play']): Fixture {
  return {
    name,
    props: {...checkboxControls, ...props, value: initial}, play,
    fullscreenArgs: ['label', ...Object.keys(checkboxControls)],
    view: defineComponent({
      name,
      inheritAttrs: false,
      emits: ['action'],
      setup(_props, {attrs, emit}) {
        return () => choiceList({
          ...checkboxControls, ...props, ...attrs,
          value: Array.isArray(attrs.value) && attrs.value.every(item => typeof item === 'string') ? attrs.value : initial,
          onChange: next => emit('action', 'Selection changed', next, 'value'),
        }, rows);
      },
    }),
  };
}

function field(props: Group, report: Report, initial: string[] = []) {
  const value = ref(initial);
  return (rows: () => VNodeChild) => choiceList({
    ...props, value: value.value,
    onChange(next) { value.value = next; report(next); },
  }, rows);
}

function standalone(label: string, initial: boolean, description?: string) {
  const checked = ref(initial);
  return () => row(label, undefined, {
    isChecked: checked.value, description,
    onCheck(next) { checked.value = next; },
  });
}

function link(label: string, href: string) {
  return h(Link, {href}, {default: () => label});
}

function bounded(child: VNode, maxWidth = 400) {
  return h('div', {style: {maxWidth: `${maxWidth}px`}}, [child]);
}

function selectAll(name: string, label: string, items: readonly (readonly [string, string])[], initial: string): Fixture {
  return story(name, report => {
    const all = items.map(([value]) => value);
    const selected = ref([initial]);

    function change(next: string[]) {
      selected.value = next;
      report(next);
    }

    return () => choiceList({label, hasDividers: true}, () => [
      row('Select all', undefined, {
        isChecked: all.every(value => selected.value.includes(value)) ? true :
          selected.value.length === 0 ? false : 'indeterminate',
        onCheck: checked => change(checked ? [...all] : []),
      }),
      ...items.map(([value, label]) => row(label, undefined, {
        isChecked: selected.value.includes(value),
        onCheck: checked => change(checked ? [...selected.value, value] : selected.value.filter(item => item !== value)),
      })),
    ]);
  });
}

const fixtures: readonly Fixture[] = [
  collection('Default', notification),
  collection('WithDescriptions', {...notification, description: 'Choose how you would like to be notified', hasDividers: true}, () => [
    row('Email', 'email', {description: 'Receive notifications via email'}),
    row('SMS', 'sms', {description: 'Standard messaging rates apply'}),
    row('Push notification', 'push', {description: 'Instant alerts on your device'}),
  ]),
  collection('RichDescriptions', {
    label: 'Data sharing',
    description: 'Labels and descriptions can carry links and other rich content without toggling the item.',
  }, () => [
    h(CheckboxListItem, {value: 'analytics'}, {
      default: () => ['Analytics ', link('details', '#analytics-details')],
      description: () => ['Usage data only. ', link('Read the policy', '#privacy')],
      'end-content': () => h('span', {'data-testid': 'checkbox-end-content'}, '$0/mo'),
    }),
    h(CheckboxListItem, {label: 'Personalization', value: 'personalization'}, {
      description: () => ['Tailors what you see. ', link('Learn more', '#privacy')],
    }),
  ], ['analytics']),
  collection('DynamicItems', {label: 'Frameworks'}, () => ['React', 'Vue', 'Angular', 'Svelte'].map(label => row(label, label.toLowerCase())), ['react']),
  story('StandaloneMode', () => {
    const options = [
      standalone('Accept terms and conditions', false),
      standalone('Subscribe to newsletter', true, 'Weekly updates about new features'),
      standalone('Receive marketing emails', false),
    ];
    return () => h(List, {}, {default: () => options.map(render => render())});
  }),
  story('ReadOnly', () => () => h(List, {}, {default: () => [
    row('Completed task', undefined, {isChecked: true}),
    row('Pending task', undefined, {isChecked: false}),
    row('In progress', undefined, {isChecked: 'indeterminate'}),
  ]})),
  story('CheckboxInRowContent', report => {
    const render = field({label: 'Notifications'}, report);
    const digest = ref(false);
    return () => render(() => [
      row('Email', 'email', {endContent: h(CheckboxInput, {
        label: 'Daily digest', value: digest.value, onChange: (next: boolean) => { digest.value = next; },
      })}),
      row('SMS', 'sms'),
    ]);
  }, "Checkbox in a row's content"),
  story('CheckboxListInRowContent', report => {
    const render = field({label: 'Notifications'}, report);
    const channels = field({label: 'Email channels'}, report);
    return () => render(() => [
      row('Email', 'email', {endContent: channels(() => [row('Work', 'work'), row('Personal', 'personal')])}),
      row('SMS', 'sms'),
    ]);
  }, "Checkbox list in a row's content"),
  selectAll('SelectAllWithIndeterminate', 'Notifications', [['email', 'Email'], ['sms', 'Sms'], ['push', 'Push']], 'email'),
  selectAll('SelectAllPatternBlock', 'Include in export', [
    ['transactions', 'Transaction history'], ['statements', 'Account statements'], ['tax', 'Tax documents'], ['invoices', 'Invoices'],
  ], 'transactions'),
  collection('Disabled', {...notification, isDisabled: true}, simpleRows, ['email'], playDisabled),
  collection('Loading', notification, () => simpleRows({isLoading: true}), ['email']),
  story('ChangeAction', report => {
    const value = ref(['email']);
    const pending = new Map<ReturnType<typeof setTimeout>, () => void>();
    onBeforeUnmount(() => {
      for (const [timer, resolve] of pending) {
        clearTimeout(timer);
        resolve();
      }
      pending.clear();
    });
    function persist(next: string[]) {
      return new Promise<void>(resolve => {
        const timer = setTimeout(() => {
          pending.delete(timer);
          value.value = next;
          report(next);
          resolve();
        }, 1500);
        pending.set(timer, resolve);
      });
    }
    return () => choiceList({
      ...notification, description: 'Toggle an option — it spins while saving',
      value: value.value, changeAction: persist, hasDividers: true,
    }, simpleRows);
  }),
  collection('DisabledItem', notification, () => simpleRows({isDisabled: true})),
  collection('Optional', {...notification, description: 'Leave all unchecked to receive no notifications.', isOptional: true}),
  story('Required', report => {
    const render = field({label: 'Topics', description: 'Choose at least one.', isRequired: true}, report);
    const submitted = ref(false);
    return () => h('form', {onSubmit(event: SubmitEvent) { event.preventDefault(); submitted.value = true; }}, [
      render(() => [row('Design', 'design'), row('Engineering', 'eng'), row('Research', 'research')]),
      h('button', {type: 'submit'}, 'Submit'),
      submitted.value ? h('p', 'Submitted') : null,
    ]);
  }),
  collection('WithErrorStatus', {...notification, status: {type: 'error', message: 'Please select at least one notification method'}},
    simpleRows, [], playErrorStatus),
  collection('WithEndContent', {label: 'Add-on packages', hasDividers: true}, () => [
    row('Free tier', 'free', {description: 'Basic features included', endContent: h(Badge, {variant: 'success', label: '$0/mo'})}),
    row('Pro tier', 'pro', {description: 'Advanced features', endContent: h(Badge, {variant: 'info', label: '$9/mo'})}),
    row('Enterprise', 'enterprise', {description: 'Custom solutions', endContent: h(Badge, {variant: 'purple', label: 'Custom'})}),
  ], ['free']),
  story('AllVariations', report => {
    const shared = ref<string[]>([]);
    const changed = (value: string[]) => { shared.value = value; report(value); };
    const preselected = field({label: 'Pre-selected'}, report, ['email']);
    const first = standalone('Accept terms', false);
    const second = standalone('Subscribe', true);
    const options = () => [row('Option A', 'a'), row('Option B', 'b')];
    return () => h('div', {style: {display: 'flex', flexDirection: 'column', gap: '24px', maxWidth: '400px'}}, [
      choiceList({label: 'Unselected', value: shared.value, onChange: changed}, options),
      preselected(() => [row('Email', 'email'), row('SMS', 'sms')]),
      choiceList({label: 'Disabled group', value: ['a'], onChange: noop, isDisabled: true}, options),
      choiceList({label: 'With descriptions', value: shared.value, onChange: changed, hasDividers: true}, () => [
        row('Email', 'email', {description: 'Delivered to your inbox'}),
        row('SMS', 'sms', {description: 'Standard rates apply'}),
      ]),
      choiceList({label: 'With error', value: [], onChange: noop, status: {type: 'error', message: 'Please select at least one option'}}, options),
      h('div', [
        h('h4', {style: {margin: '0 0 8px'}}, 'Standalone mode'),
        h(List, {}, {default: () => [first(), second()]}),
      ]),
    ]);
  }),
  story('InsideCard', report => {
    const render = field({label: 'Notifications', description: 'Choose how to be notified'}, report, ['email']);
    return () => bounded(h(Card, {}, {default: () => render(() => [
      row('Email', 'email', {description: 'Weekly digest'}), row('Push notifications', 'push'), row('SMS', 'sms', {isDisabled: true}),
    ])}));
  }),
  story('InsideCardWithDividers', report => {
    const render = field({label: 'Assign Roles', hasDividers: true}, report, ['admin']);
    return () => bounded(h(Card, {}, {default: () => render(() =>
      ['Admin', 'Editor', 'Viewer', 'Guest'].map(label => row(label, label.toLowerCase())),
    )}));
  }),
  story('InsideClickableCard', report => {
    const render = field({label: 'Notifications'}, report, ['email']);
    return () => bounded(h(ClickableCard, {label: 'Notification settings', onClick: noop}, {
      default: () => render(() => [row('Email', 'email'), row('SMS', 'sms')]),
    }));
  }, 'Inside a clickable card'),
  collection('LongContent', {
    label: 'Notification channels for workspace activity and account security',
    description: 'Choose every channel that should receive these notifications. You can change this at any time.',
    width: 280, hasDividers: true,
  }, () => [
    row('Comments, mentions, and replies across every shared workspace', 'comments', {
      description: 'Delivered to the primary address listed in your account settings',
    }),
    h(CheckboxListItem, {value: 'security'}, {
      default: () => h('span', 'Security alerts for new sign-ins on phones, tablets, and desktops'),
      description: () => h('span', 'Includes a weekly summary of every device that accessed your account'),
    }),
    row('SMS', 'sms'),
  ], ['comments']),
  collection('DisabledWithMessage', {
    ...notification, isDisabled: true, disabledMessage: 'Notifications are managed by your administrator',
  }, simpleRows, ['email']),
];

export default fixtures;
