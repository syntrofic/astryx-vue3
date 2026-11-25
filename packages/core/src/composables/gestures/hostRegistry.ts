// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 `src/gestures/hostRegistry.ts`（26 行，逐行等价）。

/**
 * @file hostRegistry.ts
 * @input Documents, and the gesture host created for each
 * @output Exports gestureHosts: each document's gesture host, once something
 *   has asked getGestureHost for it, shared by every copy of Core
 * @position Shared by useGestureHost.ts, which creates and records the hosts,
 *   and code that only asks a host that already exists (pageHold.ts), which
 *   then imports nothing of the host itself.
 *
 * The registered key matches upstream `sharedKey('gestures/host', 1)`
 * byte-for-byte, so a page mixing copies joins one host per document.
 */

import {sharedWeakMap} from '../../utils/sharedRealm';
import type {GestureHost} from './useGestureHost';

/**
 * Each document's gesture host, recorded when getGestureHost creates it. The
 * map is registered, so a swizzled copy's gesture code joins the package's
 * host instead of starting a second one.
 */
export const gestureHosts = sharedWeakMap<Document, GestureHost>(
  'gestures/host',
  1,
);
