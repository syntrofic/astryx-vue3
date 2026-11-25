// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/motion/uikit/zoomMedia.ts（172 行，数值逐字）

/**
 * @file uikit/zoomMedia.ts
 * @input motion 注册表
 * @output `zoomMedia`（照片查看器的 UIScrollView 缩放：越过缩放极限的让位、
 *   Photos 的双击/最大缩放/页间距/下滑关闭）与 `registerZoomMediaTable`
 *   （关闭的两个 spring 成为 motion role）
 * @position UIKit 常量表的 zoomMedia 域（motion/uikit）；Lightbox 的缩放舞台读取。
 */

import {registerMotionTable} from '../roles';

export const zoomMedia = {
  overshoot: {
    /**
     * 越过缩放极限的让位系数 f：超过最大 M 时读 M·(f − (f−1)·M÷s)，
     * 低于最小 m 时读 m÷(f − (f−1)·s÷m)，s 为 pinch 自身 scale。
     */
    limitFactor: 2,
  },
  viewer: {
    /** Photos 双击在适配尺寸时放大到填满舞台（aspect fill），再双击回适配尺寸。 */
    doubleTapZoom: 'aspectFill',
    /** 最大缩放 = 一个图像像素覆盖一个设备像素的缩放 × 该值（3000×2000 照片 14.93）。 */
    maxPixelZoomMultiple: 6,
    /** 翻页时照片间距，pt（pager stride = 屏宽 + 该值）。 */
    pageGap: 40,
  },
  dismiss: {
    /** 适配尺寸下向下拖时，中心跟手，按 1 − k·d² 缩小（d = 向下位移，pt）。 */
    scalePerTravelSquared: 4.91e-6,
    /** backdrop 按 1 − k·d² 淡出。 */
    backdropAlphaPerTravelSquared: 1.35e-5,
    /** 相邻照片与 chrome 在 `chromeFadeStart` 之后线性淡出：1 − k·(d − start)。 */
    chromeAlphaPerPoint: 0.00533,
    /** chrome 开始淡出的位移，pt。 */
    chromeFadeStart: 17.8,
    /** 提交点：投影位移回到起点该距离内则取消（向上释放同样取消）。 */
    cancelTravel: 10,
    /** 投影释放位移的减速率（UIScrollView normal，WWDC18 投影默认）。 */
    projectionRate: 0.998,
    /** 关闭的位置 spring（临界，response 约 0.21s）：照片沿它离开。 */
    dismissPositionSpring: {mass: 1, stiffness: 918.09, damping: 60.6},
    /** 关闭的尺寸/不透明度 spring（临界）。 */
    dismissSizeSpring: {mass: 1, stiffness: 947.14, damping: 61.55},
  },
} as const;

/** 注册关闭的两个 spring 为内部 motion role（幂等）。 */
export function registerZoomMediaTable(): void {
  registerMotionTable('zoomMedia', zoomMedia, {
    roles: ['dismiss.dismissPositionSpring', 'dismiss.dismissSizeSpring'],
  });
}

registerZoomMediaTable();
