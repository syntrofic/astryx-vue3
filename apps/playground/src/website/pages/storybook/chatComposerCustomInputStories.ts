// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, onMounted, onUnmounted, ref, watch} from 'vue';
import {ChatComposer, useChatComposerContext} from '@syntrofic/core/Chat';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  $getSelection,
  $isRangeSelection,
  COMMAND_PRIORITY_EDITOR,
  CONTROLLED_TEXT_INSERTION_COMMAND,
  COPY_COMMAND,
  CUT_COMMAND,
  DELETE_CHARACTER_COMMAND,
  DELETE_LINE_COMMAND,
  DELETE_WORD_COMMAND,
  INSERT_LINE_BREAK_COMMAND,
  INSERT_PARAGRAPH_COMMAND,
  KEY_BACKSPACE_COMMAND,
  KEY_DELETE_COMMAND,
  KEY_ENTER_COMMAND,
  PASTE_COMMAND,
  REMOVE_TEXT_COMMAND,
  SKIP_DOM_SELECTION_TAG,
  createEditor,
  mergeRegister,
  type LexicalEditor,
  type RangeSelection,
} from 'lexical';
import type {Fixture} from './storyCatalog';

const textStyles = {
  fontFamily: 'var(--font-family-body)',
  fontSize: 'var(--text-body-size)',
  lineHeight: 'var(--text-body-leading)',
  color: 'var(--color-text-primary)',
  caretColor: 'var(--color-accent)',
};

const TextareaInput = defineComponent({
  setup() {
    const context = useChatComposerContext()!;
    const textarea = ref<HTMLTextAreaElement | null>(null);
    const control = {focus: () => textarea.value?.focus()};
    onMounted(() => {
      if (context.inputControlRef) context.inputControlRef.current = control;
    });
    onUnmounted(() => {
      if (context.inputControlRef?.current === control)
        context.inputControlRef.current = null;
    });
    return () =>
      h('textarea', {
        ref: textarea,
        rows: 1,
        value: context.value,
        placeholder: context.placeholder,
        disabled: context.isDisabled,
        onInput: (event: Event) =>
          context.onChange((event.currentTarget as HTMLTextAreaElement).value),
        onKeydown: (event: KeyboardEvent) => {
          if (event.key !== 'Enter' || event.shiftKey || event.isComposing)
            return;
          event.preventDefault();
          if (context.canSend) context.onSubmit(context.value);
        },
        style: {all: 'unset', width: '100%', resize: 'none', ...textStyles},
      });
  },
});

// Plain-text behavior using the installed Lexical primitives. The preview
// has no dependency on the React composer or its PlainTextPlugin.
function registerPlainInput(editor: LexicalEditor, submit: () => void) {
  function withSelection(edit: (selection: RangeSelection) => void) {
    const selection = $getSelection();
    if (!$isRangeSelection(selection)) return false;
    edit(selection);
    return true;
  }
  function clipboard(event: Event | null) {
    return (event as ClipboardEvent | null)?.clipboardData;
  }
  return mergeRegister(
    editor.registerCommand(
      CONTROLLED_TEXT_INSERTION_COMMAND,
      (value) => {
        const text =
          typeof value === 'string'
            ? value
            : (value.dataTransfer?.getData('text/plain') ?? value.data);
        if (text == null) return false;
        const selection = $getSelection();
        if (!$isRangeSelection(selection)) return false;
        selection.insertRawText(text);
        return true;
      },
      COMMAND_PRIORITY_EDITOR,
    ),
    editor.registerCommand(
      DELETE_CHARACTER_COMMAND,
      (backwards) =>
        withSelection((selection) => {
          selection.deleteCharacter(backwards);
        }),
      COMMAND_PRIORITY_EDITOR,
    ),
    editor.registerCommand(
      DELETE_WORD_COMMAND,
      (backwards) =>
        withSelection((selection) => {
          selection.deleteWord(backwards);
        }),
      COMMAND_PRIORITY_EDITOR,
    ),
    editor.registerCommand(
      DELETE_LINE_COMMAND,
      (backwards) =>
        withSelection((selection) => {
          selection.deleteLine(backwards);
        }),
      COMMAND_PRIORITY_EDITOR,
    ),
    editor.registerCommand(
      REMOVE_TEXT_COMMAND,
      () =>
        withSelection((selection) => {
          selection.removeText();
        }),
      COMMAND_PRIORITY_EDITOR,
    ),
    editor.registerCommand(
      INSERT_LINE_BREAK_COMMAND,
      (selectStart) =>
        withSelection((selection) => {
          selection.insertLineBreak(selectStart);
        }),
      COMMAND_PRIORITY_EDITOR,
    ),
    editor.registerCommand(
      INSERT_PARAGRAPH_COMMAND,
      () => editor.dispatchCommand(INSERT_LINE_BREAK_COMMAND, false),
      COMMAND_PRIORITY_EDITOR,
    ),
    editor.registerCommand(
      KEY_BACKSPACE_COMMAND,
      (event) => {
        if (editor.isComposing()) return false;
        event.preventDefault();
        return editor.dispatchCommand(DELETE_CHARACTER_COMMAND, true);
      },
      COMMAND_PRIORITY_EDITOR,
    ),
    editor.registerCommand(
      KEY_DELETE_COMMAND,
      (event) => {
        event.preventDefault();
        return editor.dispatchCommand(DELETE_CHARACTER_COMMAND, false);
      },
      COMMAND_PRIORITY_EDITOR,
    ),
    editor.registerCommand(
      KEY_ENTER_COMMAND,
      (event) => {
        if (event?.isComposing || editor.isComposing()) return false;
        event?.preventDefault();
        if (event?.shiftKey)
          return editor.dispatchCommand(INSERT_LINE_BREAK_COMMAND, false);
        submit();
        return true;
      },
      COMMAND_PRIORITY_EDITOR,
    ),
    editor.registerCommand(
      PASTE_COMMAND,
      (event) => {
        const text = clipboard(event)?.getData('text/plain');
        const selection = $getSelection();
        if (text == null || !$isRangeSelection(selection)) return false;
        event.preventDefault();
        selection.insertRawText(text);
        return true;
      },
      COMMAND_PRIORITY_EDITOR,
    ),
    editor.registerCommand(
      COPY_COMMAND,
      (event) => {
        const data = clipboard(event);
        const selection = $getSelection();
        if (!data || !selection) return false;
        data.setData('text/plain', selection.getTextContent());
        event?.preventDefault();
        return true;
      },
      COMMAND_PRIORITY_EDITOR,
    ),
    editor.registerCommand(
      CUT_COMMAND,
      (event) => {
        const data = clipboard(event);
        const selection = $getSelection();
        if (!data || !$isRangeSelection(selection)) return false;
        data.setData('text/plain', selection.getTextContent());
        event?.preventDefault();
        selection.removeText();
        return true;
      },
      COMMAND_PRIORITY_EDITOR,
    ),
  );
}

const LexicalInput = defineComponent({
  setup() {
    const context = useChatComposerContext()!;
    const root = ref<HTMLDivElement | null>(null);
    const editor = createEditor({
      namespace: 'astryx-composer-example',
      editable: !context.isDisabled,
      onError(error) {
        throw error;
      },
    });
    const control = {focus: () => editor.focus()};
    const dispose = mergeRegister(
      registerPlainInput(editor, () => {
        if (context.canSend) context.onSubmit(context.value);
      }),
      editor.registerTextContentListener((text) => {
        if (text !== context.value) context.onChange(text);
      }),
    );
    function synchronize(value: string) {
      editor.update(
        () => {
          const document = $getRoot();
          if (
            document.getChildrenSize() > 0 &&
            document.getTextContent() === value
          )
            return;
          const paragraph = $createParagraphNode();
          if (value) paragraph.append($createTextNode(value));
          document.clear().append(paragraph);
        },
        {tag: SKIP_DOM_SELECTION_TAG},
      );
    }
    onMounted(() => {
      editor.setRootElement(root.value);
      synchronize(context.value);
      if (context.inputControlRef) context.inputControlRef.current = control;
    });
    onUnmounted(() => {
      if (context.inputControlRef?.current === control)
        context.inputControlRef.current = null;
      dispose();
      editor.setRootElement(null);
    });
    watch(() => context.value, synchronize);
    watch(
      () => context.isDisabled,
      (disabled) => editor.setEditable(!disabled),
    );
    return () =>
      h('div', {style: {position: 'relative', width: '100%'}}, [
        h('div', {
          ref: root,
          role: 'textbox',
          contenteditable: !context.isDisabled,
          'aria-label': context.placeholder || 'Message',
          'aria-multiline': 'true',
          'aria-disabled': context.isDisabled || undefined,
          style: {outline: 'none', minHeight: '1.5rem', ...textStyles},
        }),
        context.value === '' &&
          h(
            'div',
            {
              'aria-hidden': 'true',
              style: {
                position: 'absolute',
                top: 0,
                left: 0,
                pointerEvents: 'none',
                ...textStyles,
                color: 'var(--color-text-secondary)',
              },
            },
            context.placeholder,
          ),
      ]);
  },
});

function example(
  name: string,
  placeholder: string,
  Input: typeof TextareaInput,
): Fixture {
  return {
    name,
    view: defineComponent({
      emits: ['action'],
      setup(_, {emit}) {
        const value = ref('');
        return () =>
          h(ChatComposer, {
            value: value.value,
            onChange: (next) => {
              value.value = next;
            },
            onSubmit: (submitted) => {
              emit('action', 'Submit', submitted);
              value.value = '';
            },
            placeholder,
            input: h(Input),
          });
      },
    }),
  };
}

const stories: readonly Fixture[] = [
  example('PlainTextarea', 'Plain textarea input…', TextareaInput),
  example('RawLexical', 'Raw Lexical editor input…', LexicalInput),
];
export default stories;
