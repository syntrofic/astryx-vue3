// Copyright (c) Meta Platforms, Inc. and affiliates.

export const registryOrigin = 'https://registry.npmjs.org';

export async function readRegistry(url, accept, {allowMissing = false} = {}) {
  const response = await fetch(url, {cache: 'no-store', redirect: 'error', headers: {accept},
    signal: AbortSignal.timeout(60_000)});
  if (allowMissing && response.status === 404) {
    await response.body?.cancel();
    return undefined;
  }
  if (!response.ok || !response.body) {
    await response.body?.cancel();
    throw new Error(`npm registry returned HTTP ${response.status} for ${url}.`);
  }
  return response;
}

export async function registryJson(path, options) {
  const response = await readRegistry(new URL(path, registryOrigin), 'application/json', options);
  return response?.json();
}

export async function registryVersion(name, version) {
  const manifest = await registryJson(`/${encodeURIComponent(name)}/${encodeURIComponent(version)}`, {allowMissing: true});
  if (manifest !== undefined && (manifest?.name !== name || manifest?.version !== version)) {
    throw new Error(`Unexpected npm version document for ${name}@${version}.`);
  }
  return manifest;
}

export async function registryTags(name) {
  const tags = await registryJson(`/-/package/${encodeURIComponent(name)}/dist-tags`, {allowMissing: true});
  if (tags !== undefined && (!tags || typeof tags !== 'object' || Array.isArray(tags))) {
    throw new Error(`Unexpected npm dist-tags document for ${name}.`);
  }
  return tags;
}
