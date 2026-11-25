// Copyright (c) Meta Platforms, Inc. and affiliates.

import {computed, toValue, type ComputedRef, type MaybeRefOrGetter} from 'vue';
import type {MarkdownExtensionNode} from '../Markdown/Markdown.pluginProtocol';
import type {OutlineItem} from './Outline.types';
import {parseOutlineFromMarkdown, type ParseOutlineFromMarkdownOptions} from './parseOutlineFromMarkdown';

/** A reactive outline derived with the same parser and heading projection as Markdown. */
export function useOutlineFromMarkdown<Node extends MarkdownExtensionNode = never>(
  markdown: MaybeRefOrGetter<string>,
  options?: MaybeRefOrGetter<ParseOutlineFromMarkdownOptions<Node> | undefined>,
): ComputedRef<OutlineItem[]> {
  return computed(() => parseOutlineFromMarkdown(toValue(markdown), toValue(options)));
}
