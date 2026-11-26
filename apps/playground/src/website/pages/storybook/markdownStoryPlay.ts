function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
function pane(canvas: HTMLElement, selector: string) {
  const element = canvas.querySelector<HTMLElement>(selector);
  assert(element, `Missing pane ${selector}`);
  return element;
}
function link(canvas: HTMLElement, text: string) {
  return Array.from(canvas.querySelectorAll<HTMLAnchorElement>('a[href]'))
    .find(anchor => anchor.innerText.replace(/\s+/gu, ' ').trim() === text);
}
function hasText(canvas: HTMLElement, text: string) {
  return canvas.textContent?.includes(text);
}
function hasExactText(canvas: HTMLElement, selector: string, text: string) {
  return Array.from(canvas.querySelectorAll(selector)).some(element => element.textContent?.trim() === text);
}

function advanceTab(canvas: HTMLElement, active: HTMLElement) {
  const view = canvas.ownerDocument.defaultView;
  assert(view, 'Markdown replay requires a browser window');
  const canMove = active.dispatchEvent(new view.KeyboardEvent('keydown', {
    key: 'Tab', code: 'Tab', bubbles: true, cancelable: true,
  }));
  // A synthetic Tab has no browser default action. Resolve the next stop from
  // the rendered controls so an intervening stop fails the same assertion.
  if (canMove) {
    const stops = Array.from(canvas.querySelectorAll<HTMLElement>(
      'a[href], button, input, select, textarea, summary, [tabindex], [contenteditable]',
    )).filter(element => element.tabIndex >= 0 && !element.matches(':disabled') &&
      !element.closest('[inert], [hidden]') && element.getClientRects().length > 0 &&
      view.getComputedStyle(element).visibility === 'visible');
    stops.sort((first, second) =>
      (first.tabIndex || Number.MAX_SAFE_INTEGER) - (second.tabIndex || Number.MAX_SAFE_INTEGER));
    const index = stops.indexOf(active);
    assert(index >= 0, 'The transformed link must be a tab stop');
    stops[index + 1]?.focus();
  }
  canvas.ownerDocument.activeElement?.dispatchEvent(new view.KeyboardEvent('keyup', {
    key: 'Tab', code: 'Tab', bubbles: true,
  }));
}

export function playSoftBreaks(canvas: HTMLElement, signal: AbortSignal) {
  if (signal.aborted) return;
  const native = pane(canvas, '[data-soft-breaks="native"]');
  const remark = pane(canvas, '[data-soft-breaks="remark"]');
  for (const section of [native, remark]) {
    assert(section.querySelectorAll('br').length === 2, 'Expected two soft line breaks');
    assert(link(section, 'Linked label')?.getAttribute('href') === '/docs', 'The authored link must retain its destination');
    const lines = section.querySelectorAll('pre code .astryx-code-block__line-content');
    assert(Array.from(lines, line => line.textContent).join('\n') === 'fenced\ncode',
      'The fenced code must retain its source');
  }
  assert(native.querySelector('p')?.innerHTML === remark.querySelector('p')?.innerHTML, 'Native and adapted prose must match');
}

export function playPluginOrder(canvas: HTMLElement, signal: AbortSignal) {
  if (signal.aborted) return;
  const native = pane(canvas, '[data-order="native-first"]');
  const remark = pane(canvas, '[data-order="remark-first"]');
  assert(hasExactText(native, 'mark', '@Ada') && native.querySelector('[aria-label="Note"]') &&
    hasExactText(native, 'mark', 'TODO'), 'Native extension nodes did not render');
  assert(native.querySelector('[data-spec-badge]')?.textContent === 'SPEC-4821' && !link(native, 'SPEC-4821'), 'The native badge must claim the token first');
  const transformed = link(remark, 'SPEC-4821');
  const authored = link(remark, 'Authored link');
  assert(transformed?.getAttribute('href') === '/specs/4821' && !remark.querySelector('[data-spec-badge]'), 'The adapted transform must claim the token first');
  for (const section of [native, remark]) {
    const code = Array.from(section.querySelectorAll('code'), node => node.textContent);
    for (const source of ['TODO @{Linus} SPEC-9999', 'SPEC-9999 stays copyable']) {
      assert(code.filter(text => text === source).length === 1, 'Each plugin order must preserve one copy of the protected code');
    }
  }
  const anchors = Array.from(remark.querySelectorAll<HTMLAnchorElement>('a[href]'));
  assert(authored && anchors.length === 2 && anchors[0] === transformed && anchors[1] === authored &&
    transformed.tabIndex >= 0 && authored.tabIndex >= 0, 'Expected two focusable links in document order');
  transformed.focus();
  assert(transformed.ownerDocument.activeElement === transformed, 'The transformed link must accept focus');
  advanceTab(canvas, transformed);
  assert(authored.ownerDocument.activeElement === authored, 'Tab from the transformed link must move to the authored link');
}

export function playFrontmatter(canvas: HTMLElement, signal: AbortSignal) {
  if (signal.aborted) return;
  assert(hasExactText(canvas, '*', 'Document metadata: Plugin rollout — ready'), 'Expected parsed frontmatter');
  assert(Array.from(canvas.querySelectorAll('h1,h2,h3,h4,h5,h6')).some(heading => heading.textContent === 'Plugin rollout'), 'Expected the rollout heading');
  assert(hasExactText(canvas, 'mark', '@Ada') && hasExactText(canvas, 'mark', 'TODO'), 'Native extension nodes did not render');
  assert(link(canvas, 'SPEC-4821')?.getAttribute('href') === '/specs/4821', 'Expected the adapted link');
  const figure = canvas.querySelector<HTMLElement>('figure[aria-label="Release path"]');
  assert(figure?.checkVisibility({checkOpacity: true, checkVisibilityCSS: true}), 'Expected the semantic fence to be visible');
  assert(!hasText(canvas, 'title: Plugin rollout'), 'Frontmatter leaked into prose');
}

export function playRejectedMarkup(canvas: HTMLElement, signal: AbortSignal) {
  if (signal.aborted) return;
  const heading = Array.from(canvas.querySelectorAll('h1,h2,h3,h4,h5,h6,[role="heading"]'))
    .find(element => element.textContent?.trim() === 'Still readable');
  assert(heading, 'Expected the original heading');
  assert(link(canvas, 'authored link')?.getAttribute('href') === '/people', 'The authored link must survive a rejected transform');
  assert(!hasText(canvas, 'Injected'), 'Rejected HTML must stay out of the document');
}

export function playWithoutPlugins(canvas: HTMLElement, signal: AbortSignal) {
  if (signal.aborted) return;
  assert(!link(canvas, 'SPEC-4821') && !canvas.querySelector('[aria-label="Note"]'), 'Absent plugins must not create extension nodes');
  assert(hasText(canvas, 'Hello @{Ada}') && link(canvas, 'Authored link'), 'Expected literal prose and original link');
}
