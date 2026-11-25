// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file Field.fixtures.ts
 * @output `fixtures` —— parity:dom 的输入（React 官方 / Vue 版共用同一份）
 * @position L2 一致性校验数据：覆盖每个条件渲染分支（description / status 三态 /
 *   label 隐藏 / group label / labelIcon / width 两种形态）。
 *
 * 未纳入 fixtures 的分支（登记在 docs/parity/Field.md）：
 * - `labelTooltip`：官方渲染完整 InfoTip（Tooltip/Layer），Vue 版是最小等价物，
 *   DOM 与官方不同；由 FieldLabel.test.ts 覆盖行为。
 */

import type {FieldStatusInput, FieldStatusType} from './Field.types';
import type {FieldStatusPlacement} from './fieldStatusPlacement';
import type {SizeValue} from '../../utils';

export type FixtureNode =
  | string
  | {
      tag: string;
      attrs?: Record<string, string | number | boolean>;
      slots?: {default?: FixtureNode | FixtureNode[]};
    };

export interface FieldFixture {
  name: string;
  props: {
    label: string;
    inputID: string;
    isLabelHidden?: boolean;
    description?: string;
    labelID?: string;
    isGroupLabel?: boolean;
    descriptionID?: string;
    isOptional?: boolean;
    isRequired?: boolean;
    isDisabled?: boolean;
    labelIcon?: string;
    labelTooltip?: string;
    status?: FieldStatusInput;
    statusVariant?: FieldStatusPlacement;
    width?: SizeValue;
  };
  slots?: {default?: FixtureNode | FixtureNode[]};
}

const statusError: FieldStatusInput = {
  type: 'error',
  message: 'This field is required',
};

const statusWarning: FieldStatusType = 'warning';

export const fixtures: readonly FieldFixture[] = [
  {
    name: 'default',
    props: {label: 'Email', inputID: 'email'},
    slots: {default: {tag: 'input', attrs: {id: 'email', type: 'text'}}},
  },
  {
    name: 'description',
    props: {
      label: 'Email',
      inputID: 'email',
      description: 'We will never share your email',
      descriptionID: 'email-desc',
    },
    slots: {
      default: {
        tag: 'input',
        attrs: {id: 'email', type: 'text', 'aria-describedby': 'email-desc'},
      },
    },
  },
  {
    name: 'description-derived-id',
    props: {
      label: 'Email',
      inputID: 'email',
      description: 'Derived description id',
    },
    slots: {
      default: {
        tag: 'input',
        attrs: {id: 'email', type: 'text', 'aria-describedby': 'email-desc'},
      },
    },
  },
  {
    name: 'required',
    props: {label: 'Email', inputID: 'email', isRequired: true},
    slots: {default: {tag: 'input', attrs: {id: 'email', type: 'text'}}},
  },
  {
    name: 'optional',
    props: {label: 'Email', inputID: 'email', isOptional: true},
    slots: {default: {tag: 'input', attrs: {id: 'email', type: 'text'}}},
  },
  {
    name: 'optional-and-required',
    props: {
      label: 'Email',
      inputID: 'email',
      isOptional: true,
      isRequired: true,
    },
    slots: {default: {tag: 'input', attrs: {id: 'email', type: 'text'}}},
  },
  {
    name: 'disabled',
    props: {label: 'Email', inputID: 'email', isDisabled: true},
    slots: {
      default: {tag: 'input', attrs: {id: 'email', type: 'text', disabled: true}},
    },
  },
  {
    name: 'label-hidden',
    props: {label: 'Email', inputID: 'email', isLabelHidden: true},
    slots: {default: {tag: 'input', attrs: {id: 'email', type: 'text'}}},
  },
  {
    name: 'label-hidden-description',
    props: {
      label: 'Email',
      inputID: 'email',
      isLabelHidden: true,
      description: 'Hidden description',
      descriptionID: 'email-desc',
    },
    slots: {
      default: {
        tag: 'input',
        attrs: {id: 'email', type: 'text', 'aria-describedby': 'email-desc'},
      },
    },
  },
  {
    name: 'label-icon',
    props: {label: 'Search', inputID: 'search', labelIcon: 'search'},
    slots: {default: {tag: 'input', attrs: {id: 'search', type: 'search'}}},
  },
  {
    // labelTooltip：官方 FieldLabel 渲染 InfoTip（Tooltip/Layer）；关闭态层只输出
    // 惰性 `<template>` + 悬空 `aria-describedby`。`normalize.mjs` 现按出现顺序
    // 归一化悬空引用后两侧可比（React `_R_*` ≡ Vue `v-*`）。
    name: 'label-tooltip',
    props: {label: 'Email', inputID: 'email', labelTooltip: 'We never share your email'},
    slots: {default: {tag: 'input', attrs: {id: 'email', type: 'text'}}},
  },
  {
    name: 'label-tooltip-required',
    props: {
      label: 'Email',
      inputID: 'email',
      labelTooltip: 'We never share your email',
      isRequired: true,
    },
    slots: {default: {tag: 'input', attrs: {id: 'email', type: 'text'}}},
  },
  {
    name: 'group-label',
    props: {
      label: 'Notifications',
      inputID: 'notifications',
      labelID: 'notifications-label',
      isGroupLabel: true,
      isRequired: true,
    },
    slots: {
      default: {
        tag: 'div',
        attrs: {role: 'group', 'aria-labelledby': 'notifications-label'},
        slots: {default: 'Group controls'},
      },
    },
  },
  {
    name: 'status-attached',
    props: {label: 'Email', inputID: 'email', status: statusError},
    slots: {
      default: {
        tag: 'input',
        attrs: {
          id: 'email',
          type: 'text',
          'aria-describedby': 'email-status',
        },
      },
    },
  },
  {
    name: 'status-attached-warning',
    props: {
      label: 'Email',
      inputID: 'email',
      status: {type: statusWarning, message: 'This will be visible to others'},
    },
    slots: {default: {tag: 'input', attrs: {id: 'email', type: 'text'}}},
  },
  {
    name: 'status-detached',
    props: {
      label: 'Email',
      inputID: 'email',
      status: statusError,
      statusVariant: 'detached',
    },
    slots: {default: {tag: 'input', attrs: {id: 'email', type: 'text'}}},
  },
  {
    name: 'status-detached-success',
    props: {
      label: 'Email',
      inputID: 'email',
      status: {type: 'success', message: 'Saved'},
      statusVariant: 'detached',
    },
    slots: {default: {tag: 'input', attrs: {id: 'email', type: 'text'}}},
  },
  {
    name: 'status-tooltip',
    props: {
      label: 'Email',
      inputID: 'email',
      status: statusError,
      statusVariant: 'tooltip',
    },
    slots: {default: {tag: 'input', attrs: {id: 'email', type: 'text'}}},
  },
  {
    name: 'status-explicit-message-id',
    props: {
      label: 'Email',
      inputID: 'email',
      status: {type: 'error', message: 'Invalid', messageID: 'custom-status'},
    },
    slots: {
      default: {
        tag: 'input',
        attrs: {
          id: 'email',
          type: 'text',
          'aria-describedby': 'custom-status',
        },
      },
    },
  },
  {
    name: 'status-without-message',
    props: {
      label: 'Email',
      inputID: 'email',
      status: {type: 'error'},
    },
    slots: {default: {tag: 'input', attrs: {id: 'email', type: 'text'}}},
  },
  {
    name: 'width-number',
    props: {label: 'Width', inputID: 'width', width: 200},
    slots: {default: {tag: 'input', attrs: {id: 'width', type: 'text'}}},
  },
  {
    name: 'width-percent',
    props: {label: 'Width', inputID: 'width', width: '100%'},
    slots: {default: {tag: 'input', attrs: {id: 'width', type: 'text'}}},
  },
  {
    name: 'width-rem',
    props: {label: 'Width', inputID: 'width', width: '20rem'},
    slots: {default: {tag: 'input', attrs: {id: 'width', type: 'text'}}},
  },
  {
    name: 'required-description-status',
    props: {
      label: 'Email',
      inputID: 'email',
      isRequired: true,
      description: 'Full description',
      descriptionID: 'email-desc',
      status: statusError,
    },
    slots: {default: {tag: 'input', attrs: {id: 'email', type: 'text'}}},
  },
];
