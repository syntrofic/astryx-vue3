// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, markRaw, ref, type CSSProperties, type VNodeChild} from 'vue';
import {CheckboxInput, type CheckboxInputProps} from '@syntrofic/core/CheckboxInput';
import type {CheckboxIndicatorProps} from '@syntrofic/core/Indicator';
import {defineTheme, Theme} from '@syntrofic/core/theme';
import {MailIcon, NotificationIcon, ShieldIcon} from '../../../templates/shared/templateIcons';
import type {Fixture} from './storyCatalog';

const bell = markRaw(NotificationIcon);
const envelope = markRaw(MailIcon);
const shield = markRaw(ShieldIcon);
const column: CSSProperties = {display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '400px'};
const error: CheckboxInputProps = {
  label: 'Accept terms and conditions', status: {type: 'error', message: 'You must accept the terms to continue'},
};
const warning: CheckboxInputProps = {
  label: 'Share usage data', description: 'Help us improve by sharing anonymous usage statistics', value: true,
  status: {type: 'warning', message: 'This data may be shared with partners'},
};
const success: CheckboxInputProps = {
  label: 'Email verified', value: true, status: {type: 'success', message: 'Your email has been verified'},
};

const checkboxControlArgs = {
  value: false,
  size: 'md',
  isLabelHidden: false,
  description: undefined,
  isDisabled: false,
  disabledMessage: undefined,
  isRequired: false,
} as const;
const fullscreenArgs = ['label', ...Object.keys(checkboxControlArgs)];

function fixture(name: string, props: CheckboxInputProps): Fixture {
  return {
    name, props: {...checkboxControlArgs, ...props}, fullscreenArgs,
    controlled: {onChange: 'value'},
  };
}

function composition(name: string, inputs: readonly (CheckboxInputProps & {'data-testid'?: string})[], style = column, title?: string): Fixture {
  return {
    name, title,
    view: defineComponent({
      name: `CheckboxInput${name}`,
      emits: {action: (_label: string, _value: boolean) => true},
      setup(_props, {emit}) {
        const values = ref(inputs.map(input => input.value ?? false));
        return () => h('div', {style}, inputs.map((input, index) => h(CheckboxInput, {
          ...input,
          key: input.label,
          value: values.value[index],
          onChange: (value: boolean) => {
            values.value[index] = value;
            emit('action', input.label, value);
          },
        })));
      },
    }),
  };
}

const brandIndicatorTheme = defineTheme({
  name: 'checkbox-indicator-demo',
  indicators: {
    checkbox: ({state, size, isDisabled}: CheckboxIndicatorProps) => h('span', {'aria-hidden': 'true', style: {
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
      width: size === 'sm' ? '20px' : '24px', height: size === 'sm' ? '20px' : '24px',
      border: '1px solid currentColor', borderRadius: '6px', color: '#7c3aed', opacity: isDisabled ? 0.5 : 1,
    }}, state === 'checked' ? '★' : state === 'indeterminate' ? '–' : ''),
  },
});
const roundCheckboxTheme = defineTheme({
  name: 'checkbox-round-demo',
  components: {
    'checkbox-indicator': {
      base: {borderRadius: 'var(--radius-full)'},
      checked: {backgroundColor: 'var(--color-positive)', borderColor: 'var(--color-positive)'},
    },
  },
});
function themed(name: string, theme: typeof brandIndicatorTheme, content: () => VNodeChild): Fixture {
  return {
    name,
    view: defineComponent({
      name: `CheckboxInput${name}`,
      setup: () => () => h(Theme, {theme, mode: 'light'}, {default: () =>
        h('div', {style: {display: 'grid', gap: '12px'}}, [content()]),
      }),
    }),
  };
}

const stories: readonly Fixture[] = [
  fixture('Default', {label: 'Accept terms and conditions'}),
  fixture('Checked', {label: 'I agree to the terms', value: true}),
  fixture('WithDescription', {
    label: 'Subscribe to newsletter', description: 'Receive weekly updates about new features and announcements.',
  }),
  fixture('WithHiddenLabel', {label: 'Select row', isLabelHidden: true}),
  fixture('Indeterminate', {label: 'Select all items', description: 'Some items are selected', value: 'indeterminate'}),
  fixture('Disabled', {label: 'Premium feature', description: 'Upgrade to enable this option', isDisabled: true}),
  fixture('DisabledChecked', {label: 'Feature enabled', value: true, isDisabled: true}),
  composition('AllVariations', [
    {label: 'Unchecked'}, {label: 'Checked', value: true},
    {label: 'Indeterminate', description: 'Some items are selected', value: 'indeterminate'},
    {label: 'Disabled unchecked', isDisabled: true}, {label: 'Disabled checked', isDisabled: true, value: true},
  ]),
  fixture('SmallSize', {label: 'Compact checkbox', size: 'sm'}),
  composition('SizeComparison', [
    {label: 'Medium size (default)', 'data-testid': 'checkbox-md', size: 'md'},
    {label: 'Small size', 'data-testid': 'checkbox-sm', size: 'sm'},
    {label: 'Medium size checked', 'data-testid': 'checkbox-md', size: 'md', value: true},
    {label: 'Small size checked', 'data-testid': 'checkbox-sm', size: 'sm', value: true},
  ]),
  fixture('WithStartIcon', {
    label: 'Enable notifications', description: 'Receive alerts when important events occur', labelIcon: bell,
  }),
  composition('StartIconVariations', [
    {label: 'Email notifications', description: 'Receive updates via email', labelIcon: envelope},
    {label: 'Push notifications', description: 'Get instant alerts on your device', labelIcon: bell, value: true},
    {label: 'Two-factor authentication', description: 'Add an extra layer of security', labelIcon: shield, isDisabled: true},
  ]),
  fixture('WithErrorStatus', error),
  fixture('WithWarningStatus', warning),
  fixture('WithSuccessStatus', success),
  composition('StatusVariations', [error, warning, success], {...column, gap: '24px'}),
  fixture('DisabledWithMessage', {
    label: 'Accept terms', isDisabled: true, disabledMessage: 'Terms are managed by your administrator',
  }),
  themed('ThemedIndicator', brandIndicatorTheme, () => [
    h(CheckboxInput, {label: 'Custom checked glyph', value: true}),
    h(CheckboxInput, {label: 'Custom indeterminate glyph', value: 'indeterminate'}),
    h(CheckboxInput, {label: 'Unchecked', value: false}),
    h(CheckboxInput, {label: 'Disabled', value: true, isDisabled: true}),
  ]),
  themed('ThemedCheckboxTarget', roundCheckboxTheme, () => [
    h(CheckboxInput, {label: 'Round, positive when checked', value: true}),
    h(CheckboxInput, {label: 'Unchecked', value: false}),
  ]),
  composition('PressedState', [
    {label: 'Unchecked — press and hold'}, {label: 'Checked — press and hold', value: true},
    {label: 'Disabled — no pressed state', isDisabled: true},
  ], {display: 'flex', flexDirection: 'column', gap: '12px'}, 'Pressed state'),
];

export default stories;
