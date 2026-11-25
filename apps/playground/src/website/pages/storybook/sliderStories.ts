// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, ref, type CSSProperties, type VNode, type VNodeChild} from 'vue';
import {Slider, type SliderComponentProps, type SliderValue} from '@syntrofic/core/Slider';
import type {Fixture} from './storyCatalog';
import {waitForStoryElement} from './storyInteractions';

type Field = Omit<SliderComponentProps, 'value'>;
type Report = (value: SliderValue) => void;

const orientation = ['horizontal', 'vertical'] as const;
const valueDisplay = ['tooltip', 'text', 'none'] as const;
const controls = {orientation, valueDisplay};
const defaultControlArgs = {
  orientation: 'horizontal', valueDisplay: 'tooltip', min: 0, max: 100, step: 1,
  isLabelHidden: false, isDisabled: false, disabledMessage: undefined,
} as const;
const fullscreenArgs = ['label', 'min', 'max', 'step', 'isLabelHidden', 'isDisabled', 'disabledMessage'];
const fahrenheit = (value: number) => `${value}°F`;

function controlled(initial: SliderValue, report: Report) {
  const value = ref(initial);
  return (props: Field & Record<string, unknown>) => h(Slider, {
    ...props, value: value.value,
    onChange(next: SliderValue) {
      value.value = next;
      report(next);
    },
  });
}

function column(children: VNodeChild[], style: CSSProperties = {}) {
  return h('div', {style: {display: 'flex', flexDirection: 'column', gap: '24px', ...style}}, children);
}

function story(
  name: string,
  setup: (report: Report, attrs: Record<string, unknown>) => () => VNode,
  options: Partial<Fixture> = {},
): Fixture {
  return {
    name, ...options,
    view: defineComponent({
      name,
      inheritAttrs: false,
      emits: ['action'],
      setup(_props, {attrs, emit}) { return setup(value => emit('action', 'Slider changed', value), attrs); },
    }),
  };
}

async function thumb(canvas: HTMLElement, signal: AbortSignal, index = 0) {
  return waitForStoryElement(canvas, signal, () =>
    canvas.querySelectorAll<HTMLElement>('[role="slider"]')[index],
  );
}

async function pressThumb(canvas: HTMLElement, signal: AbortSignal, target: HTMLElement, key: string, value: number) {
  const view = target.ownerDocument.defaultView;
  if (!view) throw new Error('Missing slider frame');
  target.focus();
  target.dispatchEvent(new view.KeyboardEvent('keydown', {key, bubbles: true, cancelable: true}));
  await waitForStoryElement(canvas, signal, () => target.getAttribute('aria-valuenow') === String(value) ? target : undefined);
}

const playRange: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const lower = await thumb(canvas, signal);
  const upper = await thumb(canvas, signal, 1);
  await pressThumb(canvas, signal, lower, 'ArrowRight', 21);
  if (upper.getAttribute('aria-valuenow') !== '80' || upper.getAttribute('aria-valuemin') !== '21') {
    throw new Error('Expected the upper thumb to stay at 80 with its minimum updated');
  }
  await pressThumb(canvas, signal, upper, 'Home', 21);
  if (lower.getAttribute('aria-valuenow') !== '21' || lower.getAttribute('aria-valuemax') !== '21') {
    throw new Error('Expected Home to stop at the lower thumb');
  }
};

const playStep: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const target = await thumb(canvas, signal);
  await pressThumb(canvas, signal, target, 'ArrowRight', 60);
  await pressThumb(canvas, signal, target, 'End', 100);
  await pressThumb(canvas, signal, target, 'Home', 0);
};

const playFormatted: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const target = await thumb(canvas, signal);
  await pressThumb(canvas, signal, target, 'ArrowRight', 73);
  if (target.getAttribute('aria-valuetext') !== '73°F' || !canvas.textContent?.includes('73°F')) {
    throw new Error('Expected the formatted value in the text display and slider announcement');
  }
};

const playDisabled: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const target = await thumb(canvas, signal);
  if (target.getAttribute('aria-disabled') !== 'true' || target.tabIndex !== 0) {
    throw new Error('Expected the disabled slider to remain focusable');
  }
  await pressThumb(canvas, signal, target, 'ArrowRight', 50);
  if (canvas.ownerDocument.activeElement !== target) throw new Error('Expected the thumb to keep focus');
};

function single(name: string, initial: SliderValue, props: Field, forced: Partial<Field> = {}, wrapper?: (child: VNode) => VNode, play?: Fixture['play']) {
  const controlArgs: Field = {...defaultControlArgs, ...props};
  // The pinned text-value stories hardcode valueDisplay in their renderers.
  if (forced.valueDisplay !== undefined) delete controlArgs.valueDisplay;
  return story(name, (report, attrs) => {
    const render = controlled(initial, report);
    return () => {
      const child = render({...controlArgs, ...attrs, ...forced});
      return wrapper?.(child) ?? child;
    };
  }, {
    props: {...controlArgs},
    argOptions: forced.valueDisplay === undefined ? controls : {orientation},
    fullscreenArgs,
    play,
  });
}

function fixed(name: string, props: SliderComponentProps, play?: Fixture['play']): Fixture {
  return {name, view: Slider, props: {...defaultControlArgs, ...props}, argOptions: controls, fullscreenArgs, play};
}

const fixtures: readonly Fixture[] = [
  single('Default', 50, {label: 'Volume'}),
  single('Range', [20, 80], {label: 'Price range'}, {}, undefined, playRange),
  single('WithMarks', 50, {
    label: 'Volume', marks: [0, 25, 50, 75, 100].map(value => ({value, label: String(value)})),
  }),
  single('CustomStep', 50, {label: 'Quantity', min: 0, max: 100, step: 10}, {valueDisplay: 'text'}, undefined, playStep),
  single('WithFormatValue', 72, {
    label: 'Temperature', min: 60, max: 90, step: 1, formatValue: fahrenheit,
  }, {valueDisplay: 'text'}, undefined, playFormatted),
  fixed('Disabled', {label: 'Volume', value: 50, isDisabled: true}, playDisabled),
  fixed('DisabledWithTextValue', {label: 'Volume', value: 50, valueDisplay: 'text', isDisabled: true}),
  single('VerticalOrientation', 50, {label: 'Volume', orientation: 'vertical'}, {}, child =>
    h('div', {style: {height: '200px'}}, [child]),
  ),
  story('WithStatus', report => {
    const cpu = controlled(95, report);
    const memory = controlled(50, report);
    const disk = controlled(75, report);
    return () => column([
      cpu({label: 'CPU Usage', status: {type: 'error', message: 'CPU usage is critically high'}}),
      memory({label: 'Memory', status: {type: 'warning', message: 'Memory usage is moderate'}}),
      disk({label: 'Disk', status: {type: 'success', message: 'Disk usage is healthy'}}),
    ], {maxWidth: '400px'});
  }),
  story('AllVariations', report => {
    const shared = controlled(50, report);
    const range = controlled([20, 80], report);
    const marks = controlled(30, report);
    const temperature = controlled(72, report);
    return () => column([
      shared({label: 'Default slider'}),
      range({label: 'Range slider'}),
      marks({label: 'With marks', marks: [0, 50, 100].map(value => ({value, label: `${value}%`}))}),
      temperature({label: 'With text display', formatValue: fahrenheit, valueDisplay: 'text', min: 60, max: 90}),
      h(Slider, {label: 'Disabled', value: 50, isDisabled: true}),
      shared({label: 'No value display', valueDisplay: 'none'}),
    ], {gap: '32px', maxWidth: '400px'});
  }),
  fixed('DisabledWithMessage', {
    label: 'Volume', value: 50, isDisabled: true, disabledMessage: 'Volume is locked while sharing your screen',
  }),
  story('PressedState', report => {
    const volume = controlled(40, report);
    const range = controlled([20, 80], report);
    return () => column([
      volume({label: 'Volume — press and drag'}),
      range({label: 'Price range — only the dragged thumb presses'}),
      h(Slider, {label: 'Unavailable — no pressed state', value: 60, isDisabled: true, onChange: () => {}}),
    ]);
  }, {title: 'Pressed state'}),
  story('TouchTracking', (report, attrs) => {
    const brightness = controlled(30, report);
    const hours = controlled([40, 40], report);
    const commits = ref<string[]>([]);
    function logEnd(label: string) {
      return (next: SliderValue) => {
        commits.value = [...commits.value.slice(-4), `${label} ${Array.isArray(next) ? next.join('–') : next}`];
      };
    }
    return () => column([
      brightness({
        label: 'Brightness', onChangeEnd: logEnd('Brightness'), valueDisplay: 'text',
        max: attrs.max == null ? undefined : Number(attrs.max),
      }),
      hours({label: 'Hours', onChangeEnd: logEnd('Hours'), valueDisplay: 'text'}),
      h('output', {'data-testid': 'slider-change-end', 'aria-live': 'polite'},
        commits.value.length ? commits.value.join(', ') : 'No change committed yet',
      ),
    ]);
  }, {title: 'Touch tracking'}),
  story('InScrollingList', report => {
    const values = Array.from({length: 12}, (_, index) => controlled((index * 37) % 100, report));
    return () => h('div', {
      'data-testid': 'slider-list',
      style: {height: '360px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '20px', padding: '16px'},
    }, values.map((render, index) => render({key: index, label: `Channel ${index + 1}`})));
  }, {title: 'In a scrolling list'}),
];

export default fixtures;
