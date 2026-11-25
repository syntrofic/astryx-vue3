<script setup lang="ts">
// Overview layout and samples from Astryx 0.7.17 theme-edit/_overview.mjs and _preview.mjs.
import {onBeforeUnmount, onMounted, ref, shallowRef} from 'vue';
import {ThemeSheetFixture, type SheetFixture} from '../../../../../../scripts/theme-editor-preview/sheetFixture';
import overview from '../../../../../../scripts/theme-editor-preview/overview.generated.json';

defineProps<{themeName?: string; hasColors?: boolean}>();
const swatches = [
  ['accent', '--color-accent'],
  ['neutral', '--color-background-surface'],
  ['text', '--color-text-primary'],
  ['info', '--color-info'],
  ['success', '--color-success'],
  ['warning', '--color-warning'],
  ['danger', '--color-error'],
] as const;
const sections = overview.sections as readonly SheetFixture[];
const fontProbe = shallowRef<HTMLElement>();
const fontSummary = ref('');
let stopFontTracking: (() => void) | undefined;

function usesFallback(context: CanvasRenderingContext2D, family: string) {
  if (/^(default|serif|sans-serif|monospace|cursive|fantasy|system-ui|ui-[a-z-]+|math|emoji|fangsong)$/i.test(family)) return false;
  const sample = 'mmmmmmmmmwwwwwww1234567890';
  return ['monospace', 'serif'].every(fallback => {
    context.font = '48px ' + fallback;
    const baseline = context.measureText(sample).width;
    context.font = '48px ' + JSON.stringify(family) + ', ' + fallback;
    return context.measureText(sample).width === baseline;
  });
}

onMounted(() => {
  const element = fontProbe.value;
  if (!element) return;
  const doc = element.ownerDocument;
  const view = doc.defaultView;
  if (!view) return;
  const context = doc.createElement('canvas').getContext('2d');
  let pending = 0;
  let stopped = false;
  function measure() {
    pending = 0;
    if (stopped || !element?.isConnected || !view) return;
    const style = view.getComputedStyle(element);
    const familyOf = (token: string) => {
      const family = (style.getPropertyValue(token).split(',')[0] ?? '').replace(/["']/g, '').trim() || 'default';
      return context && usesFallback(context, family) ? family + ' (not installed here)' : family;
    };
    fontSummary.value = 'Body: ' + familyOf('--font-family-body') + '. Headings: ' + familyOf('--font-family-heading') + '.';
  }
  const schedule = () => {
    if (!pending && !stopped) pending = view.requestAnimationFrame(measure);
  };
  measure();
  const observer = new view.MutationObserver(schedule);
  observer.observe(doc.head, {childList: true, subtree: true, characterData: true});
  observer.observe(doc.documentElement, {attributes: true, subtree: true, attributeFilter: ['style', 'class', 'data-theme', 'data-astryx-theme']});
  doc.fonts?.ready.then(schedule);
  doc.fonts?.addEventListener('loadingdone', schedule);
  stopFontTracking = () => {
    stopped = true;
    observer.disconnect();
    view.cancelAnimationFrame(pending);
    doc.fonts?.removeEventListener('loadingdone', schedule);
  };
});
onBeforeUnmount(() => stopFontTracking?.());

function stayInPreview(event: MouseEvent) {
  if (event.target instanceof Element && event.target.closest('a[href="#"]')) event.preventDefault();
}
</script>

<template>
  <article class="editor-overview" @click="stayInPreview">
    <header class="editor-overview__head">
      <div>
        <h1>{{ themeName ? themeName + ' at a glance' : 'The theme at a glance' }}</h1>
        <div ref="fontProbe" class="editor-overview__fonts">{{ fontSummary }}</div>
      </div>
      <div class="editor-overview__swatches">
        <div v-for="[name, token] in swatches" :key="name" :title="token" class="editor-overview__swatch">
          <div aria-hidden="true" class="editor-overview__chip" :style="{background: 'var(' + token + ')'}"></div>
          {{ name }}
        </div>
        <a v-if="hasColors" href="#/theme-preview/colors" class="editor-overview__colors">Colors</a>
      </div>
    </header>
    <section v-for="sample in sections" :key="sample.name">
      <h2>{{ sample.name }}</h2>
      <ThemeSheetFixture :item="sample" />
    </section>
  </article>
</template>

<style scoped>
.editor-overview {display: grid; gap: 20px; padding: 24px 24px 160px; color: var(--color-text-primary);}
.editor-overview__head {display: flex; flex-wrap: wrap; gap: 16px; align-items: end; justify-content: space-between;}
.editor-overview h1 {margin: 0; font-size: 28px;}
.editor-overview h2 {font: 600 13px ui-monospace, monospace; margin: 0 0 10px; opacity: .7; text-transform: uppercase; letter-spacing: .04em;}
.editor-overview__fonts {font-size: 13px; color: var(--color-text-secondary);}
.editor-overview__swatches {display: flex; flex-wrap: wrap; gap: 8px;}
.editor-overview__swatch {display: grid; gap: 4px; font: 11px ui-monospace, monospace; color: var(--color-text-secondary);}
.editor-overview__chip {width: 56px; height: 36px; border-radius: var(--radius-element); border: 1px solid var(--color-border);}
.editor-overview__colors {align-self: center; color: var(--color-text-secondary);}
</style>
