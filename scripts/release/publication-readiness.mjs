// Copyright (c) Meta Platforms, Inc. and affiliates.

import {registryTags, registryVersion} from './npm-registry.mjs';

/** The successor is available after at least one stable package records the release. */
export async function requirePublicationEffect(names, version) {
  if (!names.length) throw new Error('The tagged workspace has no public stable package to verify.');
  const failures = [];
  for (const name of names) {
    try {
      if (await registryVersion(name, version)) return;
    } catch (error) {
      failures.push(`${name}@${version}: ${error.message}`);
    }
    try {
      const tags = await registryTags(name);
      if (tags?.latest === version) return;
    } catch (error) {
      failures.push(`${name} dist-tags: ${error.message}`);
    }
  }
  if (failures.length) {
    throw new Error(`Could not establish publication of v${version}:\n${failures.join('\n')}`);
  }
  throw new Error(`The successor plan is available after npm records v${version}.`);
}

/** Read exact canary versions and identify packages for the next publishing attempt. */
export async function canaryPackageStatus({packages, version}) {
  const results = [];
  for (const pkg of packages) {
    let registryError;
    try {
      if (await registryVersion(pkg.name, version)) {
        results.push({...pkg, status: 'published'});
        continue;
      }
    } catch (error) {
      registryError = error.message;
    }
    if (pkg.privateCanary) {
      try {
        if (await registryTags(pkg.name) === undefined) {
          results.push({...pkg, status: 'unregistered-private-canary'});
          continue;
        }
      } catch (error) {
        registryError ??= error.message;
      }
    }
    results.push({...pkg, status: 'pending', ...(registryError ? {registryError} : {})});
  }
  return results;
}
