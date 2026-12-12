<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {
  computed,
  onScopeDispose,
  provide,
  shallowRef,
  useAttrs,
  useId,
  useSlots,
  watch,
  watchEffect,
  type ComponentPublicInstance,
  type VNode,
} from 'vue';
import {$getRoot, $isParagraphNode, $isTextNode, mergeRegister} from 'lexical';
import {
  Field,
  inputStatusBorderStyles,
  inputStatusFocusWithinStyles,
  inputStatusHoverShadowStyles,
  inputWrapperStyles,
} from '@syntrofic/core/Field';
import {useInputStatusIcon} from '@syntrofic/core/composables';
import {useSize} from '@syntrofic/core/SizeContext';
import {VisuallyHidden} from '@syntrofic/core/VisuallyHidden';
import {useTranslator} from '@syntrofic/core/i18n';
import {isRenderable, themeProps, toStyle} from '@syntrofic/core/utils';
import {RichTextEditorContextKey} from './editorContext';
import type {RichTextEditorOptions} from './RichTextEditor.types';
import RichTextViewAdornments from './internal/RichTextViewAdornments.vue';
import {
  createEditorHandle,
  createRichTextEditor,
  installMarkdownShortcuts,
  registerEditorBehavior,
} from './internal/editorLifecycle';
import {registerDisabledLinkGuard} from './internal/editorFocusAndLinks';
import {registerCodeSyntax} from './internal/codeSyntax';
import {registerExtensionSelection} from './internal/editorExtensionSelection';
import {attachRichTextDecorators} from './internal/richTextDecorators';
import {pluginsOf} from './markdownExtensions';
import {DEFAULT_TRANSFORMERS} from './markdownTable';
import {registerTaskListEditing} from './markdownTaskList';

defineOptions({name: 'AstryxRichTextEditor', inheritAttrs: false});
const props = withDefaults(defineProps<RichTextEditorOptions>(), {
  isLabelHidden: false,
  isOptional: false,
  isRequired: false,
  isReadOnly: false,
  isDisabled: false,
  statusVariant: 'attached',
  minHeight: '4.5rem',
  hasMarkdownShortcuts: true,
  hasAutoFocus: false,
  namespace: 'astryx-editor',
});
const attrs = useAttrs();
const slots = useSlots();
const size = useSize(() => props.size, 'md');
const t = useTranslator();
const inputID = useId();
const labelID = useId();
const descriptionID = useId();
const statusMessageID = useId();
const placeholderID = useId();
const counterID = useId();
const tabEscapeHintID = useId();

const editable = computed(() => !props.isReadOnly && !props.isDisabled);
// Check extensions even when the current document has no plugin nodes.
// A configuration error belongs to the caller, not to a document parser.
const markdownPlugins = shallowRef<ReturnType<typeof pluginsOf>>([]);
watchEffect(() => {
  markdownPlugins.value = pluginsOf(
    props.markdownExtensions ?? [],
    props.transformers ?? DEFAULT_TRANSFORMERS,
  );
});
const editor = createRichTextEditor(props, editable.value);
provide(RichTextEditorContextKey, editor);
defineExpose(createEditorHandle(editor, props, () => editable.value));

const mounted = shallowRef(false);
const editorEditable = shallowRef(editor.isEditable());
const showPlaceholder = shallowRef(true);
const charCount = shallowRef(0);
const decorators = shallowRef<VNode[]>([]);
function updatePlaceholder() {
  showPlaceholder.value = editor.getEditorState().read(() => {
    const root = $getRoot();
    if (editor.isComposing() || root.getTextContent() !== '') return false;
    const children = root.getChildren();
    const [first] = children;
    return (
      children.length === 0 ||
      (children.length === 1 &&
        $isParagraphNode(first) &&
        first.getIndent() === 0 &&
        first.getChildren().every($isTextNode))
    );
  });
}

let disposeBehavior: (() => void) | undefined;
let disposed = false;
function setEditorSurface(element: Element | ComponentPublicInstance | null) {
  if (disposed) return;
  const root = element && 'nodeType' in element ? (element as HTMLDivElement) : null;
  if (editor.getRootElement() === root) return;
  if (root) {
    editorEditable.value = editor.isEditable();
    disposeBehavior ??= mergeRegister(
      registerEditorBehavior(editor, props),
      editor.registerEditableListener((value) => {
        editorEditable.value = value;
      }),
      editor.registerUpdateListener(updatePlaceholder),
      attachRichTextDecorators(
        editor,
        () => markdownPlugins.value,
        (value) => {
          decorators.value = value;
        },
      ),
      registerExtensionSelection(editor, () => markdownPlugins.value.length > 0),
    );
  }
  // A sibling plugin's mounted hook can use the editor and change its editability.
  editor.setRootElement(root);
  if (root) updatePlaceholder();
  mounted.value = root != null;
}
onScopeDispose(() => {
  disposed = true;
  disposeBehavior?.();
  editor.setRootElement(null);
  editor.dispose();
});
watch(editable, (value) => editor.setEditable(value), {flush: 'post'});
watch(
  [mounted, () => props.hasAutoFocus],
  ([ready, autoFocus]) => {
    if (ready && autoFocus) editor.focus();
  },
  {flush: 'post'},
);
watch(
  [mounted, () => props.maxLength != null],
  ([ready, hasCounter], _, onCleanup) => {
    if (!ready || !hasCounter) return;
    charCount.value = editor.getRootElement()?.textContent?.length ?? 0;
    onCleanup(
      editor.registerTextContentListener((text) => {
        charCount.value = text.length;
      }),
    );
  },
  {flush: 'post'},
);
watch(
  [mounted, () => props.isDisabled],
  ([ready, disabled], _, onCleanup) => {
    if (ready && disabled) onCleanup(registerDisabledLinkGuard(editor));
  },
  {flush: 'post'},
);
watch(
  [mounted, editable],
  ([ready, canEdit], _, onCleanup) => {
    if (ready && canEdit) onCleanup(registerTaskListEditing(editor));
  },
  {flush: 'post'},
);
watch(
  [mounted, () => props.codeLanguages],
  ([ready, languages], _, onCleanup) => {
    if (!ready) return;
    const dispose = registerCodeSyntax(editor, languages);
    if (dispose) onCleanup(dispose);
  },
  {flush: 'post'},
);
watch(
  [mounted, () => props.hasMarkdownShortcuts, () => props.transformers],
  ([ready, enabled], _, onCleanup) => {
    if (ready && enabled) onCleanup(installMarkdownShortcuts(editor, props));
  },
  {flush: 'post'},
);

const tabEscapeHint = computed(
  () => props.tabEscapeHint ?? t('@astryx.richTextEditor.tabEscapeHint'),
);
const hasHint = computed(() => editable.value && tabEscapeHint.value !== '');
const {statusIcon, describedBy: tooltipDescription} = useInputStatusIcon(
  () => ({
    status: props.status,
    statusVariant: props.statusVariant,
  }),
);
const fieldStatus = computed(
  () =>
    props.status && {
      ...props.status,
      messageID: props.status.message ? statusMessageID : undefined,
    },
);
const describedBy = computed(
  () =>
    [
      props.description && descriptionID,
      props.statusVariant !== 'tooltip' &&
        props.status?.message &&
        statusMessageID,
      tooltipDescription.value,
      props.placeholder && placeholderID,
      props.maxLength != null && counterID,
      hasHint.value && tabEscapeHintID,
    ]
      .filter(Boolean)
      .join(' ') || undefined,
);
const visibleCount = computed(() =>
  props.maxLength == null ? '' : `${charCount.value}/${props.maxLength}`,
);
const countMessage = computed(() => {
  const limit = props.maxLength;
  const count = charCount.value;
  if (limit == null || count < limit * 0.8) return '';
  return count > limit
    ? t('@astryx.textArea.charactersOverLimit', {count: count - limit})
    : t('@astryx.textArea.charactersRemaining', {count: limit - count});
});
const boxClasses = computed(() => {
  const status = props.status?.type;
  return [
    inputWrapperStyles.base,
    inputWrapperStyles.textField,
    props.isDisabled && inputWrapperStyles.disabled,
    status && inputStatusBorderStyles[status],
    editable.value && status && inputStatusHoverShadowStyles[status],
    status && inputStatusFocusWithinStyles[status],
    props.className,
  ];
});
const minHeight = computed(() =>
  typeof props.minHeight === 'number'
    ? `${props.minHeight}px`
    : props.minHeight,
);

function hasToolbar() {
  return !!slots.toolbar || isRenderable(props.toolbar);
}
const toolbar = () => props.toolbar;
const extraPlugins = () => props.plugins;
const renderStatus = () => statusIcon.value;
const renderDecorators = () => decorators.value;
</script>

<template>
  <Field
    :label="label"
    :is-label-hidden="isLabelHidden"
    :description="description"
    v-bind="{
      inputID,
      labelID,
      descriptionID: description ? descriptionID : undefined,
    }"
    :is-optional="isOptional"
    :is-required="isRequired"
    :is-disabled="isDisabled"
    :status="fieldStatus"
    :status-variant="statusVariant"
    :label-tooltip="labelTooltip"
    :width="width"
  >
    <div
      v-bind="
        themeProps('rich-text-editor', {size, status: status?.type ?? null})
      "
      class="astryx-rich-text-editor__box"
      :class="[boxClasses, {'astryx-rich-text-editor__box--disabled': isDisabled}]"
      :style="toStyle(xstyle, style)"
    >
      <slot name="toolbar" :editor="editor"
        ><component :is="toolbar" v-if="hasToolbar()"
      /></slot>
      <div
        class="astryx-rich-text-editor__body"
        :class="{
          'astryx-rich-text-editor__body--toolbar': hasToolbar(),
          'astryx-rich-text-editor__body--status': statusIcon,
          'astryx-rich-text-editor__body--large': size === 'lg',
        }"
      >
        <div
          class="astryx-rich-text-editor__document"
          :dir="attrs.dir as string | undefined"
        >
          <div
            :id="inputID"
            :ref="setEditorSurface"
            class="astryx-rich-text-editor__editable"
            :style="{minHeight}"
            role="textbox"
            aria-multiline="true"
            :aria-label="isLabelHidden ? label : undefined"
            :aria-labelledby="isLabelHidden ? undefined : labelID"
            :aria-describedby="describedBy"
            :aria-required="isRequired && !isOptional ? true : undefined"
            :aria-invalid="status?.type === 'error' ? true : undefined"
            :aria-readonly="!isDisabled && (isReadOnly || !editorEditable) ? true : undefined"
            :aria-disabled="isDisabled ? true : undefined"
            :aria-placeholder="placeholder || undefined"
            :tabindex="isDisabled ? -1 : isReadOnly || editorEditable ? 0 : -1"
            :contenteditable="editorEditable"
            v-bind="attrs"
            data-astryx-layer-portal-boundary="external"
          ></div>
          <div
            v-if="placeholder && showPlaceholder"
            :id="placeholderID"
            aria-hidden="true"
            class="astryx-rich-text-editor__placeholder"
          >
            {{ placeholder }}
          </div>
          <component :is="renderDecorators" />
          <RichTextViewAdornments
            :is-read-only="isReadOnly || isDisabled"
            :code-languages="codeLanguages"
          />
          <slot name="plugins" :editor="editor"
            ><component :is="extraPlugins" v-if="plugins"
          /></slot>
        </div>
        <div v-if="statusIcon" class="astryx-rich-text-editor__status">
          <component :is="renderStatus" />
        </div>
      </div>
      <VisuallyHidden v-if="hasHint" :id="tabEscapeHintID">{{
        tabEscapeHint
      }}</VisuallyHidden>
    </div>
    <div
      v-if="maxLength != null"
      :id="counterID"
      class="astryx-rich-text-editor__counter"
      :class="{
        'astryx-rich-text-editor__counter--error': charCount > maxLength,
      }"
    >
      {{ visibleCount }}
      <VisuallyHidden aria-live="polite">{{ countMessage }}</VisuallyHidden>
    </div>
  </Field>
</template>

<style scoped>
.astryx-rich-text-editor__box {
  --container-padding-inline-start: 0px;
  --container-padding-inline-end: 0px;
  --container-padding-block-start: 0px;
  --container-padding-block-end: 0px;
  flex-direction: column;
  align-items: stretch;
  gap: var(--spacing-0);
  padding: var(--spacing-0);
  min-height: auto;
}
.astryx-rich-text-editor__box--disabled {
  cursor: default;
}
.astryx-rich-text-editor__body {
  position: relative;
  box-sizing: border-box;
  width: 100%;
  padding-block: var(--spacing-1);
  padding-inline: var(--spacing-2);
}
.astryx-rich-text-editor__body--toolbar {
  border-block-start: 1px solid var(--color-border);
}
.astryx-rich-text-editor__body--status {
  padding-inline-end: calc(var(--spacing-2) + var(--spacing-6));
}
.astryx-rich-text-editor__body--large {
  padding-block: var(--spacing-2);
}

.astryx-rich-text-editor__document {
  --_richtext-document-direction: ltr;
  position: relative;
  width: 100%;
  font-family: var(--font-family-body);
  font-size: var(--text-body-size);
  line-height: var(--text-body-leading);
}
.astryx-rich-text-editor__document:dir(rtl) {
  --_richtext-document-direction: rtl;
}
@media (pointer: coarse) {
  @supports (-webkit-touch-callout: none) {
    .astryx-rich-text-editor__document {
      font-size: max(1rem, var(--text-body-size));
    }
  }
}
.astryx-rich-text-editor__editable {
  display: block;
  width: 100%;
  padding: 0;
  outline: none;
  border: 0;
  color: var(--color-text-primary);
}
.astryx-rich-text-editor__editable[aria-disabled='true'] {
  cursor: default;
}
.astryx-rich-text-editor__placeholder {
  position: absolute;
  inset-block-start: var(--spacing-0);
  inset-inline-start: 0;
  pointer-events: none;
  user-select: none;
  color: var(--color-text-secondary);
}
.astryx-rich-text-editor__status {
  position: absolute;
  inset-block-start: var(--spacing-2);
  inset-inline-end: var(--spacing-2);
  z-index: 1;
  display: flex;
  align-items: center;
}
.astryx-rich-text-editor__counter {
  display: flex;
  justify-content: flex-end;
  margin-block-start: var(--spacing-1);
  font-family: var(--font-family-body);
  font-size: var(--text-supporting-size);
  color: var(--color-text-secondary);
}
.astryx-rich-text-editor__counter--error {
  color: var(--color-text-error);
}
</style>
