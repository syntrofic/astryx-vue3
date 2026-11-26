// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, ref} from 'vue';
import {PageControl} from '@syntrofic/lab';
import type {Fixture} from './storyCatalog';
import {waitForStoryElement} from './storyInteractions';
import {story} from './tableSatelliteStoryHelpers';

const stack = {
  display: 'flex', flexDirection: 'column', alignItems: 'center',
  gap: 'var(--spacing-3)', padding: 'var(--spacing-6)',
  fontFamily: 'var(--font-family-body)',
} as const;
const pageSurface = {
  width: '280px', height: '160px', display: 'grid', placeItems: 'center',
  borderRadius: 'var(--radius-element)', backgroundColor: 'var(--color-background-muted)',
  color: 'var(--color-text-primary)', fontSize: '20px', fontWeight: 600,
} as const;

function paged(name: string, totalPages: number, start: number, title?: string) {
  return story(name, () => {
    const page = ref(start);
    return () => h('div', {style: stack}, [
      h('div', {style: pageSurface, 'data-testid': 'page'}, `Page ${page.value}`),
      h(PageControl, {totalPages, page: page.value, onChange: next => { page.value = next; }}),
    ]);
  }, {layout: 'centered', title, async play(canvas, signal) {
    const slider = await waitForStoryElement(canvas, signal, () => canvas.querySelector<HTMLElement>('[role="slider"]'));
    const view = slider.ownerDocument.defaultView!;
    const rtl = view.getComputedStyle(slider).direction === 'rtl';
    for (const [key, expected] of [[rtl ? 'ArrowLeft' : 'ArrowRight', start + 1],
      [rtl ? 'ArrowRight' : 'ArrowLeft', start]] as const) {
      slider.dispatchEvent(new view.KeyboardEvent('keydown', {key, bubbles: true, cancelable: true}));
      await waitForStoryElement(canvas, signal, () => slider.getAttribute('aria-valuenow') === String(expected) ? slider : null);
    }
  }});
}

export default [
  paged('Default', 5, 3),
  paged('ManyPages', 50, 26, 'Many Pages (50)'),
  story('SinglePageHidden', () => () => h(PageControl, {
    totalPages: 1, page: 1, hidesForSinglePage: true,
  }), {title: 'Single Page (hidesForSinglePage)', layout: 'centered'}),
] satisfies readonly Fixture[];
