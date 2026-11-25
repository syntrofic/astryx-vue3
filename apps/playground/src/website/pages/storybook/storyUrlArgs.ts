// Compatible with Storybook 10.6.2 preview-web/parseArgsParam URL encodings.
// The Vue fixtures supply the recognized args and the shape of existing values.
import type {Fixture} from './storyCatalog';

const invalid = Symbol('invalid story argument');
const numeric = /^-?\d+(?:\.\d+)?$/;
const hex = /^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i;
const color = /^(rgb|rgba|hsl|hsla)\((\d{1,3}),\s?(\d{1,3})%?,\s?(\d{1,3})%?(?:,\s?(\d(?:\.\d{1,2})?))?\)$/i;
const plain = /^[A-Za-z\d _-]*$/;
const reserved = new Set(['__proto__', 'prototype', 'constructor']);
const keyAllowed = (key: string) => plain.test(key) && !reserved.has(key);
type Segment = string | number | null;

function parsePath(raw: string): {root: string; path: Segment[]} | undefined {
  const root = /^[A-Za-z\d _-]+/.exec(raw)?.[0];
  if (!root || !keyAllowed(root)) return;
  const path: Segment[] = [];
  let offset = root.length;
  while (offset < raw.length) {
    const step = /^(?:\.([A-Za-z\d _-]+)|\[(\d*)\])/.exec(raw.slice(offset));
    if (!step) return;
    const [, field, bracket] = step;
    if (field !== undefined) {
      if (!keyAllowed(field)) return;
      path.push(field);
    } else {
      const index = bracket === '' ? null : Number(bracket);
      if (index !== null && (!Number.isSafeInteger(index) || index > 10_000)) return;
      path.push(index);
    }
    offset += step[0].length;
  }
  return {root, path};
}

function decodeValue(raw: string): string | number | boolean | Date | null | undefined | typeof invalid {
  if (raw === '!undefined') return undefined;
  if (raw === '!null') return null;
  if (raw === '!true') return true;
  if (raw === '!false') return false;
  if (raw.startsWith('!date(') && raw.endsWith(')')) {
    const date = new Date(raw.slice(6, -1).replaceAll(' ', '+'));
    return Number.isFinite(date.getTime()) ? date : invalid;
  }
  if (raw.startsWith('!hex(') && raw.endsWith(')')) raw = `#${raw.slice(5, -1)}`;
  if (numeric.test(raw)) {
    const number = Number(raw);
    return Number.isFinite(number) ? number : invalid;
  }
  const colorValue = raw.startsWith('!') ? raw.slice(1) : raw;
  const match = color.exec(colorValue);
  if (match) {
    const [, mode, first, second, third, alpha] = match;
    if (!mode) return invalid;
    const unit = mode.toLowerCase().startsWith('hsl') ? '%' : '';
    const channels = `${first}, ${second}${unit}, ${third}${unit}`;
    return `${mode}(${channels}${alpha === undefined ? '' : `, ${alpha}`})`;
  }
  return plain.test(raw) || hex.test(raw) ? raw : invalid;
}

function compatibleValue(value: Exclude<ReturnType<typeof decodeValue>, typeof invalid>, base: unknown) {
  if (value == null || base == null) return value;
  if (typeof base === 'string') return value instanceof Date ? value.toISOString() : String(value);
  if (typeof base === 'boolean' && (value === 'true' || value === 'false')) return value === 'true';
  if (typeof base === 'number' && value instanceof Date) return value.getTime();
  if (base instanceof Date) return value instanceof Date ? value : invalid;
  return typeof base !== 'object' && typeof base === typeof value ? value : invalid;
}

function updatePath(base: unknown, path: readonly Segment[], value: Exclude<ReturnType<typeof decodeValue>, typeof invalid>, depth = 0): unknown {
  if (depth === path.length) return compatibleValue(value, base);
  const next = path[depth];
  if (next === null || typeof next === 'number') {
    if (base != null && !Array.isArray(base)) return invalid;
    const array = Array.isArray(base) ? base.slice() : [];
    const index = next ?? array.length;
    const child = updatePath(array[index], path, value, depth + 1);
    if (child === invalid) return invalid;
    array[index] = child;
    return array;
  }
  const object = base == null ? {} : base;
  if (typeof next !== 'string' || typeof object !== 'object' ||
      ![null, Object.prototype].includes(Object.getPrototypeOf(object)) || '__v_isVNode' in object) return invalid;
  const record = object as Readonly<Record<string, unknown>>;
  const child = updatePath(Object.hasOwn(record, next) ? record[next] : undefined, path, value, depth + 1);
  return child === invalid ? invalid : {...record, [next]: child};
}

export function storybookUrlArgs(raw: string | null, fixture: Fixture): Record<string, unknown> {
  const args = new Map<string, unknown>();
  for (const part of (raw ?? '').split(';')) {
    const colon = part.indexOf(':');
    if (colon <= 0) continue;
    const target = parsePath(part.slice(0, colon));
    if (!target || target.path.length > 32 || /^(?:on[A-Z]|\$)/.test(target.root)) continue;
    const {root, path} = target;
    const options = fixture.argOptions?.[root] ?? fixture.metadata?.argTypes?.[root]?.options;
    if (!Object.hasOwn(fixture.props ?? {}, root) && !options && !fixture.fullscreenArgs?.includes(root)) continue;
    const value = decodeValue(part.slice(colon + 1));
    if (value === invalid) continue;
    const base = args.has(root) ? args.get(root) : fixture.props?.[root];
    const updated = options && !path.length && options.some(option => option === value) ? value : updatePath(base, path, value);
    if (updated === invalid || options && !path.length && updated != null && !options.some(option => option === updated)) continue;
    args.set(root, updated);
  }
  return Object.fromEntries(args);
}
