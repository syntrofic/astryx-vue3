// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Field/fieldStatusPlacement.ts（18 行）

/**
 * @file fieldStatusPlacement.ts
 * @input FieldStatusVariantMap
 * @output FieldStatusPlacement —— 字段控件展示状态消息的位置
 * @position Field 家族类型：所有字段控件的 `statusVariant`。
 *
 * A field control places its status message as a FieldStatus variant, or under
 * `'tooltip'`, which the Field family consumes before rendering FieldStatus and
 * shows through the control's on-field status icon.
 */

import type {FieldStatusVariantMap} from '../FieldStatus';

export type FieldStatusPlacement = keyof FieldStatusVariantMap | 'tooltip';
