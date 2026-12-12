// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file RichTextEditorAutoLinkPlugin.ts
 * @output Shared constants and props for RichTextEditorAutoLinkPlugin
 * @position Auto-link plugin support types; the Vue component lives in the
 *   same-stem `.vue` file so template/plugin mounting follows the porting
 *   contract.
 */

import {createLinkMatcherWithRegExp, type LinkMatcher} from '@lexical/link';
import {EMAIL_MATCHER, URL_MATCHER, sanitizeUrl} from './linkUtils';

/**
 * Attributes written onto every auto-created link so it opens in a new tab.
 * `rel="noopener noreferrer"` is required whenever `target="_blank"` is set,
 * to prevent reverse-tabnabbing.
 */
export const NEW_TAB_LINK_ATTRIBUTES = {
  target: '_blank',
  rel: 'noopener noreferrer',
} as const;

/**
 * Default matchers: bare URLs (defaulting to `https://` when scheme-less) and
 * email addresses (as `mailto:` links). Both carry
 * {@link NEW_TAB_LINK_ATTRIBUTES}. URLs are passed through {@link sanitizeUrl}
 * so only http/https/mailto/tel schemes are ever written.
 */
export const DEFAULT_LINK_MATCHERS: LinkMatcher[] = [
  text => {
    const match = createLinkMatcherWithRegExp(URL_MATCHER, url =>
      sanitizeUrl(url),
    )(text);
    return match ? {...match, attributes: NEW_TAB_LINK_ATTRIBUTES} : null;
  },
  text => {
    const match = createLinkMatcherWithRegExp(
      EMAIL_MATCHER,
      email => `mailto:${email}`,
    )(text);
    return match ? {...match, attributes: NEW_TAB_LINK_ATTRIBUTES} : null;
  },
];

export interface RichTextEditorAutoLinkPluginProps {
  /**
   * Link matchers to use. Defaults to {@link DEFAULT_LINK_MATCHERS} (URLs +
   * emails, opening in a new tab). A custom list replaces the defaults.
   * Its targets may be relative or use http, https, mailto or tel.
   * In Vue these matchers come from
   * `@lexical/link`; this is the same `LinkMatcher` contract that the official
   * React plugin imports through `@lexical/react/LexicalAutoLinkPlugin`.
   */
  matchers?: LinkMatcher[];
  /**
   * Called when a link is created, updated, or removed by auto-linking.
   * Receives the new URL (or `null` when removed) and the previous URL.
   */
  onChange?: (url: string | null, prevUrl: string | null) => void;
}
