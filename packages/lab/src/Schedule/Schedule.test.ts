// Copyright (c) Meta Platforms, Inc. and affiliates.
import {renderToString} from '@vue/server-renderer';
import {describe, expect, it, vi} from 'vitest';
import {createSSRApp, h, nextTick} from 'vue';
import Schedule from './Schedule.vue';
import {createScheduleMonthlyView} from './viewFactories';

describe('Schedule hydration', () => {
  it('hydrates the monthly view when Node and the browser format range spacing differently', async () => {
    const date = Date.UTC(2026, 9, 30);
    const createApp = () => createSSRApp({render: () => h(Schedule, {
      view: createScheduleMonthlyView(), events: [], date, focusDate: date, timezoneID: 'UTC',
    })});
    const container = document.createElement('div');
    const app = createApp();
    const warnings = vi.fn();
    app.config.warnHandler = warnings;
    const nativeFormatRange = Intl.DateTimeFormat.prototype.formatRange;
    let separator = '\u2009–\u2009';
    const formats = vi.spyOn(Intl.DateTimeFormat.prototype, 'formatRange').mockImplementation(function (this: Intl.DateTimeFormat, ...dates) {
      return nativeFormatRange.apply(this, dates).replace(/[ \u2009\u202f]+–[ \u2009\u202f]+/gu, separator);
    });
    try {
      container.innerHTML = await renderToString(createApp());
      document.body.append(container);
      const originalTable = container.querySelector('[role="table"]');
      expect(originalTable).not.toBeNull();
      expect(formats).toHaveBeenCalled();
      separator = ' – ';
      app.mount(container);
      await nextTick();
      expect(warnings.mock.calls.map(([message]) => message).filter(message => /hydration/i.test(message))).toEqual([]);
      expect(container.querySelector('[role="table"]')).toBe(originalTable);
    } finally {
      if (container.isConnected) app.unmount();
      container.remove();
      formats.mockRestore();
    }
  });
});
