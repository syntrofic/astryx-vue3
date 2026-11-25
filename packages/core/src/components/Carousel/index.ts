// Copyright (c) Meta Platforms, Inc. and affiliates.
// 对应 @astryxdesign/core@0.7.17 src/Carousel/index.ts，沿用 Vue 入口的分页导出。

/**
 * @file Carousel 模块入口
 * @position `@syntrofic/core/Carousel` 子路径。分页也可通过 `@syntrofic/core/SnapPaging` 导入。
 */

export {default as Carousel} from './Carousel.vue';
export type {
  CarouselConsumerStyle,
  CarouselHandle,
  CarouselHandleRef,
  CarouselProps,
} from './Carousel.types';

export {useSnapPaging} from './useSnapPaging';
export type {SnapPaging, SnapPagingOptions} from './snapPagingValue';
