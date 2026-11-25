// Copyright (c) Meta Platforms, Inc. and affiliates.
export function measureCssLength(value: string, document: Document) {
  const probe = document.createElement('div');
  Object.assign(probe.style, {
    inlineSize: value, blockSize: '0', pointerEvents: 'none', position: 'fixed', visibility: 'hidden',
  });
  if (!probe.style.inlineSize) return 0;
  document.body.append(probe);
  const pixels = probe.getBoundingClientRect().width;
  probe.remove();
  return Number.isFinite(pixels) ? pixels : 0;
}
