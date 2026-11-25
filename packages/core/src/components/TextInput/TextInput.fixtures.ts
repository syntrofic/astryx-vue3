// Copyright (c) Meta Platforms, Inc. and affiliates.
// TextInput 的 parity fixtures（docs/02 §7）。
//
// fixtures 只含可 JSON 序列化的 props（回调/元素 schema 由单测覆盖）。
// Field 家族（label 必需）：覆盖每个枚举值、每个条件渲染分支与默认值。

export const fixtures = [
  {name: 'default', props: {label: 'Name', value: 'Ada'}},
  {name: 'empty-value', props: {label: 'Name', value: ''}},
  {name: 'placeholder', props: {label: 'Name', value: '', placeholder: 'Your name'}},
  {name: 'type-text', props: {label: 'Name', value: 'a', type: 'text'}},
  {name: 'type-password', props: {label: 'Password', value: 'secret', type: 'password'}},
  {name: 'type-email', props: {label: 'Email', value: 'a@b.co', type: 'email'}},
  {name: 'type-search', props: {label: 'Search', value: 'q', type: 'search'}},
  {name: 'type-tel', props: {label: 'Phone', value: '+1', type: 'tel'}},
  {name: 'type-url', props: {label: 'URL', value: 'https://x.dev', type: 'url'}},
  {name: 'size-sm', props: {label: 'N', value: 'a', size: 'sm'}},
  {name: 'size-md', props: {label: 'N', value: 'a', size: 'md'}},
  {name: 'size-lg', props: {label: 'N', value: 'a', size: 'lg'}},
  {name: 'description', props: {label: 'N', value: 'a', description: 'Helpful text'}},
  {
    name: 'label-hidden-description',
    props: {label: 'N', value: 'a', isLabelHidden: true, description: 'Hidden label'},
  },
  {name: 'required', props: {label: 'N', value: 'a', isRequired: true}},
  {name: 'optional', props: {label: 'N', value: 'a', isOptional: true}},
  {name: 'required-and-optional', props: {label: 'N', value: 'a', isRequired: true, isOptional: true}},
  {name: 'disabled', props: {label: 'N', value: 'a', isDisabled: true}},
  {name: 'readonly', props: {label: 'N', value: 'a', isReadOnly: true}},
  {name: 'readonly-and-disabled', props: {label: 'N', value: 'a', isReadOnly: true, isDisabled: true}},
  {name: 'status-error', props: {label: 'N', value: 'a', status: {type: 'error', message: 'Bad value'}}},
  {name: 'status-warning', props: {label: 'N', value: 'a', status: {type: 'warning', message: 'Careful'}}},
  {name: 'status-success', props: {label: 'N', value: 'a', status: {type: 'success', message: 'Looks good'}}},
  {name: 'status-error-no-message', props: {label: 'N', value: 'a', status: {type: 'error'}}},
  {
    name: 'status-detached',
    props: {label: 'N', value: 'a', status: {type: 'success', message: 'Ok'}, statusVariant: 'detached'},
  },
  {name: 'loading', props: {label: 'N', value: 'a', isLoading: true}},
  {name: 'clear-empty', props: {label: 'N', value: '', hasClear: true}},
  // 清除按钮可见：Button tooltip="Clear" 的 SSR 注入（悬空 aria-describedby + 哨兵）。
  {name: 'clear-with-value', props: {label: 'N', value: 'a', hasClear: true}},
  {name: 'width-number', props: {label: 'N', value: 'a', width: 200}},
  {name: 'width-string', props: {label: 'N', value: 'a', width: '100%'}},
  {
    name: 'keyboard-traits',
    props: {
      label: 'N',
      value: 'a',
      inputMode: 'email',
      enterKeyHint: 'search',
      autoCapitalize: 'words',
      hasAutoCorrect: false,
    },
  },
  {name: 'autocomplete', props: {label: 'N', value: 'a', autoComplete: 'off'}},
  {name: 'spellcheck-false', props: {label: 'N', value: 'a', hasSpellCheck: false}},
  {name: 'html-name', props: {label: 'N', value: 'a', htmlName: 'name-field'}},
  {name: 'autofocus', props: {label: 'N', value: 'a', hasAutoFocus: true}},
] as const;
