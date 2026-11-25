// Copyright (c) Meta Platforms, Inc. and affiliates.

export {interactionOverlayStyles} from './interactionOverlay';

export const pressVars = {'--astryx-press-alpha': 'var(--astryx-press-alpha)'} as const;

/** The measured UIKit clock. Runtime release timing follows the theme. */
export const pressConsts = {releaseMs: 200} as const;
