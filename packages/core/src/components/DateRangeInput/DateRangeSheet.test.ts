// Copyright (c) Meta Platforms, Inc. and affiliates.
import {afterEach, describe, expect, it, vi} from 'vitest';
import {nextTick} from 'vue';
import {mount, type VueWrapper} from '@vue/test-utils';
import {publishScrollGeometry} from '../../composables/scrollGeometrySubscriptions';
import {DEFAULT_COMPACT_DEFINITION} from '../../theme/themeAdaptations';
import {createMonthModel} from '../DateInput';
import DateRangeInput from './DateRangeInput.vue';
import type {DateRange, DateRangeInputProps} from './DateRangeInput.types';
import {listRowStarts, monthAtListRow, weekRowsInRange} from './rangeMonthLayout';

const JANUARY: DateRange = {start: '2026-01-01', end: '2026-01-31'};
const wrappers: VueWrapper[] = [];
const trigger = '.astryx-date-range-input__trigger';
const apply = '.astryx-date-range-input__sheet-footer button';
const day = (date: string) => 'button[data-date="' + date + '"]';
const active = () => document.activeElement?.getAttribute('data-date');

afterEach(() => {
  while (wrappers.length) wrappers.pop()!.unmount();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
});

async function openSheet(compact: boolean, props: Partial<DateRangeInputProps> = {}) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query === '(pointer: coarse)' || (compact && query === DEFAULT_COMPACT_DEFINITION.query),
    media: query, addEventListener() {}, removeEventListener() {},
  }));
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(600);
  vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(500);
  const rect = Element.prototype.getBoundingClientRect;
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    if (this.classList.contains('astryx-date-range-input__vertical-list')) {
      const offset = this.closest('.astryx-bottom-sheet__body')?.scrollTop ?? 0;
      return new DOMRect(0, -offset, 600, 0);
    }
    return rect.call(this);
  });
  const wrapper = mount(DateRangeInput, {
    props: {label: 'Trip dates', value: JANUARY, ...props},
    attachTo: document.body,
  });
  wrappers.push(wrapper);
  await nextTick();
  await wrapper.get(trigger).trigger('click');
  await vi.dynamicImportSettled();
  await nextTick();
  return wrapper;
}

describe('date range sheet month layout', () => {
  it('uses exact week rows, day-of-week offsets and half-week title pitches', () => {
    const model = createMonthModel('gregory');
    const start = model.indexOf({year: 2026, month: 1, day: 1});
    const weeks = weekRowsInRange(model, start, start + 2, 0);
    expect(Array.from(weeks)).toEqual([5, 4, 5]);
    expect(Array.from(weekRowsInRange(model, start, start + 2, 1))).toEqual([5, 5, 6]);
    const starts = listRowStarts(weeks, 3, 2);
    expect(Array.from(starts)).toEqual([0, 13, 24, 37]);
    expect([-1, 0, 12, 13, 23, 24, 37].map(row => monthAtListRow(starts, row)))
      .toEqual([0, 0, 0, 1, 1, 2, 2]);
    expect(weekRowsInRange(model, start, start - 1, 0)).toHaveLength(0);
  });

  it('defaults to a vertical sheet on compact coarse pointers, with one sticky weekday row and named grids', async () => {
    const wrapper = await openSheet(true, {weekStartsOn: 'mon'});
    const header = wrapper.get('.astryx-date-range-input__weekday-row');
    expect(header.attributes('aria-hidden')).toBe('true');
    expect(header.findAll('.astryx-date-range-input__weekday')).toHaveLength(7);
    expect(header.text()).toMatch(/^Mo/);
    expect(wrapper.get(day('2026-01-03')).attributes('aria-label')).toContain('January');
    const grid = wrapper.get('[role="grid"][aria-label="January 2026"]');
    expect(grid.findAll('[role="columnheader"]')).toHaveLength(7);
    expect(grid.findAll('.astryx-calendar__day-name--hidden')).toHaveLength(7);
    expect(grid.findAll('[role="row"]')).toHaveLength(6);
    expect(wrapper.findAll('[role="grid"]').length).toBeLessThan(7);
    expect(wrapper.find('.astryx-date-range-input__horizontal-list').exists()).toBe(false);
    expect(wrapper.get('.astryx-bottom-sheet__body').element.scrollTop).toBeGreaterThan(10000);
  }, 15_000); // Includes the cold transform of the lazy sheet and calendar.

  it('retains a focused month while vertical scrolling and releases it after focus leaves', async () => {
    const wrapper = await openSheet(true);
    const picked = wrapper.get(day('2026-01-07')).element as HTMLElement;
    picked.focus();
    const body = wrapper.get('.astryx-bottom-sheet__body').element as HTMLElement;
    body.scrollTop = 200;
    publishScrollGeometry(body);
    await nextTick();
    expect(picked.isConnected).toBe(true);
    expect(active()).toBe('2026-01-07');
    expect(wrapper.findAll('[role="grid"]').length).toBeLessThan(7);
    (wrapper.get(apply).element as HTMLElement).focus();
    await nextTick();
    expect(picked.isConnected).toBe(false);
  });

  it('shows two columns with overscan, scrolls horizontally and keeps the focused day mounted', async () => {
    const wrapper = await openSheet(false);
    const scroller = wrapper.get('.astryx-date-range-input__horizontal-list');
    const element = scroller.element as HTMLElement;
    expect(element.scrollLeft).toBe(600 * 312);
    expect(wrapper.findAll('[role="grid"]')).toHaveLength(4);
    expect(wrapper.find('.astryx-date-range-input__weekday-row').exists()).toBe(false);
    const selected = wrapper.get(day('2026-01-19')).element as HTMLElement;
    selected.focus();
    element.scrollLeft += 12 * 312;
    element.dispatchEvent(new Event('scroll'));
    await nextTick();
    expect(element.scrollLeft).toBe(612 * 312);
    expect(wrapper.findAll('[role="grid"]').map(grid => grid.attributes('aria-label'))).toContain('January 2027');
    expect(selected.isConnected).toBe(true);
    expect(wrapper.findAll('[role="grid"]')).toHaveLength(5);
    (wrapper.get(apply).element as HTMLElement).focus();
    await nextTick();
    expect(selected.isConnected).toBe(false);
  });

  it.each([true, false])('navigates across months and years, restoring focus with compact=%s', async compact => {
    const wrapper = await openSheet(compact);
    const button = wrapper.get(day('2026-01-31'));
    (button.element as HTMLElement).focus();
    await button.trigger('keydown', {key: 'PageDown'});
    await nextTick();
    expect(active()).toBe('2026-02-28');
    await wrapper.get(day('2026-02-28')).trigger('keydown', {key: 'PageUp', shiftKey: true});
    await nextTick();
    expect(active()).toBe('2025-02-28');
    await wrapper.get(day('2025-02-28')).trigger('keydown', {key: 'ArrowRight'});
    await nextTick();
    expect(active()).toBe('2025-03-01');
  });

  it('uses the draft anchor for day bounds, clears it on Escape, and accepts a cross-month range', async () => {
    const wrapper = await openSheet(true, {minRangeSpan: 3, maxRangeSpan: 7});
    const start = wrapper.get(day('2026-01-30'));
    await start.trigger('click');
    expect(wrapper.get(day('2026-01-31')).attributes('aria-disabled')).toBe('true');
    expect(wrapper.get(day('2026-02-06')).attributes('aria-disabled')).toBe('true');
    expect(wrapper.get(apply).attributes('aria-disabled')).toBe('true');
    await wrapper.get(apply).trigger('keydown', {key: 'Escape'});
    expect(wrapper.get(trigger).attributes('aria-expanded')).toBe('true');
    expect(wrapper.get(apply).attributes('aria-disabled')).toBeUndefined();
    await start.trigger('click');
    await start.trigger('click');
    expect(wrapper.get(apply).attributes('aria-disabled')).toBeUndefined();
    await start.trigger('click');
    const end = wrapper.get(day('2026-02-02'));
    await end.trigger('mouseenter');
    expect(wrapper.findAll('.astryx-calendar-range-preview').length).toBeGreaterThan(0);
    await end.trigger('click');
    expect(wrapper.emitted('change')).toBeUndefined();
    await wrapper.get(apply).trigger('click');
    expect(wrapper.emitted('change')).toEqual([[{start: '2026-01-30', end: '2026-02-02'}]]);
  });

  it('disables invalid presets, blocks Apply during loading, and closes an unchanged draft without emitting', async () => {
    const wrapper = await openSheet(false, {
      min: '2026-01-01', max: '2026-02-28',
      presets: [
        {label: 'January', getRange: () => JANUARY},
        {label: 'March', getRange: () => ({start: '2026-03-01', end: '2026-03-07'})},
      ],
    });
    const presets = wrapper.findAll('.astryx-date-range-input__preset-row button');
    expect(presets[0]!.attributes('aria-current')).toBe('true');
    expect(presets[1]!.attributes('aria-disabled')).toBe('true');
    await presets[1]!.trigger('click');
    await wrapper.setProps({isLoading: true});
    await wrapper.get(apply).trigger('click');
    expect(wrapper.get(trigger).attributes('aria-expanded')).toBe('true');
    await wrapper.setProps({isLoading: false});
    await wrapper.get(apply).trigger('click');
    expect(wrapper.get(trigger).attributes('aria-expanded')).toBe('false');
    expect(wrapper.emitted('change')).toBeUndefined();
  });
});
