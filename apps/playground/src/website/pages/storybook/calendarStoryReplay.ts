// Copyright (c) Meta Platforms, Inc. and affiliates.
import {storyButton, waitForStoryElement} from './storyInteractions';

export function calendarDialog(trigger: HTMLElement | null) {
  if (trigger?.getAttribute('aria-expanded') !== 'true') return undefined;
  const id = trigger.getAttribute('aria-controls');
  const controlled = id ? trigger.ownerDocument.getElementById(id) : null;
  if (!controlled) return undefined;
  return controlled.matches('[role="dialog"], dialog') ? controlled
    : controlled.querySelector<HTMLElement>('[role="dialog"], dialog') ?? undefined;
}

interface ClearCalendarReplay {
  readonly getInput: (canvas: HTMLElement) => HTMLInputElement | null;
  readonly clearLabel: string;
  readonly date: string;
}

export function replayClearedCalendar({getInput, clearLabel, date}: ClearCalendarReplay) {
  return async (canvas: HTMLElement, signal: AbortSignal) => {
    const input = await waitForStoryElement(canvas, signal, () => getInput(canvas));
    const toggle = () => waitForStoryElement(canvas, signal, () => storyButton(canvas, 'Open calendar'));

    (await toggle()).click();
    const day = await waitForStoryElement(canvas, signal, () => {
      const buttons = calendarDialog(input)?.querySelectorAll<HTMLButtonElement>(
        `button[data-date="${date}"]:not([aria-disabled="true"]):not(:disabled)`,
      );
      return Array.from(buttons ?? []).find(button => button.getClientRects().length > 0);
    });
    day.click();
    // The close following a pick must commit before the clear and reopen.
    await waitForStoryElement(canvas, signal, () =>
      input.getAttribute('aria-expanded') === 'false' ? input : undefined);
    (await waitForStoryElement(canvas, signal, () => storyButton(canvas, clearLabel))).click();
    await waitForStoryElement(canvas, signal, () => input.value === '' ? input : undefined);
    (await toggle()).click();

    await waitForStoryElement(canvas, signal, () => {
      const dialog = calendarDialog(input);
      // As upstream's hidden:true role query does, include retained gridcells.
      const hasSelection = canvas.querySelector('[role="gridcell"][aria-selected="true"]') ||
        dialog?.querySelector('[role="gridcell"][aria-selected="true"]');
      return dialog?.querySelector('[role="grid"]') && !hasSelection ? dialog : undefined;
    });
  };
}
