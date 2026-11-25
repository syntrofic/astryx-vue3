<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->
<script setup lang="ts">
import {computed, reactive, ref, shallowRef, useId, watch} from 'vue';
import {Banner, Button, Divider, Heading, Kbd, Selector, Switch, Tab, TabList, Text, TextArea} from '@syntrofic/core';
import {INSERT_HORIZONTAL_RULE_COMMAND} from '@lexical/extension';
import {INSERT_TABLE_COMMAND} from '@lexical/table';
import {BOLD_STAR, INLINE_CODE, ITALIC_UNDERSCORE, UNORDERED_LIST} from '@lexical/markdown';
import {$getSelection, $isRangeSelection, type EditorState} from 'lexical';
import {
  createRichTextExtension, editorStateJSONToMarkdown, markdownToEditorStateJSON,
  RichTextEditor, RichTextEditorAutoLinkPlugin, RichTextEditorToolbar, RichTextExtensionError, RichTextView,
  type RichTextEditorRef, type RichTextEditorSize, type RichTextEditorStatusType, type RichTextMarkdownExtension,
} from '@syntrofic/richtext';
import {markdownDemoPlugins} from './markdownStoryPlugins';
import {MARKDOWN_PARITY_SOURCE} from './richTextEditorParityFixture';
import {ImageNode, INSERT_IMAGE_COMMAND, registerStoryImages, type ImagePayload} from './richTextEditorImageStory';
import ImageDialog from './richTextEditorImageDialog.vue';

const extensions: RichTextMarkdownExtension[] = [];
const refused: string[] = [];
for (const plugin of markdownDemoPlugins) {
  try {
    extensions.push(createRichTextExtension(plugin));
  } catch (error) {
    if (error instanceof RichTextExtensionError) refused.push(error.plugin);
  }
}
const restricted = [BOLD_STAR, ITALIC_UNDERSCORE, INLINE_CODE, UNORDERED_LIST];
const PLUGIN_DOCUMENT = [
  '# Markdown plugins',
  '',
  'Ping @{ada} and @{grace} before the review; the TODO below belongs to the',
  'plugin RichText refuses, so it stays plain text here.',
  '',
  ':::note',
  'A callout block, drawn by the demo callout plugin.',
  ':::',
  '',
  'TODO: hand over the runbook.',
  '',
].join('\n');

const INTERACTION_DOCUMENT = [
  '# Feature interactions',
  '',
  'Each block below is here to be combined with another one.',
  '',
  '| Feature | Try | Watch |',
  '| :--- | :--- | :--- |',
  '| Toolbar in a cell | **bold** a word in this cell | the cell keeps its column |',
  '| Link in a list | Cmd/Ctrl+K on a list item | the item keeps its marker |',
  '',
  '- [ ] A task item with `inline code` and a https://astryx.dev URL',
  '- [x] A done item holding **bold** and *italic* text',
  '',
  '> A quote that holds a [link](https://astryx.dev) and a line break  ',
  '> continuing on the next line.',
  '',
  '```ts',
  "// Markdown shortcuts are inert inside a code block: type '# ' here.",
  'export const retries = (attempt: number): number => 2 ** attempt;',
  '```',
  '',
  '---',
  '',
  'Last paragraph, for pressing Enter against the end of the document.',
  '',
].join('\n');

const DOCUMENTS = {
  'kitchen-sink': {
    label: 'Kitchen sink (every Markdown block)',
    source: MARKDOWN_PARITY_SOURCE,
  },
  interactions: {
    label: 'Feature interactions',
    source: INTERACTION_DOCUMENT,
  },
  plugins: {label: 'Markdown plugins', source: PLUGIN_DOCUMENT},
  empty: {label: 'Empty document', source: ''},
} as const;

type DocumentKey = keyof typeof DOCUMENTS;

interface SerializedNodeLike {
  readonly type?: string;
  readonly children?: ReadonlyArray<SerializedNodeLike>;
  readonly text?: string;
  readonly format?: number | string;
  readonly tag?: string;
  readonly listType?: string;
  readonly language?: string;
  readonly url?: string;
  readonly checked?: boolean;
  readonly altText?: string;
  readonly width?: number | null;
}

const TEXT_FORMATS: ReadonlyArray<readonly [number, string]> = [
  [1, 'bold'],
  [2, 'italic'],
  [4, 'strikethrough'],
  [8, 'underline'],
  [16, 'code'],
  [32, 'subscript'],
  [64, 'superscript'],
  [128, 'highlight'],
];

function describeNode(node: SerializedNodeLike): string {
  const parts: string[] = [node.type ?? 'unknown'];
  if (node.tag != null) {
    parts.push(`tag=${node.tag}`);
  }
  if (node.listType != null) {
    parts.push(`list=${node.listType}`);
  }
  if (node.language != null) {
    parts.push(`lang=${node.language}`);
  }
  if (node.url != null) {
    parts.push(`url=${node.url}`);
  }
  if (node.checked != null) {
    parts.push(node.checked ? 'checked' : 'unchecked');
  }
  if (node.altText != null) {
    parts.push(`alt=${JSON.stringify(node.altText)}`);
  }
  if (node.width != null) {
    parts.push(`width=${node.width}`);
  }
  if (typeof node.format === 'number' && node.format > 0) {
    const flags = TEXT_FORMATS.filter(
      ([bit]) => ((node.format as number) & bit) !== 0,
    ).map(([, name]) => name);
    if (flags.length > 0) {
      parts.push(flags.join('+'));
    }
  } else if (typeof node.format === 'string' && node.format !== '') {
    parts.push(`align=${node.format}`);
  }
  if (node.text != null) {
    parts.push(JSON.stringify(node.text));
  }
  return parts.join(' ');
}

/** The serialized state as an indented node tree, like Lexical's TreeView. */
function toNodeTree(stateJSON: string): string {
  let root: SerializedNodeLike;
  try {
    root = (JSON.parse(stateJSON) as {root: SerializedNodeLike}).root;
  } catch (error) {
    return `(unparseable editor state: ${String(error)})`;
  }
  const lines: string[] = [];
  const walk = (node: SerializedNodeLike, depth: number) => {
    lines.push(`${'  '.repeat(depth)}${describeNode(node)}`);
    for (const child of node.children ?? []) {
      walk(child, depth + 1);
    }
  };
  walk(root, 0);
  return lines.join('\n');
}

interface ContentStats {
  readonly characters: number;
  readonly words: number;
  readonly nodes: number;
  readonly blocks: number;
  readonly images: number;
}

function toStats(stateJSON: string): ContentStats {
  let root: SerializedNodeLike;
  try {
    root = (JSON.parse(stateJSON) as {root: SerializedNodeLike}).root;
  } catch {
    return {characters: 0, words: 0, nodes: 0, blocks: 0, images: 0};
  }
  let characters = 0;
  let nodes = 0;
  let images = 0;
  const words: string[] = [];
  const walk = (node: SerializedNodeLike) => {
    nodes += 1;
    if (node.type === 'playground-image') {
      images += 1;
    }
    if (node.text != null) {
      characters += node.text.length;
      words.push(node.text);
    }
    for (const child of node.children ?? []) {
      walk(child);
    }
  };
  walk(root);
  return {
    characters,
    images,
    words: words
      .join(' ')
      .split(/\s+/)
      .filter(word => /[\p{L}\p{N}]/u.test(word)).length,
    // The root is the document, not a node in it.
    nodes: nodes - 1,
    blocks: root.children?.length ?? 0,
  };
}

type OutputTab = 'markdown' | 'html' | 'json' | 'tree' | 'view';

const OUTPUT_TABS: ReadonlyArray<{value: OutputTab; label: string}> = [
  {value: 'markdown', label: 'Markdown'},
  {value: 'html', label: 'HTML'},
  {value: 'json', label: 'Editor state'},
  {value: 'tree', label: 'Node tree'},
  {value: 'view', label: 'RichTextView'},
];

/**
 * The shortcuts this surface actually answers. Bold, italic and underline are
 * Lexical core's own key handling, and history, task checking and indentation
 * come from plugins the editor always renders — so those rows are true however
 * the switches stand. Cmd/Ctrl+K is registered by `RichTextEditorToolbar`, and
 * only while its link button is on, so that row is marked and listed only then:
 * a shortcut table that lists a dead key teaches the wrong thing.
 */
const SHORTCUTS: ReadonlyArray<{
  keys: string;
  action: string;
  needsLinkButton?: boolean;
  needsImages?: boolean;
}> = [
  {keys: 'mod+b', action: 'Bold'},
  {keys: 'mod+i', action: 'Italic'},
  {keys: 'mod+u', action: 'Underline'},
  {keys: 'mod+k', action: 'Insert or edit a link', needsLinkButton: true},
  {keys: 'mod+z', action: 'Undo'},
  {keys: 'mod+shift+z', action: 'Redo'},
  {keys: 'mod+enter', action: 'Check the task item holding the caret'},
  {
    keys: 'enter',
    action: "Open a selected image's controls",
    needsImages: true,
  },
  {keys: 'tab', action: 'Indent (Escape, then Tab, leaves the editor)'},
];


const editorRef = shallowRef<RichTextEditorRef>();
const options = reactive({
  toolbar: true, insertControls: true, link: true, newTabLinks: true, autolink: true,
  markdownShortcuts: true, markdownPlugins: true, images: true, restricted: false,
  readOnly: false, disabled: false, required: false, optional: false,
  autofocus: false, hideLabel: false, description: true, limit: false,
});
const size = ref<RichTextEditorSize>('md');
const toolbarSize = ref<RichTextEditorSize>('sm');
type StatusChoice = RichTextEditorStatusType | 'none';
type PlacementChoice = 'attached' | 'detached' | 'tooltip';
const statusType = ref<StatusChoice>('none');
const statusVariant = ref<PlacementChoice>('attached');
const status = computed(() => statusType.value === 'none' ? undefined : {
  type: statusType.value,
  message: statusType.value === 'error' ? 'This field is required.'
    : statusType.value === 'warning' ? 'Review this content before saving.' : 'Saved.',
});
const currentExtensions = computed(() => options.markdownPlugins ? extensions : undefined);
const transformers = computed(() => options.restricted ? restricted : undefined);
const imageNodes = [ImageNode];
const nodes = computed(() => options.images ? imageNodes : undefined);
const serializerOptions = computed(() => ({
  extensions: currentExtensions.value, transformers: transformers.value, nodes: nodes.value,
}));
const documentKey = ref<DocumentKey>('kitchen-sink');
const draft = ref<string>(DOCUMENTS[documentKey.value].source);
const seed = ref(markdownToEditorStateJSON(draft.value, serializerOptions.value));
const stateJSON = ref(seed.value);
const mountKey = ref(0);
const tab = ref<OutputTab>('markdown');
const outputId = useId();
const imageDialog = ref(false);
const html = ref('');
const stats = computed(() => toStats(stateJSON.value));
const editable = computed(() => !options.disabled && !options.readOnly);
const shortcuts = computed(() => SHORTCUTS.filter(item =>
  (!item.needsImages || options.images) && (!item.needsLinkButton || (options.toolbar && options.link))));
const sizes = ['sm', 'md', 'lg'].map(value => ({value, label: value}));
const statuses = [{value: 'none', label: 'None'}, {value: 'error', label: 'Error'},
  {value: 'warning', label: 'Warning'}, {value: 'success', label: 'Success'}];
const placements = ['attached', 'detached', 'tooltip'].map(value => ({value, label: value}));
const documents = Object.entries(DOCUMENTS).map(([value, {label}]) => ({value, label}));

function reload(markdown = draft.value) {
  seed.value = markdownToEditorStateJSON(markdown, serializerOptions.value);
  stateJSON.value = seed.value;
  mountKey.value++;
}
function load(value: string) {
  if (!(value in DOCUMENTS)) return;
  documentKey.value = value as DocumentKey;
  draft.value = DOCUMENTS[documentKey.value].source;
  reload();
}
function updateState(state: EditorState) {
  stateJSON.value = JSON.stringify(state.toJSON());
}
function exportMarkdown() {
  return editorRef.value?.getMarkdown() ?? editorStateJSONToMarkdown(stateJSON.value, serializerOptions.value);
}
function togglePlugins(enabled: boolean) {
  const current = exportMarkdown();
  options.markdownPlugins = enabled;
  reload(current);
}
function toggleAutofocus(enabled: boolean) {
  options.autofocus = enabled;
  seed.value = stateJSON.value;
  mountKey.value++;
}
function toggleImages(enabled: boolean) {
  if (enabled) {
    options.images = true;
    seed.value = stateJSON.value;
    mountKey.value++;
    return;
  }
  const markdown = exportMarkdown();
  options.images = false;
  imageDialog.value = false;
  reload(markdown);
}
function insertImage(image: ImagePayload) {
  const editor = editorRef.value?.getEditor();
  if (editor?.dispatchCommand(INSERT_IMAGE_COMMAND, image)) {
    imageDialog.value = false;
    requestAnimationFrame(() => editor.focus());
  }
}
watch([editorRef, () => options.images], ([editor, enabled], _, cleanup) => {
  if (editor && enabled) cleanup(registerStoryImages(editor.getEditor()));
}, {flush: 'post'});

function insertTable() {
  editorRef.value?.getEditor().dispatchCommand(INSERT_TABLE_COMMAND,
    {columns: '3', rows: '3', includeHeaders: {rows: true, columns: false}});
}
function insertRule() {
  editorRef.value?.getEditor().dispatchCommand(INSERT_HORIZONTAL_RULE_COMMAND, undefined);
}
function insertMention() {
  editorRef.value?.getEditor().update(() => {
    const selection = $getSelection();
    if ($isRangeSelection(selection)) selection.insertText('@{ada}');
  });
}
function pickTab(value: string) {
  if (OUTPUT_TABS.some(entry => entry.value === value)) tab.value = value as OutputTab;
}

watch([stateJSON, tab, editorRef], () => {
  if (tab.value === 'html') html.value = editorRef.value?.getHTML() ?? '';
}, {flush: 'post'});
const output = computed(() => {
  switch (tab.value) {
    case 'html': return html.value;
    case 'tree': return toNodeTree(stateJSON.value);
    case 'markdown':
      try {
        return editorStateJSONToMarkdown(stateJSON.value, serializerOptions.value);
      } catch (error) {
        return `(export failed: ${String(error)})`;
      }
    default: return stateJSON.value;
  }
});
</script>

<template>
  <div data-playground class="rich-text-playground">
    <Banner status="info" title="RichTextEditor playground"
      description="One editor, every feature. Switch features on the right and watch them meet on the same document; the panel below reads that editor's Markdown, HTML, state, node tree, and read-only render." />
    <div class="columns">
      <div class="group">
        <div data-playground-editor>
          <RichTextEditor
            :key="mountKey" ref="editorRef" label="Playground" placeholder="Write something, or load a document below…"
            min-height="12rem" :default-value="seed" :size="size" :is-label-hidden="options.hideLabel"
            :description="options.description ? 'Bold, italic, lists, task lists, quotes, links, code blocks and tables.' : undefined"
            :is-read-only="options.readOnly" :is-disabled="options.disabled" :is-required="options.required"
            :is-optional="options.optional" :has-auto-focus="options.autofocus" :status="status"
            :status-variant="statusVariant" :max-length="options.limit ? 500 : undefined"
            :has-markdown-shortcuts="options.markdownShortcuts" :transformers="transformers"
            :markdown-extensions="currentExtensions" :nodes="nodes" :on-change="updateState">
            <template v-if="options.toolbar" #toolbar>
              <RichTextEditorToolbar :size="toolbarSize" :has-link="options.link" :has-new-tab-links="options.newTabLinks">
                <template v-if="options.insertControls" #end>
                  <Button size="sm" variant="ghost" label="Table" :is-disabled="!editable"
                    tooltip="Insert a 3×3 table with a header row" @click="insertTable" />
                  <Button size="sm" variant="ghost" label="Rule" :is-disabled="!editable"
                    tooltip="Insert a horizontal rule" @click="insertRule" />
                  <Button size="sm" variant="ghost" label="Mention" :is-disabled="!editable"
                    tooltip="Insert the demo mention plugin's syntax at the caret" @click="insertMention" />
                  <Button v-if="options.images" size="sm" variant="ghost" label="Image" :is-disabled="!editable"
                    aria-haspopup="dialog" :aria-expanded="imageDialog" @click="imageDialog = true" />
                </template>
              </RichTextEditorToolbar>
            </template>
            <template v-if="options.autolink || options.images" #plugins>
              <RichTextEditorAutoLinkPlugin v-if="options.autolink" />
              <ImageDialog v-if="options.images" :is-open="imageDialog"
                @close="imageDialog = false" @insert="insertImage" />
            </template>
          </RichTextEditor>
        </div>

        <div data-playground-stats class="actions">
          <Text type="supporting">{{ stats.characters }} characters</Text>
          <Text type="supporting">{{ stats.words }} words</Text>
          <Text type="supporting">{{ stats.blocks }} top-level blocks</Text>
          <Text type="supporting">{{ stats.nodes }} nodes</Text>
          <Text v-if="stats.images" type="supporting">{{ stats.images === 1 ? '1 image' : `${stats.images} images` }}</Text>
        </div>
        <div class="actions">
          <Button size="sm" label="Focus" @click="editorRef?.focus()" />
          <Button size="sm" label="Clear" @click="editorRef?.clear()" />
          <Button size="sm" label="Reload document" @click="reload()" />
          <Button size="sm" label="Markdown → import box"
            tooltip="Export what the editor holds now into the import box, to re-import it"
            @click="draft = exportMarkdown()" />
        </div>

        <div class="panel">
          <TabList :value="tab" :on-change="pickTab" role="tablist" size="sm" has-divider aria-label="Editor output">
            <Tab v-for="entry in OUTPUT_TABS" :id="`${outputId}-tab-${entry.value}`" :key="entry.value"
              :value="entry.value" :label="entry.label" :panel-id="`${outputId}-${entry.value}`" />
          </TabList>
          <div v-for="entry in OUTPUT_TABS" v-show="entry.value === tab" :id="`${outputId}-${entry.value}`" :key="entry.value"
            role="tabpanel" tabindex="0" :aria-labelledby="`${outputId}-tab-${entry.value}`"
            :data-playground-output="entry.value === tab ? tab : undefined" class="output-panel">
            <template v-if="entry.value === tab">
              <RichTextView v-if="tab === 'view'" :key="options.images ? 'with-images' : 'without-images'"
                :value="stateJSON" :markdown-extensions="currentExtensions" :nodes="nodes" />
              <template v-else>
                <Text v-if="tab === 'markdown' && stats.images > 0" type="supporting">
                  {{ stats.images === 1 ? 'One image is' : `${stats.images} images are` }} missing from this Markdown.
                  RichText’s default transformer array is internal, and the transformers prop replaces it whole,
                  so a caller cannot add an image transformer without giving up tables, task lists and the rest
                  of the dialect. An image still reaches the editor state, HTML export and RichTextView.
                </Text>
                <pre>{{ output }}</pre>
              </template>
            </template>
          </div>
        </div>
      </div>

      <aside data-playground-settings class="panel group settings">
        <Heading :level="3">Plugins</Heading>
        <Switch size="sm" label="Toolbar" description="RichTextEditorToolbar in the editor's toolbar slot" v-model:value="options.toolbar" />
        <Switch size="sm" label="Insert controls" description="Table, rule, mention and image, in the toolbar's endContent slot"
          v-model:value="options.insertControls" :is-disabled="!options.toolbar" />
        <Switch size="sm" label="Link button" v-model:value="options.link" :is-disabled="!options.toolbar" />
        <Switch size="sm" label="Links open in a new tab" v-model:value="options.newTabLinks" :is-disabled="!options.toolbar || !options.link" />
        <Switch size="sm" label="Autolink" description="RichTextEditorAutoLinkPlugin: typed and pasted URLs" v-model:value="options.autolink" />
        <Switch size="sm" label="Markdown shortcuts" description="Typing '# ', '- ', '> ' and '```'" v-model:value="options.markdownShortcuts" />
        <Switch size="sm" label="Markdown plugins" description="The demo mention and callout plugins, adopted with createRichTextExtension. Switching re-imports the document from Markdown, where images do not survive."
          :value="options.markdownPlugins" :on-change="togglePlugins" />
        <Switch size="sm" label="Images" :value="options.images" :on-change="toggleImages"
          description="A custom ImageNode through the nodes prop: insert from the toolbar, drop or paste an image file, drag the handle to resize" />
        <Switch size="sm" label="Restricted transformers" description="Only bold, italic, inline code and bullets — in shortcuts AND in the Markdown export" v-model:value="options.restricted" />
        <Text v-if="refused.length" type="supporting">
          Refused by createRichTextExtension: {{ refused.join(', ') }} — a transform plugin stays on the read-only Markdown surface.
        </Text>

        <Divider />
        <Heading :level="3">Field</Heading>
        <Selector size="sm" label="Editor size" :value="size" :options="sizes" :on-change="value => size = value as RichTextEditorSize" />
        <Selector size="sm" label="Toolbar size" :value="toolbarSize" :options="sizes" :is-disabled="!options.toolbar"
          :on-change="value => toolbarSize = value as RichTextEditorSize" />
        <Selector size="sm" label="Status" :value="statusType" :options="statuses"
          :on-change="value => statusType = value as StatusChoice" />
        <Selector size="sm" label="Status placement" :value="statusVariant" :options="placements" :is-disabled="statusType === 'none'"
          :on-change="value => statusVariant = value as PlacementChoice" />
        <Switch size="sm" label="Read-only" description="Not editable, full opacity, still focusable" v-model:value="options.readOnly" />
        <Switch size="sm" label="Disabled" description="Wins over read-only" v-model:value="options.disabled" />
        <Switch size="sm" label="Required" :value="options.required"
          :on-change="value => {options.required = value; if (value) options.optional = false;}" />
        <Switch size="sm" label="Optional" description="Mutually exclusive with required" :value="options.optional"
          :on-change="value => {options.optional = value; if (value) options.required = false;}" />
        <Switch size="sm" label="Autofocus" :value="options.autofocus" :on-change="toggleAutofocus" />
        <Switch size="sm" label="Hide label" v-model:value="options.hideLabel" />
        <Switch size="sm" label="Description" v-model:value="options.description" />
        <Switch size="sm" label="Character limit (500)" v-model:value="options.limit" />

        <Divider />
        <Heading :level="3">Document</Heading>
        <Selector size="sm" label="Load a document" :value="documentKey" :options="documents" :on-change="load" />
        <TextArea size="sm" label="Markdown in" description="markdownToEditorStateJSON(…) seeds the editor"
          :rows="8" :value="draft" :on-change="value => draft = value" />
        <Button size="sm" variant="primary" label="Load into the editor" @click="reload()" />

        <Divider />
        <Heading :level="3">Shortcuts</Heading>
        <div v-for="shortcut in shortcuts" :key="shortcut.keys" class="shortcut">
          <Text type="supporting">{{ shortcut.action }}</Text><Kbd :keys="shortcut.keys" />
        </div>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.rich-text-playground {display: grid; gap: var(--spacing-4);}
.columns {display: grid; grid-template-columns: minmax(0, 1fr) minmax(240px, 320px); gap: var(--spacing-4); align-items: start;}
.group {display: grid; align-content: start; gap: var(--spacing-3); min-width: 0;}
.actions, .shortcut {display: flex; align-items: center; gap: var(--spacing-2); flex-wrap: wrap;}
.shortcut {justify-content: space-between;}
.panel {border: 1px solid var(--color-border); border-radius: var(--radius-container); overflow: hidden; min-width: 0;}
.settings {padding: var(--spacing-4);}
.output-panel {max-height: 380px; overflow: auto; padding: var(--spacing-3);}
pre {font-family: var(--font-family-code); font-size: var(--text-code-size); line-height: var(--text-code-leading); margin: 0; white-space: pre-wrap; overflow-wrap: anywhere;}
@media (max-width: 760px) {.columns {grid-template-columns: minmax(0, 1fr);}}
</style>
