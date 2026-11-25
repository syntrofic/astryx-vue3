// Copyright (c) Meta Platforms, Inc. and affiliates.
// Background shorthand handling from Astryx 0.7.17 _settings.mjs.
import {isColorValue, splitTop} from './theme-editor-css-color.mjs';

export const backgroundGradient = /gradient\(/i;
const backgroundImage = /gradient\(|url\(/i;

/**
 * A background shorthand split into its image layers and the color its
 * last layer may carry (the color under every image): a color word beside
 * the last image, or a last layer that is a color alone.
 * @param {string} value
 * @returns {{images: string, color: string | null}}
 */
function backgroundColorLayer(value) {
  const layers = splitTop(value, ',')
    .map(x => x.trim())
    .filter(Boolean);
  const last = layers.at(-1) ?? '';
  const words = splitTop(last, ' ').map(x => x.trim());
  const at = words.findIndex(
    w => !/gradient\(|url\(/i.test(w) && isColorValue(w),
  );
  if (at < 0) return {images: value, color: null};
  const rest = words.filter((_, i) => i !== at).join(' ');
  return {
    images: [...layers.slice(0, -1), ...(rest ? [rest] : [])].join(', '),
    color: words[at],
  };
}

/**
 * A background layer's image (its gradient) and what follows it, as the
 * background longhands take them: position, size (after a slash) and
 * repeat.
 * @param {string} layer
 * @returns {{image: string, position: string, size: string, repeat: string}}
 */
function layerParts(layer) {
  const fn = /^((?:repeating-)?(?:linear|radial|conic)-gradient)\(/i.exec(
    layer,
  );
  if (!fn) return {image: layer, position: '', size: '', repeat: ''};
  let depth = 0;
  let end = layer.length - 1;
  for (let i = fn[0].length - 1; i < layer.length; i++) {
    if (layer[i] === '(') depth++;
    if (layer[i] === ')' && --depth === 0) {
      end = i;
      break;
    }
  }
  const rest = splitTop(layer.slice(end + 1).trim(), ' ');
  const REPEAT = /^(repeat|no-repeat|repeat-x|repeat-y|space|round)$/i;
  const repeat = rest.filter(w => REPEAT.test(w)).join(' ');
  const words = rest.filter(w => !REPEAT.test(w)).join(' ');
  const [position = '', size = ''] = words.split('/').map(x => x.trim());
  return {image: layer.slice(0, end + 1), position, size, repeat};
}

const gradientLonghands = ['backgroundImage', 'backgroundPosition', 'backgroundSize', 'backgroundRepeat'];

export function setModeBackground(block, property, value) {
  if ((property === 'background' || property === 'backgroundImage') && backgroundGradient.test(value)) {
    const {images, color} = property === 'background'
      ? backgroundColorLayer(value)
      : {images: value, color: null};
    const parts = splitTop(images, ',').map(layer => layer.trim()).filter(Boolean).map(layerParts);
    delete block.background;
    for (const key of gradientLonghands) delete block[key];
    if (parts.length) block.backgroundImage = parts.map(part => part.image).join(', ');
    if (parts.some(part => part.position || part.size || part.repeat)) {
      block.backgroundPosition = parts.map(part => part.position || '0% 0%').join(', ');
      block.backgroundSize = parts.map(part => part.size || 'auto').join(', ');
      block.backgroundRepeat = parts.map(part => part.repeat || 'repeat').join(', ');
    }
    if (color) block.backgroundColor = color;
    return;
  }
  if (property === 'backgroundColor' || property === 'background' && !backgroundImage.test(value)) {
    for (const key of ['background', 'backgroundColor']) {
      if (typeof block[key] === 'string' && !backgroundImage.test(block[key])) delete block[key];
    }
  }
  block[property] = value;
}

export function backgroundImageCoversColor(block) {
  return ['background', 'backgroundImage'].some(key =>
    typeof block[key] === 'string' && backgroundImage.test(block[key]),
  );
}

export function pageBackgroundEntries(block) {
  return Object.entries(block ?? {}).filter(([property]) =>
    property === 'background' || property === 'backgroundColor' || gradientLonghands.includes(property),
  );
}
