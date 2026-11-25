import {h, type Component, type CSSProperties} from 'vue';
import type {DropdownMenuItemData, DropdownMenuDividerData} from '@syntrofic/core/DropdownMenu';
import type {Fixture} from './storyCatalog';
import type {OverlayStoryAction} from './overlayStoryHelpers';
import {waitForStoryElement} from './storyInteractions';

export function menuAction(
  action: OverlayStoryAction, label: string, glyph?: Component,
  props: Partial<DropdownMenuItemData> = {},
): DropdownMenuItemData {
  return {label, icon: glyph ? h(glyph) : undefined, onClick: () => action(label), ...props};
}

export const menuDivider: DropdownMenuDividerData = {type: 'divider'};
const contextAreaStyle: CSSProperties = {
  padding: '48px', border: '2px dashed #d1d5db', borderRadius: '8px',
  textAlign: 'center', color: '#6b7280', userSelect: 'none',
};
export function contextArea(label: string) {
  return h('div', {style: contextAreaStyle}, label);
}

type ReplaySurface = 'pointer' | 'popover' | 'bottom-sheet';

export async function openContextMenuForReplay(
  canvas: HTMLElement, signal: AbortSignal, id: string, presentation: ReplaySurface,
): Promise<HTMLElement> {
  const doc = canvas.ownerDocument;
  const view = doc.defaultView;
  if (!view) throw new Error('The context menu replay requires a browser window');
  const trigger = await waitForStoryElement(canvas, signal,
    () => canvas.querySelector<HTMLElement>(`[data-testid="${id}"]`));
  const surfaces = () => presentation === 'bottom-sheet'
    ? Array.from(doc.querySelectorAll<HTMLElement>('dialog[open][aria-label="Document actions"]'))
      .filter(dialog => dialog.matches(':modal'))
    : Array.from(doc.querySelectorAll<HTMLElement>('[role="menu"][aria-label="Document actions"]'))
      .filter(menu => menu.closest('[popover]')?.matches(':popover-open'));
  const previous = new Set(surfaces());
  // The pointer-placement story uses trigger-relative coordinates. The sheet
  // and public item stories send the authored page point (40, 40).
  const rect = presentation === 'pointer' ? trigger.getBoundingClientRect() : null;
  trigger.dispatchEvent(new view.MouseEvent('contextmenu', {
    bubbles: true, cancelable: true, button: 2,
    clientX: (rect?.left ?? 0) + 40, clientY: (rect?.top ?? 0) + 40,
  }));
  return waitForStoryElement(canvas, signal, () =>
    surfaces().find(surface => !previous.has(surface) && surface.getClientRects().length > 0));
}

export function replayContextMenu(id: string, presentation: ReplaySurface): NonNullable<Fixture['play']> {
  return async (canvas, signal) => {
    await openContextMenuForReplay(canvas, signal, id, presentation);
  };
}
