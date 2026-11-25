// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file index.ts
 * @input Card 组件 + 容器 padding/圆角机制（container.css）
 * @output 对应官方 `src/Card/index.ts` 的导出集合：
 *   `Card`、`CardProps`、`CardVariant`、`SizeValue`、`CardVariantMap`
 * @position `@syntrofic/core/Card` 子路径入口。
 *
 * `container.css` 是官方 Card.tsx 从 `Layout/container.stylex.ts` +
 * `Layout/containerBlockBleed.stylex.ts` + `Layout/containerCorners.stylex.ts`
 * 引入的容器机制（不属 Card.tsx 自身 stylex，放 .vue 会被 parity:css 判为
 * 多余属性）。共享 Layout 模块补齐后应迁移过去（见 README §5）。
 *
 * 官方 0.7.17 没有 CardHeader/CardBody/CardFooter 复合子组件，本模块不产出
 * 命名空间挂载；header/content/footer 结构由 Layout 家族承担。
 */

import Card from './Card.vue';
import './container.css';

/** 可扩展变体映射（主题可通过模块增强追加变体）。 */
export type {CardVariantMap} from './Card.types';
export type {CardProps, CardVariant, SizeValue} from './Card.types';

export {Card};
