// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue projection of the shared Astryx DOM props.

import type {Events, HTMLAttributes} from 'vue';
import type {XStyle} from './utils/mergeProps';

type OmittedAttribute =
  | 'title' | 'contenteditable' | 'contentEditable' | 'innerHTML'
  | 'accesskey' | 'autocapitalize' | 'autofocus' | 'contextmenu' | 'enterkeyhint' | 'enterKeyHint' | 'lang'
  | 'nonce' | 'slot' | 'spellcheck' | 'translate' | 'inputmode' | 'is' | 'radiogroup'
  | 'about' | 'content' | 'datatype' | 'inlist' | 'prefix' | 'property'
  | 'rel' | 'resource' | 'rev' | 'typeof' | 'vocab' | 'autocorrect'
  | 'autosave' | 'color' | 'results' | 'security' | 'unselectable'
  | 'itemprop' | 'itemscope' | 'itemtype' | 'itemid' | 'itemref'
  | 'popover' | 'popovertargetaction' | 'popovertarget' | 'exportparts';

type ElementEvents<T extends HTMLElement> = {
  [K in keyof Events]?: (event: Events[K] & {readonly currentTarget: T}) => void;
};
type CaptureEvents<T extends HTMLElement> = {
  [K in keyof Events as `${K}Capture`]?: (event: Events[K] & {readonly currentTarget: T}) => void;
};

export type BaseProps<T extends HTMLElement = HTMLElement> =
  Omit<HTMLAttributes, OmittedAttribute | keyof Events> & ElementEvents<T> & CaptureEvents<T> & {
  className?: string;
  xstyle?: XStyle;
  [key: `data-${string}`]: string | undefined;
};
