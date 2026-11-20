<script setup lang="ts">
import { computed, markRaw, ref, useId, useTemplateRef, watch } from 'vue'
import { Extension, type Editor, type Extensions } from '@tiptap/core'
import { EditorContent, useEditor } from '@tiptap/vue-3'
import { BubbleMenu, FloatingMenu } from '@tiptap/vue-3/menus'
import { Plugin } from '@tiptap/pm/state'
import { Placeholder } from '@tiptap/extensions'
import StarterKit from '@tiptap/starter-kit'
import { ToolbarButton, ToolbarRoot } from 'reka-ui'
import { contentUrl } from '../internal/content-url'
import { actions, blockStyles, currentBlock, editorCommands, marks, richTextMessages,
  type RichTextAction, type RichTextDetails, type RichTextDocument, type RichTextMessages, type RichTextSuggestion } from '../internal/rich-text-commands'
import { useRichTextSuggestions } from '../internal/rich-text-suggestions'
import { onFormReset } from '../internal/form-reset'
import SButton from './SButton.vue'
import SMotionText from './SMotionText.vue'
import SNumberValue from './SNumberValue.vue'
import SPopover from './SPopover.vue'

const props = withDefaults(defineProps<{
  label?: string
  placeholder?: string
  name?: string
  form?: string
  maxLength?: number
  showCount?: boolean
  showWordCount?: boolean
  disabled?: boolean
  readonly?: boolean
  bubble?: boolean
  floating?: boolean
  suggestions?: readonly RichTextSuggestion[] | false
  messages?: Partial<RichTextMessages>
  extensions?: Extensions
  locale?: string
  defaultValue?: RichTextDocument
  variant?: 'primary' | 'secondary'
}>(), { label: 'Rich text', placeholder: 'Start writing…', showCount: true, bubble: true, suggestions: undefined, variant: 'primary' })
const emit = defineEmits<{ change: [value: RichTextDocument, details: RichTextDetails]; contentError: [error: Error] }>()
defineSlots<{
  toolbar(props: { editor: Editor | undefined; run: (action: RichTextAction) => void }): unknown
  bubble(props: { editor: Editor; run: (action: RichTextAction) => void }): unknown
  floating(props: { editor: Editor; run: (action: RichTextAction) => void }): unknown
  footer(props: { characters: number; words: number; overLimit: boolean }): unknown
}>()
const value = defineModel<RichTextDocument>()
const empty: RichTextDocument = { type: 'doc', content: [{ type: 'paragraph' }] }
const initial = value.value ?? props.defaultValue ?? empty
const uid = useId()
const suggestionId = `sy-editor-${uid}-suggestions`
const native = useTemplateRef<HTMLInputElement>('native')
const documentRegion = useTemplateRef<HTMLDivElement>('documentRegion')
const messages = computed(() => ({ ...richTextMessages, ...props.messages }))
const canEdit = computed(() => !props.disabled && !props.readonly)
const step = ref(0)
const linkOpen = ref(false)
const linkText = ref('')
const invalidLink = ref(false)
const normalizedLimit = computed(() => typeof props.maxLength === 'number' && Number.isFinite(props.maxLength) ? Math.max(0, Math.floor(props.maxLength)) : undefined)

const segmenters = computed(() => ({
  words: new Intl.Segmenter(props.locale, { granularity: 'word' }),
  characters: new Intl.Segmenter(props.locale, { granularity: 'grapheme' }),
}))
const charactersOf = (text: string) => Array.from(segmenters.value.characters.segment(text)).length
const wordsOf = (text: string) => Array.from(segmenters.value.words.segment(text)).filter(part => part.isWordLike).length
const suggestions = useRichTextSuggestions(suggestionId,
  () => props.suggestions || blockStyles.filter(item => item !== 'paragraph').map(id => ({
    id, label: messages.value[id], run: (editor: Editor) => { editorCommands[id](editor.chain()).run() },
  })),
  () => canEdit.value && props.suggestions !== false,
)
const { host, visible, active, items, choose, cleanup } = suggestions
const sizeLimit = Extension.create({
  name: 'syntroficTextLimit',
  addProseMirrorPlugins() {
    return [new Plugin({
      filterTransaction(transaction, state) {
        const limit = normalizedLimit.value
        if (limit === undefined || !transaction.docChanged || transaction.getMeta('syntrofic-replace')) return true
        const count = charactersOf(transaction.doc.textContent)
        return count <= limit || count < charactersOf(state.doc.textContent)
      },
    })]
  },
})
let serialized = JSON.stringify(initial)
const serializedValue = ref(serialized)
const editor = useEditor({
  content: initial,
  editable: canEdit.value,
  enableContentCheck: true,
  extensions: [
    StarterKit.configure({
      heading: { levels: [1, 2, 3] },
      link: { openOnClick: false, defaultProtocol: 'https', isAllowedUri: url => contentUrl(url) !== undefined },
    }),
    Placeholder.configure({ placeholder: () => props.placeholder }),
    sizeLimit, suggestions.extension, ...(props.extensions ?? []).map(item => markRaw(item)),
  ],
  editorProps: {
    attributes: { class: 'sy-rich-text__editable sy-prose', role: 'textbox', 'aria-multiline': 'true' },
  },
  onTransaction: () => { step.value++ },
  onContentError: ({ error }) => emit('contentError', error),
  onUpdate: ({ editor }) => {
    const document = editor.getJSON()
    serialized = JSON.stringify(document)
    serializedValue.value = serialized
    const text = editor.getText()
    value.value = document
    emit('change', document, { html: editor.getHTML(), text, empty: editor.isEmpty, characters: charactersOf(editor.state.doc.textContent), words: wordsOf(text) })
  },
})

function replace(document: RichTextDocument) {
  const json = JSON.stringify(document)
  if (json === serialized) return
  if (!editor.value) return
  try {
    editor.value.chain().setMeta('syntrofic-replace', true).setMeta('addToHistory', false)
      .setContent(document, { emitUpdate: false, errorOnInvalidContent: true }).run()
    serialized = JSON.stringify(editor.value.getJSON())
    serializedValue.value = serialized
  } catch (error) {
    emit('contentError', error instanceof Error ? error : new Error(String(error)))
  }
}
watch(() => [editor.value, value.value] as const, ([instance, document], [previous]) => {
  if (!instance) return
  if (instance !== previous) serializedValue.value = JSON.stringify(instance.getJSON())
  replace(document ?? props.defaultValue ?? empty)
})
onFormReset(() => native.value, () => {
  replace(initial)
  value.value = initial
  linkOpen.value = false
})
watch([editor, canEdit, () => props.disabled], ([instance, editable, disabled]) => {
  if (!instance) return
  instance.setEditable(editable, false)
  const dom = instance.view.dom
  dom.setAttribute('aria-labelledby', `${uid}-label`)
  dom.setAttribute('aria-readonly', String(!editable))
  dom.setAttribute('aria-disabled', String(Boolean(disabled)))
  dom.setAttribute('tabindex', disabled ? '-1' : '0')
  if (!editable) linkOpen.value = false
}, { flush: 'post', immediate: true })

const count = computed(() => { void step.value; return charactersOf(editor.value?.state.doc.textContent ?? plainText(initial)) })
const wordCount = computed(() => { void step.value; return wordsOf(editor.value?.getText() ?? plainText(initial)) })
const overLimit = computed(() => normalizedLimit.value !== undefined && count.value > normalizedLimit.value)
watch([editor, overLimit, () => props.showCount], ([instance, invalid, countShown]) => {
  if (!instance) return
  instance.view.dom.setAttribute('aria-invalid', String(invalid))
  if (countShown) instance.view.dom.setAttribute('aria-describedby', `${uid}-count`)
  else instance.view.dom.removeAttribute('aria-describedby')
}, { flush: 'post', immediate: true })
const block = computed(() => { void step.value; return currentBlock(editor.value) })
const linked = computed(() => { void step.value; return Boolean(editor.value?.isActive('link')) })

function plainText(document: RichTextDocument): string {
  return document.text ?? document.content?.map(plainText).join(document.type === 'doc' ? '\n' : '') ?? ''
}

function permitted(action: RichTextAction) {
  void step.value
  return Boolean(canEdit.value && editor.value && editorCommands[action](editor.value.can().chain()).run())
}
function selected(action: typeof marks[number]) {
  void step.value
  return Boolean(editor.value?.isActive(action))
}
function run(action: RichTextAction) {
  const instance = editor.value
  if (!canEdit.value || !instance) return
  editorCommands[action](instance.chain()).run()
  instance.view.focus()
}
function updateLink(open: boolean | undefined) {
  if (open) {
    linkText.value = String(editor.value?.getAttributes('link').href ?? '')
    invalidLink.value = false
  }
  linkOpen.value = Boolean(open)
}
function linkKey(event: KeyboardEvent) {
  if (event.isComposing) return
  event.preventDefault()
  event.stopPropagation()
  applyLink()
}
function applyLink() {
  if (!editor.value || !canEdit.value) return
  const input = linkText.value.trim()
  const href = contentUrl(/^[\w.-]+\.[a-z]{2,}(?:[/?#]|$)/i.test(input) ? 'https://' + input : input)
  if (!href) {
    invalidLink.value = true
    return
  }
  editor.value.chain().extendMarkRange('link').setLink({ href }).run()
  linkOpen.value = false
}
function unlink() {
  if (!editor.value || !canEdit.value) return
  editor.value.chain().extendMarkRange('link').unsetLink().run()
  linkOpen.value = false
}
</script>

<template>
  <section class="sy-rich-text" :data-variant="variant" :data-disabled="disabled || undefined" :data-readonly="readonly || undefined">
    <span :id="uid + '-label'" class="sy-field__label">{{ label }}</span>
    <div class="sy-rich-text__shell">
      <div v-if="!readonly" class="sy-rich-text__toolbar">
        <slot name="toolbar" :editor="editor" :run="run">
          <select class="sy-field__control sy-rich-text__block" :aria-label="messages.blockStyle" :value="block" :disabled="!canEdit || !editor"
            @change="run(($event.target as HTMLSelectElement).value as RichTextAction)">
            <option v-for="option in blockStyles" :key="option" :value="option">{{ messages[option] }}</option>
          </select>
          <ToolbarRoot class="sy-rich-text__tools" :aria-label="messages.toolbar">
            <ToolbarButton v-for="item in marks" :key="item" as-child :disabled="!permitted(item)">
              <SButton size="sm" variant="ghost" :aria-pressed="selected(item)" :disabled="!permitted(item)"
                @mousedown.prevent @click="run(item)">{{ messages[item] }}</SButton>
            </ToolbarButton>
            <SPopover :open="linkOpen" @update:open="updateLink">
              <template #trigger>
                <ToolbarButton as-child :disabled="!canEdit || !editor">
                  <SButton size="sm" variant="ghost" :disabled="!canEdit || !editor" @mousedown.prevent>{{ messages.link }}</SButton>
                </ToolbarButton>
              </template>
              <div class="sy-rich-text__link">
                <div class="sy-rich-text__link-fields">
                  <label :for="uid + '-url'" class="sy-field__label">{{ messages.url }}</label>
                  <input :id="uid + '-url'" v-model="linkText" class="sy-field__control" :aria-invalid="invalidLink || undefined"
                    :aria-describedby="invalidLink ? uid + '-url-error' : undefined" inputmode="url" @input="invalidLink = false" @keydown.enter="linkKey">
                  <span :id="uid + '-url-error'" class="sy-rich-text__link-error"><SMotionText :value="invalidLink ? messages.invalidUrl : ''" announce /></span>
                  <div class="sy-rich-text__tools">
                    <SButton size="sm" @click="applyLink">{{ messages.apply }}</SButton>
                    <SButton size="sm" variant="secondary" :disabled="!linked" @click="unlink">{{ messages.unlink }}</SButton>
                  </div>
                </div>
              </div>
            </SPopover>
            <ToolbarButton v-for="item in actions" :key="item" as-child :disabled="!permitted(item)">
              <SButton size="sm" variant="ghost" :disabled="!permitted(item)" @mousedown.prevent @click="run(item)">{{ messages[item] }}</SButton>
            </ToolbarButton>
          </ToolbarRoot>
        </slot>
      </div>
      <div ref="documentRegion" class="sy-rich-text__document">
        <EditorContent v-if="editor" :editor="editor" class="sy-rich-text__body" />
        <p v-else class="sy-rich-text__editable sy-rich-text__placeholder">{{ plainText(initial) || placeholder }}</p>
        <BubbleMenu v-if="editor && canEdit && bubble" :editor="editor" class="sy-rich-text__float" :options="{ placement: 'top', offset: 7, shift: { padding: 8, boundary: documentRegion ?? 'clippingAncestors' } }">
          <div class="sy-rich-text__float-body" role="toolbar" :aria-label="messages.selection">
            <slot name="bubble" :editor="editor" :run="run">
              <SButton v-for="item in (['bold', 'italic', 'code'] as const)" :key="item" size="sm" variant="ghost"
                :aria-pressed="selected(item)" @mousedown.prevent @click="run(item)">{{ messages[item] }}</SButton>
            </slot>
          </div>
        </BubbleMenu>
        <FloatingMenu v-if="editor && canEdit && floating" :editor="editor" class="sy-rich-text__float" :options="{ placement: 'bottom-start', offset: 6 }">
          <div class="sy-rich-text__float-body" role="toolbar" :aria-label="messages.insert">
            <slot name="floating" :editor="editor" :run="run">
              <SButton size="sm" variant="ghost" @mousedown.prevent @click="run('h2')">{{ messages.h2 }}</SButton>
              <SButton size="sm" variant="ghost" @mousedown.prevent @click="run('bullets')">{{ messages.bullets }}</SButton>
            </slot>
          </div>
        </FloatingMenu>
        <div :id="suggestionId + '-container'" />
      </div>
      <div v-if="showCount || $slots.footer" :id="uid + '-count'" class="sy-rich-text__footer" :data-over-limit="overLimit || undefined">
        <slot name="footer" :characters="count" :words="wordCount" :over-limit="overLimit">
          <SNumberValue :value="count" :reserve="3" :locale="locale" />
          <span v-if="normalizedLimit !== undefined"> / {{ normalizedLimit }}</span>
          <span>{{ messages.characters }}</span>
          <template v-if="showWordCount"><SNumberValue :value="wordCount" :reserve="3" :locale="locale" /><span>{{ messages.words }}</span></template>
        </slot>
      </div>
      <input v-if="name" ref="native" type="hidden" :name="name" :form="form" :value="serializedValue" :disabled="disabled">
    </div>
    <Teleport v-if="host" :to="host">
      <Transition name="sy-suggestion" @after-leave="cleanup">
        <div v-if="visible" :id="suggestionId" class="sy-rich-text__suggestions" role="listbox" :aria-label="messages.suggestions">
          <div v-for="(item, index) in items" :id="suggestionId + '-' + index" :key="item.id" role="option"
            :aria-selected="active === index" @mousedown.prevent @click="choose(index)">{{ item.label }}</div>
          <div v-if="!items.length" class="sy-rich-text__no-suggestions">{{ messages.noSuggestions }}</div>
        </div>
      </Transition>
    </Teleport>
  </section>
</template>
