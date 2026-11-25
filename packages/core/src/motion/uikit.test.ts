// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file uikit.test.ts
 * @input motion/uikit 的全部常量表
 * @output 数值对照（官方实测值的抽样）、跨表一致性（gestures ↔ longPress/scroll/
 *   timing.press）、role 注册与幂等、表结构完整性
 */

import {afterEach, describe, expect, it} from 'vitest';
import {__resetMotionRolesForTest, listMotionRoles, motionRole} from './roles';
import {UIKIT_GESTURES, UIKIT_PRESS, UIKIT_LONG_PRESS, UIKIT_PAN} from './uikit/gestures';
import {LONG_PRESS_DURATION_MS, LONG_PRESS_ALLOWABLE_MOVEMENT_PX} from './uikit/longPress';
import {DELAYS_CONTENT_TOUCHES_MS, registerScrollTable, scroll} from './uikit/scroll';
import {paging, registerPagingTable} from './uikit/paging';
import {picker, registerPickerTable} from './uikit/picker';
import {progressBar, registerProgressBarTable} from './uikit/progressBar';
import {segmentedControl, registerSegmentedTable} from './uikit/segmented';
import {switchControl, registerSwitchTable} from './uikit/switch';
import {slider} from './uikit/slider';
import {sheet} from './uikit/sheet';
import {swipeActions} from './uikit/swipeActions';
import {zoomMedia, registerZoomMediaTable} from './uikit/zoomMedia';
import {navigation, registerNavigationTable} from './uikit/navigation';
import {reorder} from './uikit/reorder';
import {registerTimingTable, timing, press} from './uikit/timing';
import {UIKIT_TAP, UIKIT_VELOCITY, HAPTIC_FEEDBACK_KINDS, HAPTIC_VIBRATION_PATTERNS} from './uikit/gestures';

afterEach(() => {
  __resetMotionRolesForTest();
});

describe('uikit 数值（抽样对照官方实测）', () => {
  it('scroll / paging / sheet / slider', () => {
    expect(scroll.decelerationRate.normal).toBe(0.998);
    expect(scroll.decelerationRate.fast).toBe(0.99);
    expect(scroll.rubberBand.coefficient).toBe(0.55);
    expect(DELAYS_CONTENT_TOUCHES_MS).toBe(150);
    expect(paging.integrator.springPull).toBe(0.000284858);
    expect(paging.integrator.friction).toBe(0.970815);
    expect(paging.integrator.stepsPerSecond).toBe(960);
    expect(paging.release.advanceSpeed).toBe(300);
    expect(sheet.release.fastSpeed).toBe(1008);
    expect(sheet.release.projectionSeconds).toBe(0.1);
    expect(slider.liftScale).toBe(1.55);
    expect(slider.releaseProjectionRate).toBe(0.996);
  });

  it('paging / picker / reorder / navigation', () => {
    expect(picker.geometry.rowHeight).toBe(32);
    expect(picker.tapSpin.durationMs).toBe(300);
    expect(reorder.autoscroll.tickMs).toBe(20);
    expect(reorder.claim.delayMs).toBe(scroll.delaysContentTouchesMs);
    expect(reorder.claim.allowableMovement).toBe(UIKIT_GESTURES.pan.hysteresis.value);
    expect(navigation.pushVelocity).toBe(8.773);
    expect(navigation.interactivePopFinishThreshold).toBe(0.5);
    expect(swipeActions.claim).toBe(8);
    expect(swipeActions.hysteresis).toBe(25);
    expect(zoomMedia.dismiss.cancelTravel).toBe(10);
    expect(zoomMedia.viewer.pageGap).toBe(40);
    expect(segmentedControl.selectionSpring).toEqual({response: 0.4, dampingRatio: 0.85});
    expect(switchControl.travel).toEqual({response: 0.3, dampingRatio: 1});
    expect(progressBar.fillTrackMs).toBe(1000);
  });

  it('手势阈值单位与跨表一致', () => {
    expect(UIKIT_PAN.hysteresis).toEqual({value: 10, unit: 'px'});
    expect(UIKIT_LONG_PRESS.minimumPressDuration.value).toBe(
      LONG_PRESS_DURATION_MS,
    );
    expect(UIKIT_LONG_PRESS.allowableMovement.value).toBe(
      LONG_PRESS_ALLOWABLE_MOVEMENT_PX,
    );
    expect(UIKIT_PRESS.contentTouchDelay.value).toBe(DELAYS_CONTENT_TOUCHES_MS);
    expect(UIKIT_PRESS.contentTouchDelay.value).toBe(press.highlightOutMs - 50);
    expect(UIKIT_TAP.maximumIntervalBetweenTaps).toEqual({value: 350, unit: 'ms'});
    expect(UIKIT_VELOCITY.currentWeight.value).toBe(0.2);
    expect(timing.stateChangeMs).toBe(250);
    expect(timing.curves.move).toEqual([0.42, 0, 0.58, 1]);
    expect(timing.reducedMotionCrossFadeMs).toBe(200);
  });

  it('haptic 表覆盖所有种类', () => {
    for (const kind of HAPTIC_FEEDBACK_KINDS) {
      expect(HAPTIC_VIBRATION_PATTERNS[kind].value.length).toBeGreaterThan(0);
    }
  });
});

describe('uikit 表的 role 注册', () => {
  it('注册 switch/segmented/picker/progress/timing 的 role', () => {
    registerSwitchTable();
    registerSegmentedTable();
    registerPickerTable();
    registerProgressBarTable();
    registerTimingTable();
    const ids = new Set(listMotionRoles().map(role => role.id));
    for (const id of [
      'switchControl.lift',
      'switchControl.travel',
      'switchControl.tracking',
      'segmented.selectionSpring',
      'segmented.lift',
      'picker.tapSpin.durationMs',
      'progress.fillTrackMs',
      'progress.curves.fill',
      'progress.reducedMotionPulseMs',
      'timing.stateChangeMs',
      'timing.curves.move',
    ]) {
      expect(ids.has(id), id).toBe(true);
    }
    // tracking 是跟手 fixed role、不是 curve。
    expect(motionRole('switchControl.tracking')?.kind).toBe('spring');
    expect(motionRole('progress.curves.fill')?.kind).toBe('curve');
  });

  it('table 注册幂等', () => {
    registerScrollTable();
    registerPagingTable();
    registerNavigationTable();
    registerZoomMediaTable();
    const after = listMotionRoles().length;
    // 再次注册同一批表不新增 role（zoomMedia 的两个 role 已在上一步注册）。
    registerScrollTable();
    registerPagingTable();
    registerNavigationTable();
    registerZoomMediaTable();
    expect(listMotionRoles().length).toBe(after);
  });
});
