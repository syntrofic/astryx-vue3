// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h} from 'vue';
import type {Fixture} from './storyCatalog';

export const MagnifyingGlassIcon = () =>
  h(
    'svg',
    {
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': 1.5,
      'aria-hidden': 'true',
    },
    [
      h('path', {
        // Heroicons 2.2.0, MIT notice in tabBarStorySupport.ts.
        d: 'm21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z',
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
      }),
    ],
  );

const settleFrames = (view: Window) =>
  new Promise<void>((resolve) =>
    view.requestAnimationFrame(() => view.requestAnimationFrame(() => resolve())),
  );

async function waitForTokenRow(wrapper: HTMLElement, signal: AbortSignal) {
  const doc = wrapper.ownerDocument;
  const view = doc.defaultView;
  if (!view) return;
  await doc.fonts.ready;
  const deadline = view.performance.now() + 2000;
  while (
    !signal.aborted &&
    wrapper.style.getPropertyValue('--_tokenizer-end-lane-reserve') === ''
  ) {
    if (view.performance.now() >= deadline)
      throw new Error('Clear-all lane reserve was not measured');
    await new Promise<void>((resolve) => view.requestAnimationFrame(() => resolve()));
  }
  await settleFrames(view);
}

function tokenRowParts(canvas: HTMLElement) {
  const wrapper = canvas.querySelector<HTMLElement>('.astryx-tokenizer');
  const input = wrapper?.querySelector<HTMLInputElement>('[role="combobox"]');
  const tokens = Array.from(wrapper?.querySelectorAll<HTMLElement>('.astryx-token') ?? []);
  if (!wrapper || !input || tokens.length !== 3)
    throw new Error('Token-row fixture did not render as expected');
  return {wrapper, input, tokens};
}

export const nearFullTokenRow: NonNullable<Fixture['play']> = async (canvasElement, signal) => {
  const document = canvasElement.ownerDocument;
  const view = document.defaultView;
  if (!view || signal.aborted) return;

  const wrapper = canvasElement.querySelector<HTMLElement>('.astryx-tokenizer');
  const input = wrapper?.querySelector<HTMLInputElement>('[role="combobox"]');
  const tokens = wrapper?.querySelectorAll<HTMLElement>('.astryx-token');
  const firstToken = tokens?.item(0);
  const finalToken = tokens?.item((tokens?.length ?? 0) - 1);
  const clearButton = wrapper?.querySelector<HTMLButtonElement>('button[aria-label="Clear all"]');
  if (!wrapper || !input || !firstToken || !finalToken || !clearButton) {
    throw new Error('Near-full token-row fixture did not render as expected');
  }
  const isCoarsePointer = view.matchMedia('(pointer: coarse)').matches;
  const requiresCoarsePointer =
    new URLSearchParams(view.location.search).get('storyPlayPointer') === 'coarse';
  if (requiresCoarsePointer && !isCoarsePointer) {
    throw new Error('Near-full token-row guard requires a coarse pointer');
  }

  await document.fonts.ready;
  if (signal.aborted) return;
  const reserveDeadline = view.performance.now() + 2000;
  while (wrapper.style.getPropertyValue('--_tokenizer-end-lane-reserve') === '') {
    if (signal.aborted) return;
    if (view.performance.now() >= reserveDeadline) {
      throw new Error('Clear-all lane reserve was not measured');
    }
    await new Promise<void>((resolve) => view.requestAnimationFrame(() => resolve()));
  }
  await new Promise<void>((resolve) =>
    view.requestAnimationFrame(() => view.requestAnimationFrame(() => resolve())),
  );

  const inputRect = input.getBoundingClientRect();
  const firstTokenRect = firstToken.getBoundingClientRect();
  const tokenRect = finalToken.getBoundingClientRect();
  const clearRect = clearButton.getBoundingClientRect();
  let clearHitRect = {left: clearRect.left, right: clearRect.right};
  if (isCoarsePointer) {
    // Button draws its touch band as the `::after` of an element inside
    // it, so find whichever element in the button carries the band.
    const bandHost = [clearButton, ...clearButton.querySelectorAll('*')].find(
      (element) => view.getComputedStyle(element, '::after').content !== 'none',
    );
    const bandStyle = bandHost && view.getComputedStyle(bandHost, '::after');
    const bandLeft = Number.parseFloat(bandStyle?.left ?? '');
    const bandRight = Number.parseFloat(bandStyle?.right ?? '');
    if (!bandHost || !Number.isFinite(bandLeft) || !Number.isFinite(bandRight)) {
      throw new Error('Clear all did not expose its coarse-pointer hit area');
    }
    const bandHostRect = bandHost.getBoundingClientRect();
    clearHitRect = {
      left: bandHostRect.left + bandLeft,
      right: bandHostRect.right - bandRight,
    };
  }
  if (Math.abs(firstTokenRect.top - tokenRect.top) > 0.5) {
    throw new Error(
      `Fixture tokens wrapped before the empty combobox check: first token top ${firstTokenRect.top.toFixed(2)}, final token top ${tokenRect.top.toFixed(2)}`,
    );
  }
  // Fail closed if token metrics drift: the row is only "nearly full" while
  // the ordinary in-flow editing input (the typed-query layout) cannot fit
  // beside the final token. Without a placeholder the input never matches
  // :placeholder-shown, so it lays out exactly as it does once typing starts.
  const placeholderAttribute = input.getAttribute('placeholder');
  input.removeAttribute('placeholder');
  const inFlowInputTop = input.getBoundingClientRect().top;
  if (placeholderAttribute !== null) {
    input.setAttribute('placeholder', placeholderAttribute);
  }
  if (inFlowInputTop < tokenRect.bottom) {
    throw new Error(
      `Fixture is no longer a nearly full token row: the in-flow editing input still fits beside the final token (input top ${inFlowInputTop.toFixed(2)}, final token bottom ${tokenRect.bottom.toFixed(2)})`,
    );
  }
  if (inputRect.top >= tokenRect.bottom) {
    throw new Error(
      `Empty combobox wrapped onto a blank row: input top ${inputRect.top.toFixed(2)}, final token bottom ${tokenRect.bottom.toFixed(2)}`,
    );
  }
  if (inputRect.width <= 0) {
    throw new Error('Empty combobox has no pointer hit target');
  }
  const overlap =
    Math.min(inputRect.right, clearHitRect.right) - Math.max(inputRect.left, clearHitRect.left);
  if (overlap > 0) {
    throw new Error(
      `Empty combobox overlaps the coarse-pointer Clear all hit area by ${overlap.toFixed(2)}px`,
    );
  }
  const clearHitTarget = document.elementFromPoint(
    clearRect.left + clearRect.width / 2,
    clearRect.top + clearRect.height / 2,
  );
  if (!clearHitTarget || !clearButton.contains(clearHitTarget)) {
    throw new Error(`Clear all center is hit-tested as ${clearHitTarget?.tagName ?? 'nothing'}`);
  }
  const tokenHitTarget = document.elementFromPoint(
    tokenRect.left + tokenRect.width / 2,
    tokenRect.top + tokenRect.height / 2,
  );
  if (!tokenHitTarget || !finalToken.contains(tokenHitTarget)) {
    throw new Error(`Final token center is hit-tested as ${tokenHitTarget?.tagName ?? 'nothing'}`);
  }

  const hitY = inputRect.top + inputRect.height / 2;
  let inputHitTarget: Element | null = null;
  for (let x = Math.ceil(inputRect.left); x < inputRect.right; x += 1) {
    const candidate = document.elementFromPoint(x + 0.5, hitY);
    if (candidate === input) {
      inputHitTarget = candidate;
      break;
    }
  }
  if (!inputHitTarget) {
    throw new Error('Empty combobox has no exposed pointer hit target');
  }
  inputHitTarget.dispatchEvent(
    new (view as Window & typeof globalThis).MouseEvent('click', {bubbles: true}),
  );
  if (document.activeElement !== input) {
    throw new Error('Clicking the empty combobox did not focus it');
  }
};

export const defaultFiltersBesideSearch: NonNullable<Fixture['play']> = async (
  canvasElement,
  signal,
) => {
  const document = canvasElement.ownerDocument;
  const view = document.defaultView;
  if (!view || signal.aborted) return;

  const {wrapper, input, tokens} = tokenRowParts(canvasElement);
  await waitForTokenRow(wrapper, signal);
  if (signal.aborted) return;

  const field = wrapper.getBoundingClientRect();
  const tokenRects = tokens.map((token) => token.getBoundingClientRect());
  if (new Set(tokenRects.map((rect) => Math.round(rect.top))).size !== 1) {
    throw new Error('Fixture tokens no longer share one row');
  }
  // Fail closed if the fixture stops covering the field's middle, where a
  // test or a person would naturally press the search input.
  const fieldCenter = field.left + field.width / 2;
  const tokenEnd = Math.max(...tokenRects.map((rect) => rect.right));
  const tokenStart = Math.min(...tokenRects.map((rect) => rect.left));
  if (view.getComputedStyle(wrapper).direction === 'rtl') {
    if (tokenStart > fieldCenter) {
      throw new Error('Fixture tokens no longer reach the field center');
    }
  } else if (tokenEnd < fieldCenter) {
    throw new Error('Fixture tokens no longer reach the field center');
  }

  const inputRect = input.getBoundingClientRect();
  if (inputRect.width <= 0) {
    throw new Error('The search input has no pointer hit target');
  }
  tokens.forEach((token, index) => {
    const rect = tokenRects[index];
    const overlapX = Math.min(rect.right, inputRect.right) - Math.max(rect.left, inputRect.left);
    const overlapY = Math.min(rect.bottom, inputRect.bottom) - Math.max(rect.top, inputRect.top);
    if (overlapX > 0.5 && overlapY > 0.5) {
      throw new Error(
        `Token "${token.textContent ?? ''}" covers ${overlapX.toFixed(2)}px of the search input`,
      );
    }
  });
  const hit = document.elementFromPoint(
    inputRect.left + inputRect.width / 2,
    inputRect.top + inputRect.height / 2,
  );
  if (hit !== input) {
    throw new Error(
      `The search input's center is hit-tested as ${hit?.tagName ?? 'nothing'}${hit?.getAttribute('aria-label') ? ` "${hit.getAttribute('aria-label')}"` : ''}`,
    );
  }
  hit.dispatchEvent(new (view as Window & typeof globalThis).MouseEvent('click', {bubbles: true}));
  if (document.activeElement !== input) {
    throw new Error('Pressing the search input did not focus it');
  }
  input.blur();
};

export const tokenRowWhenRestingStylesWin: NonNullable<Fixture['play']> = async (
  canvasElement,
  signal,
) => {
  const document = canvasElement.ownerDocument;
  const view = document.defaultView;
  if (!view || signal.aborted) return;

  const wrapper = canvasElement.querySelector<HTMLElement>('.astryx-tokenizer');
  const input = wrapper?.querySelector<HTMLInputElement>('[role="combobox"]');
  const tokens = [...(wrapper?.querySelectorAll<HTMLElement>('.astryx-token') ?? [])];
  if (!wrapper || !input || tokens.length !== 2) {
    throw new Error('Token-row fixture did not render as expected');
  }
  await waitForTokenRow(wrapper, signal);
  if (signal.aborted) return;
  if (!input.matches(':placeholder-shown')) {
    throw new Error('The empty search input does not match :placeholder-shown');
  }

  // Vue publishes the same resting and empty rules under the input class,
  // scoped by the tokenizer state instead of StyleX atomic classes.
  const resting: Array<{selector: string; property: string; value: string}> = [];
  const empty = new Set<string>();
  const visit = (rules: CSSRuleList) => {
    for (const rule of rules) {
      if ('cssRules' in rule) visit((rule as CSSGroupingRule).cssRules);
      if (!('selectorText' in rule)) continue;
      const style = rule as CSSStyleRule;
      for (const selector of style.selectorText.split(/,(?![^()]*\))/)) {
        if (
          !selector.includes('.astryx-tokenizer--input-compact') ||
          !selector.includes('.astryx-base-typeahead__input')
        )
          continue;
        if (selector.includes(':placeholder-shown')) {
          for (const property of Array.from(style.style)) empty.add(property);
        } else if (input.matches(selector)) {
          for (const property of Array.from(style.style)) {
            resting.push({
              selector: selector.trim(),
              property,
              value: style.style.getPropertyValue(property),
            });
          }
        }
      }
    }
  };
  for (const sheet of document.styleSheets) {
    try {
      visit(sheet.cssRules);
    } catch {
      /* Cross-origin sheets are opaque. */
    }
  }
  const contested = resting.filter(({property}) => empty.has(property));
  if (contested.length === 0) throw new Error('No resting declaration has an empty-query override');

  const restingHeight = wrapper.getBoundingClientRect().height;
  const override = document.createElement('style');
  document.head.append(override);
  try {
    for (const {selector, property, value} of contested) {
      override.textContent = `${selector}{${property}:${value} !important}`;
      await settleFrames(view);
      if (signal.aborted) return;
      const height = wrapper.getBoundingClientRect().height;
      const inputRect = input.getBoundingClientRect();
      const row = tokens[tokens.length - 1].getBoundingClientRect();
      const inputMiddle = inputRect.top + inputRect.height / 2;
      if (inputMiddle < row.top || inputMiddle > row.bottom) {
        throw new Error(
          `With the resting "${property}: ${value}" winning, the empty search input left the token row (input middle ${inputMiddle.toFixed(2)}, row ${row.top.toFixed(2)}-${row.bottom.toFixed(2)})`,
        );
      }
      if (height > restingHeight + 0.5) {
        throw new Error(
          `With the resting "${property}: ${value}" winning, the field grew from ${restingHeight.toFixed(2)} to ${height.toFixed(2)}`,
        );
      }
    }
  } finally {
    override.remove();
  }
};
