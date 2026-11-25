// Vue source adapters for the Astryx component and RTL harness scope rules.
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {posix, resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import ts from 'typescript';
import {isStoryCanvasSource, storyDirectory} from '../a11y-story-paths.mjs';
import {COMPONENT_PACKAGE_NAMES} from './component-packages.mjs';
import {buildStoryComponentRoutes} from './rtl-audit-coverage.mjs';
import {createSourceDependencies} from './source-dependencies.mjs';

const workspace = fileURLToPath(new URL('../../../', import.meta.url));
const storyCatalog = `${storyDirectory}/storyCatalog.ts`;
const harnessPrefix = 'scripts/parity/rtl/';
const harnessSmoke = {
  lab: ['lab/Chart'],
  charts: ['charts/Chart', 'charts/ChartLegend'],
};
const routingPolicy = new Set([
  'component-packages.mjs', 'rtl-audit-coverage.mjs', 'rtl-ci-scope.mjs', 'rtl-ci-report.mjs',
  'source-dependencies.mjs', 'targets.json', 'verified-not-applicable.json',
].map(file => harnessPrefix + file));
const componentRoot = new RegExp(`^packages/(${COMPONENT_PACKAGE_NAMES.join('|')})/src/`);
const isComponentFile = file => componentRoot.test(file) && !/\.(?:md|test\.[^.]+)$/u.test(file);
const isStoryFile = file => file.startsWith(`${storyDirectory}/`) && !isStoryCanvasSource(file);
const isHarnessFile = file => file.startsWith(harnessPrefix);
const isUnrendered = file => file.startsWith('docs/') ||
  /^(?:README|ACKNOWLEDGEMENTS|CHANGELOG)(?:\.[^.]+)*\.md$/u.test(file) ||
  (componentRoot.test(file) && /\.(?:md|test\.[^.]+)$/u.test(file));

function componentFamily(file) {
  return /^(packages\/core\/src\/components\/[^/]+|packages\/lab\/src\/[^/]+)\//u.exec(file)?.[1];
}

function storyModules(root) {
  const source = ts.createSourceFile(storyCatalog, readFileSync(resolve(root, storyCatalog), 'utf8'),
    ts.ScriptTarget.Latest, true);
  const declarations = source.statements.filter(ts.isVariableStatement)
    .flatMap(statement => [...statement.declarationList.declarations]);
  const registry = declarations.find(declaration => declaration.name.getText(source) === 'compositions')?.initializer;
  if (!registry || !ts.isObjectLiteralExpression(registry)) throw new Error('Vue story composition registry is missing');
  const modules = new Map();
  for (const property of registry.properties) {
    if (!ts.isPropertyAssignment(property) || !ts.isArrayLiteralExpression(property.initializer)) {
      throw new Error('Unsupported Vue story registry shape');
    }
    for (const element of property.initializer.elements) {
      if (!ts.isArrayLiteralExpression(element) || element.elements.length !== 2 ||
          !element.elements.every(ts.isStringLiteralLike)) throw new Error('Unsupported Vue story composition');
      const [stem, local] = element.elements.map(literal => literal.text);
      const file = posix.join(storyDirectory, local);
      const paths = modules.get(file) ?? new Set();
      paths.add(`./stories/${stem}.stories.tsx`);
      modules.set(file, paths);
    }
  }
  return modules;
}

function affectedOwners(paths, {root, index, targets}) {
  const componentPaths = index.syntrofic?.components;
  if (!Object.keys(componentPaths ?? {}).length) throw new Error('Published Storybook is missing Vue component paths');
  const dependencyPaths = createSourceDependencies(root);
  const byPath = new Map(paths.map(path => [path, new Set()]));
  const add = (file, owners) => owners.forEach(owner => byPath.get(file).add(owner));
  const sourcePaths = paths.filter(isComponentFile);
  const storyPaths = paths.filter(isStoryFile);

  if (sourcePaths.length) {
    for (const [component, entry] of Object.entries(componentPaths)) {
      const family = componentFamily(entry);
      const dependencies = dependencyPaths(entry);
      for (const file of sourcePaths) {
        if (dependencies.has(file) || (family && family === componentFamily(file))) add(file, [component]);
      }
    }
  }

  if (storyPaths.length) {
    // Follow Vue fixture imports and use the runner's package-qualified routes
    // and curated aliases to identify stories owned by the affected files.
    const publicComponentsByPackage = Object.fromEntries(COMPONENT_PACKAGE_NAMES.map(packageName => [
      packageName, Object.keys(componentPaths).filter(key => key.startsWith(`${packageName}/`)).map(key => key.split('/')[1]),
    ]));
    const stories = Object.values(index.entries).filter(entry => entry.type === 'story' &&
      COMPONENT_PACKAGE_NAMES.some(name => entry.id.startsWith(`${name}-`)));
    const routes = buildStoryComponentRoutes({stories, targets, publicComponentsByPackage});
    const ownersByStoryFile = new Map();
    for (const {id, component} of routes) {
      if (!Object.hasOwn(componentPaths, component)) continue;
      const file = index.entries[id].importPath;
      const owners = ownersByStoryFile.get(file) ?? new Set();
      owners.add(component);
      ownersByStoryFile.set(file, owners);
    }
    for (const [module, sourceFiles] of storyModules(root)) {
      const owners = new Set([...sourceFiles].flatMap(file => [...ownersByStoryFile.get(file) ?? []]));
      if (owners.size === 0) continue;
      const dependencies = dependencyPaths(module);
      for (const file of storyPaths) {
        if (dependencies.has(file)) add(file, owners);
      }
    }
  }
  const unresolved = [...byPath].filter(([, owners]) => owners.size === 0).map(([file]) => file);
  return {owners: [...new Set([...byPath.values()].flatMap(owners => [...owners]))].sort(), unresolved};
}

export function planRtlScope({base, paths, root, index, targets}) {
  const affected = paths.filter(file => !isUnrendered(file));
  const full = !base || paths.length === 0 || affected.some(file => routingPolicy.has(file) ||
    (!isComponentFile(file) && !isStoryFile(file) && !isHarnessFile(file)));
  const changed = affected.filter(file => isComponentFile(file) || isStoryFile(file));
  const {owners, unresolved} = !full && changed.length ? affectedOwners(changed, {root, index, targets})
    : {owners: [], unresolved: []};
  const scanAll = full || unresolved.length > 0;
  const packages = COMPONENT_PACKAGE_NAMES.map(packageName => {
    const selected = owners.filter(owner => owner.startsWith(`${packageName}/`));
    const smoke = !changed.length && affected.some(isHarnessFile) ? harnessSmoke[packageName] ?? [] : [];
    const filters = scanAll ? [] : [...new Set([...selected, ...smoke])];
    const shouldRun = scanAll || filters.length > 0;
    const parts = shouldRun ? (packageName === 'core' ? (base ? 3 : 6) : 1) : 0;
    return {packageName, shouldRun, filter: filters.join(','), parts};
  });
  const include = packages.flatMap(({shouldRun, ...pkg}) => shouldRun
    ? Array.from({length: pkg.parts}, (_, index) => ({...pkg, part: index + 1})) : []);
  return {packages, include, unresolved, full: scanAll};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [base, buildDirectory] = process.argv.slice(2);
  if (base === undefined || (base && !/^[\da-f]{40}$/u.test(base)) || !buildDirectory) {
    throw new Error('Usage: node rtl-ci-scope.mjs <base-sha-or-empty> <storybook-dir>');
  }
  const index = JSON.parse(readFileSync(resolve(buildDirectory, 'index.json'), 'utf8'));
  const targets = JSON.parse(readFileSync(new URL('./targets.json', import.meta.url), 'utf8'));
  const paths = base ? execFileSync('git', ['diff', '--name-only', '-z', '--no-renames', base, 'HEAD'],
    {cwd: workspace, encoding: 'utf8', maxBuffer: 20 * 1024 * 1024}).split('\0').filter(Boolean) : [];
  const plan = planRtlScope({base, paths, root: workspace, index, targets});
  if (plan.unresolved.length) console.error(`RTL uses full scope because these paths have no resolved owner: ${JSON.stringify(plan.unresolved)}`);
  console.log(`matrix=${JSON.stringify({include: plan.include})}`);
  console.log(`packages=${JSON.stringify(plan.packages)}`);
  console.log(`should_scan=${plan.include.length > 0}`);
}
