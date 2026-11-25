export function scrollsPage(element: HTMLElement): boolean {
  const doc = element.ownerDocument;
  return element === doc.scrollingElement || element === doc.documentElement;
}

export function scrollportTop(element: HTMLElement): number {
  return scrollsPage(element) ? 0 : element.getBoundingClientRect().top;
}

export function scrollEventTarget(element: HTMLElement): HTMLElement | Document {
  return scrollsPage(element) ? element.ownerDocument : element;
}
