import {renderCommandTokens} from './doc-syntax.mjs';

export const LINK_KINDS = new Set([
  'generic', 'command', 'function', 'schema', 'enum', 'namespace', 'component', 'page', 'block',
]);
export const INLINE_LINK = /\{@link\s+([^{}]+?)\s*\}/g;
const CODE_SPAN = /(`[^`]*`)/;

function parseLinkTarget(target) {
  if (typeof target !== 'string' || target.trim() === '') return {error: 'empty'};
  const parts = target.trim().split(':');
  if (parts.length < 2 || parts.length > 3 || parts.some(p => p.trim() === '')) return {error: 'shape'};
  const kind = parts[parts.length - 2].trim();
  if (!LINK_KINDS.has(kind)) return {error: 'kind'};
  return {provider: parts.length === 3 ? parts[0].trim() : null, kind, name: parts[parts.length - 1].trim()};
}

// The pinned upstream docsite workspace declares pnpm. rankSearchIndex runs
// outside a project-specific doc scope, so install tokens are unpinned.
export function unlinkText(text) {
  const rendered = renderCommandTokens(String(text), {stem: 'astryx', pm: 'pnpm'});
  return rendered.split(CODE_SPAN).map(part =>
    part.startsWith('`')
      ? part
      : part.replace(INLINE_LINK, (_, target) => {
          const parsed = parseLinkTarget(target);
          return 'error' in parsed ? target : parsed.name;
        }),
  ).join('');
}
