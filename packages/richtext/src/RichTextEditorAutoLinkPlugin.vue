<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {watch} from 'vue';
import {$isCodeNode} from '@lexical/code';
import {registerAutoLink, type LinkMatcher} from '@lexical/link';
import {isAllowedLinkTarget} from './linkUtils';
import type {ElementNode} from 'lexical';
import {useRichTextEditor} from './editorContext';
import {
  DEFAULT_LINK_MATCHERS,
  type RichTextEditorAutoLinkPluginProps,
} from './RichTextEditorAutoLinkPlugin';

defineOptions({name: 'RichTextEditorAutoLinkPlugin'});

const props = withDefaults(defineProps<RichTextEditorAutoLinkPluginProps>(), {
  matchers: () => DEFAULT_LINK_MATCHERS,
});

// Text in a code block is never linked. Keep this array stable, matching the
// upstream plugin's registration dependencies.
const EXCLUDE_PARENTS: ((parent: ElementNode) => boolean)[] = [$isCodeNode];

function keepAllowedTarget(matcher: LinkMatcher): LinkMatcher {
  return text => {
    const match = matcher(text);
    return match != null && isAllowedLinkTarget(match.url) ? match : null;
  };
}

const editor = useRichTextEditor();
watch(
  [() => props.matchers, () => props.onChange],
  ([matchers, onChange], _previous, onCleanup) => {
    onCleanup(registerAutoLink(editor, {
      matchers: matchers.map(keepAllowedTarget),
      excludeParents: EXCLUDE_PARENTS,
      changeHandlers: onChange ? [onChange] : [],
    }));
  },
  {immediate: true, flush: 'post'},
);
</script>

<template><template v-if="false" /></template>
