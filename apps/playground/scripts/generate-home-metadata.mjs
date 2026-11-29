#!/usr/bin/env node
/** Derives the landing page's public Core component count from the registry. */
import * as fs from 'node:fs';

const registryPath = 'apps/playground/src/website/data/componentRegistry.generated.json';
const outPath = 'apps/playground/src/website/data/homeMetadata.generated.json';
const registry = JSON.parse(fs.readFileSync(registryPath, 'utf8'));
const core = registry.components?.['@astryxdesign/core'] ?? [];
const publicCount = core.filter(entry => !entry.hidden && !entry.name?.startsWith('use')).length;
const rounded = Math.floor(publicCount / 10) * 10;
fs.writeFileSync(outPath, `${JSON.stringify({coreComponentCount: rounded, publicCoreComponentCount: publicCount}, null, 2)}\n`);
console.log(`coreComponentCount=${rounded} (${publicCount} public non-hook entries)`);
