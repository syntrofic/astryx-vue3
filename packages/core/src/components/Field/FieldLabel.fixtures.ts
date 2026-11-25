// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file FieldLabel.fixtures.ts
 * @output `fixtures` —— parity:dom 的输入（React 官方 / Vue 版共用同一份）
 * @position L2 一致性校验数据：覆盖 label 元素 / group label / description /
 *   hidden / required / optional / disabled / icon。
 *
 * `labelTooltip` 分支已接入真实 `components/InfoTip`（Tooltip + Layer），
 * 因此进入 fixtures：普通 / 带 description / 隐藏 label 三种。
 */

import type {FixtureNode} from './Field.fixtures';

export interface FieldLabelFixture {
  name: string;
  props: {
    label: string;
    inputID: string;
    labelID?: string;
    isGroupLabel?: boolean;
    isLabelHidden?: boolean;
    isDisabled?: boolean;
    isOptional?: boolean;
    isRequired?: boolean;
    labelIcon?: string;
    labelTooltip?: string;
    description?: string;
    descriptionID?: string;
  };
  slots?: {default?: FixtureNode | FixtureNode[]};
}

export const fixtures: readonly FieldLabelFixture[] = [
  {
    name: 'default',
    props: {label: 'Email', inputID: 'email'},
  },
  {
    name: 'label-id',
    props: {label: 'Email', inputID: 'email', labelID: 'email-label'},
  },
  {
    name: 'group-label',
    props: {
      label: 'Notifications',
      inputID: 'notifications',
      labelID: 'notifications-label',
      isGroupLabel: true,
    },
  },
  {
    name: 'hidden',
    props: {label: 'Email', inputID: 'email', isLabelHidden: true},
  },
  {
    name: 'disabled',
    props: {label: 'Email', inputID: 'email', isDisabled: true},
  },
  {
    name: 'required',
    props: {label: 'Email', inputID: 'email', isRequired: true},
  },
  {
    name: 'optional',
    props: {label: 'Email', inputID: 'email', isOptional: true},
  },
  {
    name: 'label-icon',
    props: {label: 'Search', inputID: 'search', labelIcon: 'search'},
  },
  {
    name: 'description',
    props: {
      label: 'Email',
      inputID: 'email',
      description: 'We will never share your email',
      descriptionID: 'email-desc',
    },
  },
  {
    name: 'description-hidden',
    props: {
      label: 'Email',
      inputID: 'email',
      description: 'Hidden description',
      descriptionID: 'email-desc',
      isLabelHidden: true,
    },
  },
  {
    name: 'description-required-disabled',
    props: {
      label: 'Email',
      inputID: 'email',
      description: 'Required and disabled',
      descriptionID: 'email-desc',
      isRequired: true,
      isDisabled: true,
    },
  },
  {
    name: 'label-tooltip',
    props: {
      label: 'Email',
      inputID: 'email',
      labelTooltip: 'We only use it for receipts.',
    },
  },
  {
    name: 'label-tooltip-description',
    props: {
      label: 'Email',
      inputID: 'email',
      labelTooltip: 'We only use it for receipts.',
      description: 'Never shared',
      descriptionID: 'email-desc',
    },
  },
  {
    name: 'label-tooltip-hidden',
    props: {
      label: 'Email',
      inputID: 'email',
      labelTooltip: 'Hidden help',
      isLabelHidden: true,
    },
  },
  {
    name: 'group-label-description',
    props: {
      label: 'Notifications',
      inputID: 'notifications',
      labelID: 'notifications-label',
      isGroupLabel: true,
      description: 'Choose what to receive',
      descriptionID: 'notifications-desc',
    },
  },
];
