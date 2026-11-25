// Copyright (c) Meta Platforms, Inc. and affiliates.
import './interactionOverlay.css';

/** Bind to the element that paints this style. */
export const interactionOverlayStyles = {
  backgroundColor: 'astryx-interaction-overlay--background-color',
  backgroundImage: 'astryx-interaction-overlay--background-image',
  backgroundImageOnNeutral: 'astryx-interaction-overlay--background-image-on-neutral',
  pressedBackgroundColor: 'astryx-interaction-overlay--pressed-background-color',
  pressedAlpha: 'astryx-interaction-overlay--pressed-alpha',
} as const;
