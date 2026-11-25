// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, reactive, ref} from 'vue';
import {Field, FormLayout, HStack, Icon, Selector, StackItem, TextInput, type FieldProps} from '@syntrofic/core';
import {MailIcon} from '../../../templates/shared/templateIcons';
import NativeInput from './FieldStoryNativeInput.vue';
import {fieldRadioGroup, fieldStory} from './fieldStoryHelpers';
import type {Fixture} from './storyCatalog';

type NativeField = FieldProps & {placeholder?: string; describedBy?: string};
const column = (maxWidth?: number) => ({
  display: 'flex', flexDirection: 'column', gap: '24px', maxWidth: maxWidth == null ? undefined : `${maxWidth}px`,
}) as const;

function nativeField(spec: NativeField, value: string, change: (value: string) => void) {
  const {placeholder, describedBy = spec.descriptionID, ...props} = spec;
  return h(Field, props, {default: () => h(NativeInput, {
    id: props.inputID, 'aria-describedby': describedBy, placeholder, value,
    onInput: (event: Event) => change((event.target as HTMLInputElement).value),
  })});
}

const fieldControls = {
  description: undefined, isLabelHidden: false, isOptional: false, isRequired: false, labelTooltip: undefined,
} satisfies Partial<FieldProps>;

function nativeCase(name: string, initial: Omit<NativeField, 'label'>, props: Pick<FieldProps, 'label' | 'description' | 'isLabelHidden' | 'isOptional' | 'isRequired' | 'labelTooltip'>): Fixture {
  const defaults = {...fieldControls, ...props};
  const fixture = fieldStory(name, args => {
    const value = ref('');
    return () => {
      const spec = {...initial, ...defaults, ...args};
      const descriptionID = spec.description ? initial.descriptionID ?? `${initial.inputID}-description` : undefined;
      return nativeField({...spec, descriptionID}, value.value, next => { value.value = next; });
    };
  }, defaults);
  return {...fixture, fullscreenArgs: ['label', ...Object.keys(fieldControls)]};
}

const variationSpecs: NativeField[] = [
  {label: 'Default', inputID: 'v-a'},
  {label: 'With description', inputID: 'v-b', description: 'Some helpful info', descriptionID: 'v-b-desc'},
  {label: 'Optional', inputID: 'v-c', isOptional: true},
  {label: 'Required', inputID: 'v-d', isRequired: true},
  {label: 'With tooltip', inputID: 'v-e', labelTooltip: 'Extra info here'},
];
const AllVariations = fieldStory('AllVariations', () => {
  const values = ref<Record<string, string>>({});
  return () => h('div', {style: column(320)}, variationSpecs.map(spec =>
    nativeField(spec, values.value[spec.inputID] ?? '', next => { values.value[spec.inputID] = next; }),
  ));
});

const statusFields = [
  {key: 'error', label: 'Email', description: 'Enter your work email', message: 'Please enter a valid email address'},
  {key: 'warning', label: 'Username', description: 'Choose a unique username', message: 'This username is reserved for administrators'},
  {key: 'success', label: 'API Key', description: 'Paste your API key', message: 'API key is valid and active'},
] as const;
const StatusVariants = fieldStory('StatusVariants', () => {
  const values = reactive({native: 'custom-value', error: 'bad-email', warning: 'admin', success: 'valid-user'});
  return () => h('div', {style: column(400)}, [
    nativeField({
      label: 'Native input', inputID: 'native-status-input', describedBy: 'native-status-message',
      status: {type: 'warning', message: 'The attached status stays behind this custom control', messageID: 'native-status-message'},
    }, values.native, next => { values.native = next; }),
    ...statusFields.map(({key, label, description, message}) => h(TextInput, {
      key, label, description, status: {type: key, message}, value: values[key],
      'onUpdate:value': (next: string) => { values[key] = next; },
    })),
  ]);
});

const StructuralStates = fieldStory('StructuralStates', () => {
  const value = ref('');
  return () => h('div', {style: {maxWidth: '560px'}}, [
    h(FormLayout, {direction: 'horizontal-labels'}, {default: () => [
      nativeField({
        label: 'Workspace name', inputID: 'audit-workspace', description: 'Used in navigation and invitations.',
        descriptionID: 'audit-workspace-help', describedBy: 'audit-workspace-help audit-workspace-status',
        status: {type: 'warning', message: 'Choose a name before continuing.', messageID: 'audit-workspace-status'},
        statusVariant: 'detached', placeholder: 'Design systems',
      }, value.value, next => { value.value = next; }),
      h(Field, {
        label: 'Visibility', inputID: 'audit-visibility', labelID: 'audit-visibility-label', isGroupLabel: true,
      }, {default: () => fieldRadioGroup('audit-visibility', 'audit-visibility-label')}),
    ]}),
  ]);
});

const selectors = [
  {label: 'Status', initial: 'Awaiting fulfillment', options: ['All statuses', 'Awaiting fulfillment', 'Shipped', 'Delivered', 'Returned']},
  {label: 'Region', initial: 'All regions', options: ['All regions', 'North America', 'Europe', 'Asia Pacific']},
  {label: 'Sort', initial: 'Newest first', options: ['Newest first', 'Oldest first', 'Highest total']},
];
const OrdersFilterBar = defineComponent({
  props: {nowrap: Boolean},
  setup(props) {
    const query = ref('');
    const values = ref(selectors.map(child => child.initial as string | null));
    return () => h(HStack, {gap: 2, wrap: props.nowrap ? 'nowrap' : 'wrap', vAlign: 'center'}, {default: () => [
      h(StackItem, {size: 'fill'}, {default: () => h(TextInput, {
        label: 'Search orders', isLabelHidden: true, placeholder: 'Search by order or customer',
        startIcon: h(Icon, {icon: 'search'}), value: query.value,
        'onUpdate:value': (next: string) => { query.value = next; },
      })}),
      ...selectors.map(({label, options}, index) => h(Selector, {
        key: label, label, isLabelHidden: true, options, value: values.value[index],
        'onUpdate:value': (value: string | null) => { values.value[index] = value; },
      })),
    ]});
  },
});
const frames = [
  {width: 390, caption: '390px, wrap'},
  {width: 768, caption: '768px, wrap'},
  {caption: 'Full width, wrap'},
  {width: 390, caption: '390px, no wrap: fields shrink inside the row', nowrap: true},
];
const FilterBar = fieldStory('FilterBar', () => () => h('div', {style: column()}, frames.map(({width, caption, nowrap}) =>
  h('div', {key: caption, style: width ? {width: `${width}px`, outline: '1px dashed #ccc'} : undefined}, [
    h('p', {style: {fontSize: '12px', color: 'var(--color-text-secondary)', marginBottom: '8px'}}, caption),
    h(OrdersFilterBar, {nowrap}),
  ]),
)));

const stories: readonly Fixture[] = [
  nativeCase('Default', {inputID: 'email-input', placeholder: 'you@example.com'}, {label: 'Email'}),
  nativeCase('WithDescription', {inputID: 'email-desc-input', descriptionID: 'email-desc', placeholder: 'you@example.com'}, {label: 'Email', description: "We'll never share your email."}),
  nativeCase('WithHiddenLabel', {inputID: 'search-input', placeholder: 'Search...'}, {label: 'Search', isLabelHidden: true}),
  nativeCase('OptionalField', {inputID: 'nickname-input', placeholder: 'Enter your nickname'}, {label: 'Nickname', isOptional: true}),
  nativeCase('RequiredField', {inputID: 'username-input', placeholder: 'Enter your username'}, {label: 'Username', isRequired: true}),
  nativeCase('WithTooltip', {inputID: 'api-key-input', placeholder: 'sk-...'}, {label: 'API Key', labelTooltip: 'Your unique API key. Keep this secret!'}),
  nativeCase('WithLabelIcon', {inputID: 'email-icon-input', placeholder: 'you@example.com', labelIcon: MailIcon}, {label: 'Email'}),
  AllVariations, StatusVariants, StructuralStates, FilterBar,
];
export default stories;
