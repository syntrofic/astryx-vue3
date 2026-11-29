// Copyright (c) Meta Platforms, Inc. and affiliates.
// Host adapter for the vendored plain-words question reader of
// `theme editor how` (Astryx 0.7.17 api/theme-edit/_how-question.mjs) and
// the missed-list reader of _missed.mjs. The vendored module is generated
// mechanically from the pinned upstream package by
// scripts/vendor/regen-how-question.mjs; this file only adapts its error
// class to the editor's shared refusal shape.
import {ThemeEditorError} from './theme-editor-how-commands.mjs';
import * as vendored from './vendor/astryx-how-question.mjs';

/** Kept for older diagnostics: the reader is ported, so this is never thrown here. */
export const ERR_NOT_PORTED = 'ERR_NOT_PORTED';

/** Convert an upstream vendored refusal to the host's refusal class. */
function convertError(error) {
  if (error instanceof ThemeEditorError) return error;
  if (error && typeof error.message === 'string' && typeof error.code === 'string') {
    return new ThemeEditorError(
      error.message,
      (error.suggestions ?? []).map(({name, reason}) => ({name, reason})),
      error.code,
    );
  }
  return error;
}

/** @param {(...args: any[]) => any} fn */
const adapted = fn => (...args) => {
  try {
    return fn(...args);
  } catch (error) {
    throw convertError(error);
  }
};

/** The clause reader (Astryx 0.7.17 draftAnswer), vendored byte-for-byte. */
export const draftAnswer = adapted(vendored.draftAnswer);

/** The part words (Astryx 0.7.17 partLexicon), vendored byte-for-byte. */
export const partLexicon = adapted(vendored.partLexicon);

/** The CSS property a value question asks for (Astryx 0.7.17 valueAsked). */
export const valueAsked = adapted(vendored.valueAsked);

/** show's missed list for a part's look (Astryx 0.7.17 missedSteps). */
export const missedSteps = adapted(vendored.missedSteps);

/** The border frames of show's missed list (Astryx 0.7.17 borderFrames). */
export const borderFrames = adapted(vendored.borderFrames);

/** A shadow scaled by a factor (Astryx 0.7.17 blurScaled). */
export const blurScaled = adapted(vendored.blurScaled);
