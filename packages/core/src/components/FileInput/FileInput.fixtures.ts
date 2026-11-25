// Copyright (c) Meta Platforms, Inc. and affiliates.
// FileInput 的 parity fixtures（docs/02 §7）。
//
// fixtures 只含可 JSON 序列化的 props（回调/File 实例由单测覆盖；这里用
// `{name}` 形态的普通对象模拟 File —— 两侧渲染路径都只读取 `.name`，
// useOptimistic(value) / optimisticValue 在 SSR 下均返回该值）。
//
// 未进入 fixtures 的分支（原因见 docs/parity/FileInput.md）：
// - 选中文件后的清除按钮：Button 的 tooltip 层在 SSR 产生「悬空 id」
//   （aria-describedby 指向未渲染的层），两侧 id 无法归一化；
// - disabledMessage / statusVariant='tooltip'：Tooltip 层的悬空 id 同上，
//   且 Vue 版 tooltip 表面为 TEMP-PENDING。

const file = (name: string) => ({name}) as unknown as File;

const single = file('cv.pdf');
const multi = [file('a.pdf'), file('b.pdf')] as unknown as File[];

export const fixtures = [
  {name: 'default', props: {label: 'Resume', value: null}},
  {name: 'accept', props: {label: 'Image', value: null, accept: 'image/*,.pdf'}},
  {name: 'multiple', props: {label: 'Docs', value: null, isMultiple: true}},
  {name: 'placeholder', props: {label: 'Resume', value: null, placeholder: 'Pick one'}},
  {
    name: 'placeholder-multiple',
    props: {label: 'Docs', value: null, isMultiple: true, placeholder: 'Add files'},
  },
  {name: 'disabled', props: {label: 'Resume', value: null, isDisabled: true}},
  {name: 'required', props: {label: 'Resume', value: null, isRequired: true}},
  {name: 'optional', props: {label: 'Resume', value: null, isOptional: true}},
  {
    name: 'required-and-optional',
    props: {label: 'Resume', value: null, isRequired: true, isOptional: true},
  },
  {name: 'description', props: {label: 'Resume', value: null, description: 'PDF only'}},
  {
    name: 'label-hidden-description',
    props: {label: 'Resume', value: null, isLabelHidden: true, description: 'PDF only'},
  },
  {
    name: 'status-error',
    props: {label: 'Resume', value: null, status: {type: 'error', message: 'Bad file'}},
  },
  {
    name: 'status-warning',
    props: {label: 'Resume', value: null, status: {type: 'warning', message: 'Careful'}},
  },
  {
    name: 'status-success',
    props: {label: 'Resume', value: null, status: {type: 'success', message: 'Looks good'}},
  },
  {
    name: 'status-error-no-message',
    props: {label: 'Resume', value: null, status: {type: 'error'}},
  },
  {
    name: 'status-detached',
    props: {
      label: 'Resume',
      value: null,
      status: {type: 'success', message: 'Looks good'},
      statusVariant: 'detached',
    },
  },
  {
    name: 'status-error-with-description-required',
    props: {
      label: 'Resume',
      value: null,
      description: 'PDF only',
      isRequired: true,
      status: {type: 'error', message: 'Bad file'},
    },
  },
  {name: 'loading', props: {label: 'Resume', value: null, isLoading: true}},
  {
    name: 'files-disabled',
    props: {label: 'Resume', value: single, isDisabled: true},
  },
  {
    name: 'files-multiple-disabled',
    props: {label: 'Docs', value: multi, isMultiple: true, isDisabled: true},
  },
  {
    name: 'files-loading',
    props: {label: 'Resume', value: single, isLoading: true},
  },
  {name: 'dropzone', props: {label: 'Resume', value: null, mode: 'dropzone'}},
  {
    name: 'dropzone-disabled',
    props: {label: 'Resume', value: null, mode: 'dropzone', isDisabled: true},
  },
  {
    name: 'dropzone-files-disabled',
    props: {label: 'Resume', value: single, mode: 'dropzone', isDisabled: true},
  },
  {
    name: 'dropzone-loading',
    props: {label: 'Resume', value: null, mode: 'dropzone', isLoading: true},
  },
  {
    name: 'dropzone-status-error',
    props: {
      label: 'Resume',
      value: null,
      mode: 'dropzone',
      status: {type: 'error', message: 'Bad file'},
    },
  },
  {name: 'width-number', props: {label: 'Resume', value: null, width: 200}},
  {name: 'width-string', props: {label: 'Resume', value: null, width: '100%'}},
  {name: 'id-prop', props: {label: 'Resume', value: null, id: 'file-x'}},
  {name: 'data-testid', props: {label: 'Resume', value: null, 'data-testid': 'fi'}},
  {
    name: 'caller-aria-describedby',
    props: {label: 'Resume', value: null, 'aria-describedby': 'external-help'},
  },
  {
    name: 'caller-aria-required',
    props: {label: 'Resume', value: null, 'aria-required': 'true'},
  },
] as const;
