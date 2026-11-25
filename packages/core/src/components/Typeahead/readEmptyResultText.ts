// Copyright (c) Meta Platforms, Inc. and affiliates.
import {readRenderedText} from '../../composables/useAnnounceRenderedText';

/** Read text from the rendered results row, including spacing between blocks. */
export function readEmptyResultText(element: HTMLElement): string {
  return readRenderedText(element);
}
