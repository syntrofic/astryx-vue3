<script setup lang="ts">
import {onBeforeUnmount, onMounted, ref} from 'vue';
import {navigate} from '../../router';
import {resolvePinnedStory, storyCanvasPath, storyPath} from './storyCatalog';

const props = defineProps<{settings: string; section?: string}>();
const failed = ref(false);
let active = true;
onBeforeUnmount(() => { active = false; });

function pairs(raw: string | null) {
  return new Map((raw ?? '').split(';').flatMap(item => {
    const separator = item.indexOf(':');
    return separator > 0 ? [[item.slice(0, separator), item.slice(separator + 1)] as const] : [];
  }));
}

onMounted(async () => {
  const query = new URLSearchParams(props.settings);
  const manager = /^\/(story|docs)\/([a-z0-9-]+)$/.exec(query.get('path') ?? '');
  const id = manager?.[2] ?? query.get('id');
  const mode = (manager?.[1] ?? query.get('viewMode')) === 'docs' ? 'docs' : 'story';
  try {
    const target = id ? await resolvePinnedStory(id, mode) : undefined;
    if (!active) return;
    if (!target) { failed.value = true; return; }

    const globals = pairs(query.get('globals'));
    const settings = new URLSearchParams();
    for (const [key, name] of [['astryxTheme', 'theme'], ['colorMode', 'mode'], ['direction', 'dir']] as const) {
      const value = globals.get(key);
      if (value) settings.set(name, value);
    }
    const args = query.get('args');
    if (args) settings.set('args', args);
    if (!manager) settings.set('viewportFrame', '1');
    const path = !manager ? storyCanvasPath(target.component, target.fixture, settings)
      : storyPath(target.component, target.fixture) + (settings.size ? `?${settings}` : '');
    navigate(path + (props.section ? `#${encodeURIComponent(props.section)}` : ''), {replace: true});
  } catch {
    if (active) failed.value = true;
  }
});
</script>

<template>
  <main class="s-container">
    <p role="status">{{ failed ? 'This Storybook link could not be resolved.' : 'Opening story…' }}</p>
    <a v-if="failed" href="#/storybook" class="s-text-link">Browse Vue Storybook</a>
  </main>
</template>
