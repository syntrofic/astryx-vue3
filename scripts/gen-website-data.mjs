/**
 * 生成官网数据文件（幂等）：
 *   apps/playground/src/website/data/components.ts  ← docs/specs/components/*.json
 *   apps/playground/src/website/data/templates.ts   ← CLI assets/templates/pages/<id>/template.doc.mjs
 *   apps/playground/src/website/data/docs.ts        ← CLI assets/docs/getting-started.doc.mjs
 *
 * 用法：node scripts/gen-website-data.mjs
 * 依赖：仓库根已安装依赖；`.reference/` 已由 scripts/setup-reference.mjs 重建。
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'apps/playground/src/website/data');
fs.mkdirSync(OUT, {recursive: true});

// ---------------------------------------------------------------- components
const specsDir = path.join(ROOT, 'docs/specs/components');
const specs = fs
  .readdirSync(specsDir)
  .filter(file => file.endsWith('.json'))
  .map(file => JSON.parse(fs.readFileSync(path.join(specsDir, file), 'utf8')));

const CATEGORY_ORDER = [
  'Action',
  'Chat',
  'Container',
  'Content',
  'Feedback & Status',
  'Form Controls',
  'Layout',
  'Navigation',
  'Overlay',
  'Table & List',
  'Utility',
];
const byCategory = new Map();
for (const spec of specs) {
  if (!spec?.name) continue;
  const category = spec.category || spec.group || 'Utility';
  if (!byCategory.has(category)) byCategory.set(category, []);
  byCategory.get(category).push({
    name: spec.name,
    displayName: spec.displayName || spec.name,
    description: (spec.description || '').replace(/\s+/g, ' ').trim(),
    group: spec.group || '',
    tier: spec.tier,
  });
}
for (const list of byCategory.values()) list.sort((a, b) => a.name.localeCompare(b.name));
const categories = [
  ...CATEGORY_ORDER.filter(category => byCategory.has(category)),
  ...[...byCategory.keys()].filter(category => !CATEGORY_ORDER.includes(category)).sort(),
];
const components = categories.map(category => ({
  category,
  components: byCategory.get(category),
}));
const componentCount = components.reduce((sum, group) => sum + group.components.length, 0);

fs.writeFileSync(
  path.join(OUT, 'components.ts'),
  `/**
 * 生成文件（勿手改）：官方组件清单，供官网 Components 页使用。
 * 数据来源：docs/specs/components/*.json（由官方 doc.mjs 抽取）+ 官方分类顺序。
 * 组件数：${componentCount} / 分类数：${components.length}。
 * 重新生成：node scripts/gen-website-data.mjs
 */
export interface ComponentEntry {
  name: string;
  displayName: string;
  description: string;
  group: string;
  tier: number;
}
export interface ComponentCategory {
  category: string;
  components: ComponentEntry[];
}
export const COMPONENTS: ComponentCategory[] = ${JSON.stringify(components, null, 2)};
export const COMPONENT_COUNT = ${componentCount};
`,
);

// ----------------------------------------------------------------- templates
const pagesDir = path.join(
  ROOT,
  '.reference/node_modules/@astryxdesign/cli/assets/templates/pages',
);
const templates = [];
for (const id of fs.readdirSync(pagesDir)) {
  const docPath = path.join(pagesDir, id, 'template.doc.mjs');
  if (!fs.existsSync(docPath)) continue;
  const mod = await import(`file://${docPath}`);
  const doc = mod.doc;
  templates.push({
    id,
    name: doc.name,
    displayName: doc.displayName || doc.name,
    description: (doc.description || '').replace(/\s+/g, ' ').trim(),
    category: doc.category || 'Page',
    keywords: doc.keywords || [],
    isReady: doc.isReady !== false,
  });
}
templates.sort((a, b) => a.displayName.localeCompare(b.displayName));
const templateFilters = [
  'All',
  ...[...new Set(templates.map(template => template.category.split(' - ')[0]))].sort(),
];

fs.writeFileSync(
  path.join(OUT, 'templates.ts'),
  `/**
 * 生成文件（勿手改）：官方页面模板清单，供官网 Templates 页使用。
 * 数据来源：@astryxdesign/cli@0.7.17 assets/templates/pages/<id>/template.doc.mjs。
 * 模板数：${templates.length}。
 * 重新生成：node scripts/gen-website-data.mjs
 */
export interface TemplateEntry {
  id: string;
  name: string;
  displayName: string;
  description: string;
  category: string;
  keywords: string[];
  isReady: boolean;
}
export const TEMPLATES: TemplateEntry[] = ${JSON.stringify(templates, null, 2)};
export const TEMPLATE_FILTERS: string[] = ${JSON.stringify(templateFilters)};
`,
);

// ---------------------------------------------------------------------- docs
const docsPath = path.join(
  ROOT,
  '.reference/node_modules/@astryxdesign/cli/assets/docs/getting-started.doc.mjs',
);
const docsMod = await import(`file://${docsPath}`);
const docs = docsMod.docs;
const docSections = docs.sections.map(section => ({
  id: section.id ?? null,
  title: section.title,
  content: section.content,
}));

fs.writeFileSync(
  path.join(OUT, 'docs.ts'),
  `/**
 * 生成文件（勿手改）：官方 Getting Started 文档快照，供官网 Docs 页渲染。
 * 数据来源：@astryxdesign/cli@0.7.17 assets/docs/getting-started.doc.mjs。
 * 重新生成：node scripts/gen-website-data.mjs
 */
export interface DocContentBlock {
  type: string;
  text?: string;
  lang?: string;
  label?: string;
  code?: string;
  items?: string[];
  style?: string;
  level?: number;
  headers?: string[];
  rows?: string[][];
}
export interface DocSection {
  id: string | null;
  title: string;
  content: DocContentBlock[];
}
export const DOC_TITLE = ${JSON.stringify(docs.title)};
export const DOC_DESCRIPTION = ${JSON.stringify(docs.description)};
export const DOC_SECTIONS: DocSection[] = ${JSON.stringify(docSections, null, 2)};
`,
);

console.log(
  `website data generated: ${componentCount} components / ${components.length} categories, ` +
    `${templates.length} templates, ${docSections.length} docs sections`,
);
