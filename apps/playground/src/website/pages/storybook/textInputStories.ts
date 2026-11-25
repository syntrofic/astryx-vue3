// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, markRaw, ref, type CSSProperties} from 'vue';
import {TextInput, type TextInputProps} from '@syntrofic/core/TextInput';
import {MailIcon, SearchIcon, UserIcon} from '../../../templates/shared/templateIcons';
import type {Fixture} from './storyCatalog';

const searchIcon = markRaw(SearchIcon);
const mailIcon = markRaw(MailIcon);
const userIcon = markRaw(UserIcon);
const column: CSSProperties = {display: 'flex', flexDirection: 'column', gap: '16px'};
const standardColumn: CSSProperties = {...column, maxWidth: '300px'};

const textInputControls = {
  value: '', size: 'md', placeholder: undefined, description: undefined,
  isLabelHidden: false, isOptional: false, isRequired: false, isDisabled: false, isReadOnly: false,
  disabledMessage: undefined, labelTooltip: undefined, status: undefined,
} satisfies Partial<TextInputProps>;

function fixture(name: string, props: TextInputProps): Fixture {
  return {
    name,
    props: {...textInputControls, ...props},
    fullscreenArgs: ['label', ...Object.keys(textInputControls).filter(key => key !== 'value' || props.type !== 'password')],
    controlled: {onChange: 'value'},
  };
}

function fields(name: string, inputs: readonly TextInputProps[], style = standardColumn): Fixture {
  return {
    name,
    view: defineComponent({
      name: `TextInput${name}`,
      emits: {action: (_label: string, _value: string) => true},
      setup(_props, {emit}) {
        const values = ref(inputs.map(input => input.value ?? ''));
        return () => h('div', {style}, inputs.map((input, index) => h(TextInput, {
          ...input,
          key: input.label,
          value: values.value[index],
          onChange: (value: string) => {
            values.value[index] = value;
            emit('action', input.label, value);
          },
        })));
      },
    }),
  };
}

const stories: readonly Fixture[] = [
  fixture('Default', {label: 'Name', placeholder: 'Enter your name'}),
  fixture('WithDescription', {
    label: 'Email', description: "We'll never share your email with anyone.", placeholder: 'Enter your email',
  }),
  fixture('WithHiddenLabel', {label: 'Search', isLabelHidden: true, placeholder: 'Search...'}),
  fixture('WithValue', {label: 'Greeting', value: 'Hello, world!'}),
  fields('AllVariations', [
    {label: 'Visible label', placeholder: 'Enter text...'},
    {label: 'With description', description: 'Helpful description text', placeholder: 'Enter text...'},
    {label: 'Hidden label', isLabelHidden: true, placeholder: 'Hidden label input'},
    {label: 'With value', value: 'Pre-filled value'},
    {label: 'Optional field', isOptional: true, placeholder: 'Optional...'},
    {label: 'Required field', isRequired: true, placeholder: 'Required...'},
    {
      label: 'Description with optional', description: 'Enter your nickname',
      isOptional: true, placeholder: 'Nickname...',
    },
    {label: 'Disabled field', isDisabled: true, value: 'Disabled input'},
  ]),
  fixture('OptionalField', {label: 'Nickname', isOptional: true, placeholder: 'Enter your nickname'}),
  fixture('RequiredField', {label: 'Username', isRequired: true, placeholder: 'Enter your username'}),
  fixture('DescriptionWithOptional', {
    label: 'Bio', description: 'Tell us about yourself', isOptional: true, placeholder: 'Your bio here...',
  }),
  fixture('ReadOnly', {label: 'Account number', isReadOnly: true, value: 'ACCT-4417-9920'}),
  fixture('Disabled', {label: 'Locked Field', isDisabled: true, value: 'Cannot edit this'}),
  fixture('DisabledWithMessage', {
    label: 'Owner', isDisabled: true, disabledMessage: 'You need the Editor role to change this', value: 'alice@example.com',
  }),
  fixture('WithStartIcon', {label: 'Search', placeholder: 'Search...', startIcon: searchIcon}),
  fixture('WithStartIconAndSmallSize', {
    label: 'Search', placeholder: 'Search...', startIcon: searchIcon, size: 'sm',
  }),
  fields('SizeVariants', [
    {label: 'Small (28px)', placeholder: 'Small size', size: 'sm'},
    {label: 'Medium (32px)', placeholder: 'Medium size (default)', size: 'md'},
    {label: 'Large (36px)', placeholder: 'Large size', size: 'lg'},
  ]),
  fields('StartIconVariations', [
    {label: 'Search', placeholder: 'Search...', startIcon: searchIcon},
    {label: 'Email', placeholder: 'Enter your email', startIcon: mailIcon},
    {label: 'Username', placeholder: 'Enter your username', startIcon: userIcon},
  ]),
  fixture('ErrorStatus', {
    label: 'Email', placeholder: 'Enter your email', value: 'invalid@',
    status: {type: 'error', message: 'Please enter a valid email address'},
  }),
  fixture('WarningStatus', {
    label: 'Username', placeholder: 'Enter your username', value: 'user123',
    status: {type: 'warning', message: 'This username is already taken'},
  }),
  fixture('SuccessStatus', {
    label: 'Username', placeholder: 'Enter your username', value: 'validuser',
    status: {type: 'success', message: 'Username is available'},
  }),
  fixture('StatusWithoutMessage', {
    label: 'Field', placeholder: 'Enter value', value: 'test', status: {type: 'error'},
  }),
  fields('StatusVariations', [
    {
      label: 'Error with message', value: 'invalid@',
      status: {type: 'error', message: 'Please enter a valid email'},
    },
    {
      label: 'Warning with message', value: 'user123',
      status: {type: 'warning', message: 'This username may be taken'},
    },
    {
      label: 'Success with message', value: 'validuser',
      status: {type: 'success', message: 'Username is available'},
    },
    {label: 'Error without message', value: 'test', status: {type: 'error'}},
  ]),
  fixture('WithTooltip', {
    label: 'API Key', placeholder: 'Enter your API key',
    labelTooltip: 'Your unique API key for authentication. Keep this secret!',
  }),
  fixture('Password', {type: 'password', label: 'Password', placeholder: 'Enter your password'}),
  fixture('TooltipWithOptional', {
    label: 'Webhook URL', placeholder: 'https://example.com/webhook',
    labelTooltip: 'The URL where we will send event notifications.', isOptional: true,
  }),
  fixture('Clearable', {label: 'Search', placeholder: 'Type to search...', hasClear: true, value: 'Hello world'}),
  fixture('ClearableWithStatus', {
    label: 'Email', hasClear: true, value: 'invalid-email',
    status: {type: 'error', message: 'Invalid email address'},
  }),
  fields('StatusVariantComparison', [
    {
      label: 'Attached (default)', value: 'invalid@',
      status: {type: 'error', message: 'Enter a valid email'},
    },
    {
      label: 'Detached', value: 'invalid@', statusVariant: 'detached',
      status: {type: 'error', message: 'Enter a valid email'},
    },
    {
      label: 'Tooltip (focus, hover, or tap the status icon)', value: 'invalid@', statusVariant: 'tooltip',
      status: {type: 'error', message: 'Enter a valid email'},
    },
  ], {...column, gap: '24px', width: '280px'}),
  fields('KeyboardTraits', [
    {
      label: 'Search', type: 'search', startIcon: searchIcon, enterKeyHint: 'search',
      autoCapitalize: 'none', hasAutoCorrect: false, hasClear: true,
    },
    {label: 'Phone', type: 'tel', autoComplete: 'tel', enterKeyHint: 'next'},
    {label: 'Website', type: 'url', autoComplete: 'url', enterKeyHint: 'go'},
    {
      label: 'Verification code', inputMode: 'numeric', autoComplete: 'one-time-code', enterKeyHint: 'done',
    },
    {
      label: 'Username', startIcon: userIcon, autoComplete: 'username', autoCapitalize: 'none',
      hasAutoCorrect: false, hasSpellCheck: false, enterKeyHint: 'next',
    },
  ], {...column, width: '320px'}),
];

export default stories;
