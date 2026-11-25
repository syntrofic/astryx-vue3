// Copyright (c) Meta Platforms, Inc. and affiliates.

import type {Ref} from 'vue';
import {createLayerScopedContext} from '../components/Layer/layerScopedContext';

/** The pointers the nearest group's tracker paints on its marked actions. */
export const PressGroupContext = createLayerScopedContext<Readonly<Ref<readonly string[] | null>> | null>(
  'PressGroupContext',
  1,
  null,
);

/** Whether that group provides the touch hit area for this action. */
export const PressGroupBandContext = createLayerScopedContext<Readonly<Ref<boolean>> | null>(
  'PressGroupBandContext',
  1,
  null,
);
