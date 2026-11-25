// Copyright (c) Meta Platforms, Inc. and affiliates.
// Ported from @astryxdesign/core@0.7.17 src/Lightbox/Lightbox.tsx.

import {isElement, isHTMLElement} from '../../composables';

// Replaced elements and form controls lay out as one box, whether inline or a
// block, as the reset makes them.
const REPLACED_ELEMENTS = new Set([
  'img',
  'svg',
  'video',
  'canvas',
  'audio',
  'iframe',
  'embed',
  'object',
  'input',
  'select',
  'textarea',
  'button',
  'meter',
  'progress',
]);

/**
 * A box on a line, with the node it belongs to, so the check can tell which
 * element holds it.
 */
interface LineBox {
  left: number;
  right: number;
  top: number;
  bottom: number;
  node: Node;
}

/** The block that holds a node's line: its nearest block ancestor, or the flow. */
function lineHolder(node: Node, flow: HTMLElement, view: Window): Element {
  for (
    let element = node.parentElement;
    element != null && element !== flow;
    element = element.parentElement
  ) {
    const {display} = view.getComputedStyle(element);
    if (!display.startsWith('inline') && display !== 'contents') {
      return element;
    }
  }
  return flow;
}

/**
 * Walks the flow's elements and text that take room on its lines. It skips
 * out-of-flow and undisplayed subtrees, and the place, which holds no text.
 */
function inFlowWalker(flow: HTMLElement, view: Window): TreeWalker {
  const place = flow.firstElementChild;
  const nodeFilter = (view as Window & typeof globalThis).NodeFilter;
  return flow.ownerDocument.createTreeWalker(
    flow,
    nodeFilter.SHOW_ELEMENT | nodeFilter.SHOW_TEXT,
    {
      acceptNode: node => {
        if (!isElement(node)) {
          return nodeFilter.FILTER_ACCEPT;
        }
        const {display, position} = view.getComputedStyle(node);
        return node === place ||
          display === 'none' ||
          /^(absolute|fixed)$/.test(position)
          ? nodeFilter.FILTER_REJECT
          : nodeFilter.FILTER_ACCEPT;
      },
    },
  );
}

/** Moves a walker to its node's last descendant, so it goes on after them. */
function skipDescendants(walker: TreeWalker): void {
  let descendant = walker.lastChild();
  while (descendant != null) {
    descendant = walker.lastChild();
  }
}

/**
 * Whether an element lays out as one box on its line, as a replaced element
 * or an inline-block does. That box holds all of the element's content.
 */
function isOneBox(element: Element, view: Window): boolean {
  return (
    REPLACED_ELEMENTS.has(element.localName) ||
    view.getComputedStyle(element).display.startsWith('inline-')
  );
}

const NO_CONTENT = new Set(['', 'none', 'normal']);

/**
 * Whether a computed value is the initial one. An engine that does not support
 * the property gives an empty string.
 */
function isInitial(value: string, initial: string): boolean {
  return value === '' || value === initial;
}

/**
 * Whether an element's boxes are where layout puts them. An offset or a
 * transform moves the boxes, but not the room that layout gives them.
 */
function isInPlace(style: CSSStyleDeclaration): boolean {
  const isOffset =
    style.position === 'sticky' ||
    (style.position === 'relative' &&
      [style.top, style.right, style.bottom, style.left].some(
        inset => inset !== 'auto' && parseFloat(inset) !== 0,
      ));
  return (
    !isOffset &&
    ['transform', 'translate', 'rotate', 'scale', 'offset-path'].every(name =>
      isInitial(style.getPropertyValue(name), 'none'),
    )
  );
}

/** Whether a block's first letter is a drop cap: floated, or an initial letter. */
function hasDropCap(element: Element, view: Window): boolean {
  const letter = view.getComputedStyle(element, '::first-letter');
  return (
    !isInitial(letter.float, 'none') ||
    !isInitial(letter.getPropertyValue('initial-letter'), 'normal') ||
    !isInitial(letter.getPropertyValue('-webkit-initial-letter'), 'normal')
  );
}

/**
 * Whether a block lays out its lines in the flow's own formatting context, so
 * they wrap around the place as the flow's text does. A block that makes its
 * own context keeps clear of the place's whole margin box.
 */
function isPlainBlock(
  element: Element,
  style: CSSStyleDeclaration,
  view: Window,
): boolean {
  return (
    (style.display === 'block' || style.display === 'list-item') &&
    isInitial(style.overflowX, 'visible') &&
    isInitial(style.overflowY, 'visible') &&
    isInitial(style.columnCount, 'auto') &&
    isInitial(style.columnWidth, 'auto') &&
    isInitial(style.contain, 'none') &&
    isInitial(style.getPropertyValue('content-visibility'), 'visible') &&
    !hasDropCap(element, view)
  );
}

/**
 * The style of an element's own generated content, or null when that content
 * takes no room on the flow's lines.
 */
function generatedStyle(
  element: Element,
  pseudo: '::before' | '::after',
  view: Window,
): CSSStyleDeclaration | null {
  const style = view.getComputedStyle(element, pseudo);
  return NO_CONTENT.has(style.content) ||
    style.display === 'none' ||
    /^(absolute|fixed)$/.test(style.position)
    ? null
    : style;
}

/**
 * Whether a block-level element has its own `::before` or `::after` content.
 * An inline element's generated content is part of its boxes; a block's is
 * not part of any node.
 */
function hasBlockGeneratedContent(element: Element, view: Window): boolean {
  if (
    REPLACED_ELEMENTS.has(element.localName) ||
    view.getComputedStyle(element).display.startsWith('inline')
  ) {
    return false;
  }
  return (
    generatedStyle(element, '::before', view) != null ||
    generatedStyle(element, '::after', view) != null
  );
}

/** Whether a list item draws a marker, which is part of no node. */
function hasMarker(element: Element, view: Window): boolean {
  const style = view.getComputedStyle(element);
  return (
    style.display.includes('list-item') &&
    (style.listStyleType !== 'none' ||
      style.listStyleImage !== 'none' ||
      !NO_CONTENT.has(view.getComputedStyle(element, '::marker').content))
  );
}

/**
 * The current layout has the place below the text, so the text's lines are its
 * own. `line` is the caption's line height. The check measures text, inline
 * elements, one-box elements and plain blocks. Null means that the flow holds
 * any other layout, or that content no node measures can take room on the
 * last line or under it. Such content is a list marker, a text indent, a
 * justified last line or an empty inline-block. It is also room under the
 * last line of text, or a block's generated content on that line or below
 * it.
 */
export function placeFitsBesideLastLine(
  flow: HTMLElement,
  line: number,
): boolean | null {
  const place = flow.firstElementChild;
  const doc = flow.ownerDocument;
  const view = doc.defaultView ?? window;
  if (!isHTMLElement(place)) {
    return true;
  }
  const placeStyle = view.getComputedStyle(place);
  if (placeStyle.display === 'none') {
    return true;
  }
  const range = doc.createRange();
  if (typeof range.getClientRects !== 'function') {
    return true;
  }
  // The flow's own writing mode and first letter apply to its lines too.
  if (
    !isInitial(view.getComputedStyle(flow).writingMode, 'horizontal-tb') ||
    hasDropCap(flow, view)
  ) {
    return null;
  }
  // Inline boxes widen the line they are on. Text, one-box elements and the
  // generated content of inline elements decide which line is last. An
  // inline-level element's start margin comes before its first box, and its
  // end margin after its last.
  const lineBoxes: LineBox[] = [];
  const inlineBoxes: LineBox[] = [];
  const keep = (
    boxes: LineBox[],
    rects: DOMRectList,
    node: Node,
    margins?: CSSStyleDeclaration,
  ): LineBox[] => {
    const isRtl = margins?.direction === 'rtl';
    const marginLeft = margins == null ? 0 : parseFloat(margins.marginLeft);
    const marginRight = margins == null ? 0 : parseFloat(margins.marginRight);
    const list = Array.from(rects);
    const kept: LineBox[] = [];
    list.forEach(({left, right, top, bottom, width, height}, index) => {
      if (width <= 0 || height <= 0) {
        return;
      }
      const isFirst = index === 0;
      const isLast = index === list.length - 1;
      kept.push({
        left: (isRtl ? isLast : isFirst) ? left - marginLeft : left,
        right: (isRtl ? isFirst : isLast) ? right + marginRight : right,
        top,
        bottom,
        node,
      });
    });
    boxes.push(...kept);
    return kept;
  };
  const walker = inFlowWalker(flow, view);
  for (let node = walker.nextNode(); node != null; node = walker.nextNode()) {
    if (!isElement(node)) {
      range.selectNodeContents(node);
      keep(lineBoxes, range.getClientRects(), node);
      continue;
    }
    const style = view.getComputedStyle(node);
    // A float shortens the lines beside it. Another writing mode turns the
    // element's lines, and an offset or a transform moves its boxes.
    if (
      !isInitial(style.float, 'none') ||
      !isInitial(style.writingMode, 'horizontal-tb') ||
      !isInPlace(style)
    ) {
      return null;
    }
    const margins = style.display.startsWith('inline') ? style : undefined;
    if (isOneBox(node, view)) {
      const rects = node.getClientRects();
      // An empty one-box element takes room on its line, but its box has no
      // height to mark the line it is on.
      if (Array.from(rects).some(rect => rect.width > 0 && rect.height <= 0)) {
        return null;
      }
      keep(lineBoxes, rects, node, margins);
      skipDescendants(walker);
      continue;
    }
    const before = generatedStyle(node, '::before', view);
    const after = generatedStyle(node, '::after', view);
    const generated = [before, after].filter(
      (item): item is CSSStyleDeclaration => item != null,
    );
    // A `display: contents` element has no box for its generated content. A
    // floated one shortens lines, and a block-level one is a block of its own.
    if (
      generated.length > 0 &&
      (style.display === 'contents' ||
        generated.some(
          item =>
            item.float !== 'none' ||
            (style.display === 'inline' && !item.display.startsWith('inline')),
        ))
    ) {
      return null;
    }
    if (style.display === 'contents') {
      continue;
    }
    if (style.display !== 'inline') {
      // Any other layout can take room that no node measures.
      if (!isPlainBlock(node, style, view)) {
        return null;
      }
      continue;
    }
    const boxes = keep(inlineBoxes, node.getClientRects(), node, margins);
    // The element's generated content is on its first box or its last, as
    // text is, at the height of the element's content.
    const content = (box: LineBox): LineBox => ({
      ...box,
      top:
        box.top +
        parseFloat(style.borderTopWidth) +
        parseFloat(style.paddingTop),
      bottom:
        box.bottom -
        parseFloat(style.borderBottomWidth) -
        parseFloat(style.paddingBottom),
    });
    const first = boxes[0];
    const last = boxes[boxes.length - 1];
    if (before != null && first != null) {
      lineBoxes.push(content(first));
    }
    if (after != null && last != null) {
      lineBoxes.push(content(last));
    }
  }
  if (lineBoxes.length === 0) {
    return true;
  }
  const lowest = lineBoxes.reduce((a, b) => (b.bottom > a.bottom ? b : a));
  // The flow can hold room under its lowest measured box that no node
  // measures. A block's bottom padding or border, a trailing line break or an
  // empty inline-block makes it. Layout can put the place's last line there.
  const flowBox = flow.getBoundingClientRect();
  if (
    Math.round(flowBox.height / line) >
    Math.round((lowest.bottom - flowBox.top) / line)
  ) {
    return null;
  }
  const boxes = [...lineBoxes, ...inlineBoxes];
  // No box inside the element is on a line above the last one.
  const isFirstLineOf = (element: Element) =>
    !boxes.some(
      box =>
        element.contains(box.node) && (box.top + box.bottom) / 2 <= lowest.top,
    );
  // The last line's blocks can put their own generated content on it or below
  // it. A list item's marker inside it takes room on the item's first line.
  for (
    let element = lowest.node.parentElement;
    element != null && element !== flow;
    element = element.parentElement
  ) {
    if (
      hasBlockGeneratedContent(element, view) ||
      (hasMarker(element, view) &&
        view.getComputedStyle(element).listStylePosition === 'inside' &&
        isFirstLineOf(element))
    ) {
      return null;
    }
  }
  // Any element after its text can put either below it.
  walker.currentNode = lowest.node;
  if (isElement(lowest.node) && isOneBox(lowest.node, view)) {
    skipDescendants(walker);
  }
  for (let node = walker.nextNode(); node != null; node = walker.nextNode()) {
    if (!isElement(node)) {
      continue;
    }
    if (isOneBox(node, view)) {
      skipDescendants(walker);
    } else if (hasBlockGeneratedContent(node, view) || hasMarker(node, view)) {
      return null;
    }
  }
  const holder = lineHolder(lowest.node, flow, view);
  const holderStyle = view.getComputedStyle(holder);
  // A text indent takes room on its block's first line. Its hanging and
  // each-line forms take room on other lines too.
  const indent = holderStyle.textIndent;
  if (
    indent !== '0px' &&
    (/hanging|each-line/.test(indent) || isFirstLineOf(holder))
  ) {
    return null;
  }
  // A justified last line fills its room, whatever its content's width.
  if (holderStyle.textAlignLast === 'justify') {
    return null;
  }
  const lastLine = boxes.filter(box => (box.top + box.bottom) / 2 > lowest.top);
  const holderBox = holder.getBoundingClientRect();
  const contentLeft =
    holderBox.left +
    parseFloat(holderStyle.borderLeftWidth) +
    parseFloat(holderStyle.paddingLeft);
  const contentRight =
    holderBox.right -
    parseFloat(holderStyle.borderRightWidth) -
    parseFloat(holderStyle.paddingRight);
  // The place floats at one side of the flow. Its margin box shortens the
  // line there.
  const placeBox = place.getBoundingClientRect();
  const placeLeft = placeBox.left - parseFloat(placeStyle.marginLeft);
  const placeRight = placeBox.right + parseFloat(placeStyle.marginRight);
  const isPlaceAtRight = placeLeft + placeRight > flowBox.left + flowBox.right;
  const room = isPlaceAtRight
    ? Math.min(contentRight, placeLeft) - contentLeft
    : contentRight - Math.max(contentLeft, placeRight);
  // The line fits where its width fits the room, whatever its alignment.
  const width =
    Math.max(...lastLine.map(box => box.right)) -
    Math.min(...lastLine.map(box => box.left));
  return width <= room;
}

// Elements that the browser replaces with their own content.
const REPLACED_ELEMENT =
  /^(?:img|video|canvas|svg|iframe|embed|object|picture)$/;

/**
 * Whether a box in the caption's flow cannot narrow to sit beside a float. A
 * block-level replaced element, such as an image, keeps its own width, so it
 * drops below the toggle's place when it does not fit beside it. Any other
 * block narrows beside the place, and inline boxes wrap around it.
 */
function isUnnarrowableBlock(element: Element, view: Window): boolean {
  if (!REPLACED_ELEMENT.test(element.localName)) {
    return false;
  }
  const style = view.getComputedStyle(element);
  return (
    !/^(?:inline|contents|none)/.test(style.display) &&
    style.position !== 'absolute' &&
    style.position !== 'fixed' &&
    style.float === 'none'
  );
}

/**
 * Whether the toggle's place, shown with the flow's lines, would push a box
 * in the flow down by half a line or more. The flow is read without the
 * place. The place floats at the flow's start and is as long as the flow, so
 * a box that cannot narrow and is wider than the room beside the place drops
 * below the place's last line. A box shorter than half a line adds no line
 * to the place, so it stays where the text ends.
 */
export function wouldPlacePushBlock(
  flow: HTMLElement,
  place: HTMLElement,
  view: Window,
  room: number,
  placeBottom: number,
  line: number,
): boolean {
  for (const element of Array.from(flow.querySelectorAll('*'))) {
    if (element === place || !isUnnarrowableBlock(element, view)) {
      continue;
    }
    const box = element.getBoundingClientRect();
    if (box.width > room + 0.5 && placeBottom - box.top > line / 2) {
      return true;
    }
  }
  return false;
}
