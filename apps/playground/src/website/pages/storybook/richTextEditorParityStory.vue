<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->
<script setup lang="ts">
import {computed, shallowRef, watch} from 'vue';
import {Banner, Markdown, Text, ToggleButton} from '@syntrofic/core';
import {observeResize} from '@syntrofic/core/utils';
import {RichTextEditor, RichTextEditorAutoLinkPlugin, RichTextEditorToolbar, markdownToEditorStateJSON} from '@syntrofic/richtext';
import {markdownDemoPlugins} from './markdownStoryPlugins';
import {MARKDOWN_PARITY_BLOCKS, MARKDOWN_PARITY_SOURCE} from './richTextEditorParityFixture';

const props = defineProps<{
  view: 'side-by-side' | 'toggle' | 'overlay';
  isLongDocument: boolean;
  hasPlugins: boolean;
  hostWidth: 'fill' | '680px';
}>();
const copies = computed(() => props.isLongDocument ? 12 : 1);
const source = computed(() => Array.from({length: copies.value}, () => MARKDOWN_PARITY_SOURCE).join('\n'));
const state = computed(() => markdownToEditorStateJSON(source.value));
const overlay = computed(() => props.view === 'overlay');
const toggle = computed(() => props.view === 'toggle');
const hosted = computed(() => props.hostWidth === '680px');
const editing = shallowRef(false);
const readBody = shallowRef<HTMLElement>();
const editBody = shallowRef<HTMLElement>();
const controls = shallowRef<HTMLElement>();
const inPlace = {marginInline: 'calc(-1 * (var(--spacing-2) + var(--border-width)))'};
type Box = {top: number; height: number; width: number};
type Geometry = {box: Box; blocks: Map<string, Box>};
type Anchor = {key: string; copy: string; top: number; scrollY: number};
type Shift = Anchor & {delta: number | undefined; scrollAfter: number};
const read = shallowRef<Geometry>();
const edit = shallowRef<Geometry>();
const shift = shallowRef<Shift>();
let anchor: Anchor | undefined;
let target: HTMLElement | undefined;
const round = (value: number) => Math.round(value * 10) / 10;
const format = (value: number) => Number.isInteger(value) ? String(value) : value.toFixed(1);
const signed = (value: number) => `${value > 0 ? '+' : ''}${format(value)}`;
const boxOf = (rect: DOMRect, origin: DOMRect): Box => ({
  top: round(rect.top - origin.top), height: round(rect.height), width: round(rect.width),
});

const visibleAnchor = computed(() => {
  if (!shift.value) return 'Scroll, then switch modes: this shows how far the block at the top of the view moves.';
  const {key, copy, delta, scrollY, scrollAfter} = shift.value;
  const label = MARKDOWN_PARITY_BLOCKS.find(block => block.key === key)?.label ?? key;
  const where = `“${label}” (copy ${copy})`;
  const scroll = `scrollY ${format(scrollY)} → ${format(scrollAfter)}`;
  return delta === undefined ? `Anchor ${where} has no paired block in this mode; ${scroll}.`
    : `Anchor ${where} moved ${signed(delta)} px; ${scroll}.`;
});

function switchMode(value: boolean) {
  if (value === editing.value) return;
  const body = editing.value ? editBody.value : readBody.value;
  const minY = controls.value?.getBoundingClientRect().bottom ?? 0;
  const element = [...(body?.querySelectorAll<HTMLElement>('[data-parity-block]') ?? [])]
    .find(candidate => candidate.getBoundingClientRect().bottom > minY);
  anchor = element ? {
    key: element.dataset.parityBlock ?? '', copy: element.dataset.parityCopy ?? '',
    top: element.getBoundingClientRect().top, scrollY: window.scrollY,
  } : undefined;
  target = body;
  shift.value = undefined;
  editing.value = value;
}

function pair(root: Element, total: number) {
  const children = Array.from(root.children);
  for (const child of children) {
    child.removeAttribute('data-parity-block');
    child.removeAttribute('data-parity-copy');
  }
  let cursor = 0;
  for (let copy = 1; copy <= total; copy++) {
    for (const block of MARKDOWN_PARITY_BLOCKS) {
      const match = children.slice(cursor, cursor + 4).findIndex(element => {
        const text = (element.textContent ?? '').replace(/\s+/g, ' ').trim();
        return block.probe != null ? text.includes(block.probe)
          : element.matches('hr') || element.querySelector('hr') != null || text === block.markdown.trim();
      });
      if (match < 0) continue;
      const element = children[cursor + match]!;
      element.setAttribute('data-parity-block', block.key);
      element.setAttribute('data-parity-copy', String(copy));
      cursor += match + 1;
    }
  }
}

function measure(body: HTMLElement, root: Element, total: number) {
  pair(root, total);
  const origin = body.getBoundingClientRect();
  const blocks = new Map<string, Box>();
  for (const el of root.querySelectorAll<HTMLElement>('[data-parity-block]')) {
    blocks.set(`${el.dataset.parityBlock}@${el.dataset.parityCopy}`, boxOf(el.getBoundingClientRect(), origin));
  }
  if (anchor && body !== target && blocks.size) {
    const item = root.querySelector(`[data-parity-block="${anchor.key}"][data-parity-copy="${anchor.copy}"]`);
    shift.value = {...anchor, delta: item ? round(item.getBoundingClientRect().top - anchor.top) : undefined,
      scrollAfter: round(window.scrollY)};
    anchor = undefined;
  }
  return {box: boxOf(origin, origin), blocks};
}

function observe(
  body: typeof readBody,
  geometry: typeof read,
  contentRoot: (container: HTMLElement) => Element | null,
) {
  watch([body, copies], ([el, total], _, cleanup) => {
    if (!el) return;
    let frame = 0;
    let previous = '';
    function schedule() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const root = el && contentRoot(el);
        if (!el || !root) return;
        const next = measure(el, root, total);
        const key = JSON.stringify([next.box, [...next.blocks]]);
        if (key !== previous) {
          geometry.value = next;
          previous = key;
        }
      });
    }
    const mutations = new MutationObserver(schedule);
    mutations.observe(el, {childList: true, subtree: true, characterData: true});
    const release = observeResize(el, schedule);
    cleanup(() => {cancelAnimationFrame(frame); mutations.disconnect(); release();});
  }, {flush: 'post'});
}
observe(readBody, read, element => element.firstElementChild);
observe(editBody, edit, element => element.querySelector('[contenteditable]'));

watch([copies, () => props.hasPlugins, () => props.view], () => {
  editing.value = false;
  read.value = undefined;
  edit.value = undefined;
  shift.value = undefined;
  anchor = undefined;
});
const rows = computed(() => [
  {key: 'surface', label: 'Whole surface', a: read.value?.box, b: edit.value?.box},
  ...MARKDOWN_PARITY_BLOCKS.map(block => ({
    key: block.key, label: block.label, a: read.value?.blocks.get(`${block.key}@1`),
    b: edit.value?.blocks.get(`${block.key}@1`),
  })),
]);
const leftLabel = computed(() => toggle.value ? 'Read (last measured)' : 'Markdown (read)');
const rightLabel = computed(() => toggle.value ? 'Edit (last measured)' : 'RichText (edit)');
const fields = ['top', 'height', 'width'] as const;
const sizeText = (geometry?: Geometry, box?: Box) => geometry == null ? 'not measured'
  : box == null ? 'not paired' : `${format(box.top)} / ${format(box.height)}`;
const dataBox = (box?: Box) => box && `${box.top} ${box.height} ${box.width}`;
</script>

<template>
  <div class="parity" :data-parity-sandbox="view" :data-parity-copies="copies">
    <Banner status="info" title="Diagnostic sandbox: current behavior, not a parity promise"
      description="Core Markdown (read) and RichTextEditor (edit) render the same Markdown source. Differences shown here are findings about the components today, and the measurements are diagnostic, not targets." />
    <template v-if="toggle">
      <div ref="controls" class="controls">
        <ToggleButton label="Edit mode" :is-pressed="editing" @pressed-change="switchMode" />
        <span :data-parity-anchor="shift?.key ?? ''" :data-parity-anchor-copy="shift?.copy"
          :data-parity-anchor-delta="shift?.delta"
          :data-parity-anchor-scroll="shift && `${shift.scrollY} ${shift.scrollAfter}`">
          <Text type="supporting">{{ visibleAnchor }}</Text>
        </span>
      </div>
      <Text as="p" type="supporting">
        Edit mode swaps Markdown for a RichTextEditor imported from the same source.
        Read mode always shows the source as authored, so edits are discarded when you switch back.
      </Text>
    </template>
    <Text v-if="overlay" as="p" type="supporting">
      RichText (edit) is drawn over Markdown (read) with a difference blend,
      so pixels that match cancel to black. The overlay is a picture only:
      the editor is not interactive in this view.
    </Text>
    <div :class="{'columns': !toggle && !overlay, 'overlay': overlay, 'hosted': overlay && hosted}">
      <section v-if="!toggle || !editing" aria-label="Markdown, read mode" class="surface"
        :class="{hosted: hosted && !overlay}"
        :data-parity-surface="toggle ? 'toggle' : 'markdown'" :data-parity-mode="toggle ? 'read' : undefined">
        <Text v-if="!overlay" as="p" type="label">Markdown, read mode</Text>
        <div ref="readBody" data-parity-body>
          <Markdown :children="source" :autolink="hasPlugins ? 'gfm' : undefined"
            :plugins="hasPlugins ? markdownDemoPlugins : undefined" />
        </div>
      </section>
      <section v-if="!toggle || editing" aria-label="RichText, edit mode" class="surface"
        :class="{hosted: hosted && !overlay, difference: overlay}" :inert="overlay || undefined"
        :data-parity-surface="toggle ? 'toggle' : 'richtext'" :data-parity-mode="toggle ? 'edit' : undefined">
        <Text v-if="!overlay" as="p" type="label">RichText, edit mode</Text>
        <div ref="editBody" data-parity-body>
          <RichTextEditor :key="`${copies}:${hasPlugins}`" label="Document" is-label-hidden
            :default-value="state" :xstyle="toggle ? inPlace : undefined">
            <template #toolbar><RichTextEditorToolbar /></template>
            <template v-if="hasPlugins" #plugins><RichTextEditorAutoLinkPlugin /></template>
          </RichTextEditor>
        </div>
      </section>
    </div>
    <Text as="div" type="supporting">
      <div class="table-scroller" role="region" aria-label="Diagnostic measurements" tabindex="0">
        <table data-parity-measurements>
          <caption>Diagnostic measurements, not targets. Border-box top / height in px
          from each surface’s top edge, first copy of the document. Δ is {{ rightLabel }} minus {{ leftLabel }}.</caption>
          <thead><tr>
            <th scope="col">Block</th><th scope="col">{{ leftLabel }}</th><th scope="col">{{ rightLabel }}</th>
            <th scope="col">Δ top</th><th scope="col">Δ height</th><th scope="col">Δ width</th>
          </tr></thead>
          <tbody>
            <tr v-for="row in rows" :key="row.key" :data-parity-row="row.key"
              :data-parity-left="dataBox(row.a)" :data-parity-right="dataBox(row.b)">
              <th scope="row">{{ row.label }}</th><td>{{ sizeText(read, row.a) }}</td><td>{{ sizeText(edit, row.b) }}</td>
              <td v-for="field in fields" :key="field">{{ row.a && row.b ? signed(round(row.b[field] - row.a[field])) : '—' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </Text>
  </div>
</template>

<style scoped>
.parity {display: flex; flex-direction: column; gap: var(--spacing-4);}
.columns {display: grid; gap: var(--spacing-4); grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr)); align-items: start;}
.overlay {display: grid; align-items: start;}
.overlay > .surface {grid-area: 1 / 1;}
.difference {mix-blend-mode: difference;}
.surface {display: flex; flex-direction: column; gap: var(--spacing-2); min-width: 0;}
.hosted {width: 100%; max-width: 680px;}
.controls {position: sticky; top: 0; z-index: 2; display: flex; flex-wrap: wrap; align-items: center; gap: var(--spacing-3); padding-block: var(--spacing-2); background: var(--color-background-surface);}
.table-scroller {overflow-x: auto; max-width: 100%;}
table {border-collapse: collapse; font-variant-numeric: tabular-nums;}
caption {text-align: start; padding-block-end: var(--spacing-2);}
th, td {padding: var(--spacing-1) var(--spacing-2); border-block-end: 1px solid var(--color-border); text-align: end; white-space: nowrap;}
th:first-child {text-align: start;}
</style>
