// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file index.ts
 * @input SelectableCard 组件 + 按压叠加层 CSS
 * @output 对应官方 `src/SelectableCard/index.ts` 的导出集合：
 *   `SelectableCard`、`SelectableCardProps`
 * @position `@syntrofic/core/SelectableCard` 子路径入口。
 *
 * `pressOverlay.css` 是官方从 `utils/interactionOverlay.stylex.ts` 共享模块引入的
 * 触摸按压声明（pressedAlpha + keyframes），放独立 CSS 文件避免 parity:css 把
 * `animation-name` 判为多余属性（见文件头注释）。
 */

import SelectableCard from './SelectableCard.vue';
import './pressOverlay.css';

export type {SelectableCardProps, SelectableCardMemberProps} from './SelectableCard.types';

export {SelectableCard};
