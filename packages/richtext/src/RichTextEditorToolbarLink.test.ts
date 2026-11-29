// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file RichTextEditorToolbarLink.test.ts
 * @input Uses vitest, @vue/test-utils, Lexical, RichTextEditor and
 *   RichTextEditorToolbar
 * @output Vue regression mirror of the pinned official
 *   RichTextEditorToolbarLink.test.tsx: the toolbar's link popover — a
 *   non-modal Popover anchored to the Link button with one URL field and
 *   Apply/Remove/Cancel icon buttons; Enter applies; Escape and Cancel give
 *   the editor back its focus and selection; an invalid URL keeps focus in
 *   the field with an inline error; Cmd/Ctrl+K opens it; `promptForUrl`
 *   still replaces it.
 * @position Testing; validates the link UI of RichTextEditorToolbar.vue
 *
 * Environment note: jsdom 31 ships the UA rule
 * `[popover]:not(:popover-open) { display:none }` but no Popover API, so a
 * `[popover]` layer can never become visible or focusable here. Real browsers
 * drop that rule for a shown popover (`:popover-open`), and the layer
 * runtime still hides closed layers itself, so the author-origin shim below
 * reproduces the exact browser outcome without touching component logic.
 */

import {beforeAll, afterEach, describe, expect, it, vi} from 'vitest';
import {defineComponent, h, nextTick, ref, type VNodeChild} from 'vue';
import {mount} from '@vue/test-utils';
import {$createLinkNode, $isLinkNode} from '@lexical/link';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  $getSelection,
  $isElementNode,
  type LexicalEditor,
  type LexicalNode,
} from 'lexical';
import RichTextEditor from './RichTextEditor.vue';
import RichTextEditorToolbar from './RichTextEditorToolbar.vue';
import type {
  RichTextEditorToolbarProps,
} from './RichTextEditorToolbar.types';
import type {RichTextEditorRef} from './RichTextEditor.types';

beforeAll(() => {
  // jsdom's Range has no geometry; Lexical measures it when it scrolls a
  // selection into view in a focused editor.
  if (typeof Range.prototype.getBoundingClientRect !== 'function') {
    Range.prototype.getBoundingClientRect = () => new DOMRect();
  }
  // jsdom has no scrolling; opening the form brings the Link button into view.
  if (typeof Element.prototype.scrollIntoView !== 'function') {
    Element.prototype.scrollIntoView = () => {};
  }
  // Popover visibility shim — see the file header. Author origin beats the
  // UA `[popover]:not(:popover-open)` rule; closed layers stay hidden by the
  // layer's own inline `display:none`, exactly as in browsers.
  const style = document.createElement('style');
  style.dataset.richtextTestShim = '';
  style.textContent = '[popover] { display: block; }';
  document.head.appendChild(style);
});

afterEach(() => {
  document.body.innerHTML = '';
});

function tick(ms = 30) {
  return new Promise(resolve => {
    setTimeout(resolve, ms);
  });
}

/** Let Vue flushes, effect watchers, rAF fallbacks and jsdom tasks land. */
async function flush() {
  await nextTick();
  await tick();
  await nextTick();
  await tick();
}

async function waitFor(
  check: () => boolean,
  {timeout = 2000, step = 20} = {},
): Promise<void> {
  const start = Date.now();
  for (;;) {
    if (check()) return;
    if (Date.now() - start > timeout) {
      expect(check()).toBe(true);
      return;
    }
    await flush();
  }
}

function fireClick(element: Element) {
  element.dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true}));
}

function fireMouseDown(element: Element): boolean {
  return element.dispatchEvent(
    new MouseEvent('mousedown', {bubbles: true, cancelable: true}),
  );
}

function fireKeyDown(element: Element, init: KeyboardEventInit): boolean {
  return element.dispatchEvent(
    new KeyboardEvent('keydown', {bubbles: true, cancelable: true, ...init}),
  );
}

function fireInput(element: HTMLInputElement, value: string) {
  element.value = value;
  element.dispatchEvent(new Event('input', {bubbles: true}));
}

// ---- minimal role queries -------------------------------------------------

function textOf(element: Element | null | undefined): string {
  return (element?.textContent ?? '').replace(/\s+/g, ' ').trim();
}

function accessibleName(element: Element): string {
  const ariaLabel = element.getAttribute('aria-label');
  if (ariaLabel != null && ariaLabel !== '') return ariaLabel;
  const labelledby = element.getAttribute('aria-labelledby');
  if (labelledby) {
    const joined = labelledby
      .split(/\s+/)
      .map(id => textOf(document.getElementById(id)))
      .filter(Boolean)
      .join(' ');
    if (joined) return joined;
  }
  // Native label association (input + label[for]).
  if (element instanceof HTMLInputElement && element.id) {
    const label = document.querySelector(`label[for="${element.id}"]`);
    if (label) return textOf(label);
  }
  return textOf(element);
}

function allByRole(role: string): HTMLElement[] {
  const implicit: Record<string, string> = {
    button: 'button, [role="button"]',
    textbox: 'input[type="text"], input:not([type]), textarea, [role="textbox"]',
    separator: 'hr, [role="separator"]',
  };
  const selector = implicit[role] ?? `[role="${role}"]`;
  const explicit = `[role="${role}"]`;
  const found = new Set<HTMLElement>();
  for (const el of Array.from(document.querySelectorAll<HTMLElement>(explicit))) {
    found.add(el);
  }
  if (implicit[role]) {
    for (const el of Array.from(document.querySelectorAll<HTMLElement>(selector))) {
      found.add(el);
    }
  }
  return Array.from(found);
}

function byRole(role: string, name?: string): HTMLElement {
  const candidates = allByRole(role);
  const match = name == null
    ? candidates
    : candidates.filter(el => accessibleName(el) === name);
  if (match.length === 0) {
    throw new Error(
      `No ${role}${name ? ` named "${name}"` : ''}. ` +
      `Seen: ${candidates.map(el => `"${accessibleName(el)}"`).join(', ') || '(none)'}`,
    );
  }
  if (match.length > 1) {
    throw new Error(`Multiple ${role} named "${name}" (${match.length})`);
  }
  return match[0]!;
}

function queryByRole(role: string, name?: string): HTMLElement | null {
  const candidates = allByRole(role);
  const match = name == null
    ? candidates
    : candidates.filter(el => accessibleName(el) === name);
  return match[0] ?? null;
}

// ---- editor harness --------------------------------------------------------

async function renderEditor(
  toolbarProps: Partial<RichTextEditorToolbarProps> = {},
  editorProps: Record<string, unknown> = {},
): Promise<{editor: LexicalEditor; unmount: () => void}> {
  const exposed = ref<RichTextEditorRef | null>(null);
  const Host = defineComponent({
    setup() {
      return () =>
        h(
          RichTextEditor as never,
          {ref: exposed, label: 'Notes', ...editorProps},
          {toolbar: () => h(RichTextEditorToolbar as never, toolbarProps as never)},
        );
    },
  });
  const wrapper = mount(Host, {attachTo: document.body});
  await flush();
  const editor = exposed.value?.getEditor() as LexicalEditor | undefined;
  if (!editor) {
    throw new Error('The editor did not expose its Lexical editor');
  }
  return {editor, unmount: () => wrapper.unmount()};
}

/**
 * Focuses the editor and seeds one paragraph with a selection, as a person
 * leaves it before pressing Link. Plain: "Ship it today." with "Ship"
 * selected. With `link`: "See the docs today.", "the docs" linked to
 * https://example.com/docs and selected.
 */
async function seed(editor: LexicalEditor, {link = false} = {}) {
  editor.getRootElement()?.focus();
  await flush();
  editor.update(
    () => {
      const root = $getRoot();
      root.clear();
      const paragraph = $createParagraphNode();
      root.append(paragraph);
      if (link) {
        const words = $createTextNode('the docs');
        paragraph.append(
          $createTextNode('See '),
          $createLinkNode('https://example.com/docs').append(words),
          $createTextNode(' today.'),
        );
        words.select(0, words.getTextContentSize());
      } else {
        const text = $createTextNode('Ship it today.');
        paragraph.append(text);
        text.select(0, 4);
      }
    },
    {discrete: true},
  );
  await flush();
  expect(document.activeElement).toBe(editor.getRootElement());
  expect(document.getSelection()?.toString()).toBe(link ? 'the docs' : 'Ship');
}

function selectedText(editor: LexicalEditor): string {
  return editor
    .getEditorState()
    .read(() => $getSelection()?.getTextContent() ?? '');
}

function linksIn(editor: LexicalEditor) {
  return editor.getEditorState().read(() => {
    const links: Array<{url: string; target: string | null; text: string}> = [];
    const visit = (node: LexicalNode) => {
      if ($isLinkNode(node)) {
        links.push({
          url: node.getURL(),
          target: node.getTarget(),
          text: node.getTextContent(),
        });
      }
      if ($isElementNode(node)) {
        node.getChildren().forEach(visit);
      }
    };
    visit($getRoot());
    return links;
  });
}

function linkButton(): HTMLElement {
  return byRole('button', 'Link');
}

async function openFromLinkButton() {
  const button = linkButton();
  // The button keeps the editor's selection: its press never takes focus.
  expect(fireMouseDown(button)).toBe(false);
  fireClick(button);
  const field = await waitForField();
  await waitFor(() => document.activeElement === field);
  return {button, field};
}

async function waitForField(): Promise<HTMLInputElement> {
  await waitFor(() => document.querySelector('.astryx-popover input') != null);
  return document.querySelector<HTMLInputElement>(
    '.astryx-popover input',
  ) as HTMLInputElement;
}

function popoverDialog(): HTMLElement {
  return byRole('dialog');
}

describe('RichTextEditorToolbar link popover', () => {
  it('opens a non-modal popover anchored to the Link button, outside the toolbar', async () => {
    const {editor, unmount} = await renderEditor();
    await seed(editor);
    const {button, field} = await openFromLinkButton();

    const popover = popoverDialog();
    expect(accessibleName(popover)).toBe('Insert link');
    expect(popover.hasAttribute('aria-modal')).toBe(false);
    expect(popover.contains(field)).toBe(true);
    // No modal dialog: the page stays usable around the popover.
    expect(document.querySelector('dialog')).toBeNull();
    expect(button.getAttribute('aria-haspopup')).toBe( 'dialog');
    expect(button.getAttribute('aria-expanded')).toBe( 'true');
    const controlled = document.getElementById(
      button.getAttribute('aria-controls') ?? '',
    );
    expect(controlled).not.toBeNull();
    expect(controlled?.contains(popover)).toBe(true);
    // Outside the toolbar's roving tab stop, so Tab moves through the form.
    expect(byRole('toolbar').contains(popover)).toBe(false);
    unmount();
  });

  it('holds one plain-text URL field with a placeholder', async () => {
    const {editor, unmount} = await renderEditor();
    await seed(editor);
    const {field} = await openFromLinkButton();

    expect(field.getAttribute('type')).toBe( 'text');
    expect(field.getAttribute('inputmode')).toBe( 'url');
    expect(field.getAttribute('autocomplete')).toBe( 'url');
    expect(field.getAttribute('spellcheck')).toBe( 'false');
    expect(field.getAttribute('placeholder')).toBe( 'example.com');
    expect(field.value).toBe('');
    // The field is named "URL" through its visually hidden label.
    expect(accessibleName(field)).toBe('URL');
    unmount();
  });

  it('offers Apply and Cancel as icon buttons, and no Remove outside a link', async () => {
    const {editor, unmount} = await renderEditor();
    await seed(editor);
    await openFromLinkButton();

    const popover = popoverDialog();
    const buttons = [...popover.querySelectorAll('button')].filter(
      button => !button.closest('[data-astryx-popover-fallback-close]'),
    );
    expect(buttons.map(button => button.getAttribute('aria-label'))).toEqual([
      'Add link',
      'Cancel',
    ]);
    for (const button of buttons) {
      // Icon-only: the name is the label, the glyph is decorative.
      expect(button.textContent).toBe('');
      expect(button.querySelector('svg')).not.toBeNull();
    }
    unmount();
  });

  it('edits a link the selection is in, and Remove unlinks it keeping the text', async () => {
    const {editor, unmount} = await renderEditor();
    await seed(editor, {link: true});
    const {button, field} = await openFromLinkButton();

    expect(accessibleName(popoverDialog())).toBe('Edit link');
    expect(field.value).toBe('https://example.com/docs');
    expect(queryByRole('button', 'Update link')).not.toBeNull();
    const remove = byRole('button', 'Remove link');

    fireClick(remove);
    await waitFor(() => linksIn(editor).length === 0);
    expect(
      editor.getEditorState().read(() => $getRoot().getTextContent()),
    ).toBe('See the docs today.');
    await waitFor(() => button.getAttribute('aria-expanded') === 'false');
    expect(document.activeElement).toBe(editor.getRootElement());
    unmount();
  });

  it('applies the URL on Enter and gives the editor back its focus', async () => {
    const {editor, unmount} = await renderEditor();
    await seed(editor);
    const {button, field} = await openFromLinkButton();

    fireInput(field, 'example.com');
    await flush();
    // The Enter is claimed, so it cannot go on to type a new line into the
    // editor, which has focus by then.
    expect(fireKeyDown(field, {key: 'Enter'})).toBe(false);

    await waitFor(() =>
      linksIn(editor).length === 1 &&
      linksIn(editor)[0]?.url === 'https://example.com/');
    expect(linksIn(editor)).toEqual([
      {url: 'https://example.com/', target: '_blank', text: 'Ship'},
    ]);
    await waitFor(() => button.getAttribute('aria-expanded') === 'false');
    expect(document.activeElement).toBe(editor.getRootElement());
    unmount();
  });

  it('writes same-tab links when hasNewTabLinks is false', async () => {
    const {editor, unmount} = await renderEditor({hasNewTabLinks: false});
    await seed(editor);
    const {field} = await openFromLinkButton();

    fireInput(field, 'https://example.com/a');
    await flush();
    fireKeyDown(field, {key: 'Enter'});

    await waitFor(() => linksIn(editor).length === 1);
    expect(linksIn(editor)).toEqual([
      {url: 'https://example.com/a', target: null, text: 'Ship'},
    ]);
    unmount();
  });

  it.each([
    [
      'Escape',
      (field: HTMLElement) => fireKeyDown(field, {key: 'Escape'}),
    ],
    [
      'Cancel',
      () => fireClick(byRole('button', 'Cancel')),
    ],
  ])(
    '%s closes it and returns focus and the selection to the editor',
    async (_name, dismiss) => {
      const {editor, unmount} = await renderEditor();
      await seed(editor);
      const {button, field} = await openFromLinkButton();
      fireInput(field, 'example.com');
      await flush();

      dismiss(field);

      await waitFor(() => button.getAttribute('aria-expanded') === 'false');
      const root = editor.getRootElement();
      expect(document.activeElement).toBe(root);
      expect(selectedText(editor)).toBe('Ship');
      await flush();
      const domSelection = document.getSelection();
      expect(root?.contains(domSelection?.anchorNode ?? null)).toBe(true);
      expect(domSelection?.toString()).toBe('Ship');
      expect(linksIn(editor)).toEqual([]);
      unmount();
    },
  );

  it('shows an inline error for an invalid URL and keeps focus in the field', async () => {
    const {editor, unmount} = await renderEditor();
    await seed(editor);
    const {button, field} = await openFromLinkButton();
    const message = 'Enter a valid http, https, mailto, or tel URL.';

    fireInput(field, 'javascript:alert(1)');
    await flush();
    fireKeyDown(field, {key: 'Enter'});
    await flush();

    await waitFor(() => textOf(document.body).includes(message));
    expect(field.getAttribute('aria-invalid')).toBe( 'true');
    // The field is described by its error.
    const descriptions = (field.getAttribute('aria-describedby') ?? '')
      .split(' ')
      .map(id => textOf(document.getElementById(id)));
    expect(descriptions).toContain(message);
    expect(document.activeElement).toBe(field);
    expect(button.getAttribute('aria-expanded')).toBe( 'true');
    expect(linksIn(editor)).toEqual([]);

    // Apply from its button: focus goes back to the field to fix it.
    const apply = byRole('button', 'Add link');
    (apply as HTMLElement).focus();
    fireClick(apply);
    await waitFor(() => document.activeElement === field);

    // Typing clears the error. (The shared assertive live region keeps the
    // announced message for its 2s reading window in both implementations —
    // that is core's announcement channel, outside the form.)
    fireInput(field, 'example.com');
    await flush();
    expect(field.hasAttribute('aria-invalid')).toBe(false);
    expect(textOf(popoverDialog()).includes(message)).toBe(false);
    const cleared = (field.getAttribute('aria-describedby') ?? '')
      .split(' ')
      .map(id => textOf(document.getElementById(id)));
    expect(cleared).not.toContain(message);
    unmount();
  });

  it('opens on Cmd/Ctrl+K but not on Cmd/Ctrl+Shift+K', async () => {
    const {editor, unmount} = await renderEditor();
    await seed(editor);
    const root = editor.getRootElement() as HTMLElement;
    const button = linkButton();

    fireKeyDown(root, {key: 'k', code: 'KeyK', ctrlKey: true, shiftKey: true});
    fireKeyDown(root, {key: 'k', code: 'KeyK', metaKey: true, shiftKey: true});
    await flush();
    expect(button.getAttribute('aria-expanded')).toBe( 'false');

    // The Link button can be scrolled out of view; opening brings it back.
    const scrollIntoView = vi.fn();
    button.scrollIntoView = scrollIntoView;
    // jsdom is not an Apple platform, so the primary modifier is Ctrl.
    fireKeyDown(root, {key: 'k', code: 'KeyK', ctrlKey: true});
    await flush();
    expect(scrollIntoView).toHaveBeenCalledWith({
      block: 'nearest',
      inline: 'nearest',
    });
    const field = await waitForField();
    await waitFor(() => document.activeElement === field);
    expect(button.getAttribute('aria-expanded')).toBe( 'true');
    unmount();
  });

  it('leaves the built-in popover out when promptForUrl replaces it', async () => {
    const promptForUrl = vi.fn(() => 'example.com');
    const {editor, unmount} = await renderEditor({promptForUrl});
    await seed(editor);
    const button = linkButton();
    expect(button.hasAttribute('aria-haspopup')).toBe(false);

    fireClick(button);
    await flush();

    expect(promptForUrl).toHaveBeenCalledWith('Ship');
    expect(queryByRole('dialog')).toBeNull();
    expect(document.querySelector('.astryx-popover input')).toBeNull();
    await waitFor(() => linksIn(editor).length === 1);
    expect(linksIn(editor)).toEqual([
      {url: 'https://example.com/', target: '_blank', text: 'Ship'},
    ]);
    unmount();
  });

  it('promptForUrl unlinks a selection already in a link', async () => {
    const promptForUrl = vi.fn(() => 'example.com');
    const {editor, unmount} = await renderEditor({promptForUrl});
    await seed(editor, {link: true});

    fireClick(linkButton());
    await flush();

    // In a link, the press unlinks instead of prompting.
    expect(promptForUrl).not.toHaveBeenCalled();
    await waitFor(() => linksIn(editor).length === 0);
    expect(
      editor.getEditorState().read(() => $getRoot().getTextContent()),
    ).toBe('See the docs today.');
    unmount();
  });

  it('promptForUrl cancel (null/empty) writes no link', async () => {
    for (const answer of [null, '', '   ']) {
      document.body.innerHTML = '';
      const promptForUrl = vi.fn(() => answer);
      const {editor, unmount} = await renderEditor({promptForUrl: promptForUrl as never});
      await seed(editor);
      fireClick(linkButton());
      await flush();
      expect(linksIn(editor)).toEqual([]);
      unmount();
    }
  });

  it('inserts the URL as link text at a collapsed caret', async () => {
    const {editor, unmount} = await renderEditor();
    editor.getRootElement()?.focus();
    await flush();
    editor.update(
      () => {
        const root = $getRoot();
        root.clear();
        const paragraph = $createParagraphNode();
        root.append(paragraph);
        const text = $createTextNode('See docs.');
        paragraph.append(text);
        text.select(4, 4); // collapsed caret
      },
      {discrete: true},
    );
    await flush();

    const {field} = await openFromLinkButton();
    fireInput(field, 'example.com');
    await flush();
    fireKeyDown(field, {key: 'Enter'});

    await waitFor(() => linksIn(editor).length === 1);
    // With nothing selected, the entered URL becomes the link's own text.
    expect(linksIn(editor)).toEqual([
      {url: 'https://example.com/', target: '_blank', text: 'example.com'},
    ]);
    unmount();
  });
});
