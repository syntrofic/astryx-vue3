// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file a11y-story-snapshot.mjs
 * @input The Vue playground sources and vite build pipeline.
 * @output buildStorybookSnapshot (a verified-consistent static storybook build
 *   in a temporary directory), distContentHash (snapshot identity over the
 *   build bytes), looksLikeBuiltStorybook.
 * @position Shared by the accessibility audit (a11y-storybook.mjs) and the RTL
 *   audit (rtl/rtl-audit.mjs). Browser scans of the vite dev server time out
 *   for infrastructure reasons — every story pays the lazy transform of the
 *   whole app module graph, and a file edited mid-scan invalidates modules in
 *   use — so both audits scan immutable built chunks. The digest gate here is
 *   what makes a locally produced artifact trustworthy: the tree is hashed
 *   before and after the build, and a tree that keeps moving under every
 *   attempt (parallel edits) fails honestly instead of scanning a
 *   mixed-snapshot bundle.
 */

import {createHash} from 'node:crypto';
import {existsSync, readdirSync, readFileSync, statSync} from 'node:fs';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {build} from 'vite';
import {workspaceDigest} from './a11y-story-workspace.mjs';

/**
 * Content hash of a built storybook directory: every file byte, recursively.
 * The audits do not only read `assets/` — RTL local canvases enter through
 * the root HTML shell and stories may reference static files beside it — so
 * hashing a subset would make the provenance pin narrower than the artifact
 * the browser actually consumed. Two scans of the same bytes are comparable;
 * a rebuild that changes any served file produces a different hash. Unlike
 * the live tree digest, this artifact identity cannot drift while a scan runs.
 */
export function distContentHash(dist) {
  const hash = createHash('sha256');
  const addFile = (name, file) => {
    const content = readFileSync(file);
    hash.update(JSON.stringify([name, content.length])).update(content);
  };
  const walk = (directory, prefix) => {
    for (const entry of readdirSync(directory, {withFileTypes: true}).sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))) {
      const file = join(directory, entry.name);
      if (entry.isDirectory()) walk(file, `${prefix}${entry.name}/`);
      else if (entry.isFile()) addFile(`${prefix}${entry.name}`, file);
    }
  };
  if (!existsSync(dist) || !statSync(dist).isDirectory()) return hash.digest('hex');
  walk(dist, '');
  return hash.digest('hex');
}

export function looksLikeBuiltStorybook(dist) {
  return Boolean(dist) && existsSync(join(dist, 'index.json')) &&
    existsSync(join(dist, 'storybook', 'iframe.html'));
}

const BUILD_ATTEMPTS = 3;
/**
 * Builds the Vue playground into a fresh temporary directory and verifies the
 * source tree did not change while the build read it. A tree that keeps
 * changing under every attempt (parallel edits) fails honestly instead of
 * scanning a mixed-snapshot bundle; a stable tree returns the snapshot path
 * and the digest of the exact inputs the bundle was built from.
 */
export async function buildStorybookSnapshot({playground, workspace, log = console.warn} = {}) {
  if (!playground || !workspace) throw new Error('buildStorybookSnapshot requires {playground, workspace}');
  let lastError;
  for (let attempt = 1; attempt <= BUILD_ATTEMPTS; attempt += 1) {
    const treeDigestBefore = await workspaceDigest(workspace);
    const directory = await mkdtemp(join(tmpdir(), 'vue-storybook-dist-'));
    let buildError = null;
    try {
      await build({
        root: playground,
        configFile: resolve(playground, 'vite.config.ts'),
        logLevel: 'warn',
        build: {outDir: directory, emptyOutDir: true},
      });
    } catch (error) {
      buildError = error;
    }
    const treeDigestAfter = await workspaceDigest(workspace);
    if (treeDigestBefore !== treeDigestAfter) {
      // The build read a moving tree regardless of whether it errored. Discard
      // the snapshot and retry; the tree may settle.
      log(`The source tree changed during storybook build attempt ${attempt}; rebuilding.`);
      await rmQuiet(directory);
      lastError = buildError;
      continue;
    }
    if (buildError) {
      await rmQuiet(directory);
      throw new Error(`The Vue storybook build failed on a stable source tree: ${buildError.message}`, {cause: buildError});
    }
    if (!looksLikeBuiltStorybook(directory)) {
      await rmQuiet(directory);
      throw new Error('The Vue storybook build did not produce storybook/iframe.html and index.json.');
    }
    return {directory, treeDigest: treeDigestBefore, attempts: attempt};
  }
  throw new Error(
    `The source tree kept changing through ${BUILD_ATTEMPTS} storybook build attempts` +
    (lastError ? `; the last build also failed: ${lastError.message}` : '') +
    '. Retry when parallel edits settle, or pass a fixed build directory instead.',
  );
}

async function rmQuiet(directory) {
  await rm(directory, {recursive: true, force: true}).catch(() => {});
}
