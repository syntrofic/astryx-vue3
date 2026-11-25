// Copyright (c) Meta Platforms, Inc. and affiliates.

import {createSSRApp, defineComponent, h, onBeforeUnmount, ref, type App, type VNode} from 'vue';
import {Calendar} from '@syntrofic/core/Calendar';
import {DateInput} from '@syntrofic/core/DateInput';
import {DateTimeInput} from '@syntrofic/core/DateTimeInput';
import type {Fixture} from './storyCatalog';

function observeHydration(app: App, host: HTMLElement, report: (message: string) => void): void {
  const reportMismatch = (message: unknown) => {
    if (typeof message === 'string' && /hydration.{0,40}mismatch/i.test(message)) report(message);
  };
  app.config.warnHandler = reportMismatch;
  app.config.errorHandler = error => report(String(error));

  // Vue's host-level mismatch messages may have no current component.
  // Capture those for the synchronous hydration call and restore the console.
  const warn = console.warn;
  const error = console.error;
  console.warn = (...args: unknown[]) => {
    reportMismatch(args[0]);
    warn.apply(console, args);
  };
  console.error = (...args: unknown[]) => {
    reportMismatch(args[0]);
    error.apply(console, args);
  };
  try {
    app.mount(host);
  } finally {
    console.warn = warn;
    console.error = error;
  }
}

function story(name: string, render: () => VNode): Fixture {
  return {
    name,
    view: defineComponent({
      name: `CalendarHydration${name}`,
      setup() {
        const host = ref<HTMLElement | null>(null);
        const phase = ref<'idle' | 'server' | 'hydrated'>('idle');
        const rendering = ref(false);
        const errors = ref<string[]>([]);
        function createApp() {
          const app = createSSRApp({render});
          app.config.idPrefix = 'storybook-hydration';
          return app;
        }
        let hydrated: App | undefined;
        let disposed = false;

        function clearApp(): void {
          hydrated?.unmount();
          hydrated = undefined;
        }

        function report(message: string): void {
          if (!disposed && !errors.value.includes(message)) errors.value = [...errors.value, message];
        }

        async function serverRender(): Promise<void> {
          const target = host.value;
          if (!target || rendering.value) return;
          clearApp();
          phase.value = 'idle';
          errors.value = [];
          rendering.value = true;
          try {
            const {renderToString} = await import('vue/server-renderer');
            const markup = await renderToString(createApp());
            if (disposed || host.value !== target) return;
            target.innerHTML = markup;
            phase.value = 'server';
          } catch (error) {
            report(String(error));
          } finally {
            if (!disposed) rendering.value = false;
          }
        }

        function hydrate(): void {
          const target = host.value;
          if (!target || phase.value !== 'server' || rendering.value) return;
          const app = createApp();
          try {
            observeHydration(app, target, report);
            hydrated = app;
            phase.value = 'hydrated';
          } catch (error) {
            report(String(error));
          }
        }

        onBeforeUnmount(() => {
          disposed = true;
          clearApp();
        });

        return () => h('div', [
          h('button', {type: 'button', disabled: rendering.value, onClick: serverRender}, 'Server render'),
          h('button', {type: 'button', disabled: phase.value !== 'server', onClick: hydrate}, 'Hydrate'),
          h('output', {'data-phase': phase.value, 'data-errors': errors.value.length}, errors.value.join('\n')),
          h('div', {ref: host, 'data-testid': 'host'}),
        ]);
      },
    }),
  };
}

const stories: readonly Fixture[] = [
  story('OneMonth', () => h(Calendar)),
  story('TwoMonths', () => h(Calendar, {numberOfMonths: 2})),
  story('SheetDateInput', () => h(DateInput, {label: 'Due', presentation: 'bottom-sheet', onChange: () => {}})),
  story('SheetDateTimeInput', () =>
    h(DateTimeInput, {label: 'Starts', presentation: 'bottom-sheet', onChange: () => {}})),
];

export default stories;
