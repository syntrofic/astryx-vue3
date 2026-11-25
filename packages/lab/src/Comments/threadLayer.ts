// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {InjectionKey} from 'vue';

/** Marks owned surfaces whose DOM lives outside the thread through Teleport. */
export const threadLayerClass: InjectionKey<string> = Symbol('comment-thread-layer-class');
