// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {Fixture} from './storyCatalog';
import {advanceChatStoryTab} from './chatInputStoryHelpers';

export const focusedGroupedDetail: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const document = canvas.ownerDocument;
  const view = document.defaultView as (Window & typeof globalThis) | null;
  if (!view || signal.aborted) return;
  if (document.activeElement instanceof view.HTMLElement) document.activeElement.blur();
  advanceChatStoryTab(canvas);
  advanceChatStoryTab(canvas);
  await new Promise<void>((resolve) => view.requestAnimationFrame(() => resolve()));
  if (signal.aborted) return;
  const detail = canvas.querySelector<HTMLElement>(':focus');
  if (!detail?.textContent?.includes('read')) throw new Error('The read detail did not receive focus after two tabs');
  const style = view.getComputedStyle(detail);
  const width = Number.parseFloat(style.outlineWidth);
  const offset = Number.parseFloat(style.outlineOffset);
  if (!(width >= 2 && offset <= -2)) {
    throw new Error('Expected a 2 px inset focus outline on the read detail');
  }
};

export const narrowToolCalls: NonNullable<Fixture['play']> = (canvas, signal) => {
  if (signal.aborted) return;
  const container = canvas.querySelector<HTMLElement>('[data-chat-tool-calls-narrow]');
  if (!container) throw new Error('Expected the narrow ChatToolCalls fixture');
  if (container.scrollWidth > container.clientWidth)
    throw new Error('Tool metadata overflows the narrow fixture');
};
