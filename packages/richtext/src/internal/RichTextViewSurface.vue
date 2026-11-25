<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->
<script setup lang="ts">
import {computed, defineComponent, onBeforeUnmount, onErrorCaptured, onMounted, provide, shallowRef, watch, type VNode, type VNodeChild} from 'vue';
import {useTranslator} from '@syntrofic/core/i18n';
import {buildEditorFromExtensions} from '@lexical/extension';
import {registerRichText} from '@lexical/rich-text';
import {TableExtension} from '@lexical/table';
import {configExtension, defineExtension} from 'lexical';
import {DEFAULT_NODES} from '../editorNodes';
import {RichTextEditorContextKey} from '../editorContext';
import {sharedEditorTheme} from '../editorTheme';
import {pluginsOf} from '../markdownExtensions';
import type {RichTextViewProps} from '../RichTextView.types';
import {TextSemanticsExtension} from '../textSemantics';
import {registerBlockDirection} from './blockDirection';
import {registerCodeSyntax} from './codeSyntax';
import {sameLanguages} from '../codeLanguages';
import RichTextViewAdornments from './RichTextViewAdornments.vue';
import {attachRichTextDecorators} from './richTextDecorators';
import {registerTableColumnFloors, registerViewTableRegions} from './viewTableRegions';

const props = defineProps<Pick<RichTextViewProps, 'value' | 'nodes' | 'markdownExtensions' | 'codeLanguages' | 'namespace' | 'plugins'> & {
  onError: (error: Error) => void;
}>();
const editable = shallowRef<HTMLDivElement>();
const portals = shallowRef<VNode[]>([]);
const translate = useTranslator();
const languageList = computed<RichTextViewProps['codeLanguages']>(previous =>
  sameLanguages(previous, props.codeLanguages) ? previous : props.codeLanguages,
);
const adoptedPlugins = computed(() => pluginsOf(props.markdownExtensions ?? [], []));
const report = (error: unknown) => props.onError(error instanceof Error ? error : new Error(String(error)));

const editor = buildEditorFromExtensions(defineExtension({
  name: '@syntrofic/richtext/RichTextView',
  namespace: props.namespace ?? 'astryx-view',
  editable: false,
  $initialEditorState: props.value,
  nodes: [...DEFAULT_NODES, ...(props.nodes ?? [])],
  theme: sharedEditorTheme(),
  dependencies: [
    TextSemanticsExtension,
    configExtension(TableExtension, {
      hasCellMerge: false,
      hasCellBackgroundColor: false,
      hasTabHandler: false,
      hasHorizontalScroll: true,
    }),
  ],
  onError: report,
}));
provide(RichTextEditorContextKey, editor);
const RenderNodes = defineComponent(
  (nodeProps: {node?: VNodeChild}) => () => nodeProps.node,
  {props: ['node']},
);

function syncValue(value: string) {
  try {
    const state = editor.parseEditorState(value);
    editor.setEditorState(state);
  } catch (error) {
    report(error);
  }
}

const releases: (() => void)[] = [];
onMounted(() => {
  try {
    // Decorators must be registered before Lexical reconciles the stored nodes.
    void adoptedPlugins.value;
    releases.push(
      attachRichTextDecorators(editor, () => adoptedPlugins.value, next => { portals.value = next; }),
      registerRichText(editor),
      registerBlockDirection(editor),
    );
    if (editable.value) editor.setRootElement(editable.value);
    releases.push(registerTableColumnFloors(editor));
    watch(languageList, (languages, _, cleanup) => {
      const dispose = registerCodeSyntax(editor, languages);
      if (dispose) cleanup(dispose);
    }, {immediate: true});
    watch(() => translate('@astryx.table.label'), (label, _, cleanup) => {
      cleanup(registerViewTableRegions(editor, label));
    }, {immediate: true});
    watch(() => props.value, syncValue, {flush: 'post'});
  } catch (error) {
    report(error);
  }
});

onBeforeUnmount(() => {
  for (const dispose of releases.reverse()) dispose();
  editor.setRootElement(null);
  editor.dispose();
});
onErrorCaptured(error => {
  report(error);
  return false;
});
</script>

<template>
  <div ref="editable" contenteditable="false" spellcheck="false" />
  <RenderNodes :node="portals" />
  <RichTextViewAdornments :code-languages="codeLanguages" />
  <RenderNodes :node="plugins" />
  <slot />
</template>
