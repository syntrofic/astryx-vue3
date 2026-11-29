// Snapshot the pinned Astryx component/hook documentation registry.
// Astryx source excerpts © Meta Platforms, Inc. and affiliates (MIT).
// This follows apps/docsite/scripts/generate-data.mjs:604-1320 in the pinned upstream.
import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  UPSTREAM_REVISION,
  UPSTREAM_ROOT,
  importFile,
  sanitizeForJson,
  writeGeneratedJson,
} from './snapshot-upstream.mjs';

const CONTENT_ROOT = UPSTREAM_ROOT;
const COMPONENT_DOC_SKIP_DIRS = new Set(['utils', '__tests__', 'node_modules']);
const PACKAGE_DIRS = [
  'packages/charts',
  'packages/core',
  'packages/lab',
  'packages/richtext',
  'packages/vega',
];

const {projectThemingDoc} = await importFile(
  path.join(CONTENT_ROOT, 'apps/docsite/scripts/lib/theming-doc.mjs'),
);
const {componentStability} = await importFile(
  path.join(CONTENT_ROOT, 'apps/docsite/scripts/lib/component-stability.mjs'),
);
const {buildTypeDefinitionIndex, collectPropTypeRefs} = await importFile(
  path.join(CONTENT_ROOT, 'apps/docsite/src/lib/typeDefinitions.mjs'),
);

function requireDisplayName(displayName, where) {
  if (!displayName) {
    throw new Error(`Missing \`displayName\` on doc entry: ${where}`);
  }
  return displayName;
}

function deprecationOf(doc) {
  if (!doc.deprecated) return null;
  const {replacement, description} = doc.deprecated;
  return {replacement, replacementDisplayName: replacement, description};
}

function findDocFilesRecursive(dir, skipDirs = new Set()) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!skipDirs.has(entry.name)) {
        results.push(...findDocFilesRecursive(full, skipDirs));
      }
    } else if (entry.name.endsWith('.doc.mjs')) {
      results.push(full);
    }
  }
  return results;
}

/** Resolve the import path through the owning package's exports, as upstream does. */
function resolveImportPathForPkg(pkgDir, directory) {
  const pkgJsonPath = path.join(CONTENT_ROOT, pkgDir, 'package.json');
  if (!fs.existsSync(pkgJsonPath)) return null;
  const pkg = JSON.parse(fs.readFileSync(pkgJsonPath, 'utf-8'));
  if (pkg.exports && pkg.exports[`./${directory}`]) {
    return `${pkg.name}/${directory}`;
  }
  return pkg.name;
}

// Example labels in authored order, per documented component or sub-component.
// These are the same maps upstream uses to order example blocks; the complete
// authored examples are kept alongside them for the Vue detail renderer.
const DOC_EXAMPLE_ORDER = new Map();
const DOC_SETUP_EXAMPLES = new Map();
const DOC_AUTHORED_EXAMPLES = new Map();

function recordDocExampleOrder(doc) {
  const entries = [
    doc,
    ...(Array.isArray(doc.components) ? doc.components : []),
  ];
  for (const entry of entries) {
    const name = (entry?.name || '').replace(/^XDS/, '');
    if (!name || !Array.isArray(entry.examples)) continue;
    DOC_AUTHORED_EXAMPLES.set(name, sanitizeForJson(entry.examples));
    const labels = entry.examples
      .map(example => example?.label)
      .filter(label => typeof label === 'string');
    if (labels.length > 0) DOC_EXAMPLE_ORDER.set(name, labels);
    const setup = entry.examples
      .filter(
        example =>
          example?.kind === 'setup' && typeof example.code === 'string',
      )
      .map(example => ({
        label: typeof example.label === 'string' ? example.label : 'Setup',
        code: example.code,
      }));
    if (setup.length > 0) DOC_SETUP_EXAMPLES.set(name, setup);
  }
}

async function generateComponentRegistry() {
  const componentPackages = [];

  for (const dir of PACKAGE_DIRS) {
    const srcDir = path.join(CONTENT_ROOT, dir, 'src');
    if (!fs.existsSync(srcDir)) continue;
    const pkgJson = JSON.parse(
      fs.readFileSync(path.join(CONTENT_ROOT, dir, 'package.json'), 'utf-8'),
    );
    const allDocFiles = findDocFilesRecursive(srcDir, COMPONENT_DOC_SKIP_DIRS);
    if (allDocFiles.length > 0) {
      const docDirs = [
        ...new Set(allDocFiles.map(file => path.dirname(file))),
      ].sort();
      componentPackages.push({
        name: pkgJson.name,
        srcDir,
        dir,
        docDirs,
        docFileCount: allDocFiles.length,
        canaryOnly: pkgJson.astryx?.canaryOnly === true,
      });
    }
  }

  const allComponents = {};
  let totalCount = 0;

  for (const pkg of componentPackages) {
    if (!fs.existsSync(pkg.srcDir)) continue;
    const components = [];

    const standaloneNames = new Set();
    const pendingSubComponents = [];

    for (const dirPath of pkg.docDirs) {
      const directory = path.relative(pkg.srcDir, dirPath);
      const docFiles = fs
        .readdirSync(dirPath)
        .filter(file => file.endsWith('.doc.mjs'));
      if (docFiles.length === 0) continue;

      // First pass: find the primary component doc for this directory. Used to
      // parent standalone hook docs that share the directory, and to let sibling
      // sub-component docs inherit family fields.
      let dirPrimaryDoc = null;
      let dirPrimaryMeta = null;
      for (const df of docFiles) {
        const dfPath = path.join(dirPath, df);
        try {
          const mod = await importFile(dfPath);
          const d = mod.docs;
          if (
            d &&
            (d.components || d.props) &&
            !d.params &&
            !d.subComponentOf
          ) {
            dirPrimaryDoc = d.name || null;
            dirPrimaryMeta = {
              name: d.name || null,
              group: d.group || null,
              category: d.category || null,
              keywords: d.keywords || [],
              hidden: d.hidden ?? false,
              isHiddenFromOverview: d.isHiddenFromOverview ?? false,
              topDescription: d.usage?.description || d.description || '',
              usage: d.usage ? sanitizeForJson(d.usage) : null,
              theming: d.theming
                ? projectThemingDoc(sanitizeForJson(d.theming))
                : null,
              playground: d.playground ? sanitizeForJson(d.playground) : null,
              stability: d.stability,
            };
            break;
          }
        } catch {
          /* ignore — the second pass reports the same import failure */
        }
      }

      for (const docFileName of docFiles) {
        const docFile = path.join(dirPath, docFileName);

        let doc;
        try {
          const mod = await importFile(docFile);
          doc = mod.docs;
          if (!doc) continue;
          recordDocExampleOrder(doc);
        } catch (err) {
          console.warn(`  warn: failed to import ${docFileName}: ${err.message}`);
          continue;
        }

        const group = doc.group || null;
        const category = doc.category || null;
        const isHiddenFromOverview = doc.isHiddenFromOverview ?? false;
        const keywords = doc.keywords || [];
        const hidden = doc.hidden ?? false;
        const topDescription = doc.usage?.description || doc.description || '';
        const usage = doc.usage ? sanitizeForJson(doc.usage) : null;
        const theming = doc.theming
          ? projectThemingDoc(sanitizeForJson(doc.theming))
          : null;
        const registry = doc.registry ? sanitizeForJson(doc.registry) : null;
        const playground = doc.playground
          ? sanitizeForJson(doc.playground)
          : null;

        if (doc.subComponentOf) {
          // Extracted sub-component: inherit family fields from the directory's
          // primary doc unless the sub-component doc overrides them.
          const parentMeta = dirPrimaryMeta || {};
          const subName = (doc.name || '').replace(/^XDS/, '');
          if (subName) {
            const isHookEntry =
              subName.startsWith('use') ||
              Array.isArray(doc.params) ||
              Array.isArray(doc.returns);
            pendingSubComponents.push({
              name: subName,
              displayName: requireDisplayName(
                doc.displayName,
                `${pkg.name}: subcomponent ${subName} (parent ${doc.subComponentOf})`,
              ),
              moduleName: subName,
              directory,
              importPath: resolveImportPathForPkg(pkg.dir, directory),
              group: parentMeta.group ?? group,
              category: parentMeta.category ?? category,
              isHiddenFromOverview:
                doc.isHiddenFromOverview ??
                parentMeta.isHiddenFromOverview ??
                false,
              description: doc.description || parentMeta.topDescription || '',
              keywords: parentMeta.keywords ?? keywords,
              hidden: parentMeta.hidden ?? hidden,
              deprecated: deprecationOf(doc),
              registry,
              parentDoc: doc.subComponentOf,
              props: isHookEntry
                ? []
                : Array.isArray(doc.props)
                  ? sanitizeForJson(doc.props)
                  : [],
              usage: doc.usage
                ? sanitizeForJson(doc.usage)
                : doc.description
                  ? {description: doc.description}
                  : null,
              theming: isHookEntry
                ? null
                : doc.theming
                  ? projectThemingDoc(sanitizeForJson(doc.theming))
                  : (parentMeta.theming ?? null),
              params: isHookEntry
                ? Array.isArray(doc.params)
                  ? sanitizeForJson(doc.params)
                  : Array.isArray(doc.props)
                    ? sanitizeForJson(doc.props)
                    : []
                : null,
              returns: isHookEntry
                ? Array.isArray(doc.returns)
                  ? sanitizeForJson(doc.returns)
                  : []
                : null,
              relatedComponents: isHookEntry
                ? doc.relatedComponents || [doc.subComponentOf]
                : null,
              relatedHooks: isHookEntry ? doc.relatedHooks || null : null,
              playground: isHookEntry
                ? null
                : doc.playground
                  ? sanitizeForJson(doc.playground)
                  : (parentMeta.playground ?? null),
              stability: componentStability(pkg.name, doc, parentMeta),
            });
          }
        } else if (doc.components && doc.components.length > 0) {
          // A family parent that also documents its own component surface (it has
          // top-level props) is emitted as its own entry. Abstract families with
          // no top-level props contribute only their sub-components.
          if (Array.isArray(doc.props) && doc.props.length > 0) {
            const name =
              doc.name ||
              docFileName.replace('.doc.mjs', '').replace(/^XDS/, '');
            standaloneNames.add(name);
            components.push({
              name,
              displayName: requireDisplayName(
                doc.displayName,
                `${pkg.name}: component ${name}`,
              ),
              moduleName: name,
              directory,
              importPath: resolveImportPathForPkg(pkg.dir, directory),
              group,
              category,
              isHiddenFromOverview,
              description: doc.description || topDescription,
              keywords,
              hidden,
              deprecated: deprecationOf(doc),
              registry,
              parentDoc: name,
              props: sanitizeForJson(doc.props),
              usage,
              theming,
              params: null,
              returns: null,
              relatedComponents: null,
              relatedHooks: null,
              playground,
              stability: componentStability(pkg.name, doc),
            });
          }
          for (const sub of doc.components) {
            const rawSubName = sub.name || '';
            const subName = rawSubName.replace(/^XDS/, '');
            if (!subName) continue;
            const isHookEntry =
              rawSubName.startsWith('use') ||
              subName.startsWith('use') ||
              Array.isArray(sub.params);
            // Name-only entries are cross-link references to extracted sibling
            // docs; those files emit the content.
            const isNameOnlyRef =
              Object.keys(sub).length === 1 && sub.name != null;
            if (isNameOnlyRef) continue;
            const isSubEntry = subName !== doc.name;
            const subUsage = sub.usage
              ? sanitizeForJson(sub.usage)
              : isHookEntry && sub.description
                ? {description: sub.description}
                : usage;
            const params = isHookEntry
              ? Array.isArray(sub.params)
                ? sanitizeForJson(sub.params)
                : Array.isArray(sub.props)
                  ? sanitizeForJson(sub.props)
                  : []
              : null;
            const returns = isHookEntry
              ? Array.isArray(sub.returns)
                ? sanitizeForJson(sub.returns)
                : []
              : null;
            pendingSubComponents.push({
              name: subName,
              displayName: requireDisplayName(
                sub.displayName,
                `${pkg.name}: subcomponent ${sub.name || subName} (parent ${doc.name})`,
              ),
              moduleName: sub.name || subName,
              directory,
              importPath: resolveImportPathForPkg(pkg.dir, directory),
              group,
              category,
              isHiddenFromOverview:
                sub.isHiddenFromOverview ?? isHiddenFromOverview,
              description: sub.description || topDescription,
              keywords,
              hidden,
              deprecated: null,
              registry: sub.registry ? sanitizeForJson(sub.registry) : null,
              parentDoc: doc.name,
              props: isHookEntry
                ? []
                : Array.isArray(sub.props)
                  ? sanitizeForJson(sub.props)
                  : [],
              usage: subUsage,
              theming: isHookEntry ? null : theming,
              params,
              returns,
              relatedComponents: isHookEntry
                ? sub.relatedComponents || (doc.name ? [doc.name] : null)
                : null,
              relatedHooks: isHookEntry ? sub.relatedHooks || null : null,
              playground: isHookEntry
                ? null
                : sub.playground
                  ? sanitizeForJson(sub.playground)
                  : playground,
              stability: componentStability(pkg.name, sub, doc),
            });
          }
        } else if (doc.params) {
          // HookDoc — parent to the component doc in the same directory.
          const name = doc.name || docFileName.replace('.doc.mjs', '');
          standaloneNames.add(name);
          components.push({
            name,
            displayName: requireDisplayName(
              doc.displayName,
              `${pkg.name}: hook ${name}`,
            ),
            moduleName: name,
            directory,
            importPath: resolveImportPathForPkg(pkg.dir, directory),
            group,
            category,
            isHiddenFromOverview,
            description: topDescription,
            keywords,
            hidden,
            deprecated: null,
            registry,
            parentDoc: dirPrimaryDoc,
            props: [],
            usage,
            theming: null,
            params: Array.isArray(doc.params)
              ? sanitizeForJson(doc.params)
              : [],
            returns: Array.isArray(doc.returns)
              ? sanitizeForJson(doc.returns)
              : [],
            relatedComponents: doc.relatedComponents || null,
            relatedHooks: doc.relatedHooks || null,
            playground: null,
            stability: componentStability(pkg.name, doc),
          });
        } else {
          // Simple/standalone component.
          const name =
            doc.name || docFileName.replace('.doc.mjs', '').replace(/^XDS/, '');
          standaloneNames.add(name);
          components.push({
            name,
            displayName: requireDisplayName(
              doc.displayName,
              `${pkg.name}: component ${name}`,
            ),
            moduleName: name,
            directory,
            importPath: resolveImportPathForPkg(pkg.dir, directory),
            group,
            category,
            isHiddenFromOverview,
            description: topDescription,
            keywords,
            hidden,
            deprecated: deprecationOf(doc),
            registry,
            parentDoc: null,
            props: Array.isArray(doc.props) ? sanitizeForJson(doc.props) : [],
            usage,
            theming,
            params: null,
            returns: null,
            relatedComponents: null,
            relatedHooks: null,
            playground,
            stability: componentStability(pkg.name, doc),
          });
        }
      }
    }

    for (const sub of pendingSubComponents) {
      if (!standaloneNames.has(sub.name)) {
        standaloneNames.add(sub.name);
        components.push(sub);
      }
    }

    // Attach exported type declarations referenced by prop/param/return rows.
    const typeIndex = buildTypeDefinitionIndex(
      pkg.srcDir,
      path.relative(CONTENT_ROOT, pkg.srcDir),
    );
    for (const comp of components) {
      comp.isReady = !pkg.canaryOnly;
      const referenced = new Map();
      const rows = [
        ...comp.props,
        ...(comp.params ?? []),
        ...(comp.returns ?? []),
      ];
      for (const row of rows) {
        const typeRefs = collectPropTypeRefs(row.type, typeIndex);
        if (typeRefs.length > 0) {
          row.typeRefs = typeRefs;
          for (const name of typeRefs) {
            referenced.set(name, typeIndex.get(name));
          }
        }
      }
      comp.typeDefs = [...referenced.values()].sort((a, b) =>
        a.name.localeCompare(b.name),
      );
    }

    components.sort((a, b) => a.name.localeCompare(b.name));
    if (components.length > 0) {
      allComponents[pkg.name] = components;
      totalCount += components.length;
    }
  }

  const componentOwners = new Map();
  for (const [packageName, entries] of Object.entries(allComponents)) {
    for (const entry of entries) {
      const owner = componentOwners.get(entry.name);
      if (owner) {
        throw new Error(
          `Duplicate component name "${entry.name}" in ${owner} and ${packageName}. Component routes must be globally unique.`,
        );
      }
      componentOwners.set(entry.name, packageName);
    }
  }

  // Resolve deprecated replacement display names after every package is known.
  const entriesByName = new Map(
    Object.values(allComponents)
      .flat()
      .map(entry => [entry.name, entry]),
  );
  for (const entry of entriesByName.values()) {
    if (!entry.deprecated) continue;
    const replacement = entriesByName.get(entry.deprecated.replacement);
    if (!replacement || replacement.deprecated) {
      throw new Error(
        `${entry.name} is deprecated in favor of "${entry.deprecated.replacement}", which is not a documented, non-deprecated component.`,
      );
    }
    entry.deprecated.replacementDisplayName = replacement.displayName;
  }

  return {allComponents, totalCount, componentPackages};
}

const {allComponents, totalCount, componentPackages} = await generateComponentRegistry();
const packages = componentPackages.map(pkg => {
  const entries = allComponents[pkg.name] ?? [];
  return {
    name: pkg.name,
    packagePath: pkg.dir,
    canaryOnly: pkg.canaryOnly,
    docFileCount: pkg.docFileCount,
    entryCount: entries.length,
    componentEntryCount: entries.filter(entry => entry.params == null).length,
    hookEntryCount: entries.filter(entry => entry.params != null).length,
  };
});

await writeGeneratedJson('componentRegistry.generated.json', {
  target: 'canary',
  upstreamRevision: UPSTREAM_REVISION,
  componentCount: totalCount,
  packageCount: Object.keys(allComponents).length,
  packages,
  components: allComponents,
});

await writeGeneratedJson('componentExamples.generated.json', {
  target: 'canary',
  upstreamRevision: UPSTREAM_REVISION,
  exampleOrder: Object.fromEntries(DOC_EXAMPLE_ORDER),
  setupExamples: Object.fromEntries(DOC_SETUP_EXAMPLES),
  examples: Object.fromEntries(DOC_AUTHORED_EXAMPLES),
});

console.log(`component registry: ${totalCount} entries across ${packages.length} packages`);
for (const pkg of packages) {
  console.log(
    `  ${pkg.name}: ${pkg.entryCount} entries (${pkg.componentEntryCount} components, ${pkg.hookEntryCount} hooks, ${pkg.docFileCount} doc files)`,
  );
}
console.log(`component examples: ${DOC_AUTHORED_EXAMPLES.size} authored example sets`);
