// Radius rungs and proportions from Astryx 0.7.17 _tables.mjs and _settings.mjs.
const corners = {square: 0, small: 8, medium: 10, large: 12, round: 16, pill: 9999};

function lengthPx(value) {
  const match = /^\s*([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?)\s*(px|rem|em)?\s*$/i.exec(value);
  if (!match) return null;
  const result = Number(match[1]) * ((match[2] ?? 'px').toLowerCase() === 'px' ? 1 : 16);
  return Number.isFinite(result) ? result : null;
}

/**
 * The corners value the fixed editor saves: a rung in any case, or a
 * nonnegative px/rem length canonicalized to px. Lengths at or past
 * 1000px are the pill rung. Null for anything else.
 * Astryx 0.7.17 _settings.mjs cornersPlain.
 */
export function cornersPlain(value) {
  const lower = String(value).trim().toLowerCase();
  if (Object.hasOwn(corners, lower)) return lower;
  const px = /\d(?:px|rem)$/.test(lower) ? lengthPx(lower) : null;
  if (px == null || px < 0) return null;
  return px >= 1000 ? 'pill' : `${Math.round(px * 10000) / 10000}px`;
}

function cornerPx(value) {
  const plain = cornersPlain(value);
  return plain == null ? NaN : corners[plain] ?? Number.parseFloat(plain);
}

/**
 * The radius, in px, the fixed build writes for one radius token at a
 * corners value. Container, page and inner radii keep the base theme's
 * proportions to its element radius; pill never makes them smaller.
 * Astryx 0.7.17 _settings.mjs radiusAt.
 */
export function cornerRadiusAt(base, value, token) {
  const raw = cornerPx(value);
  const px = raw >= 1000 ? 9999 : raw;
  if (!Number.isFinite(px) || px < 0) return null;
  const pill = px >= 9999;
  const element = lengthPx(base['--radius-element'] ?? '');
  function ratio(radiusToken, fallback) {
    const original = lengthPx(base[radiusToken] ?? '');
    return element && original != null ? original / element : fallback;
  }
  const round = corners.round;
  if (token === '--radius-inner') {
    const inner = x => Math.round(x * Math.min(1, ratio(token, 0.6)));
    return Math.min(inner(round), inner(pill ? round : px));
  }
  if (token === '--radius-container') {
    const atPill = Math.max(24, 1.5 * round * ratio(token, 1.25));
    return Math.round(pill ? atPill : Math.min(atPill, px * ratio(token, 1.25)));
  }
  if (token === '--radius-page') {
    const atPill = Math.max(32, 1.5 * round * ratio(token, 2.5));
    return Math.round(pill ? atPill : Math.min(atPill, px * ratio(token, 2.5)));
  }
  if (token === '--radius-chat') return cornerRadiusAt(base, value, '--radius-container');
  return pill ? 9999 : px;
}

export function cornersDial(value, base) {
  const plain = cornersPlain(value);
  if (plain == null) return null;
  const radii = {};
  for (const token of ['--radius-element', '--radius-inner', '--radius-container', '--radius-page']) {
    const radius = cornerRadiusAt(base, plain, token);
    if (radius == null) return null;
    radii[token] = `${radius}px`;
  }
  radii['--radius-chat'] = 'var(--radius-container)';
  return radii;
}

export function componentCornerValue(value, base, token) {
  const plain = cornersPlain(value);
  if (plain == null) return null;
  const radii = cornersDial(plain, base);
  if (!radii) return null;
  // Named rungs use the part's resting radius ratio. An explicit length
  // applies as written to the part, unless it reaches the pill threshold.
  if (Object.hasOwn(corners, plain) || Number.parseFloat(plain) >= 1000) {
    return radii[token] ?? radii['--radius-element'];
  }
  return `${Number.parseFloat(plain)}px`;
}
