// Copyright (c) Meta Platforms, Inc. and affiliates.
// 内部辅助组件：把 render 函数插进模板（官方 React 里 renderContent/body 直接是
// 表达式，Vue 模板无法直接「渲染函数返回值」，用一个 renderless 组件承接）。

/**
 * @file ToastRender.ts
 * @input `render` 函数（返回 render 函数可接受的值）
 * @output 无额外 DOM 的渲染结果
 * @position Toast 私有；用于 body / endContent / renderContent 的内容型 props。
 */

import {defineComponent} from 'vue';
import type {PropType} from 'vue';

export const ToastRender = defineComponent({
  name: 'AstryxToastRender',
  props: {
    render: {
      type: Function as PropType<() => unknown>,
      required: true,
    },
  },
  setup(props) {
    return () => props.render();
  },
});

export default ToastRender;
