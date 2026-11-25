// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/SideNav/SideNavCollapseButton.tsx（类型部分）

import type {XStyle} from '../../utils';
import type {ButtonContent, ButtonSize} from '../Button';
import type {Ref} from 'vue';
import type {SideNavControlledCollapsible, SideNavImperativeCollapseHandle} from './sideNavContexts';

/** 官方 `SideNavCollapseButtonProps` 的 Vue 映射。 */
export interface SideNavCollapseButtonProps {
  /** 自定义按钮内容（图标）。 */
  children?: ButtonContent;
  /** 显式 label，覆盖 catalog 的 `@astryx.sideNavCollapseButton.collapseSidebar` / `expandSidebar`。 */
  label?: string;
  /** 按钮尺寸（官方默认继承 Button 默认 `sm`）。 */
  size?: ButtonSize;
  /** 官方受控折叠配置（按钮在 SideNav 外时使用）。 */
  collapsible?: SideNavControlledCollapsible;
  /** 官方命令式 handle。 */
  handleRef?:
    | Readonly<Ref<SideNavImperativeCollapseHandle | null>>
    | {readonly current: SideNavImperativeCollapseHandle | null};
  /** 普通 CSS 属性对象（ADR-5）。 */
  xstyle?: XStyle;
  onClick?: (event: MouseEvent) => void;
}
