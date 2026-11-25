// Copyright (c) Meta Platforms, Inc. and affiliates.

import {sharedWeakMap} from '../../utils/sharedRealm';
import type {GestureHost} from './useGestureHost';

export const gestureHosts = sharedWeakMap<Document, GestureHost>(
  'gestures/vue-host-registry/hosts',
  1,
);
