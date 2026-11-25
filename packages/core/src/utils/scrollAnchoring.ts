const SCROLL_ANCHORING = 'data-astryx-scroll-anchoring';

export function setScrollAnchoringOff(element: Element, on: boolean): void {
  if (!on) {
    element.removeAttribute(SCROLL_ANCHORING);
    return;
  }
  const doc = element.ownerDocument;
  if (doc.head.querySelector(`[${SCROLL_ANCHORING}="rule"]`) == null) {
    const style = doc.createElement('style');
    style.setAttribute(SCROLL_ANCHORING, 'rule');
    style.textContent = `[${SCROLL_ANCHORING}="off"]{overflow-anchor:none !important}`;
    doc.head.append(style);
  }
  element.setAttribute(SCROLL_ANCHORING, 'off');
}
