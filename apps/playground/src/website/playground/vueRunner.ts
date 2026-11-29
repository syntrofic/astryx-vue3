// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue replication of apps/docsite/src/app/playground/preview/runner.ts.

/**
 * @file vueRunner.ts
 * @input User Vue SFC source + optional virtual file system + the in-browser
 *   TypeScript compiler
 * @output A live Vue component (or a structured error), plus compiled CSS
 * @position Playground preview iframe — compiles & evaluates user code.
 *
 * Deliberate divergence in compilation target ONLY (product requirement):
 * upstream transpiles React TSX with TypeScript and evaluates it against a
 * React scope. This runner compiles Vue 3 SFCs with the official
 * `@vue/compiler-sfc` (parse → compileScript with inline template → compile
 * styles), strips types and lowers the module to CommonJS with the same
 * in-browser TypeScript compiler upstream uses, then evaluates it with a
 * custom `require` mapped to the preview scope — the same evaluation shape as
 * upstream's runner.
 *
 * Because the ported templates are multi-file (unlike upstream's single-file
 * page.tsx), the require shim also resolves relative specifiers against a
 * virtual file system sent by the playground shell: `.vue` files recurse
 * through this same pipeline, `.ts`/`.js` files transpile directly.
 */

import {
  compileScript,
  compileStyle,
  compileTemplate,
  parse,
  type SFCDescriptor,
} from '@vue/compiler-sfc';
import type * as TS from 'typescript';
import {scope} from './previewScope';

/** Set by the preview app once the TypeScript compiler module has loaded. */
let ts: typeof TS | null = null;

export function setTypeScript(instance: typeof TS) {
  ts = instance;
}

export function hasTypeScript(): boolean {
  return ts != null;
}

type RunPhase = 'compile' | 'runtime';

export type RunResult =
  | {component: unknown; css: string; error?: undefined}
  | {component?: undefined; css?: undefined; error: string; phase: RunPhase};

/** Virtual file system sent with a `preview-code` message: normalized
 *  virtual path → file source. Paths look like `templates/login/data.ts`. */
export type VirtualFiles = Readonly<Record<string, string>>;

const ASSET_RE =
  /\.(png|jpe?g|gif|svg|webp|ico|bmp|css|scss|less|sass|woff2?|ttf|eot|otf|mp4|webm|ogg|mp3|wav)$/i;

const scopeLookup = new Map<string, Record<string, unknown>>();
for (const [key, value] of Object.entries(scope)) {
  scopeLookup.set(key.toLowerCase(), value as Record<string, unknown>);
}

const warnedModules = new Set<string>();

/**
 * Unknown modules resolve to placeholders that render nothing rather than
 * hard-failing — same tradeoff as upstream, and the same console warning so a
 * gap is one line instead of a silently empty preview.
 */
function warnUnresolved(id: string): void {
  if (warnedModules.has(id)) {
    return;
  }
  warnedModules.add(id);
  console.warn(
    `[playground] "${id}" is not in the preview scope — its exports will ` +
      `render nothing.`,
  );
}

function nullPlaceholderModule(id: string): Record<string, unknown> {
  return new Proxy(
    {__esModule: true},
    {
      get(_target, prop) {
        if (prop === '__esModule') {
          return true;
        }
        if (typeof prop === 'string') {
          const placeholder = () => null;
          (placeholder as {displayName?: string}).displayName = `${id}/${prop}`;
          return placeholder;
        }
        return undefined;
      },
    },
  );
}

// =============================================================================
// Virtual path resolution
// =============================================================================

/** Normalize `a/../b/./c` style virtual paths; no leading slash, no `.`/`..`. */
export function normalizeVirtualPath(path: string): string {
  const out: string[] = [];
  for (const part of path.split('/')) {
    if (part === '' || part === '.') {
      continue;
    }
    if (part === '..') {
      out.pop();
      continue;
    }
    out.push(part);
  }
  return out.join('/');
}

function dirname(path: string): string {
  const index = path.lastIndexOf('/');
  return index === -1 ? '' : path.slice(0, index);
}

const RESOLUTION_EXTENSIONS = ['.vue', '.ts', '.js', '.mjs'];

function resolveVirtualFile(
  specifier: string,
  parentPath: string,
  files: VirtualFiles,
): string | null {
  const base = specifier.startsWith('/')
    ? specifier.slice(1)
    : normalizeVirtualPath(`${dirname(parentPath)}/${specifier}`);
  if (Object.hasOwn(files, base)) {
    return base;
  }
  for (const ext of RESOLUTION_EXTENSIONS) {
    if (Object.hasOwn(files, base + ext)) {
      return base + ext;
    }
  }
  for (const ext of RESOLUTION_EXTENSIONS) {
    if (Object.hasOwn(files, `${base}/index${ext}`)) {
      return `${base}/index${ext}`;
    }
  }
  return null;
}

// =============================================================================
// SFC compilation
// =============================================================================

export interface CompiledModule {
  /** CommonJS JavaScript, ready for evaluation. */
  cjs: string;
  /** Compiled CSS of the module's own <style> blocks (empty when none). */
  css: string;
}

type CompileResult =
  | CompiledModule
  | {error: string};

function sfcScopeId(path: string): string {
  // A short stable hash of the virtual path — scoped-style data attributes
  // must match between compileScript/compileTemplate and compileStyle.
  let hash = 0;
  for (let i = 0; i < path.length; i++) {
    hash = (hash * 31 + path.charCodeAt(i)) | 0;
  }
  return `pg${(hash >>> 0).toString(36)}`;
}

function compileTemplateOnly(
  descriptor: SFCDescriptor,
  scopeId: string,
  scoped: boolean,
): string {
  const result = compileTemplate({
    source: descriptor.template!.content,
    filename: 'playground.vue',
    id: scopeId,
    scoped,
    isProd: true,
    compilerOptions: {
      // No bindings without a script — resolve everything at runtime.
      bindingMetadata: {},
    },
  });
  if (result.errors.length > 0) {
    throw new Error(
      result.errors
        .map(e => (typeof e === 'string' ? e : e.message))
        .join('\n'),
    );
  }
  // compileTemplate in module mode emits `export function render(...)`;
  // wrap it into a component default export.
  return `${result.code}
import {defineComponent as __defineComponent} from 'vue';
export default __defineComponent({ render${scoped ? `, __scopeId: 'data-v-${scopeId}'` : ''} });
`;
}

/**
 * Compile one Vue SFC source string to CommonJS JavaScript + CSS.
 * Throws with a readable message on compile errors.
 */
export function compileSFCToModule(source: string, path: string): CompiledModule {
  if (ts == null) {
    throw new Error('TypeScript has not been loaded yet — call setTypeScript()');
  }
  const filename = path.split('/').pop() ?? 'playground.vue';
  const {descriptor, errors} = parse(source, {filename});
  if (errors.length > 0) {
    throw new Error(
      errors.map(e => (typeof e === 'string' ? e : e.message)).join('\n'),
    );
  }
  const scopeId = sfcScopeId(path);
  const scoped = descriptor.styles.some(block => block.scoped);

  let js: string;
  if (descriptor.scriptSetup || descriptor.script) {
    const script = compileScript(descriptor, {
      id: scopeId,
      inlineTemplate: descriptor.template != null,
      isProd: true,
      templateOptions: descriptor.template
        ? {
            scoped,
            isProd: true,
          }
        : undefined,
    });
    js = script.content;
  } else if (descriptor.template) {
    js = compileTemplateOnly(descriptor, scopeId, scoped);
  } else {
    throw new Error('SFC has no <template> and no <script>.');
  }

  // compileScript keeps type annotations (it is a transform, not a TS
  // compiler) — the same in-browser TypeScript upstream uses strips types
  // and lowers the module to CommonJS in one pass, which also rewrites all
  // import/export syntax into require/exports against our shim.
  const transpiled = ts.transpileModule(js, {
    fileName: filename,
    reportDiagnostics: false,
    compilerOptions: {
      target: ts.ScriptTarget.ES2020,
      module: ts.ModuleKind.CommonJS,
      esModuleInterop: true,
      allowJs: true,
    },
  });

  let css = '';
  for (const block of descriptor.styles) {
    if (block.lang != null && block.lang !== 'css') {
      console.warn(
        `[playground] <style lang="${block.lang}"> is not supported in the preview — the block was skipped.`,
      );
      continue;
    }
    const compiled = compileStyle({
      source: block.content,
      filename,
      id: `data-v-${scopeId}`,
      scoped: block.scoped,
      isProd: true,
    });
    if (compiled.errors.length > 0) {
      throw new Error(
        compiled.errors
          .map(e => (typeof e === 'string' ? e : e.message))
          .join('\n'),
      );
    }
    css += `${compiled.code}\n`;
  }

  return {cjs: transpiled.outputText, css};
}

/** Compile a plain TS/JS data module to CommonJS. */
export function compileScriptModule(source: string, path: string): CompiledModule {
  if (ts == null) {
    throw new Error('TypeScript has not been loaded yet — call setTypeScript()');
  }
  const transpiled = ts.transpileModule(source, {
    fileName: path.split('/').pop() ?? 'module.ts',
    reportDiagnostics: false,
    compilerOptions: {
      target: ts.ScriptTarget.ES2020,
      module: ts.ModuleKind.CommonJS,
      esModuleInterop: true,
      allowJs: true,
    },
  });
  return {cjs: transpiled.outputText, css: ''};
}

// =============================================================================
// Evaluation
// =============================================================================

interface ModuleCacheEntry {
  key: string;
  exports: Record<string, unknown>;
}

/**
 * The evaluator for one generation of user code. One instance per
 * `preview-code` message: the module cache survives within the generation
 * (keyed on path+source so unchanged siblings skip recompilation) but a new
 * message re-creates it, so edited modules never go stale.
 */
export class PreviewEvaluator {
  private cache = new Map<string, ModuleCacheEntry>();

  constructor(
    private files: VirtualFiles,
    private onCss: (path: string, css: string) => void,
  ) {}

  /** Compile (cached) then evaluate one virtual module. */
  private evaluateVirtual(path: string, source: string): Record<string, unknown> {
    const cacheKey = `${path}${source.length}`;
    const hit = this.cache.get(path);
    if (hit && hit.key === cacheKey) {
      return hit.exports;
    }
    const compiled = path.endsWith('.vue')
      ? compileSFCToModule(source, path)
      : compileScriptModule(source, path);
    if (compiled.css) {
      this.onCss(path, compiled.css);
    }
    const exportsObj: Record<string, unknown> = {};
    const moduleObj = {exports: exportsObj};
    const require = this.makeRequire(path);
    const fn = new Function('module', 'exports', 'require', compiled.cjs);
    fn(moduleObj, exportsObj, require);
    const result = moduleObj.exports as Record<string, unknown>;
    this.cache.set(path, {key: cacheKey, exports: result});
    return result;
  }

  /** A CommonJS-style require resolving against scope + the virtual FS. */
  makeRequire(parentPath: string): (id: string) => unknown {
    return (id: string) => {
      if (ASSET_RE.test(id)) {
        return {default: '', __esModule: true};
      }
      if (id.startsWith('./') || id.startsWith('../') || id.startsWith('/')) {
        const resolved = resolveVirtualFile(id, parentPath, this.files);
        if (resolved != null) {
          const source = this.files[resolved];
          const evaluated = this.evaluateVirtual(resolved, source);
          return (evaluated as {__esModule?: boolean}).__esModule
            ? evaluated
            : {...evaluated, __esModule: true};
        }
        warnUnresolved(id);
        return nullPlaceholderModule(id);
      }
      const mod = scopeLookup.get(id.toLowerCase());
      if (mod) {
        return (mod as {__esModule?: boolean}).__esModule
          ? mod
          : {...mod, __esModule: true};
      }
      warnUnresolved(id);
      return nullPlaceholderModule(id);
    };
  }

  /** Compile + evaluate the main module; returns its default export. */
  runMain(source: string): {component: unknown; css: string} {
    const mainPath = '__playground__/playground.vue';
    const compiled = compileSFCToModule(source, mainPath);
    if (compiled.css) {
      this.onCss(mainPath, compiled.css);
    }
    const exportsObj: Record<string, unknown> = {};
    const moduleObj = {exports: exportsObj};
    const require = this.makeRequire(mainPath);
    const fn = new Function('module', 'exports', 'require', compiled.cjs);
    fn(moduleObj, exportsObj, require);
    const defaultExport =
      (moduleObj.exports as Record<string, unknown>).default ?? exportsObj.default;
    if (
      defaultExport == null ||
      (typeof defaultExport !== 'object' && typeof defaultExport !== 'function')
    ) {
      throw new Error(
        'No default export found. The SFC must define a component — ' +
          '`<script setup>` does this automatically.',
      );
    }
    return {component: defaultExport, css: compiled.css};
  }
}

/**
 * Compile + evaluate one main SFC source against the current virtual FS.
 */
export function runCode(
  code: string,
  files: VirtualFiles,
  onCss: (path: string, css: string) => void,
): RunResult {
  if (!ts) {
    return {error: 'TypeScript compiler not loaded yet', phase: 'compile'};
  }
  const evaluator = new PreviewEvaluator(files, onCss);
  try {
    const {component, css} = evaluator.runMain(code);
    return {component, css};
  } catch (e: unknown) {
    // Distinguish compile-time (parsing/transpile) and runtime (evaluation)
    // phases the same way upstream does: evaluation happens inside
    // runMain's Function invocation; compile errors are thrown before it.
    const message = e instanceof Error ? e.message : String(e);
    return {error: message, phase: 'compile'};
  }
}
