// Copyright (c) Meta Platforms, Inc. and affiliates.
import {toValue, type CSSProperties, type MaybeRefOrGetter} from 'vue';

import './containerReveal.css';

export interface UseContainerRevealOptions {
  isEnabled?: boolean;
}

export interface ContainerRevealOptions {
  forceState?: 'active' | 'inactive';
  /** Hover intent delay in milliseconds. */
  hoverDelay?: number;
}

export interface ContentRevealOptions {
  isRevealInverted?: boolean;
  isLayoutPreserved?: boolean;
  forceVisibility?: 'shown' | 'hidden';
}

interface RevealProps {
  class?: string;
  style?: CSSProperties;
}

export interface UseContainerRevealReturn {
  getContainerProps: (options?: ContainerRevealOptions) => RevealProps;
  getContentRevealProps: (options?: ContentRevealOptions) => RevealProps;
}

/** Reveal descendants from hover, keyboard focus and coarse-pointer media. */
export function useContainerReveal(
  options: MaybeRefOrGetter<UseContainerRevealOptions> = {},
): UseContainerRevealReturn {
  return {
    getContainerProps({forceState, hoverDelay = 0} = {}) {
      if (toValue(options).isEnabled === false) return {};
      return {
        class: [
          'astryx-container-reveal',
          forceState && `astryx-container-reveal--${forceState}`,
        ].filter(Boolean).join(' '),
        ...(hoverDelay > 0 ? {style: {'--_hover-delay': `${hoverDelay}ms`}} : {}),
      };
    },
    getContentRevealProps({
      isRevealInverted = false,
      isLayoutPreserved = false,
      forceVisibility,
    } = {}) {
      if (toValue(options).isEnabled === false) return {};
      return {
        class: [
          'astryx-container-reveal__content',
          isRevealInverted && 'astryx-container-reveal__content--inverted',
          isLayoutPreserved && 'astryx-container-reveal__content--preserve-layout',
          forceVisibility && `astryx-container-reveal__content--${forceVisibility}`,
        ].filter(Boolean).join(' '),
      };
    },
  };
}
