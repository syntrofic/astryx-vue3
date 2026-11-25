// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {CSSProperties} from 'vue';
import type {XStyle} from '@syntrofic/core';
import type {Instant, ScheduleCategory, ScheduleEventSource, SchedulePlugin, ScheduleView, ScheduleViewOptions} from './types';

export interface ScheduleProps<Options extends ScheduleViewOptions = ScheduleViewOptions> {
  view: ScheduleView<Options>;
  events: ScheduleEventSource;
  categories?: readonly ScheduleCategory[];
  date: Instant;
  focusDate?: Instant;
  onChangeDate?: (date: Instant) => void;
  timezoneID?: string;
  plugins?: readonly SchedulePlugin[];
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  xstyle?: XStyle;
  className?: string;
  style?: CSSProperties;
}
