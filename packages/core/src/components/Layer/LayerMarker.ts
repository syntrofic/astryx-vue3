// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Layer/useLayer.tsx 的 ContextLayerSlot 哨兵

/**
 * @file LayerMarker.ts
 * @input 无
 * @output 一个惰性的 `<template>` 哨兵元素组件，暴露 `el` 供 Layer.vue 读取父元素
 * @position Layer 内部：对应官方 ContextLayerSlot 里的 `<template ref={sentinelRef} />`。
 *
 * 官方在 context 模式的目标位置永久保留一个 inert `<template>` 标记：它既让 SSR
 * 与 hydration 的标记稳定（关闭状态下服务端只输出这个标记），又用它的父元素解析
 * 「层能否留在原位置」。Vue SFC 模板里的 `<template>` 是模板语法保留字，因此用
 * render 函数创建真正的 template 元素。
 */

import {createStaticVNode, defineComponent, getCurrentInstance} from 'vue';

export const LayerMarker = defineComponent({
  name: 'AstryxLayerMarker',
  setup(_props, {expose}) {
    const instance = getCurrentInstance();
    expose({
      get el() { return (instance?.subTree?.el ?? null) as HTMLTemplateElement | null; },
    });
    // Vue unwraps a template during element hydration as a Transition marker.
    // A static vnode keeps this intentional, empty HTML template in place.
    return () => createStaticVNode('<template></template>', 1);
  },
});
