// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue equivalents of the 0.7.23 sentinel rearm, retry, and focus contracts.
import {afterEach, describe, expect, it, vi} from 'vitest';
import {flushPromises, mount} from '@vue/test-utils';
import {h, nextTick, shallowRef} from 'vue';
import Table from '../Table.vue';
import {useTableInfiniteScroll} from './misc';

type Row = {id: number};

function renderTable(onLoadMore: () => Promise<void>) {
  const observers: Observer[] = [];
  class Observer {
    constructor(private notify: (entries: {target: Element; isIntersecting: boolean}[]) => void) {}
    node?: Element;
    observe(node: Element) {
      if (!node.matches('.astryx-table__infinite-sentinel')) return;
      this.node = node;
      observers.push(this);
    }
    unobserve() {}
    disconnect = vi.fn();
    visible(isIntersecting: boolean) {
      this.notify([{target: this.node!, isIntersecting}]);
    }
  }
  vi.stubGlobal('IntersectionObserver', Observer);
  const more = shallowRef(true);
  const busy = shallowRef(false);
  const wrapper = mount({
    setup() {
      const loading = useTableInfiniteScroll<Row>({
        get hasMore() { return more.value; },
        get isLoading() { return busy.value; },
        onLoadMore,
      });
      return () => h(Table<Row>, {
        data: [{id: 1}], columns: [{key: 'id'}], plugins: {loading},
      });
    },
  }, {attachTo: document.body});
  return {
    wrapper, more, busy, observers,
    command: () => wrapper.get<HTMLButtonElement>('.astryx-table__infinite-command'),
    latest: () => observers.at(-1)!,
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  document.body.innerHTML = '';
});

describe('useTableInfiniteScroll', () => {
  it('awaits a new intersection and a cancellable task after a synchronously fulfilled batch', async () => {
    vi.useFakeTimers({toFake: ['setTimeout', 'clearTimeout']});
    const load = vi.fn<() => Promise<void>>()
      .mockResolvedValueOnce(undefined)
      .mockReturnValue(new Promise<void>(() => {}));
    const {wrapper, latest} = renderTable(load);
    try {
      const first = latest();
      first.visible(true);
      expect(first.disconnect).toHaveBeenCalled();
      first.visible(true);
      await flushPromises();
      expect(load).toHaveBeenCalledTimes(1);
      expect(latest()).not.toBe(first);
      latest().visible(true);
      expect(load).toHaveBeenCalledTimes(1);
      latest().visible(false);
      vi.advanceTimersByTime(0);
      expect(load).toHaveBeenCalledTimes(1);
      latest().visible(true);
      vi.advanceTimersByTime(0);
      expect(load).toHaveBeenCalledTimes(2);
    } finally {
      wrapper.unmount();
    }
  });

  it('pauses on failure and admits a manual retry while respecting caller-controlled loading', async () => {
    let complete!: () => void;
    const retry = new Promise<void>(resolve => { complete = resolve; });
    const load = vi.fn<() => Promise<void>>().mockRejectedValueOnce(new Error('offline')).mockReturnValue(retry);
    const {wrapper, latest, command, busy} = renderTable(load);
    try {
      const first = latest();
      first.visible(true);
      await flushPromises();
      first.visible(true);
      expect(latest()).toBe(first);
      expect(load).toHaveBeenCalledTimes(1);
      await command().trigger('click');
      busy.value = true;
      complete();
      await flushPromises();
      expect(command().attributes('aria-busy')).toBe('true');
      await command().trigger('click');
      expect(load).toHaveBeenCalledTimes(2);
      expect(latest()).toBe(first);
      busy.value = false;
      await nextTick();
      expect(latest()).not.toBe(first);
    } finally {
      wrapper.unmount();
    }
  });

  it('hands focus to the viewport at exhaustion and removes its temporary tab stop on blur', async () => {
    const {wrapper, command, more, latest} = renderTable(async () => {});
    try {
      const viewport = wrapper.get<HTMLElement>('.astryx-table-scroll-wrapper').element;
      const first = latest();
      command().element.focus();
      more.value = false;
      await flushPromises();
      expect(first.disconnect).toHaveBeenCalled();
      expect(document.activeElement).toBe(viewport);
      expect(viewport.getAttribute('tabindex')).toBe('-1');
      viewport.blur();
      expect(viewport.hasAttribute('tabindex')).toBe(false);
      expect(wrapper.find('.astryx-table__infinite-command').exists()).toBe(false);
    } finally {
      wrapper.unmount();
    }
  });
});
