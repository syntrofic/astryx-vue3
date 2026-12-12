// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file index.ts
 * @input Card 组件 + 容器 padding/圆角机制（container.css）
 * @output 对应官方 `src/Card/index.ts` 的导出集合：
 *   `Card`、`CardProps`、`CardVariant`、`SizeValue`、`CardVariantMap`
 * @position `@syntrofic/core/Card` 子路径入口。
 *
 * Card/container.css 发布内边距与出血变量，Layout/containerCorners.css
 * 将 Card 和 Dialog 的主题圆角按逻辑方向提供给首尾全出血子元素。
 */

import Card from './Card.vue';
import './container.css';

/** 可扩展变体映射（主题可通过模块增强追加变体）。 */
export type {CardVariantMap} from './Card.types';
export type {CardProps, CardVariant, SizeValue} from './Card.types';

export {Card};
