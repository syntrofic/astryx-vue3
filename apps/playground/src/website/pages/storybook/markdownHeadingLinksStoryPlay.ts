// Copyright (c) Meta Platforms, Inc. and affiliates.
function expectHeading(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

export function playHeadingLinks(canvas: HTMLElement, signal: AbortSignal) {
  if (signal.aborted) return;
  const ltr = canvas.querySelector<HTMLElement>('#heading-links-ltr');
  expectHeading(ltr, 'Namespaced Markdown root missing');
  const first = ltr.querySelector('h1');
  const firstPermalink = ltr.querySelector<HTMLButtonElement>(
    'button[aria-label="Copy link to Linkable headings"]',
  );
  expectHeading(
    first?.id === 'heading-links-ltr--linkable-headings',
    'First heading ID is incorrect',
  );
  expectHeading(
    firstPermalink?.getAttribute('type') === 'button' &&
      !firstPermalink.hasAttribute('href'),
    'Permalink must be a copy button',
  );
  expectHeading(
    first.parentElement?.contains(firstPermalink) &&
      !first.contains(firstPermalink),
    'Copy button must be alongside the heading text',
  );

  const names = [
    'Linkable headings',
    'Read the guide',
    'Third-level heading',
    'Fourth-level heading',
    'Fifth-level heading',
    'Sixth-level heading',
  ];
  names.forEach((name, index) => {
    const heading = [...ltr.querySelectorAll(`h${index + 1}`)].find(
      (element) => element.textContent?.trim() === name,
    );
    const button = heading?.parentElement?.querySelector('button');
    expectHeading(
      button?.getAttribute('aria-label') === `Copy link to ${name}`,
      `Missing permalink for ${name}`,
    );
  });
  expectHeading(
    ltr.querySelector('blockquote h2')?.id ===
      'heading-links-ltr--nested-heading',
    'Nested heading ID is incorrect',
  );
  expectHeading(
    ltr.querySelector('h2 a')?.textContent === 'guide' &&
      !ltr.querySelector('a a'),
    'Authored heading link changed',
  );
  const headings = [...ltr.querySelectorAll('h1,h2')];
  expectHeading(
    headings.some(
      (item) => item.id === 'heading-links-ltr--hello-привет-你好-123',
    ),
    'Unicode heading ID is incorrect',
  );
  const repeated = headings
    .slice(-3)
    .map((element) => element.id)
    .join(' ');
  expectHeading(
    repeated ===
      'heading-links-ltr--repeat heading-links-ltr--repeat-1 heading-links-ltr--repeat-1-1',
    'Repeated headings did not get distinct IDs',
  );

  const document = canvas.ownerDocument;
  const view = document.defaultView;
  expectHeading(view, 'Heading links replay requires a browser window');
  if (document.activeElement instanceof view.HTMLElement) document.activeElement.blur();
  const move = canvas.dispatchEvent(new view.KeyboardEvent('keydown', {
    key: 'Tab', code: 'Tab', bubbles: true, cancelable: true,
  }));
  if (move) {
    // A synthetic Tab event does not run the browser's focus default.
    const stops = [...canvas.querySelectorAll<HTMLElement>(
      'a[href], button, input, select, textarea, summary, [tabindex], [contenteditable]',
    )].filter(element => element.tabIndex >= 0 && !element.matches(':disabled') &&
      !element.closest('[inert], [hidden]') && element.getClientRects().length > 0 &&
      view.getComputedStyle(element).visibility === 'visible');
    stops.sort((first, second) =>
      (first.tabIndex || Number.MAX_SAFE_INTEGER) - (second.tabIndex || Number.MAX_SAFE_INTEGER));
    stops[0]?.focus({focusVisible: true} as FocusOptions);
  }
  document.activeElement?.dispatchEvent(new view.KeyboardEvent('keyup', {
    key: 'Tab', code: 'Tab', bubbles: true,
  }));
  expectHeading(
    document.activeElement === firstPermalink,
    'First permalink did not receive keyboard focus',
  );
  expectHeading(
    canvas
      .querySelector('button[aria-label="Copy link to عنوان قابل للربط"]')
      ?.getAttribute('type') === 'button',
    'RTL permalink is missing',
  );
  firstPermalink.blur();
  ltr.dataset.headingLinksPlayComplete = 'true';
}
