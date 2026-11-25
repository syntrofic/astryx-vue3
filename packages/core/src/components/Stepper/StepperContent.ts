// Copyright (c) Meta Platforms, Inc. and affiliates.

import type {FunctionalComponent, VNodeChild} from 'vue';

export const StepperContent: FunctionalComponent<{value: VNodeChild}> = ({value}) => value;
StepperContent.props = ['value'];
