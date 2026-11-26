// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Core/Layer in Astryx Storybook v0.7.17 (MIT).
import {defineComponent, h, nextTick, onMounted, ref, watch, type CSSProperties, type PropType} from 'vue';
import {Button, DropdownMenu, LayerProvider, useLayer, type LayerAlignment, type LayerPlacement} from '@syntrofic/core';
import type {Fixture} from './storyCatalog';
import {alignments, anchoredTrigger, area, message, panel, positions, story, triggerRef} from './layerStoryHelpers';
import {readGeometry} from './layerStoryGeometry';
import {viewportCases, viewportPlay} from './layerStoryViewportData';

interface ViewportCase {
  caption: string;
  at: CSSProperties;
  content: string;
  placement?: LayerPlacement;
  alignment?: LayerAlignment;
  width?: number;
  height?: number;
  wide?: boolean;
  noWrap?: boolean;
}
const positioningSurface: CSSProperties = {
  boxSizing: 'border-box', backgroundColor: 'var(--color-background-surface)',
  border: '2px solid var(--color-border-accent, #6366f1)', borderRadius: '8px', padding: '12px',
  fontSize: '14px', lineHeight: 1.4, maxInlineSize: 'calc(100vi - 32px)', maxBlockSize: 'calc(100dvb - 32px)', overflow: 'auto',
};

const ViewportLayer = defineComponent({
  props: {example: {type: Object as PropType<ViewportCase>, required: true}, initiallyOpen: Boolean, inline: Boolean},
  setup(props, {slots}) {
    const layer = useLayer({mode: 'context', lightDismiss: true});
    onMounted(() => {if (props.initiallyOpen) layer.show();});
    return () => {
      const item = props.example;
      const surface = layer.render(h('div', {style: positioningSurface}, [
        h('div', {style: {blockSize: item.height === undefined ? undefined : `${item.height}px`, whiteSpace: item.noWrap ? 'nowrap' : undefined}}, item.content),
      ]), {
        placement: item.placement ?? 'below', alignment: item.alignment ?? 'start', offset: 4,
        xstyle: item.width === undefined ? undefined : {width: `${item.width}px`},
      });
      const trigger = anchoredTrigger(layer, 'Open', {
        size: 'sm', 'data-testid': 'trigger', 'data-story-layer-id': layer.id,
      });
      const triggerStyle: CSSProperties = {position: 'absolute', margin: 0, ...item.at};
      const canvas = h('div', {
        'data-testid': 'canvas', style: {position: 'relative', minBlockSize: '100dvh', inlineSize: item.wide ? '3000px' : '100%',
          overflow: item.wide ? 'visible' : 'clip', boxSizing: 'border-box'},
      }, [
        h('p', {style: {position: 'absolute', insetBlockStart: '16px', insetInlineStart: '16px',
          maxInlineSize: 'calc(100vw - 32px)', color: 'var(--color-text-secondary)', fontSize: '13px', margin: 0}}, item.caption),
        props.inline ? h('p', {style: triggerStyle}, [trigger, surface]) : h('div', {style: triggerStyle}, [trigger]),
        props.inline ? null : surface,
        slots.default?.(),
      ]);
      // The horizontal-scroll cases describe physical viewport coordinates.
      // Keep their oversized canvas at the same scroll origin in both directions.
      return item.wide
        ? h('div', {style: {display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', justifyItems: 'left'}}, [canvas])
        : canvas;
    };
  },
});
function fullscreen(name: string, setup: () => () => ReturnType<typeof h>, title?: string) {
  return story(name, setup, {title, layout: 'fullscreen', play: viewportPlay[name]});
}
function selectPlacement(isOffset: boolean) {
  const placement = ref<LayerPlacement>(isOffset ? 'end' : 'above');
  const flush = useLayer({mode: 'context', lightDismiss: true});
  const spaced = useLayer({mode: 'context', lightDismiss: true});
  return () => h('div', {style: {display: 'grid', gap: '16px', justifyItems: isOffset ? 'start' : 'center'}}, [
    h('div', {style: {display: 'flex', gap: '8px'}}, positions.map(item => h(Button, {
      key: item, label: item, variant: placement.value === item ? 'primary' : 'secondary',
      onClick: () => {placement.value = item;},
    }))),
    h('div', {style: {...area, gap: '120px', width: '100%'}}, [
      h('div', [
        anchoredTrigger(flush, isOffset ? 'offset: 0' : 'Trigger'),
        flush.render(panel(message(isOffset ? 'Flush against the anchor' : `Placement: ${placement.value}`)),
          {placement: placement.value, alignment: 'center'}),
      ]),
      isOffset ? h('div', [
        anchoredTrigger(spaced, 'offset: 12'),
        spaced.render(panel(message('12px of clearance, on either side')), {placement: placement.value, alignment: 'center', offset: 12}),
      ]) : null,
    ]),
  ]);
}
const inlineHosting = story('InlineTriggerHosting', () => {
  const layer = useLayer({mode: 'context', lightDismiss: true, lazyMount: true});
  const paragraph = ref<HTMLParagraphElement>();
  const viewport = ref<HTMLDivElement>();
  const probe = ref<string[]>([]);
  const log = ref<string[]>([]);
  function record(label: string) {
    const before = viewport.value?.scrollTop ?? 0;
    requestAnimationFrame(() => {
      const popover = layer.layerRef.value;
      const focused = viewport.value?.ownerDocument.activeElement;
      log.value = [`${label} — focus: ${focused?.textContent?.trim() || focused?.tagName || 'none'} — scrollTop ${before} → ${viewport.value?.scrollTop ?? 0}`, ...log.value].slice(0, 6);
      probe.value = popover ? [
        popover.parentElement?.tagName.toLowerCase() ?? '—',
        String(paragraph.value?.contains(popover)),
        getComputedStyle(popover).fontSize,
      ] : [];
    });
  }
  const filler = () => h('p', {style: {fontSize: '13px', textAlign: 'center'}},
    'Sequential focus follows DOM order, so where a layer is hosted decides what the browser does when focus moves into it. This paragraph is filler, so the container has something to scroll.');
  return () => h('div', {style: {display: 'grid', gap: '12px', maxWidth: '520px'}}, [
    h(Button, {label: 'Before the article'}),
    h('div', {ref: viewport, onScroll: () => record('scrolled'), onFocusin: () => record('focus moved'),
      style: {height: '200px', overflow: 'auto', padding: '16px', border: '1px solid var(--color-border)', borderRadius: '8px'}}, [
      filler(), filler(), filler(),
      h('p', {ref: paragraph, style: {fontSize: '13px', textAlign: 'center'}}, [
        'Reviewed by ',
        h('button', {ref: triggerRef(layer), type: 'button', onClick: () => {layer.toggle(); record('toggled the card');},
          style: {font: 'inherit', color: 'var(--color-content-link)', background: 'none', border: 'none', padding: 0, cursor: 'pointer', textDecoration: 'underline'}}, 'Jane Doe'),
        ' earlier today, from inside a 13px centered paragraph.',
        layer.render(panel([message('Jane Doe'), h('div', {style: {display: 'flex', gap: '8px', marginTop: '8px'}},
          [h(Button, {label: 'Follow', variant: 'primary'}), h(Button, {label: 'Message'})])], {width: '240px'}),
        {placement: 'below', alignment: 'start', offset: 8, role: 'dialog', ariaLabel: 'Jane Doe'}),
      ]),
      filler(), filler(), filler(),
    ]),
    h(Button, {label: 'After the article'}),
    message('Tab in from the button above: the browser scrolls the trigger into view. Open the card, then Tab from the trigger into it and out the far side. Every move is logged with the scroll offset before and after.', 'supporting'),
    h('dl', {style: {display: 'grid', gridTemplateColumns: 'max-content max-content', gap: '2px 12px'}},
      ["Layer's parent", 'Inside the paragraph', 'Card font size'].flatMap((label, index) => [h('dt', label), h('dd', {style: {margin: 0}}, probe.value[index] ?? '—')])),
    h('ol', log.value.map((entry, i) => h('li', {key: i}, entry))),
  ]);
});

function insetDemo(initial: number, initiallyOpen = false, measured = false, inline = false) {
  const height = ref(initial);
  const measuredHeight = ref(initial);
  const bar = ref<HTMLElement | null>(null);
  watch([bar, height], () => {
    if (measured && bar.value) measuredHeight.value = bar.value.getBoundingClientRect().height;
  }, {flush: 'post'});
  return () => {
    const inset = measured ? measuredHeight.value : height.value;
    const caption = inline
      ? 'FR6, FR8 — The trigger sits inside a paragraph, which cannot contain the layer. The declared 160px inset still reaches the portaled layer.'
      : `FR6, FR8 — The app ${measured ? 'measures' : 'declares'} a ${inset}px bar over the bottom edge. The layer’s bottom gutter becomes ${inset + 16}px.`;
    return h(LayerProvider, {inset: {blockEnd: inset}}, {default: () => h(ViewportLayer, {
      example: {at: {bottom: '270px', left: '40px'}, caption, content: '90px of rows', height: 90},
      initiallyOpen, inline,
    }, {default: () => [
      h('div', {ref: bar, style: {position: 'fixed', inset: 'auto 0 0', height: `${height.value}px`,
        background: 'var(--color-background-inverse, #111)', color: 'var(--color-text-inverse, #fff)', display: 'grid', placeItems: 'center'}},
      `${measured ? 'measured' : 'persistent'} bar — ${inset}px`),
      inline ? null : h('div', {style: {position: 'fixed', insetBlockStart: '8px', insetInlineEnd: '8px', display: 'flex', gap: '8px', zIndex: 1}},
        measured ? [h(Button, {label: height.value === 80 ? 'Grow bar' : 'Shrink bar', size: 'sm',
          'data-testid': 'toggle-bar', onClick: () => {height.value = height.value === 80 ? 160 : 80;}})]
          : [80, 160].map(value => h(Button, {key: value, label: `Bar ${value}`, size: 'sm',
            'data-testid': `inset-${value}`, onClick: () => {height.value = value;}}))),
    ]})});
  };
}
const playground = fullscreen('Playground', () => {
  const layer = useLayer({mode: 'context', lightDismiss: false});
  const position = ref({x: 160, y: 200});
  const width = ref(240);
  const placement = ref<LayerPlacement>('below');
  const alignment = ref<LayerAlignment>('start');
  const readout = ref('');
  let drag: {x: number; y: number} | undefined;
  function sample() {
    void nextTick(() => requestAnimationFrame(() => {
      const target = layer.layerRef.value;
      if (!target || !layer.isOpen.value) return;
      const trigger = layer.triggerRef.value;
      if (!trigger) return;
      const geometry = readGeometry(trigger, target);
      readout.value = [geometry.box, geometry.resolved, geometry.within].join('\n');
    }));
  }
  onMounted(layer.show);
  watch([position, width, placement, alignment, layer.isOpen], sample);
  function select<T extends string>(title: string, choices: readonly T[], value: T, update: (value: T) => void) {
    return h('label', [title, h('select', {'aria-label': title, value, onChange: (e: Event) => update((e.currentTarget as HTMLSelectElement).value as T)},
      choices.map(item => h('option', {key: item, value: item}, item)))]);
  }
  return () => h('div', {style: {position: 'fixed', inset: 0, overflow: 'clip', touchAction: 'none'}}, [
    h('div', {style: {position: 'fixed', insetBlockStart: '8px', insetInline: '8px', zIndex: 1, display: 'flex', flexWrap: 'wrap',
      gap: '6px', alignItems: 'center', background: 'var(--color-background-surface)', boxShadow: 'var(--shadow-low)',
      fontSize: '12px', padding: '8px', borderRadius: '8px'}}, [
      h('label', [`Width ${width.value}px`, h('input', {type: 'range', min: 80, max: 1400, step: 10, value: width.value,
        onInput: (e: Event) => {width.value = Number((e.currentTarget as HTMLInputElement).value);}})]),
      select('placement', positions, placement.value, value => {placement.value = value;}),
      select('alignment', alignments, alignment.value, value => {alignment.value = value;}),
      h('span', 'Drag the trigger anywhere; the layer stays open.'),
    ]),
    h('button', {ref: triggerRef(layer), type: 'button', style: {position: 'absolute',
      left: `${position.value.x}px`, top: `${position.value.y}px`, touchAction: 'none', cursor: 'grab'},
    onPointerdown: (e: PointerEvent) => {
      drag = {x: e.clientX - position.value.x, y: e.clientY - position.value.y};
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      layer.show();
    },
    onPointermove: (e: PointerEvent) => {if (drag) position.value = {x: e.clientX - drag.x, y: e.clientY - drag.y};},
    onPointerup: () => {drag = undefined;}, onPointercancel: () => {drag = undefined;},
    }, 'drag me'),
    layer.render(h('div', {style: {...positioningSurface, blockSize: '120px'}}, [
      `${placement.value}/${alignment.value}, ${width.value}px`,
    ]), {placement: placement.value, alignment: alignment.value, offset: 4, xstyle: {width: `${width.value}px`}}),
    h('pre', {style: {position: 'fixed', insetBlockEnd: '8px', insetInline: '8px', zIndex: 1, margin: 0,
      background: 'var(--color-background-surface)', boxShadow: 'var(--shadow-low)', borderRadius: '8px',
      padding: '8px', fontSize: '11px', whiteSpace: 'pre-wrap'}}, readout.value || '…'),
  ]);
});

const stories: readonly Fixture[] = [
  story('ContextMode', () => {
    const layer = useLayer({mode: 'context', lightDismiss: true});
    return () => h('div', {style: area}, [
      anchoredTrigger(layer, 'Show layer'),
      layer.render(panel(message('This layer is anchored to the button using CSS Anchor Positioning.')), {placement: 'below', alignment: 'center'}),
    ]);
  }),
  story('Offset', () => selectPlacement(true)),
  story('Placements', () => selectPlacement(false)),
  story('FixedMode', () => {
    const layer = useLayer({mode: 'fixed', lightDismiss: true});
    const point = ref({x: 0, y: 0});
    return () => h('div', {style: {position: 'relative', minHeight: '300px', border: '1px dashed var(--color-border)', borderRadius: '8px', cursor: 'crosshair'},
      onClick: (event: MouseEvent) => {point.value = {x: event.clientX, y: event.clientY}; layer.show();}}, [
      message('Click anywhere in this area to show a fixed-position layer', 'supporting'),
      layer.render(panel(message(`Fixed at (${Math.round(point.value.x)}, ${Math.round(point.value.y)})`)), point.value),
    ]);
  }),
  story('Provider', () => () => h(LayerProvider, {toast: {position: 'topEnd', maxVisible: 3}}, {
    default: () => h('div', {style: {padding: '16px'}}, [
      message('LayerProvider wraps your app to configure layer systems (toast positioning, max visible toasts). It is optional; hooks fall back to defaults when no provider exists.'),
    ]),
  })),
  inlineHosting,
  ...viewportCases.slice(0, 11).map(item => fullscreen(item.name, () => () => h(ViewportLayer, {example: item}), item.title)),
  fullscreen('AppDeclaredInset', () => insetDemo(160), 'Viewport inset: app-declared inset (floating bar)'),
  fullscreen('InsetChangesWhileOpen', () => insetDemo(80), 'Viewport inset: inset changes while the layer is open'),
  fullscreen('LayerOpensAsInsetArrives', () => insetDemo(160, true), 'Viewport inset: layer opens in the frame the inset arrives'),
  fullscreen('MeasuredInset', () => insetDemo(80, false, true), 'Viewport inset: inset measured by the app'),
  fullscreen('PortaledOutsideTheProviderSubtree', () => insetDemo(160, false, false, true), 'Viewport inset: layer portaled out of its JSX position'),
  ...viewportCases.slice(11).map(item => fullscreen(item.name, () => () => h(ViewportLayer, {example: item}), item.title)),
  playground,
  story('BrowserHideWakesAFocusLayer', () => {
    const content = useLayer({mode: 'context', lightDismiss: true});
    const hint = useLayer({mode: 'context'});
    const other = useLayer({mode: 'context', lightDismiss: true});
    const inside = ref<{focus?: () => void} | null>(null);
    return () => h('div', {style: {...area, gap: '24px'}}, [
      anchoredTrigger(content, 'Show layer', {ref: (value: unknown) => {triggerRef(content)(value); triggerRef(hint)(value);},
        onFocus: hint.show, onBlur: () => hint.hide()}),
      content.render(panel([message('A light-dismissible layer.'), h(Button, {label: 'Inside', onClick: () => content.hide()})]), {placement: 'below'}),
      hint.render(panel(message('Shown while the trigger has focus.')), {placement: 'above'}),
      anchoredTrigger(other, 'Show the other layer', {onClick: () => {
        other.show(); void nextTick(() => inside.value?.focus?.());
      }}),
      other.render(panel([message('The other layer.'), h(Button, {ref: inside, label: 'Inside the other'})]), {placement: 'below'}),
    ]);
  }),
  story('ContextMenuPressOpensALayer', () => {
    const layer = useLayer({mode: 'context', lightDismiss: true});
    const menuOpen = ref(false);
    const zone: CSSProperties = {...area, minHeight: '96px', width: '200px', borderRadius: '8px', background: 'var(--color-background-muted)'};
    return () => h('div', {style: {...area, gap: '24px'}}, [
      h('div', {ref: triggerRef(layer), 'data-testid': 'layer-zone', style: zone, onContextmenu: (e: MouseEvent) => {e.preventDefault(); layer.show();}}, [message('Right-click for a layer')]),
      layer.render(h('div', {'data-testid': 'layer'}, [panel(message('Opened by a right click.'))]), {placement: 'below', alignment: 'center'}),
      h('div', {'data-testid': 'menu-zone', style: zone, onContextmenu: (e: MouseEvent) => {e.preventDefault(); menuOpen.value = true;}}, [message('Right-click for the menu')]),
      h(DropdownMenu, {button: {label: 'Actions'}, isMenuOpen: menuOpen.value, onOpenChange: (open: boolean) => {menuOpen.value = open;},
        items: [{label: 'Rename'}, {label: 'Duplicate'}]}),
    ]);
  }),
];
export default stories;
