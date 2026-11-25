// Radius rungs and proportions from Astryx 0.7.17 _tables.mjs and _settings.mjs.
const corners = {square: 0, small: 8, medium: 10, large: 12, round: 16, pill: 9999};

function lengthPx(value) {
  const match = /^\s*([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?)\s*(px|rem|em)?\s*$/i.exec(value);
  if (!match) return null;
  const result = Number(match[1]) * ((match[2] ?? 'px').toLowerCase() === 'px' ? 1 : 16);
  return Number.isFinite(result) ? result : null;
}

export function cornersDial(value, base) {
  const radius = Object.hasOwn(corners, value) ? corners[value]
    : /^\d+(?:\.\d+)?px$/.test(value) ? Number.parseFloat(value) : NaN;
  if (!Number.isFinite(radius)) return null;
  const pill = radius >= 1000;
  const round = corners.round;
  const element = lengthPx(base['--radius-element']);
  function ratio(token, fallback) {
    const original = lengthPx(base[token]);
    return element && original != null ? original / element : fallback;
  }
  function containerRadius(token, fallback, minimumAtPill) {
    const scale = ratio(token, fallback);
    const atPill = Math.max(minimumAtPill, 1.5 * round * scale);
    return Math.round(pill ? atPill : Math.min(atPill, radius * scale));
  }
  const inner = Math.round(Math.min(round, radius) * Math.min(1, ratio('--radius-inner', 0.6)));
  return {
    '--radius-element': `${pill ? corners.pill : radius}px`,
    '--radius-inner': `${inner}px`,
    '--radius-container': `${containerRadius('--radius-container', 1.25, 24)}px`,
    '--radius-page': `${containerRadius('--radius-page', 2.5, 32)}px`,
    '--radius-chat': 'var(--radius-container)',
  };
}

export function componentCornerValue(value, base, token) {
  const radii = cornersDial(value, base);
  if (!radii) return null;
  // Named rungs use the part's resting radius ratio. An explicit length
  // applies as written to the part, unless it reaches the pill threshold.
  if (Object.hasOwn(corners, value) || Number.parseFloat(value) >= 1000) {
    return radii[token] ?? radii['--radius-element'];
  }
  return `${Number.parseFloat(value)}px`;
}
