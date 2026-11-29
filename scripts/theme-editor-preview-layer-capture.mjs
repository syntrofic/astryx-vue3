// Mount and retain each sample's own top-layer markup in its sheet cell.
// Browser-side adaptation of Astryx 0.7.17 foundation/render/layers.mjs.

export async function captureOpenSamples() {
  const openerSelector = '[data-theme-preview-layer-opener]';
  const triggerSelector = '[aria-haspopup][aria-expanded="false"], [role="combobox"][aria-expanded="false"]';
  const supportsPopover = CSS.supports('selector(:popover-open)');
  const rendered = element => element.getClientRects().length > 0 && getComputedStyle(element).visibility !== 'hidden';
  const currentLayers = () => Array.from(document.querySelectorAll('dialog[open], [popover][data-astryx-layer-root]'))
    .filter(layer => rendered(layer) && (!layer.hasAttribute('popover') || !supportsPopover || layer.matches(':popover-open')));
  const nextFrame = () => new Promise(resolve => requestAnimationFrame(resolve));

  function makeStatic(root, prefix) {
    const originalControls = root.querySelectorAll('input, textarea, select');
    const clone = root.cloneNode(true);
    const copies = clone.querySelectorAll('input, textarea, select');
    originalControls.forEach((input, index) => {
      const copy = copies[index];
      if (copy instanceof HTMLInputElement) {
        if (copy.type !== 'file' && copy.type !== 'password') copy.setAttribute('value', input.value);
        copy.toggleAttribute('checked', input.checked);
        copy.toggleAttribute('data-indeterminate', input.indeterminate);
      } else if (copy instanceof HTMLTextAreaElement) copy.textContent = input.value;
      else if (copy instanceof HTMLSelectElement) {
        for (const option of copy.options) option.toggleAttribute('selected', input.options[option.index]?.selected);
      }
    });
    const nodes = [clone, ...clone.querySelectorAll('*')];
    const ids = new Map();
    for (const node of nodes) {
      if (!node.id) continue;
      ids.set(node.id, `${prefix}-${node.id}`);
      node.id = ids.get(node.id);
    }
    const references = new Set(['for', 'aria-labelledby', 'aria-describedby', 'aria-controls', 'aria-activedescendant']);
    for (const node of nodes) {
      for (const attribute of Array.from(node.attributes)) {
        let value = attribute.value;
        if (references.has(attribute.name)) value = value.split(/\s+/).map(id => ids.get(id) ?? id).join(' ');
        else if (value.startsWith('#') && ids.has(value.slice(1))) value = `#${ids.get(value.slice(1))}`;
        value = value.replace(/url\(#([^)]*)\)/g, (match, id) => ids.has(id) ? `url(#${ids.get(id)})` : match);
        if (value !== attribute.value) attribute.value = value;
      }
    }
    return clone;
  }

  function freezeLayer(layer, prefix) {
    const rect = layer.getBoundingClientRect();
    const style = getComputedStyle(layer);
    const clone = makeStatic(layer, prefix);
    clone.removeAttribute('popover');
    clone.removeAttribute('open');
    clone.removeAttribute('aria-modal');
    clone.setAttribute('aria-hidden', 'true');
    clone.inert = true;
    // Anchor positioning and modal viewport coordinates belong to the live layer.
    // Preserve its painted size and appearance before putting it in normal flow.
    const properties = {
      position: 'relative', display: style.display, inset: 'auto', margin: '0',
      'position-anchor': 'auto', 'position-area': 'none', transform: 'none', translate: 'none',
      animation: 'none', transition: 'none', opacity: '1', visibility: 'visible',
      'box-sizing': 'border-box', width: `${rect.width}px`, 'max-width': '100%',
      height: `${rect.height}px`, 'max-height': 'none', 'z-index': 'auto',
      color: style.color, 'background-color': style.backgroundColor, 'box-shadow': style.boxShadow,
    };
    for (const [key, value] of Object.entries(properties)) clone.style.setProperty(key, value, 'important');
    return clone;
  }

  const samples = Array.from(document.querySelectorAll('[data-theme-preview-layer-sample]'));
  let captured = 0;
  const unavailable = [];
  for (const [index, sample] of samples.entries()) {
    const content = sample.querySelector('[data-theme-preview-layer-content]');
    if (!content) continue;
    const opener = sample.querySelector(openerSelector);
    const trigger = content.querySelector(triggerSelector);
    const authored = sample.hasAttribute('data-theme-preview-layer-authored-open');
    const onlyOpen = sample.hasAttribute('data-theme-preview-layer-only-open');
    const name = sample.getAttribute('data-theme-preview-layer-sample');
    const state = sample.getAttribute('data-theme-preview-layer-state');
    const context = name?.startsWith('ContextMenu');
    if (!authored && !trigger && !context && !['submenu', 'time list'].includes(state)) {
      if (onlyOpen) sample.closest('.theme-sheet__item')?.setAttribute('hidden', '');
      continue;
    }

    const before = new Set(currentLayers());
    const opened = () => currentLayers().filter(layer => !before.has(layer));
    if (context) {
      // A context menu has no collapsed aria-haspopup control to press: its
      // layer belongs to the trigger area itself. Right-click that area as a
      // person does, rather than only toggling the sample's wrapper state.
      const target = content.querySelector('.astryx-context-menu__trigger') ?? content.firstElementChild;
      const rect = target?.getBoundingClientRect();
      target?.dispatchEvent(new MouseEvent('contextmenu', {
        button: 2,
        clientX: (rect?.left ?? 0) + Math.min(40, Math.max(1, (rect?.width ?? 2) / 2)),
        clientY: (rect?.top ?? 0) + Math.min(40, Math.max(1, (rect?.height ?? 2) / 2)),
        bubbles: true,
        cancelable: true,
      }));
    } else {
      (opener ?? trigger)?.click();
    }
    await nextFrame();
    await nextFrame();
    if (opened().length === 0 && trigger instanceof HTMLInputElement) {
      trigger.focus({preventScroll: true});
      trigger.value = 'a';
      trigger.dispatchEvent(new InputEvent('input', {bubbles: true, inputType: 'insertText', data: 'a'}));
    }
    const deadline = performance.now() + (state === 'submenu' ? 1200 : 450);
    while (performance.now() < deadline) {
      const count = opened().length;
      if (count >= (state === 'submenu' ? 2 : 1)) break;
      await nextFrame();
    }

    const layers = opened();
    if (layers.length > 0) {
      const snapshots = document.createElement('div');
      snapshots.setAttribute('data-theme-preview-layer-snapshots', '');
      snapshots.style.cssText = 'display:flex;flex-wrap:wrap;align-items:flex-start;gap:8px;margin-block-start:8px;';
      layers.forEach((layer, number) => {
        for (const animation of layer.getAnimations()) {
          if (animation.playbackRate !== 0 && animation.effect?.getComputedTiming().iterations !== Infinity) animation.finish();
        }
        snapshots.append(freezeLayer(layer, `theme-preview-${index}-${number}`));
      });
      sample.append(snapshots);
      captured += layers.length;
      if (state === 'submenu' && layers.length < 2) unavailable.push(`${name} (${state})`);
    } else if (authored || ['submenu', 'time list'].includes(state)) {
      unavailable.push(state ? `${name} (${state})` : name);
    } else if (onlyOpen) {
      sample.closest('.theme-sheet__item')?.setAttribute('hidden', '');
    }

    if (opener) opener.click();
    for (const layer of layers) {
      if (supportsPopover && layer.matches(':popover-open')) layer.hidePopover();
      if (layer instanceof HTMLDialogElement && layer.open) layer.close();
    }
    await nextFrame();
    await nextFrame();
  }
  for (const cell of document.querySelectorAll('.theme-sheet__cell')) {
    const items = Array.from(cell.querySelectorAll('.theme-sheet__item'));
    if (items.length && items.every(item => item.hidden)) cell.hidden = true;
  }
  document.querySelectorAll(openerSelector).forEach(button => button.remove());
  window.scrollTo(0, 0);
  return {captured, unavailable};
}

export function staticSheetMarkup(colorScheme) {
  const copy = document.documentElement.cloneNode(true);
  copy.style.colorScheme = colorScheme;
  copy.setAttribute('data-theme', colorScheme);
  // The snapshot already contains the rendered Vue DOM and its bundled styles.
  copy.querySelectorAll('script, noscript').forEach(element => element.remove());
  return `<!doctype html>\n${copy.outerHTML}`;
}
