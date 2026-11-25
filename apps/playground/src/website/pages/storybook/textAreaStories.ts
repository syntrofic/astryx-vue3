// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, ref, type CSSProperties, type VNode, type VNodeChild} from 'vue';
import {FormLayout} from '@syntrofic/core/FormLayout';
import {Selector} from '@syntrofic/core/Selector';
import {TextArea, type TextAreaProps} from '@syntrofic/core/TextArea';
import {TextInput} from '@syntrofic/core/TextInput';
import type {Fixture} from './storyCatalog';
import {ChatBubbleLeftIcon, DocumentTextIcon, PencilSquareIcon} from './textAreaStoryIcons';

type Report = (value: string) => void;
const descriptionPlaceholder = 'Enter a description...';
const minDescription = {type: 'error', message: 'Description must be at least 50 characters'} as const;
const minLength = {type: 'error', message: 'Must be at least 50 characters'} as const;

function area(props: TextAreaProps, report: Report, initial = props.value ?? '') {
  const value = ref(initial);
  return (overrides: Record<string, unknown> = {}) => h(TextArea, {
    ...props, ...overrides, value: value.value,
    onChange(next: string) {
      value.value = next;
      report(next);
    },
  });
}

function input(label: string, report: Report, initial = '', props: Record<string, unknown> = {}) {
  const value = ref(initial);
  return () => h(TextInput, {
    label, ...props, value: value.value,
    onChange(next: string) {
      value.value = next;
      report(next);
    },
  });
}

function column(children: VNodeChild[], styles: CSSProperties = {}) {
  return h('div', {style: {display: 'flex', flexDirection: 'column', gap: '16px', ...styles}}, children);
}

function story(name: string, setup: (report: Report) => () => VNode, title?: string): Fixture {
  return {
    name,
    title,
    view: defineComponent({
      name,
      emits: ['action'],
      setup(_props, {emit}) { return setup(value => emit('action', 'Text changed', value)); },
    }),
  };
}

const textAreaControls = {
  size: 'md', rows: 3, hasSpellCheck: true, maxLength: undefined,
  placeholder: undefined, description: undefined, disabledMessage: undefined, labelTooltip: undefined,
  isLabelHidden: false, isOptional: false, isRequired: false, isDisabled: false, isReadOnly: false,
  status: undefined,
} satisfies Partial<TextAreaProps>;

function single(name: string, props: TextAreaProps, initial?: string): Fixture {
  return {
    name,
    props: {...textAreaControls, value: initial ?? '', ...props},
    fullscreenArgs: ['label', 'value', ...Object.keys(textAreaControls),
      ...(props.isLoading === undefined ? [] : ['isLoading'])],
    view: defineComponent({
      name,
      inheritAttrs: false,
      emits: ['action'],
      setup(_props, {attrs, emit}) {
        return () => h(TextArea, {
          ...attrs,
          onChange: (value: string) => emit('action', 'Text changed', value, 'value'),
        });
      },
    }),
  };
}

function matrix(name: string, fields: TextAreaProps[], styles: CSSProperties = {maxWidth: '400px'}): Fixture {
  return story(name, report => {
    const render = fields.map(props => area(props, report));
    return () => column(render.map(field => field()), styles);
  });
}

const fixtures: readonly Fixture[] = [
  single('Default', {label: 'Description', placeholder: descriptionPlaceholder}),
  single('WithDescription', {label: 'Bio', description: 'Tell us about yourself in a few sentences.', placeholder: 'Write your bio here...'}),
  single('WithHiddenLabel', {label: 'Comments', isLabelHidden: true, placeholder: 'Add a comment...'}),
  single('WithValue', {label: 'Notes', value: 'This is a pre-filled textarea with some content that demonstrates how the component handles existing text.'}),
  single('CustomRows', {label: 'Message', rows: 6, placeholder: 'Write a longer message...'}),
  matrix('AllVariations', [
    {label: 'Visible label', placeholder: 'Enter text...'},
    {label: 'With description', description: 'Helpful description text', placeholder: 'Enter text...'},
    {label: 'Hidden label', isLabelHidden: true, placeholder: 'Hidden label textarea'},
    {label: 'With value', value: 'Pre-filled content in the textarea.'},
    {label: 'Optional field', isOptional: true, placeholder: 'Optional...'},
    {label: 'Required field', isRequired: true, placeholder: 'Required...'},
    {label: 'Description with optional', description: 'Additional notes', isOptional: true, placeholder: 'Notes...'},
    {label: 'Custom rows (6)', rows: 6, placeholder: 'Larger textarea...'},
    {label: 'Disabled field', isDisabled: true, value: 'This field is disabled'},
  ]),
  single('OptionalField', {label: 'Additional Notes', isOptional: true, placeholder: 'Any additional notes...'}),
  single('RequiredField', {label: 'Feedback', isRequired: true, placeholder: 'Please provide your feedback...'}),
  single('DescriptionWithOptional', {label: 'Comments', description: 'Share any additional thoughts or comments', isOptional: true, placeholder: 'Your comments here...'}),
  single('ReadOnly', {label: 'Import summary', isReadOnly: true, value: 'Generated by the importer; edit the source file to change it.'}),
  single('Disabled', {label: 'Disabled Field', isDisabled: true, value: 'This textarea is disabled and cannot be edited.'}),
  single('DisabledWithMessage', {label: 'Notes', isDisabled: true, disabledMessage: 'Notes are locked after submission', value: 'These notes are locked after submission.'}),
  single('WithStartIcon', {label: 'Notes', placeholder: 'Enter your notes...', startIcon: DocumentTextIcon}),
  matrix('StartIconVariations', [
    {label: 'Notes', placeholder: 'Enter your notes...', startIcon: DocumentTextIcon},
    {label: 'Message', placeholder: 'Type your message...', startIcon: ChatBubbleLeftIcon},
    {label: 'Draft', placeholder: 'Write your draft...', startIcon: PencilSquareIcon},
  ]),
  single('ErrorStatus', {label: 'Description', placeholder: descriptionPlaceholder, status: minDescription}, 'Too short'),
  single('WarningStatus', {
    label: 'Content', placeholder: 'Enter content...', status: {type: 'warning', message: 'Content may need review before publishing'},
  }, 'This content may contain issues'),
  single('SuccessStatus', {
    label: 'Description', placeholder: descriptionPlaceholder, status: {type: 'success', message: 'Description looks good!'},
  }, 'This is a valid description that meets all requirements.'),
  single('StatusWithoutMessage', {label: 'Field', placeholder: 'Enter value', status: {type: 'error'}}, 'Invalid content'),
  matrix('StatusVariations', [
    {label: 'Error with message', value: 'Too short', status: minLength},
    {label: 'Warning with message', value: 'This may need review', status: {type: 'warning', message: 'Content may need review'}},
    {label: 'Success with message', value: 'This description meets all the requirements perfectly.', status: {type: 'success', message: 'Description is valid'}},
    {label: 'Error without message', value: 'Invalid', status: {type: 'error'}},
  ]),
  single('WithTooltip', {
    label: 'API Documentation', placeholder: 'Describe your API endpoint...',
    labelTooltip: 'Provide a detailed description of what this API endpoint does, including expected inputs and outputs.',
  }),
  single('TooltipWithOptional', {
    label: 'Additional Notes', placeholder: 'Any additional information...', isOptional: true,
    labelTooltip: 'Include any extra details that might be helpful for reviewers.',
  }),
  single('Loading', {label: 'Description', placeholder: descriptionPlaceholder, isLoading: true}, 'Saving your changes…'),
  story('LoadingWithStatus', report => {
    const isLoading = ref(true);
    const render = area({label: 'Description', value: 'Too short', status: minDescription}, report);
    return () => column([
      h('label', {style: {display: 'flex', alignItems: 'center', gap: '8px'}}, [
        h('input', {
          type: 'checkbox', checked: isLoading.value,
          onChange: (event: Event) => { isLoading.value = (event.target as HTMLInputElement).checked; },
        }),
        'isLoading',
      ]),
      render({isLoading: isLoading.value}),
    ], {width: '360px', gap: '12px'});
  }),
  story('CombinedFeatures', report => {
    const value = ref('');
    return () => h('div', {style: {maxWidth: '400px'}}, [
      h(TextArea, {
        label: 'Detailed Description', description: 'Provide a comprehensive description of your project',
        value: value.value, placeholder: 'Enter description...', startIcon: DocumentTextIcon,
        labelTooltip: 'This description will be visible to all team members', isRequired: true,
        onChange: (next: string) => { value.value = next; report(next); },
        status: value.value.length >= 20 ? {type: 'success', message: 'Description looks good!'}
          : value.value.length > 0 ? {type: 'warning', message: 'Consider adding more detail'} : undefined,
      }),
    ]);
  }),
  story('SizeVariants', report => {
    const variants = ([
      ['sm', 'Small (28px)'],
      ['md', 'Medium (32px)'],
      ['lg', 'Large (36px)'],
    ] as const).map(([size, label]) => ({
      size,
      renderArea: area({label, size, placeholder: 'TextArea'}, report),
      renderInput: input(label, report, '', {size, placeholder: 'TextInput'}),
    }));
    return () => column(variants.map(({size, renderArea, renderInput}) => h('div', {
      key: size, style: {display: 'flex', gap: '16px'},
    }, [
      h('div', {style: {flex: 1}}, [renderArea()]),
      h('div', {style: {flex: 1}}, [renderInput()]),
    ])));
  }),
  single('WithMaxLength', {label: 'Bio', placeholder: 'Tell us about yourself...', maxLength: 150}),
  single('MaxLengthWithValue', {label: 'Bio', maxLength: 100}, 'This is a pre-filled bio that demonstrates the character counter.'),
  single('MaxLengthOverLimit', {label: 'Bio', maxLength: 50}, 'This bio is intentionally longer than the limit to show the over-limit state.'),
  matrix('MaxLengthVariations', [
    {label: 'Short limit', placeholder: 'Max 50 characters', maxLength: 50},
    {label: 'Medium limit', value: 'Some text here', placeholder: 'Max 100 characters', maxLength: 100},
    {label: 'Long limit', value: 'This is a longer text that approaches the maximum length limit.', placeholder: 'Max 200 characters', maxLength: 200},
  ]),
  matrix('StatusVariantComparison', [
    {label: 'Attached (default)', value: 'Too short', status: minLength},
    {label: 'Detached', value: 'Too short', status: minLength, statusVariant: 'detached'},
  ], {width: '320px', gap: '24px'}),
  story('VerticalFormAlignment', report => {
    const name = input('Display name', report);
    const visibility = ref<string | undefined>('public');
    const summary = area({label: 'Summary', placeholder: 'A short one-liner', maxLength: 80}, report);
    const bio = area({label: 'Bio', rows: 4, description: 'Tell people a bit about yourself.', maxLength: 200, value: 'Design systems engineer.'}, report);
    return () => h('div', {style: {width: '360px'}}, [
      h(FormLayout, {}, {default: () => [
        name(),
        h(Selector, {
          label: 'Visibility', value: visibility.value,
          onChange: (next: string | null | undefined) => { visibility.value = next ?? undefined; },
          options: [{label: 'Public', value: 'public'}, {label: 'Followers only', value: 'followers'}, {label: 'Private', value: 'private'}],
        }),
        summary(),
        bio(),
      ]}),
    ]);
  }, 'Vertical Form Alignment'),
  matrix('KeyboardTraits', [
    {label: 'Shell command', autoCapitalize: 'none', hasAutoCorrect: false, hasSpellCheck: false},
    {label: 'Photo caption', rows: 2, autoCapitalize: 'words'},
  ], {width: '320px'}),
];

export default fixtures;
