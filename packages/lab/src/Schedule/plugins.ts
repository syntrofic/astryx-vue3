// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, toRaw} from 'vue';
import {Button, ButtonGroup, DropdownMenu, DropdownMenuItem, Icon, IconButton, rtlStyles} from '@syntrofic/core';
import {useScheduleContext} from './context';
import type {SchedulePlugin, SchedulePluginPosition, ScheduleView, ScheduleViewBase} from './types';

export interface SchedulePaginationPluginOptions {position?: SchedulePluginPosition}
export interface ScheduleViewSelectorOption<View extends ScheduleViewBase = ScheduleView> {view: View; label: string}
export interface ScheduleViewSelectorPluginOptions<View extends ScheduleViewBase = ScheduleView> {
  onChangeView?: (view: View) => void;
  position?: SchedulePluginPosition;
}

function withControl(control: ReturnType<typeof h>, position: SchedulePluginPosition): SchedulePlugin {
  return {
    renderHeader: (start, center, end) => ({
      startContent: position === 'start' ? [start, control] : start,
      centerContent: center,
      endContent: position === 'end' ? [end, control] : end,
    }),
  };
}
const PaginationControls = defineComponent({
  setup() {
    const ctx = useScheduleContext();
    function arrow(icon: 'chevronLeft' | 'chevronRight', label: string, onClick: () => void) {
      return h(IconButton, {icon, label, onClick, size: 'sm'}, {icon: () =>
        h(Icon, {icon, size: 'sm', color: 'inherit', xstyle: rtlStyles.mirror}),
      });
    }
    return () => h(ButtonGroup, {label: 'Schedule pagination', size: 'sm'}, {default: () => [
      arrow('chevronLeft', ctx.previousDateLabel, ctx.onPreviousDate),
      h(Button, {label: 'Today', size: 'sm', onClick: ctx.onToday}),
      arrow('chevronRight', ctx.nextDateLabel, ctx.onNextDate),
    ]});
  },
});
export function useSchedulePaginationPlugin({position = 'start'}: SchedulePaginationPluginOptions = {}): SchedulePlugin {
  return {renderHeader(start, center, end) {
    const control = h(PaginationControls);
    return position === 'start'
      ? {startContent: [control, start], centerContent: center, endContent: end}
      : {startContent: start, centerContent: center, endContent: [end, control]};
  }};
}
export const defaultSchedulePlugins: readonly SchedulePlugin[] = [useSchedulePaginationPlugin()];

export function useScheduleViewSelectorPlugin<View extends ScheduleViewBase>(
  options: readonly ScheduleViewSelectorOption<View>[],
  {onChangeView, position = 'end'}: ScheduleViewSelectorPluginOptions<View> = {},
): SchedulePlugin {
  const Selector = defineComponent({
    setup() {
      const ctx = useScheduleContext();
      return () => {
        const currentView = toRaw(ctx.view);
        const selectedIndex = options.findIndex(option => toRaw(option.view) === currentView);
        return h(DropdownMenu, {
          button: {label: options[selectedIndex]?.label ?? 'View', size: 'sm', isDisabled: onChangeView == null},
          menuWidth: 160,
        }, {default: () => options.map((option, index) => h(DropdownMenuItem, {
          key: option.label, label: option.label, onClick: () => onChangeView?.(option.view),
          endContent: index === selectedIndex ? h(Icon, {icon: 'check', size: 'sm', color: 'primary'}) : undefined,
        }))});
      };
    },
  });
  return {renderHeader: (...content) => withControl(h(Selector), position).renderHeader!(...content)};
}
