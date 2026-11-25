// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, type VNode, type VNodeChild} from 'vue';
import {DropdownMenu, DropdownMenuItem, type DropdownMenuItemProps, type DropdownMenuProps} from '@syntrofic/core/DropdownMenu';
import type {Fixture} from './storyCatalog';
import {waitForStoryElement} from './storyInteractions';

export const sizes = ['sm', 'md', 'lg'] as const;
export type Size = typeof sizes[number];
export const noop = () => {};

export function menu(label: string, rows: () => VNodeChild, props: Partial<DropdownMenuProps> = {}, size?: Size) {
  return h(DropdownMenu, {button: {label, size}, ...props}, {default: rows});
}

export function item(label: string, props: Partial<DropdownMenuItemProps> & Record<string, unknown> = {}) {
  return h(DropdownMenuItem, {label, ...props});
}

export function story(name: string, setup: () => () => VNode, options: Partial<Fixture> = {}): Fixture {
  return {name, view: defineComponent({name, setup}), ...options};
}

export function button(canvas: HTMLElement, label: string) {
  return Array.from(canvas.querySelectorAll('button')).find(control =>
    control.getAttribute('aria-label') === label || control.textContent?.trim() === label,
  );
}

export function menuPartName(element: Element): string {
  const ids = element.getAttribute('aria-labelledby')?.trim().split(/\s+/);
  const labelledBy = ids?.map(id => element.ownerDocument.getElementById(id)?.textContent?.trim() ?? '')
    .filter(Boolean).join(' ');
  return labelledBy || element.getAttribute('aria-label')?.trim() || element.textContent?.trim() || '';
}

export function openControlledDropdown(opener: HTMLElement): HTMLElement | undefined {
  if (opener.getAttribute('aria-expanded') !== 'true') return;
  const doc = opener.ownerDocument;
  const id = opener.getAttribute('aria-controls');
  const controlled = id ? doc.getElementById(id) : null;
  const menu = controlled?.matches('[role="menu"]') ? controlled
    : controlled?.querySelector<HTMLElement>('[role="menu"]');
  const host = menu?.closest('[popover]');
  if (menu?.getClientRects().length && host?.matches(':popover-open')) return menu;
}

export async function openDropdownStory(canvas: HTMLElement, signal: AbortSignal, label: string) {
  // The pinned readiness plays activate the first button.
  const trigger = await waitForStoryElement(canvas, signal, () => canvas.querySelector('button'));
  trigger.click();
  return waitForStoryElement(canvas, signal, () => {
    const menu = openControlledDropdown(trigger);
    if (menu) return menu;
    if (trigger.getAttribute('aria-expanded') !== 'true' || trigger.getAttribute('aria-haspopup') !== 'dialog') return;
    return Array.from(canvas.ownerDocument.querySelectorAll<HTMLDialogElement>('dialog[open]'))
      .find(dialog => dialog.getAttribute('aria-label') === label && dialog.matches(':modal'));
  });
}

export function menuEvidence(
  label: string,
  expect: (menu: HTMLElement) => boolean,
  open: boolean | 'pointer' = false,
): Fixture['play'] {
  return async (canvas, signal) => {
    const target = await waitForStoryElement(canvas, signal, () => button(canvas, label));
    const view = target.ownerDocument.defaultView;
    if (!view) throw new Error('The dropdown replay requires a browser window');
    if (open === 'pointer') {
      const box = target.getBoundingClientRect();
      const mouse = {bubbles: true, cancelable: true, composed: true, button: 0,
        clientX: box.left + box.width / 2, clientY: box.top + box.height / 2};
      const pointer = {pointerType: 'mouse', pointerId: 1, isPrimary: true};
      target.dispatchEvent(new view.PointerEvent('pointerdown', {...mouse, ...pointer, buttons: 1}));
      target.dispatchEvent(new view.MouseEvent('mousedown', {...mouse, buttons: 1, detail: 1}));
      target.dispatchEvent(new view.PointerEvent('pointerup', {...mouse, ...pointer, buttons: 0}));
      target.dispatchEvent(new view.MouseEvent('mouseup', {...mouse, detail: 1}));
      target.dispatchEvent(new view.MouseEvent('click', {...mouse, detail: 1}));
    } else if (open) target.click();
    await waitForStoryElement(canvas, signal, () => {
      const menu = openControlledDropdown(target);
      return menu && expect(menu) ? menu : undefined;
    });
  };
}
