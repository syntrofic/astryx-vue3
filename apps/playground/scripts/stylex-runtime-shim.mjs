// Runtime stand-in for @stylexjs/stylex used only when server-rendering
// upstream example blocks for static extraction.
//
// The compiled upstream packages keep their atomic class names inside plain
// objects and merge them through the real styleq `props` algorithm, which is
// reproduced here. Example-local `stylex.create` calls are compile-time-only
// upstream, so they pass through as raw objects: `props` then folds their
// static values into inline styles, a best-effort visual match that never
// affects extracted text.

const cache = new WeakMap();
const compiledKey = '$$css';

function styleq() {
  const definedProperties = [];
  let className = '';
  let inlineStyle = null;
  const styles = new Array(arguments.length);
  for (let i = 0; i < arguments.length; i++) {
    styles[i] = arguments[i];
  }
  let nextCache = cache;
  while (styles.length > 0) {
    const possibleStyle = styles.pop();
    if (possibleStyle == null || possibleStyle === false) {
      continue;
    }
    if (Array.isArray(possibleStyle)) {
      for (let i = 0; i < possibleStyle.length; i++) {
        styles.push(possibleStyle[i]);
      }
      continue;
    }
    const style = possibleStyle;
    if (style.$$css != null) {
      let classNameChunk = '';
      if (nextCache != null && nextCache.has(style)) {
        const cacheEntry = nextCache.get(style);
        if (cacheEntry != null) {
          classNameChunk = cacheEntry[0];
          definedProperties.push(...cacheEntry[1]);
          nextCache = cacheEntry[2];
        }
      } else {
        const definedPropertiesChunk = [];
        for (const prop in style) {
          const value = style[prop];
          if (prop === compiledKey) continue;
          if (typeof value === 'string' || value === null) {
            if (!definedProperties.includes(prop)) {
              definedProperties.push(prop);
              if (nextCache != null) definedPropertiesChunk.push(prop);
              if (typeof value === 'string') {
                classNameChunk += classNameChunk ? ' ' + value : value;
              }
            }
          }
        }
        if (nextCache != null) {
          const weakMap = new WeakMap();
          nextCache.set(style, [classNameChunk, definedPropertiesChunk, weakMap]);
          nextCache = weakMap;
        }
      }
      if (classNameChunk) {
        className = className ? classNameChunk + ' ' + className : classNameChunk;
      }
    } else {
      let subStyle = null;
      for (const prop in style) {
        const value = style[prop];
        if (value !== undefined) {
          if (!definedProperties.includes(prop)) {
            if (value != null) {
              if (inlineStyle == null) inlineStyle = {};
              if (subStyle == null) subStyle = {};
              // Only leaf values are valid inline styles; uncompiled nested
              // selectors (pseudo states, media queries) drop out.
              if (typeof value !== 'object') subStyle[prop] = value;
            }
            definedProperties.push(prop);
            nextCache = null;
          }
        }
      }
      if (subStyle != null) {
        inlineStyle = Object.assign(subStyle, inlineStyle);
      }
    }
  }
  return [className, inlineStyle];
}

export function props(...styles) {
  const [className, style] = styleq(...styles);
  const result = {};
  if (className != null && className !== '') {
    result.className = className;
  }
  if (style != null && Object.keys(style).length > 0) {
    result.style = style;
  }
  return result;
}

const toKebabCase = str => str.replace(/([A-Z])/g, '-$1').toLowerCase();

export function attrs(...styles) {
  const {className, style} = props(...styles);
  const result = {};
  if (className != null) result.class = className;
  if (style != null) {
    result.style = Object.entries(style).map(([key, value]) => `${toKebabCase(key)}:${value}`).join(';');
  }
  return result;
}

export function create(input) {
  return input;
}

export function keyframes() {
  return '';
}
export function firstThatWorks(...values) {
  return values[0];
}
export function defineVars() {
  return new Proxy({}, {get: () => ''});
}
export function createTheme() {
  return {};
}
export function defineConsts() {
  return new Proxy({}, {get: () => ''});
}
export function defineMarker() {
  return '';
}
export function defaultMarker() {
  return '';
}
export function positionTry() {
  return {};
}
export const when = new Proxy({}, {get: () => () => ''});
export const types = new Proxy({}, {get: () => () => ''});
export const env = Object.freeze({});

export default {
  create, props, attrs, keyframes, firstThatWorks, defineVars, createTheme,
  defineConsts, defineMarker, defaultMarker, positionTry, when, types, env,
};
