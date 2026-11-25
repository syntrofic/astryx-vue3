// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/motion/uikit/switch.ts（174 行，数值逐字）

/**
 * @file uikit/switch.ts
 * @input springs 表实测的 switch travel（springs.ts）
 * @output `switchControl`：UISwitch 的几何、Liquid Glass 拇指与轨道颜色的
 *   spring、拖拽橡皮筋与 flip 距离、松手时序；`registerSwitchTable`
 * @position UIKit 常量表的 switch 域（motion/uikit）
 *
 * 数值是 iOS 26.2 上 UISwitch 的实测（iOS 26.2 模拟器 UIKit host app）。
 * 长度单位 pt（= CSS px）。每个值的 `@source` 见官方源文件。
 */

import {registerMotionTable} from '../roles';
import {SWITCH_THUMB_MOVE_SPRING} from './springs';

/** iOS 26.2 的 UISwitch（几何 + spring + 阈值）。 */
export const switchControl = {
  /** 控件尺寸（宽 × 高）：轨道。 */
  trackSize: [63, 28],
  /** 静止拇指尺寸（宽 × 高），从轨道上/下/近端等距内缩；off/on 不变。 */
  thumbSize: [37, 24],
  /** 手指下抬升后的拇指尺寸（以其中心放大，超出轨道，按住期间保持）。 */
  liftedThumbSize: [58, 38.333],
  /** 抬升：拇指放大、白色填充淡出、玻璃淡入（同一个 spring 驱动三者）。 */
  lift: {response: 0.23, dampingRatio: 0.55},
  /** 松手后的回弹：拇指缩回 `thumbSize`、白色填充回到玻璃之上。 */
  settle: {response: 0.5, dampingRatio: 0.7},
  /** 抬升开始后至少这么久才进入回弹，ms。 */
  minimumLiftMs: 235,
  /** 松手 / 程序化变化后拇指移向提交端的 spring，从拇指自身速度开始。 */
  travel: SWITCH_THUMB_MOVE_SPRING,
  /** 拖拽期间拇指追手指：每次移动用这个 spring 重定向到手指位置（两端外橡皮筋）。 */
  tracking: {response: 0.36, dampingRatio: 1},
  /** 越过两端的拖拽橡皮筋：UIScrollView 的 `(1 − 1/(x·c/d + 1))·d`，c 与 d 单位 pt。 */
  rubberBand: {coefficient: 0.55, dimension: 12},
  /** 拖拽按手指（不是拇指）翻转：离落点这么远即显示另一侧（track width − thumb width）。 */
  flipDistance: 26,
  /** 轨道颜色打开：well 以临界阻尼滑入，从 flip 时开始。 */
  wellOn: {mass: 1, stiffness: 85.37720070146501, damping: 18.47995678582231},
  /** 轨道颜色关闭：well 滑回，更快。 */
  wellOff: {mass: 1, stiffness: 246.74011002723395, damping: 31.41592653589793},
  /** 抬升镜片的投影：y 偏移、半径（pt）、黑色 alpha；静止为 0。 */
  liftedShadow: [7, 3, 0.12],
  /** UISwitch 在 tap / hold / drag 上都不振（无 haptic）。 */
  haptic: 'none',
} as const;

/**
 * 把 switch 表的 motion role 注册为内部角色（幂等）。Switch 的触摸表现在第一次
 * 动画前调用一次。
 */
export function registerSwitchTable(): void {
  registerMotionTable('switchControl', switchControl, {
    roles: [
      'lift',
      'settle',
      'travel',
      'tracking',
      'wellOn',
      'wellOff',
      'minimumLiftMs',
    ],
  });
}
