// Extract gallery metadata (no template sources) from the pinned upstream
// registry snapshot, so the gallery chunk does not parse ~1.8 MB of source
// text on load. Run: node gen-gallery-meta.mjs
// Astryx source excerpts © Meta Platforms, Inc. and affiliates (MIT).
import * as fs from 'node:fs';
import * as path from 'node:path';
import {fileURLToPath} from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const registryPath = path.join(here, '../../data/templateRegistry.generated.json');
const registry = JSON.parse(fs.readFileSync(registryPath, 'utf8'));

const entries = registry.templateMetadata.map(({slug, name, description, isReady, category, isHiddenFromOverview}) => ({
  slug, name, description, isReady, category, isHiddenFromOverview,
}));

const body = `/**
 * 生成文件（勿手改）：上游 templateMetadataRegistry 的纯元数据投影（不含 source）。
 * 数据来源：apps/playground/src/website/data/templateRegistry.generated.json
 * （byte-exact upstream ${registry.upstreamRevision}）。
 * 重新生成：node apps/playground/src/website/components/templates/gen-gallery-meta.mjs
 */
export interface TemplateGalleryMeta {
  slug: string;
  name: string;
  description: string;
  isReady: boolean;
  category: string;
  isHiddenFromOverview: boolean;
}

export const TEMPLATE_REGISTRY_REVISION = ${JSON.stringify(registry.upstreamRevision)};

export const TEMPLATE_GALLERY_META: TemplateGalleryMeta[] = ${JSON.stringify(entries, null, 2)};
`;

fs.writeFileSync(path.join(here, 'templateGalleryMeta.generated.ts'), body);
console.log('written', entries.length, 'entries');
