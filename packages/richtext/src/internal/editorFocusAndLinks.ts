// Copyright (c) Meta Platforms, Inc. and affiliates.
import {
  BLUR_COMMAND,
  COMMAND_PRIORITY_LOW,
  KEY_DOWN_COMMAND,
  KEY_ESCAPE_COMMAND,
  KEY_TAB_COMMAND,
  mergeRegister,
  type LexicalEditor,
} from 'lexical';

const escapeExemptKeys = new Set([
  'Escape',
  'Tab',
  'Shift',
  'Control',
  'Alt',
  'Meta',
]);

// An armed Tab must reach its native default focus navigation.
export function registerTabFocusEscape(editor: LexicalEditor) {
  let armed = false;
  return mergeRegister(
    editor.registerCommand(
      KEY_ESCAPE_COMMAND,
      () => {
        // 官方不检查 editable：只读编辑器中 Escape 同样武装并消费，
        // 以压制 lexical 默认的 Escape-blur 行为。
        armed = true;
        return true;
      },
      COMMAND_PRIORITY_LOW,
    ),
    editor.registerCommand(
      KEY_TAB_COMMAND,
      () => {
        if (!armed) return false;
        armed = false;
        return true;
      },
      COMMAND_PRIORITY_LOW,
    ),
    editor.registerCommand(
      KEY_DOWN_COMMAND,
      (event) => {
        if (!escapeExemptKeys.has(event.key)) armed = false;
        return false;
      },
      COMMAND_PRIORITY_LOW,
    ),
    editor.registerCommand(
      BLUR_COMMAND,
      () => {
        armed = false;
        return false;
      },
      COMMAND_PRIORITY_LOW,
    ),
  );
}

function guardLinks(root: HTMLElement) {
  const links = new Map<
    HTMLAnchorElement,
    {
      tabIndex: string | null;
      disabled: string | null;
      pointerEvents: string;
    }
  >();
  const guard = () => {
    for (const link of root.querySelectorAll<HTMLAnchorElement>('a[href]')) {
      if (!links.has(link)) {
        links.set(link, {
          tabIndex: link.getAttribute('tabindex'),
          disabled: link.getAttribute('aria-disabled'),
          pointerEvents: link.style.pointerEvents,
        });
      }
      link.setAttribute('tabindex', '-1');
      link.setAttribute('aria-disabled', 'true');
      link.style.pointerEvents = 'none';
    }
  };
  const preventLinkActivation = (event: Event) => {
    const target = event.target as Element | null;
    if (target?.closest?.('a[href]')) event.preventDefault();
  };
  root.addEventListener('click', preventLinkActivation, true);
  root.addEventListener('auxclick', preventLinkActivation, true);
  guard();
  return {
    guard,
    release() {
      for (const [link, state] of links) {
        if (state.tabIndex === null) link.removeAttribute('tabindex');
        else link.setAttribute('tabindex', state.tabIndex);
        if (state.disabled === null) link.removeAttribute('aria-disabled');
        else link.setAttribute('aria-disabled', state.disabled);
        link.style.pointerEvents = state.pointerEvents;
      }
      links.clear();
      root.removeEventListener('click', preventLinkActivation, true);
      root.removeEventListener('auxclick', preventLinkActivation, true);
    },
  };
}

export function registerDisabledLinkGuard(editor: LexicalEditor) {
  let guard: ReturnType<typeof guardLinks> | undefined;
  return mergeRegister(
    editor.registerRootListener((root) => {
      guard?.release();
      guard = root ? guardLinks(root) : undefined;
    }),
    editor.registerUpdateListener(() => guard?.guard()),
    () => guard?.release(),
  );
}
