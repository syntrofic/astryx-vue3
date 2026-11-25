// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file index.ts
 * @input Section 组件 + 容器 padding 变量样式（container.css）
 * @output 对应官方 `src/Section/index.ts` 的导出集合
 * @position `@syntrofic/core/Section` 子路径入口。
 *
 * `container.css` 是官方 Section.tsx 从 `Layout/container.stylex.ts` +
 * `Layout/padding.stylex.ts` + `Layout/containerBlockBleed.stylex.ts` 引入的容器
 * padding 机制（不属 Section.tsx 自身 stylex，放 .vue 会被 parity:css 判为多余属性）。
 * 共享 Layout 模块补齐 container.stylex.ts 后应迁移过去（见 README §5）。
 */

import Section from './Section.vue';
import './container.css';

export {Section};
export type {SectionProps, SectionVariant, SectionVariantMap} from './Section.types';
