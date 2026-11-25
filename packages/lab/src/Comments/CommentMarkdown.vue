<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, defineComponent, h, shallowRef} from 'vue';
import {Avatar} from '@syntrofic/core/Avatar';
import {ChatTokenizedText, type ChatComposerToken} from '@syntrofic/core/Chat';
import {Lightbox, type LightboxMedia} from '@syntrofic/core/Lightbox';
import {Markdown, type MarkdownInlinePlugin} from '@syntrofic/core/Markdown';
import type {MarkdownPluginEntry} from '@syntrofic/core/Markdown/plugins';
import type {CommentAgentCommand} from './types';

const props = defineProps<{
  body: string;
  agents?: readonly CommentAgentCommand[];
  plugins?: readonly MarkdownPluginEntry[];
  inlinePlugins?: readonly MarkdownInlinePlugin[];
}>();
const media = shallowRef<LightboxMedia | null>(null);
const Image = defineComponent({
  props: {src: {type: String, required: true}, alt: {type: String, default: ''}},
  setup(image) {
    const open = () => { media.value = {src: image.src, alt: image.alt}; };
    return () => h('img', {
      src: image.src, alt: image.alt, role: 'button', tabindex: 0, 'aria-haspopup': 'dialog',
      'data-comment-image': 'lightbox',
      onClick: (event: MouseEvent) => { event.stopPropagation(); open(); },
      onKeydown: (event: KeyboardEvent) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        event.stopPropagation();
        open();
      },
    });
  },
});
const components = {image: Image};
const plugins = computed<MarkdownInlinePlugin[]>(() => {
  const items = [...(props.inlinePlugins ?? [])];
  const agents = new Map((props.agents ?? []).map(agent => [agent.command, agent]));
  if (!agents.size) return items;
  const command = [...agents.keys()].map(value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  return [...items, {
    pattern: new RegExp(`(^|\\s)/(${command})(?=\\s|$)`, 'g'),
    render(match, key) {
      const agent = agents.get(match[2] ?? '');
      if (!agent) return match[0];
      const value = `/${agent.command}`;
      const token: ChatComposerToken = {value, label: agent.name, variant: 'info'};
      return h('span', {key}, [match[1], h(ChatTokenizedText, {
        tokens: [token], children: value, 'data-agent-command': agent.command,
      })]);
    },
  }];
});
</script>

<template>
  <Markdown :children="body" density="compact" autolink="gfm" :plugins="props.plugins"
    :inline-plugins="plugins" :components="components" />
  <Lightbox v-if="media" :media="media" is-open has-zoom @open-change="open => { if (!open) media = null; }" />
</template>

<style>
@layer astryx-base {
  img[data-comment-image='lightbox'] { display: block; max-width: 100%; cursor: zoom-in; }
}
</style>
