#!/usr/bin/env node
/**
 * Creates the pilot-local node_modules symlinks needed to consume the two
 * already-installed dependency trees without running pnpm install:
 * - @syntrofic/* -> this monorepo's packages/*
 * - React/Astryx -> gallery-weixin's existing, untouched node_modules
 */

import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const pilotRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repoRoot = path.resolve(pilotRoot, '..');

function ensureSymlink(target, linkPath) {
  if (!fs.existsSync(target)) {
    throw new Error(`missing dependency target: ${target}`);
  }
  fs.mkdirSync(path.dirname(linkPath), {recursive: true});
  if (fs.existsSync(linkPath) || fs.lstatSync(linkPath, {throwIfNoEntry: false})?.isSymbolicLink()) {
    const current = fs.realpathSync.native(linkPath, {throwIfNoEntry: false});
    const wanted = fs.realpathSync.native(target);
    if (current === wanted) return;
    const stat = fs.lstatSync(linkPath);
    if (!stat.isSymbolicLink()) {
      throw new Error(`refusing to replace non-symlink: ${linkPath}`);
    }
    fs.unlinkSync(linkPath);
  }
  fs.symlinkSync(target, linkPath, 'dir');
}

const vueModules = path.join(pilotRoot, 'admin-vue', 'node_modules');
ensureSymlink(path.join(repoRoot, 'packages', 'core'), path.join(vueModules, '@syntrofic', 'core'));
ensureSymlink(path.join(repoRoot, 'packages', 'theme-neutral'), path.join(vueModules, '@syntrofic', 'theme-neutral'));

const reactModules = path.join(pilotRoot, 'admin-react', 'node_modules');
const galleryModules = path.join(repoRoot, 'gallery-weixin', 'node_modules');
for (const name of ['react', 'react-dom']) {
  ensureSymlink(path.join(galleryModules, name), path.join(reactModules, name));
}
for (const name of ['core', 'theme-neutral']) {
  ensureSymlink(path.join(galleryModules, '@astryxdesign', name), path.join(reactModules, '@astryxdesign', name));
}
ensureSymlink(path.join(galleryModules, '@stylexjs', 'stylex'), path.join(reactModules, '@stylexjs', 'stylex'));

const galleryAdminModules = path.join(repoRoot, 'gallery-weixin', 'admin', 'node_modules');
for (const name of ['react', 'react-dom']) {
  ensureSymlink(path.join(galleryAdminModules, '@types', name), path.join(reactModules, '@types', name));
}

console.log('pilot dependency links ready');
