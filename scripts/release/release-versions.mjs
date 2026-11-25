export const stableVersionPattern = /^\d+\.\d+\.\d+$/;

export function workspaceManifests(git, commit) {
  // The workspace includes the immediate packages/ and apps/ children.
  const paths = git('ls-tree', '-r', '-z', '--name-only', commit, '--', 'packages/', 'apps/')
    .toString('utf8').split('\0');
  const packages = paths.filter(file => /^(?:packages|apps)\/[^/]+\/package\.json$/.test(file));
  return packages.map(path => ({path, manifest: JSON.parse(git('show', `${commit}:${path}`).toString('utf8'))}));
}

export function isStablePackage({manifest}) {
  return manifest.name?.startsWith('@syntrofic/') && manifest.private !== true && manifest.syntrofic?.canaryOnly !== true;
}

export function isCanaryPackage({manifest}) {
  return manifest.name?.startsWith('@syntrofic/') && (manifest.private !== true || manifest.syntrofic?.canaryOnly === true);
}

export function declaredReleaseVersion(git, commit) {
  const stable = workspaceManifests(git, commit).filter(isStablePackage);
  if (!stable.length) {
    const {version} = JSON.parse(git('show', `${commit}:package.json`).toString('utf8'));
    if (!stableVersionPattern.test(version)) throw new Error(`The private workspace at ${commit} needs a plain root version.`);
    return {version, packages: []};
  }

  const packages = stable.map(({manifest}) => manifest.name).sort();
  fixedReleaseGroup(git, commit, packages);
  const versions = new Set(stable.map(({manifest}) => manifest.version));
  const [version] = versions;
  if (versions.size !== 1 || !stableVersionPattern.test(version)) {
    const declared = stable.map(({manifest}) => `${manifest.name}=${manifest.version}`).join(', ');
    throw new Error(`The fixed release group at ${commit} must declare one plain version. Found ${declared}.`);
  }
  return {version, packages};
}

/** The configured Changesets group containing the stable workspace packages. */
export function fixedReleaseGroup(git, commit, packages) {
  const configPath = '.changeset/config.json';
  if (!git('ls-tree', commit, '--', configPath).length) {
    throw new Error(`Public release packages at ${commit} require their Changesets fixed group.`);
  }
  const {fixed} = JSON.parse(git('show', `${commit}:${configPath}`).toString('utf8'));
  const groups = Array.isArray(fixed) ? fixed.filter(Array.isArray) : [];
  const combined = groups.filter(group => packages.some(name => group.includes(name)));
  if (new Set(packages).size !== packages.length || combined.length !== 1 ||
      !packages.every(name => combined[0].includes(name))) {
    throw new Error(`Public release packages at ${commit} must share one fixed group: ${packages.join(', ')}.`);
  }
  return new Set(combined[0]);
}

export function nextPlannedVersion(released, requested) {
  if (!stableVersionPattern.test(released)) throw new Error('The released version must be X.Y.Z.');
  const [major, minor, patch] = released.split('.').map(BigInt);
  const patchPlan = `${major}.${minor}.${patch + 1n}`;
  const minorPlan = `${major}.${minor + 1n}.0`;
  if (requested === undefined) return patchPlan;
  if (requested === patchPlan || requested === minorPlan) return requested;
  throw new Error(`The next declared version after ${released} must be ${patchPlan} or ${minorPlan}.`);
}

export function compareReleaseVersions(left, right) {
  if (!stableVersionPattern.test(left) || !stableVersionPattern.test(right)) {
    throw new Error('Release versions must use X.Y.Z.');
  }
  const a = left.split('.').map(BigInt);
  const b = right.split('.').map(BigInt);
  const difference = a.findIndex((part, index) => part !== b[index]);
  return difference === -1 ? 0 : a[difference] < b[difference] ? -1 : 1;
}
