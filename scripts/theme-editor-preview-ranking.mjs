// Adapted from Astryx 0.7.17's theme-edit/_preview-app.mjs (MIT).
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';

const reference = new URL('../.reference/', import.meta.url);
const cli = new URL('node_modules/@astryxdesign/cli/', reference);
const MAX_WORDS = 40;
const APP_PAGES = [
  [/\b(issue|ticket|bug|task|work[- ]item) (detail|details|view|page)\b/, ['work-item-detail', 'detail-page']],
  [/\b(issue[- ]?tracker|bug[- ]tracker|issue (list|table|queue|board)|ticket(ing)? (system|queue|tracker)|backlog)\b/, ['table-grouped', 'table']],
  [/\b(kanban|task board|project board)\b/, ['kanban-board']],
  [/\b(analytics )?dashboard\b|\banalytics (app|page|view)\b/, ['dashboard']],
  [/\b(email|mail) (inbox|client|app)\b|\binbox (app|view|page)\b/, ['table-inbox']],
  [/\b(chat (app|interface|ui|window|screen|view)|chatbot|ai (chat|assistant) (app|interface|ui))\b/, ['ai-chat']],
  [/\b(settings|preferences) (page|screen|panel|view)\b/, ['settings']],
  [/\b(docs|documentation) (site|page|portal)\b/, ['documentation']],
  [/\b(data ?table|spreadsheet|data grid)\b/, ['table']],
  [/\b(blog( post)?|article|news (story|article|page)|essay|long[- ]read)\b/, ['documentation-design', 'course-detail']],
  [/\b(app|product) (screenshot|window|preview|ui)\b/, ['table-grouped', 'dashboard', 'table']],
];

const plain = text => text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const stripReason = record => String(record.reason ?? '').replace(/^matches \d+\/\d+ terms: /, '');

async function rankingApi() {
  let manifest;
  try {
    manifest = JSON.parse(await readFile(new URL('package.json', cli), 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    throw new Error('Install the pinned Astryx reference with scripts/setup-reference.mjs to rank preview templates.');
  }
  if (manifest.version !== '0.7.17') throw new Error(`Expected Astryx CLI 0.7.17, got ${manifest.version}.`);
  const api = path => import(new URL(`api/${path}.mjs`, cli).href);
  const [{build}, {search}, {template}, {CLEAR_FIT}] = await Promise.all([
    api('build/build'), api('search/search'), api('template/template'), api('build/kit/start'),
  ]);
  return {build, search, template, CLEAR_FIT};
}

export async function matchPreviewTemplates(description, available, top) {
  const notes = [];
  const allWords = description.split(/\s+/);
  const distinct = new Map();
  if (allWords.length > MAX_WORDS) {
    for (const word of allWords) if (!distinct.has(word.toLowerCase())) distinct.set(word.toLowerCase(), word);
    notes.push(`The description has ${allWords.length} words. The first ${MAX_WORDS} distinct words are used.`);
  }
  const words = distinct.size ? [...distinct.values()].slice(0, MAX_WORDS).join(' ') : description;
  const cwd = fileURLToPath(reference);
  const {build, search, template, CLEAR_FIT} = await rankingApi();
  const [{data: kit}, {data: searchIndex}, {data: catalog}] = await Promise.all([
    build(words, {cwd}), search(words, {cwd, type: 'template', limit: 20}), template(undefined, {cwd, list: true, type: 'page'}),
  ]);
  const listed = new Map(catalog.map(page => [page.id, page]));
  const frames = new Set(catalog.filter(page => /^Shell\b/.test(page.category ?? '')).map(page => page.id));
  const found = searchIndex.results.filter(result => result.kind === 'page');
  const matchedWords = new Map(found.map(result => [result.name, stripReason(result)]));
  const exact = catalog.find(page => plain(page.id) === plain(words) || plain(page.name ?? '') === plain(words))?.id;
  if (exact && frames.has(exact)) throw new Error(`${exact} is an app frame. Use add --template ${exact} to add it explicitly.`);
  const terms = plain(words).split(' ').filter(word => word.length > 2);
  const byId = id => Number(terms.some(word => id.split('-').includes(word)));
  const start = kit.start;
  const fellBack = !start || start.basis === 'fallback' && frames.has(start.name);
  const byBuild = (fellBack ? kit.pages ?? [] : []).map((entry, index) => ({
    name: entry.name, score: Number(entry.score) || 0, reason: String(entry.reason ?? ''), index,
  })).filter(entry => listed.has(entry.name) && (/^(exact name|name|keyword|docs mention|description mentions)\b/.test(entry.reason) ||
    entry.score >= 100 || byId(entry.name))).sort((left, right) =>
    right.score - left.score || byId(right.name) - byId(left.name) || left.index - right.index);
  const namedByBuild = byBuild.some(entry => {
    if (frames.has(entry.name)) return false;
    if (/^(exact name|name|keyword)\b/.test(entry.reason)) return true;
    const match = /^matches (\d+)\/(\d+) terms/.exec(entry.reason);
    return match && Number(match[1]) / Number(match[2]) >= 0.4;
  });
  for (const entry of kit.pages ?? []) if (!matchedWords.has(entry.name)) matchedWords.set(entry.name, stripReason(entry));
  const names = [...new Set([...(exact ? [exact] : []), ...byBuild.map(entry => entry.name),
    ...(start ? [start.name, ...start.alternatives.map(entry => entry.name)] : []), ...found.map(entry => entry.name)])];
  let pages = names.filter(name => listed.has(name) && !frames.has(name));
  const text = words.toLowerCase();
  const loose = start?.basis === 'closest' && typeof start.fit === 'number' && start.fit < CLEAR_FIT;
  const named = APP_PAGES.some(([pattern]) => pattern.test(text));
  if (!named && !exact && !namedByBuild && (!pages.length || !start || start.basis === 'fallback' || loose)) {
    const suggestions = [...new Set([...pages, 'dashboard', 'settings', 'login', ...listed.keys()])]
      .filter(name => available.has(name) && !frames.has(name)).slice(0, 3);
    const alternatives = suggestions.length ? ` Try ${suggestions.map(name => `--template ${name}`).join(', ')}.` : '';
    throw new Error(`No page template closely matches "${description}".${alternatives}`);
  }
  const framesSkipped = names.filter(name => frames.has(name));
  if (framesSkipped.length) notes.push(`App frames were skipped: ${framesSkipped.join(', ')}.`);

  const reasons = new Map();
  const explicit = APP_PAGES.find(([pattern, ids]) => pattern.test(text) && ids.some(id => listed.has(id) && !frames.has(id)));
  if (explicit) {
    const [pattern, ids] = explicit;
    const phrase = pattern.exec(text)[0];
    const keep = ids.includes(pages[0]) ? pages[0] : undefined;
    const others = ids.filter(id => listed.has(id) && !frames.has(id) && id !== keep);
    pages = [...new Set([...(keep ? [keep] : []), ...others, ...pages])];
    if (keep) reasons.set(keep, `The description names ${phrase}, and this page is that app`);
    others.forEach((id, index) => reasons.set(id, !keep && index === 0
      ? `The description names ${phrase}, and this page is made for that` : `The next page for ${phrase}`));
  } else if (/\bleft[- ]aligned\b|\bsplit\b|\bside[- ]by[- ]side\b|\basymmetric/.test(text) &&
      pages[0] !== 'side-gallery' && /hero|landing/.test(text) && listed.has('side-gallery')) {
    pages = [...new Set(['side-gallery', ...pages])];
    reasons.set('side-gallery', 'The description asks for a left-aligned or split hero, and this hero puts the copy beside the picture');
  }
  if (/\btop[- ]?nav|\bnav ?bar|\bnavigation bar|\bheader nav/.test(text)) {
    notes.push('The preview frame provides the top navigation.');
  }

  const matched = [];
  const skipped = [];
  for (const [index, page] of pages.entries()) {
    if (matched.length >= top) break;
    if (!available.has(page)) {
      skipped.push({page, reason: 'No corresponding Vue page is registered in the Playground.'});
      continue;
    }
    const coverage = matchedWords.get(page);
    const reason = reasons.get(page);
    const shape = (listed.get(page).description ?? '').split(/(?<=\.)\s/)[0];
    const why = reason ? `${reason}${coverage ? `; it covers ${coverage}` : ''}.`
      : index === 0 && start?.basis === 'closest' && page !== exact
        ? `The closest page${coverage ? ` covers ${coverage}` : ''}. The rest of the description is beyond this template.`
        : `${index === 0 ? 'The best match' : 'The next match'}${coverage ? ` covers ${coverage}` : ''}.`;
    matched.push({page, why: [why, shape].filter(Boolean).join(' ')});
  }
  if (!matched.length) throw new Error('The matching Astryx pages have no registered Vue template in this app.');
  return {matched, skipped, notes};
}
