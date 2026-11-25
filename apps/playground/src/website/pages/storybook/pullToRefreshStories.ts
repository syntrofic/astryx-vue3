// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, onScopeDispose, ref, type ComponentPublicInstance} from 'vue';
import {Button, List, ListItem, Spinner} from '@syntrofic/core';
import {REFRESH_REVEAL_VAR, useRefreshControl} from '@syntrofic/lab';
import type {Fixture} from './storyCatalog';

type Mode = 'InAScrollContainer' | 'Controlled' | 'ShortList';
const endEvent = 'refreshcontrol-story-end';
const band = {
  position: 'absolute', insetInline: '0', bottom: '100%', height: '100lvh', overflow: 'hidden', pointerEvents: 'none',
} as const;
const indicator = {
  position: 'absolute', insetInline: '0', bottom: '0', height: '60px',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
} as const;
const revealed = {opacity: `var(${REFRESH_REVEAL_VAR}, 0)`};

function story(name: Mode, rows = 40): Fixture {
  const controlled = name === 'Controlled';
  const shortList = name === 'ShortList';
  return {
    name, layout: 'fullscreen', props: {refreshMs: 1500, rows},
    fullscreenArgs: ['refreshMs', 'rows'],
    view: defineComponent({
      props: {refreshMs: {type: Number, default: 1500}, rows: {type: Number, default: rows}},
      setup(props) {
        const count = ref(0);
        const appRefreshing = ref(false);
        let disposed = false;
        let complete: (() => void) | undefined;
        let ownerWindow: Window | undefined;
        let timer: ReturnType<typeof setTimeout> | undefined;

        onScopeDispose(() => {
          disposed = true;
          complete?.();
        });
        async function onRefresh() {
          if (controlled) appRefreshing.value = true;
          await new Promise<void>(resolve => {
            const view = ownerWindow ?? window;
            const finish = () => {
              clearTimeout(timer);
              view.removeEventListener(endEvent, finish);
              complete = undefined;
              resolve();
            };
            complete = finish;
            if (props.refreshMs < 0) view.addEventListener(endEvent, finish, {once: true});
            else timer = setTimeout(finish, props.refreshMs);
          });
          if (!disposed) {
            count.value++;
            if (controlled) appRefreshing.value = false;
          }
        }
        const pull = useRefreshControl({
          onRefresh, isRefreshing: controlled ? appRefreshing : undefined, announce: 'Refreshing',
        });
        function attachContent(element: Element | ComponentPublicInstance | null) {
          const div = element as HTMLDivElement | null;
          ownerWindow = div?.ownerDocument.defaultView ?? undefined;
          pull.contentRef(div);
        }
        function attachIndicator(element: Element | ComponentPublicInstance | null) {
          pull.indicatorRef(element as HTMLDivElement | null);
        }

        function scroller() {
          return h('div', {
            'data-refresh-scroller': '', 'data-refresh-count': count.value,
            role: 'region', 'aria-label': 'Inbox', tabindex: 0,
            style: {height: '100%', overflowY: 'auto'},
          }, [
            h('div', {
              ref: attachContent, 'data-refresh-content': '', 'aria-busy': pull.isRefreshing.value || undefined,
              style: {position: 'relative', minHeight: shortList ? 'calc(100% + 1px)' : undefined},
            }, [
              h(List, {header: `Inbox (refreshed ${count.value} times)`}, {default: () =>
                Array.from({length: props.rows}, (_, index) => h(ListItem, {
                  key: index, label: `Message ${index + 1}`,
                  description: index === 0 ? `Refresh ${count.value}` : 'Pull down at the top to refresh',
                })),
              }),
              h('div', {style: band}, [
                h('div', {ref: attachIndicator, 'aria-hidden': true, style: indicator}, [
                  h('span', {style: revealed}, [h(Spinner, {
                    size: 'lg', shade: 'subtle',
                    label: shortList ? 'Pull to refresh' : `Updated ${count.value} times`,
                  })]),
                ]),
              ]),
            ]),
          ]);
        }

        return () => controlled
          ? h('div', {style: {height: '100dvh', display: 'flex', flexDirection: 'column'}}, [
              h('div', {style: {padding: '8px'}}, [
                h(Button, {label: 'Refresh', isDisabled: appRefreshing.value, onClick: pull.refresh}),
              ]),
              h('div', {style: {flex: '1', minHeight: 0}}, [scroller()]),
            ])
          : h('div', {style: {height: '100dvh'}}, [scroller()]);
      },
    }),
  };
}

const stories: readonly Fixture[] = [story('InAScrollContainer'), story('Controlled'), story('ShortList', 3)];
export default stories;
