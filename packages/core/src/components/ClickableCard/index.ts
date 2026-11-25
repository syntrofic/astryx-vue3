// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file index.ts
 * @input ClickableCard 组件 + 嵌套交互元素规则（clickableContainer.ts）
 * @output 对应官方 `src/ClickableCard/index.ts` 的导出集合：
 *   `ClickableCard`、`ClickableCardProps`
 * @position `@syntrofic/core/ClickableCard` 子路径入口。
 */

import ClickableCard from './ClickableCard.vue';
import './pressOverlay.css';

export type {ClickableCardProps} from './ClickableCard.types';

export {ClickableCard};
