// Copyright (c) Meta Platforms, Inc. and affiliates.
// TextArea 的 parity fixtures（docs/02 §7）。

export const fixtures = [
  {name: 'default', props: {label: 'Notes', value: 'Hello'}},
  {name: 'empty', props: {label: 'Notes', value: ''}},
  {name: 'placeholder', props: {label: 'Notes', value: '', placeholder: 'Write...'}},
  {name: 'rows-5', props: {label: 'Notes', value: 'a', rows: 5}},
  {name: 'size-sm', props: {label: 'Notes', value: 'a', size: 'sm'}},
  {name: 'size-md', props: {label: 'Notes', value: 'a', size: 'md'}},
  {name: 'size-lg', props: {label: 'Notes', value: 'a', size: 'lg'}},
  {name: 'description', props: {label: 'Notes', value: 'a', description: 'Help'}},
  {
    name: 'label-hidden-description',
    props: {label: 'Notes', value: 'a', isLabelHidden: true, description: 'Help'},
  },
  {name: 'required', props: {label: 'Notes', value: 'a', isRequired: true}},
  {name: 'optional', props: {label: 'Notes', value: 'a', isOptional: true}},
  {name: 'disabled', props: {label: 'Notes', value: 'a', isDisabled: true}},
  {name: 'readonly', props: {label: 'Notes', value: 'a', isReadOnly: true}},
  {name: 'status-error', props: {label: 'Notes', value: 'a', status: {type: 'error', message: 'Bad'}}},
  {name: 'status-warning', props: {label: 'Notes', value: 'a', status: {type: 'warning', message: 'Careful'}}},
  {name: 'status-success', props: {label: 'Notes', value: 'a', status: {type: 'success', message: 'Ok'}}},
  {name: 'status-error-no-message', props: {label: 'Notes', value: 'a', status: {type: 'error'}}},
  {
    name: 'status-detached',
    props: {label: 'Notes', value: 'a', status: {type: 'success', message: 'Ok'}, statusVariant: 'detached'},
  },
  {name: 'loading', props: {label: 'Notes', value: 'abc', isLoading: true}},
  {name: 'counter-under', props: {label: 'Notes', value: 'abc', maxLength: 10}},
  {name: 'counter-near', props: {label: 'Notes', value: 'abcdefgh', maxLength: 10}},
  {name: 'counter-over', props: {label: 'Notes', value: 'abcdefghijk', maxLength: 10}},
  {name: 'counter-zero-limit', props: {label: 'Notes', value: '', maxLength: 0}},
  {name: 'html-maxlength', props: {label: 'Notes', value: 'a', htmlMaxLength: 5}},
  {name: 'spellcheck-false', props: {label: 'Notes', value: 'a', hasSpellCheck: false}},
  {name: 'width-string', props: {label: 'Notes', value: 'a', width: '100%'}},
  {
    name: 'keyboard-traits',
    props: {label: 'Notes', value: 'a', inputMode: 'text', enterKeyHint: 'done', autoCapitalize: 'sentences', hasAutoCorrect: true},
  },
  {name: 'autocomplete', props: {label: 'Notes', value: 'a', autoComplete: 'off'}},
  {name: 'html-name', props: {label: 'Notes', value: 'a', htmlName: 'notes'}},
  {name: 'autofocus', props: {label: 'Notes', value: 'a', hasAutoFocus: true}},
] as const;
