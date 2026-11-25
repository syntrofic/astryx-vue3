// Copyright (c) Meta Platforms, Inc. and affiliates.

import {LAYER_VIEWPORT_INSET} from './layerPositioning';

const {spacing: _spacing, ...insets} = LAYER_VIEWPORT_INSET;
export const layerViewportInset = insets;
