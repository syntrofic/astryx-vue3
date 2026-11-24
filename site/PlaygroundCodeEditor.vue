<script setup lang="ts">
// Astryx Playground code editor adaptation. Copyright (c) Meta Platforms, Inc. MIT.
import { onMounted, onUnmounted, useTemplateRef, watch } from 'vue'
import * as monaco from 'monaco-editor/esm/vs/editor/editor.api.js'
import 'monaco-editor/esm/vs/editor/editor.all.js'
import 'monaco-editor/esm/vs/basic-languages/html/html.contribution.js'
import EditorWorker from 'monaco-editor/esm/vs/editor/editor.worker.js?worker'
import lightTheme from './playground-monaco-light.json'
import darkTheme from './playground-monaco-dark.json'
import propertyMetadata from './astryx-property-metadata.json'
import { componentPropertyDoc, localPropName, propertyControl } from './astryx-property-model'
import { siteText } from './locale'

const props = defineProps<{ mode: 'light' | 'dark' }>()
const code = defineModel<string>({ required: true })
const emit = defineEmits<{ ready: []; formatError: [message: string] }>()
const host = useTemplateRef<HTMLDivElement>('host')
const themeName = () => 'astryx-playground-' + props.mode
let editor: monaco.editor.IStandaloneCodeEditor | undefined
let model: monaco.editor.ITextModel | undefined
let provider: monaco.IDisposable | undefined
let completion: monaco.IDisposable | undefined
let change: monaco.IDisposable | undefined

async function formatSource(source: string) {
  const [{ format }, html, typescript, estree, css, babel] = await Promise.all([
    import('prettier/standalone'),
    import('prettier/plugins/html'),
    import('prettier/plugins/typescript'),
    import('prettier/plugins/estree'),
    import('prettier/plugins/postcss'),
    import('prettier/plugins/babel'),
  ])
  return format(source, {
    parser: 'vue',
    plugins: [html.default, typescript.default, estree.default, css.default, babel.default],
    singleQuote: true, semi: false, arrowParens: 'avoid', trailingComma: 'all',
  })
}

onMounted(() => {
  if (!host.value) return
  const environment = globalThis as typeof globalThis & { MonacoEnvironment?: monaco.Environment }
  environment.MonacoEnvironment ??= { getWorker: () => new EditorWorker() }
  monaco.editor.defineTheme('astryx-playground-light', lightTheme as monaco.editor.IStandaloneThemeData)
  monaco.editor.defineTheme('astryx-playground-dark', darkTheme as monaco.editor.IStandaloneThemeData)
  model = monaco.editor.createModel(code.value, 'html')
  completion = monaco.languages.registerCompletionItemProvider('html', {
    triggerCharacters: ['<', ' ', ':'],
    provideCompletionItems(document, position) {
      if (document !== model) return { suggestions: [] }
      const offset = document.getOffsetAt(position)
      const source = document.getValue()
      const start = source.lastIndexOf('<', offset - 1)
      if (start <= source.lastIndexOf('>', offset - 1)) return { suggestions: [] }
      const prefix = source.slice(start + 1, offset)
      const word = document.getWordUntilPosition(position)
      const range = new monaco.Range(position.lineNumber, word.startColumn, position.lineNumber, word.endColumn)
      if (/^S[\w]*$|^$/.test(prefix)) return {
        suggestions: Object.keys(propertyMetadata.bySymbol).map(label => ({
          label, kind: monaco.languages.CompletionItemKind.Class, insertText: label, range,
        })),
      }
      const name = /^(S[\w]+)\s/.exec(prefix)?.[1]
      const doc = name && componentPropertyDoc(name)
      return {
        suggestions: (doc ? doc.props : []).filter(prop => !prop.name.startsWith('on') && prop.name !== 'children').map(prop => {
          const label = localPropName(name!, prop.name).replace(/([a-z\d])([A-Z])/g, '$1-$2').toLowerCase()
          const kind = propertyControl(prop).kind
          return { label, kind: monaco.languages.CompletionItemKind.Property, detail: prop.type,
            documentation: prop.description ?? '',
            insertText: kind === 'boolean' ? label : `${label}="\${1}"`,
            insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet, range }
        }),
      }
    },
  })
  provider = monaco.languages.registerDocumentFormattingEditProvider('html', {
    async provideDocumentFormattingEdits(document, _options, cancellation) {
      if (document !== model) return []
      const version = document.getVersionId()
      try {
        const text = await formatSource(document.getValue())
        if (cancellation.isCancellationRequested || document.isDisposed() || document.getVersionId() !== version) return []
        return [{ range: document.getFullModelRange(), text }]
      } catch (error) {
        if (!cancellation.isCancellationRequested) emit('formatError', error instanceof Error ? error.message : String(error))
        return []
      }
    },
  })
  editor = monaco.editor.create(host.value, {
    model, theme: themeName(),
    ariaLabel: siteText('Vue 源码编辑器', 'Vue source editor'),
    automaticLayout: true, minimap: { enabled: false }, fontSize: 13, lineHeight: 21,
    scrollBeyondLastLine: false, wordWrap: 'on', padding: { top: 12, bottom: 12 },
    scrollbar: { verticalScrollbarSize: 9, horizontalScrollbarSize: 9 },
  })
  change = editor.onDidChangeModelContent(() => {
    const value = model?.getValue()
    if (value !== undefined && value !== code.value) code.value = value
  })
  emit('ready')
})

watch(code, (source) => {
  if (!model || !editor || source === model.getValue()) return
  editor.pushUndoStop()
  editor.executeEdits('playground', [{ range: model.getFullModelRange(), text: source }])
  editor.pushUndoStop()
})
watch(() => props.mode, () => {
  if (editor) monaco.editor.setTheme(themeName())
})
onUnmounted(() => {
  change?.dispose()
  completion?.dispose()
  provider?.dispose()
  editor?.dispose()
  model?.dispose()
})

async function format() {
  await editor?.getAction('editor.action.formatDocument')?.run()
}
defineExpose({ format })
</script>

<template><div ref="host" class="playground-code-editor"></div></template>

<style scoped>
.playground-code-editor { width: 100%; height: 100%; min-width: 0; min-height: 0; }
</style>
