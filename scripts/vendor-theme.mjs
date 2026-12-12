#!/usr/bin/env node
/**
 * scripts/vendor-theme.mjs — 把官方 Astryx 的 CSS 资产逐字节 vendor 进本仓库
 *
 * 事实来源（docs/01-architecture.md ADR-2）：
 *   - 每套官方主题的 `dist/theme.css`（令牌 + .astryx-*[data-*] 主题覆盖）
 *   - 每套官方主题的 `fonts.css` 与 `fonts/*.woff2`（@font-face 与字体文件）
 *   - `@astryxdesign/core/src/reset.css`
 * 以 0.7.17 为基准，另移入 0.7.23 的 --color-border-control，
 * 来源/版本/许可记录在生成的 README 与 `packages/core/src/styles/VENDORED.json` 中。
 *
 * 本脚本只拥有两类主题包文件：
 *   1. 资产：`src/theme.css`、`src/fonts.css`、`src/fonts/*`（sha256 跟踪）；
 *   2. 生成文件：`package.json`（0.7.17 发布包装：built/CJS/fonts 布局）、
 *      `src/index.ts`（`.` 入口 shim）、`README.md`。
 * 以下文件**不**由本脚本生成或覆盖：`src/source.js` / `src/source.d.ts`（
 * scripts/release/gen-theme-source.mjs 从官方 dist/source.mjs 机械生成）、
 * `src/built.js` / `src/built.d.ts` / `src/icons.mjs` / `build.mjs`（Vue 迁移版
 * 发布层，机械或手工派生）、`src/*.css.d.ts` 与包根的 `palette.config.json`。
 *
 * 主题清单以官方 CLI `astryx theme list` 为准（见 .reference/node_modules/@astryxdesign/cli）。
 * 若某主题包未安装，脚本会**报错并列出缺失包名**，而不是静默跳过。
 *
 * 用法：
 *   node scripts/vendor-theme.mjs            # 写入/更新（幂等；未变化的文件不重写）
 *   node scripts/vendor-theme.mjs --check    # 只校验 sha256 与生成文件，不写入；有差异 exit 1
 *
 * 前置：先运行 node scripts/setup-reference.mjs（在 .reference/ 安装官方包）。
 */

import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REFERENCE_DIR = path.join(ROOT, '.reference');
const REFERENCE_NODE_MODULES = path.join(REFERENCE_DIR, 'node_modules');
const CLI_BIN = path.join(
  REFERENCE_NODE_MODULES,
  '@astryxdesign/cli/clients/cli/bin/astryx.mjs',
);
const CORE_PACKAGE = '@astryxdesign/core';
const OFFICIAL_VERSION = '0.7.17';
const THEME_PACKAGE_PREFIX = '@astryxdesign/theme-';

const PACKAGES_DIR = path.join(ROOT, 'packages');
const CORE_STYLES_DIR = path.join(PACKAGES_DIR, 'core/src/styles');
const CORE_RESET_SOURCE = path.join(REFERENCE_NODE_MODULES, '@astryxdesign/core/src/reset.css');
const CORE_RESET_DEST = path.join(CORE_STYLES_DIR, 'reset.css');
const MANIFEST_DEST = path.join(CORE_STYLES_DIR, 'VENDORED.json');
const CORE_README_DEST = path.join(CORE_STYLES_DIR, 'README.md');

const CHECK_ONLY = process.argv.includes('--check');

const rel = abs => path.relative(ROOT, abs).split(path.sep).join('/');
const sha256 = buffer => createHash('sha256').update(buffer).digest('hex');
const isFile = file => {
  try {
    return fs.statSync(file).isFile();
  } catch {
    return false;
  }
};

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

/** 只在内容变化时写入，保证幂等（不产生无意义 diff）。 */
function writeIfChanged(file, content) {
  const buffer = Buffer.isBuffer(content) ? content : Buffer.from(content, 'utf8');
  if (fs.existsSync(file)) {
    if (fs.readFileSync(file).equals(buffer)) return 'unchanged';
    fs.mkdirSync(path.dirname(file), {recursive: true});
    fs.writeFileSync(file, buffer);
    return 'updated';
  }
  fs.mkdirSync(path.dirname(file), {recursive: true});
  fs.writeFileSync(file, buffer);
  return 'created';
}

function listFilesRecursive(dir) {
  if (!fs.existsSync(dir)) return [];
  const files = [];
  const walk = current => {
    for (const entry of fs.readdirSync(current, {withFileTypes: true})) {
      const abs = path.join(current, entry.name);
      if (entry.isDirectory()) walk(abs);
      else if (entry.isFile()) files.push(path.relative(dir, abs).split(path.sep).join('/'));
    }
  };
  walk(dir);
  return files.sort();
}

function removeEmptyDirs(dir) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    if (entry.isDirectory()) removeEmptyDirs(path.join(dir, entry.name));
  }
  if (fs.readdirSync(dir).length === 0) fs.rmdirSync(dir);
}

/**
 * 官方 CLI 是主题清单的唯一事实来源：解析 `astryx theme list` 的文本输出。
 * 输出形如：
 *   slug:        butter
 *   displayName: Butter
 *   description: ...
 *   owner:       @astryxdesign/theme-butter
 */
function listOfficialThemes() {
  if (!isFile(CLI_BIN)) {
    throw new Error(
      [
        `官方 CLI 不存在：${rel(CLI_BIN)}`,
        '请先运行：node scripts/setup-reference.mjs',
      ].join('\n'),
    );
  }

  const result = spawnSync(process.execPath, [CLI_BIN, 'theme', 'list'], {
    cwd: REFERENCE_DIR,
    encoding: 'utf8',
  });
  if (result.error) {
    throw new Error(`执行 astryx theme list 失败：${result.error.message}`);
  }
  if (result.status !== 0) {
    throw new Error(
      `astryx theme list 失败（exit ${result.status}）：\n${result.stderr || result.stdout}`,
    );
  }

  const themes = [];
  let current = null;
  for (const rawLine of result.stdout.split(/\r?\n/)) {
    const match = /^\s*([a-zA-Z][a-zA-Z0-9]*):\s*(.*?)\s*$/.exec(rawLine);
    if (!match) continue;
    const [, key, value] = match;
    if (key === 'slug') {
      current = {slug: value, displayName: '', description: '', ownerPackage: ''};
      themes.push(current);
      continue;
    }
    if (!current) continue;
    if (key === 'displayName') current.displayName = value;
    else if (key === 'description') current.description = value;
    else if (key === 'owner') current.ownerPackage = value;
  }

  const valid = themes.filter(theme => theme.slug && theme.ownerPackage);
  if (valid.length === 0) {
    throw new Error('astryx theme list 未解析出任何主题，CLI 输出格式可能已变化。');
  }
  for (const theme of valid) {
    if (!theme.displayName) throw new Error(`主题 ${theme.slug} 缺少 displayName。`);
    if (!theme.ownerPackage.startsWith(THEME_PACKAGE_PREFIX)) {
      throw new Error(`主题 ${theme.slug} 的 owner 包名异常：${theme.ownerPackage}`);
    }
  }

  // 固定顺序：neutral 在前（默认主题），其余按 slug 字典序，保证多次运行输出稳定。
  valid.sort((a, b) => {
    const rank = theme => (theme.slug === 'neutral' ? 0 : 1);
    return rank(a) - rank(b) || a.slug.localeCompare(b.slug);
  });
  return valid;
}

/** 校验官方主题包版本与文件布局，返回主题的绝对路径信息。 */
function resolveThemePackage(theme) {
  const packageDir = path.join(REFERENCE_NODE_MODULES, ...theme.ownerPackage.split('/'));
  const packageJson = readJson(path.join(packageDir, 'package.json'));
  if (!packageJson) {
    return {error: `缺少官方主题包 ${theme.ownerPackage}（${rel(packageDir)} 不存在）`};
  }
  if (packageJson.name !== theme.ownerPackage) {
    return {error: `${theme.ownerPackage} 的 package.json 名称不符：${packageJson.name}`};
  }
  if (packageJson.version !== OFFICIAL_VERSION) {
    return {
      error: `${theme.ownerPackage} 版本不符：期望 ${OFFICIAL_VERSION}，实际 ${packageJson.version}；请在 .reference 内安装精确版本`,
    };
  }

  const themeCss = path.join(packageDir, 'dist', 'theme.css');
  if (!isFile(themeCss)) {
    return {error: `${theme.ownerPackage} 缺少 dist/theme.css（${rel(themeCss)}）`};
  }

  return {
    packageDir,
    themeCss,
    fontsCss: isFile(path.join(packageDir, 'fonts.css')) ? path.join(packageDir, 'fonts.css') : null,
    fontsDir: fs.existsSync(path.join(packageDir, 'fonts')) ? path.join(packageDir, 'fonts') : null,
    packageJson,
  };
}

/** 从官方 dist/source.mjs 提取 colorModes（例如 gothic 只有 dark）。 */
function readColorModes(packageDir, slug) {
  const sourceMjs = path.join(packageDir, 'dist', 'source.mjs');
  if (!isFile(sourceMjs)) {
    throw new Error(`官方主题 ${slug} 缺少 dist/source.mjs，无法确认 colorModes。`);
  }
  const source = fs.readFileSync(sourceMjs, 'utf8');
  const match = /var colorModes = (\[[^\]]*\]);/.exec(source);
  if (!match) {
    throw new Error(`无法从 ${rel(sourceMjs)} 提取 colorModes（主题 ${slug}）。`);
  }
  const modes = JSON.parse(match[1]);
  if (!Array.isArray(modes) || modes.length === 0 || modes.some(mode => typeof mode !== 'string')) {
    throw new Error(`主题 ${slug} 的 colorModes 解析结果非法：${match[1]}`);
  }
  return modes;
}

/** 主题 CSS 契约校验 + 变量统计（变量数用于汇报与 manifest）。 */
function analyzeThemeCss(css, slug) {
  const hasLayerOrder = /@layer reset, astryx-base, astryx-theme;/.test(css);
  if (!hasLayerOrder) {
    throw new Error(
      `主题 ${slug} 的 theme.css 缺少层顺序声明 "@layer reset, astryx-base, astryx-theme;"（ADR-3 契约被破坏）。`,
    );
  }
  const scopeSelector = `@scope ([data-astryx-theme="${slug}"])`;
  if (!css.includes(scopeSelector)) {
    throw new Error(`主题 ${slug} 的 theme.css 缺少主题作用域 "${scopeSelector}"。`);
  }

  const definitions = css.match(/^\s*--[a-zA-Z0-9-]+:/gm) || [];
  const uniqueNames = new Set(definitions.map(definition => definition.trim().replace(/:$/, '')));
  const layerBlocks = (css.match(/^@layer (?:reset|astryx-base|astryx-theme) \{/gm) || []).length;

  return {
    variableDefinitions: definitions.length,
    uniqueVariables: uniqueNames.size,
    layerBlocks,
    hasLayerOrder: true,
    hasThemeScope: true,
  };
}

/**
 * 逐字节复制并校验 sha256。
 * @returns {{state: string, sha256: string, bytes: number}}
 */
const entries = [];
const stats = {created: 0, updated: 0, unchanged: 0, missing: 0, differs: 0};
const generatedChanged = [];

// One token was adopted before the rest of the 0.7.23 theme update. Pin the
// values from each official theme's dist/theme.css so clean rebuilds preserve it.
// Record both digests to distinguish the upstream input from the built asset.
const controlBorders = {
  'butter': 'light-dark(#89877a, #79786a)',
  'chocolate': 'light-dark(#A67A50, #7C6855)',
  'gothic': '#687279',
  'matcha': 'light-dark(#7c8a54, #657144)',
  'neutral': 'light-dark(#848484, #777777)',
  'stone': 'light-dark(#848489, #77777c)',
  'y2k': 'light-dark(#382e24, #636889)'
};

function themeSource(file, slug) {
  const css = fs.readFileSync(file, 'utf8');
  const anchor = /^    --color-border-emphasized: [^;]+;$/m;
  if (!controlBorders[slug] || !anchor.test(css) || css.includes('--color-border-control:')) {
    throw new Error(`Check control border token against ${slug} before changing the theme baseline`);
  }
  return css.replace(anchor, line => `${line}\n    --color-border-control: ${controlBorders[slug]};`);
}

function vendorBytes({sourceAbs, destAbs, sourceLabel, kind, source = fs.readFileSync(sourceAbs)}) {
  const expected = sha256(source);
  let state;

  if (CHECK_ONLY) {
    const current = fs.existsSync(destAbs) ? fs.readFileSync(destAbs) : null;
    if (!current) {
      state = 'missing';
      stats.missing += 1;
    } else if (!current.equals(source)) {
      state = 'differs';
      stats.differs += 1;
    } else {
      state = 'unchanged';
      stats.unchanged += 1;
    }
  } else {
    state = writeIfChanged(destAbs, source);
    stats[state] += 1;
    const actual = sha256(fs.readFileSync(destAbs));
    if (actual !== expected) {
      throw new Error(
        [
          `sha256 校验失败：${rel(destAbs)}`,
          `  官方源：${rel(sourceAbs)}（${expected}）`,
          `  实际：${actual}`,
        ].join('\n'),
      );
    }
  }

  entries.push({
    path: rel(destAbs),
    source: sourceLabel,
    kind,
    sha256: expected,
    bytes: source.length,
    state,
  });
  return {state, sha256: expected, bytes: source.length};
}

/** 生成文件（package.json / index.ts / README.md / manifest）的写入或校验。 */
function emitGenerated(destAbs, content, label) {
  if (CHECK_ONLY) {
    const desired = Buffer.isBuffer(content) ? content : Buffer.from(content, 'utf8');
    const current = fs.existsSync(destAbs) ? fs.readFileSync(destAbs) : null;
    if (!current) {
      generatedChanged.push(`${rel(destAbs)} (missing)`);
      return 'missing';
    }
    if (!current.equals(desired)) {
      generatedChanged.push(`${rel(destAbs)} (differs)`);
      return 'differs';
    }
    return 'unchanged';
  }
  const state = writeIfChanged(destAbs, content);
  if (state !== 'unchanged') generatedChanged.push(`${label} → ${rel(destAbs)} (${state})`);
  return state;
}

/**
 * `src/index.ts` 是 `.` 入口的 TypeScript 源 shim：运行时代码全部在
 * `src/source.js`（由 scripts/release/gen-theme-source.mjs 从官方 dist/source.mjs
 * 机械生成，本脚本不重新生成），本文件只做 re-export，逐主题仅第 2 行包名不同。
 */
function renderThemeIndex(theme) {
  return [
    '// Copyright (c) Meta Platforms, Inc. and affiliates.',
    `// Vue packaging port of @astryxdesign/theme-${theme.slug}@${OFFICIAL_VERSION} (MIT).`,
    '// Runtime metadata lives in source.js so the package can ship a JavaScript dist entry.',
    '',
    "export * from './source.js';",
    "export {default} from './source.js';",
    '',
  ].join('\n');
}

/**
 * 主题包的发布包装（GitHub Releases、private、built/CJS/fonts 布局）。
 * displayName / description 逐字取自**官方主题包的 package.json**（不是 CLI 的
 * 短格式；官方 matcha 没有 displayName 字段，本生成器同样省略）。键序与磁盘上的
 * 发布包装逐字节一致——改动布局时先改生成器，再重新 vendor。
 */
function renderThemePackageJson(theme, upstreamPackageJson) {
  const slug = theme.slug;
  const payload = {
    name: `@syntrofic/theme-${slug}`,
    version: readJson(path.join(PACKAGES_DIR, 'core/package.json')).version,
    private: true,
    ...(typeof upstreamPackageJson.displayName === 'string' ? {displayName: upstreamPackageJson.displayName} : {}),
    ...(typeof upstreamPackageJson.description === 'string' ? {description: upstreamPackageJson.description} : {}),
    license: 'MIT',
    repository: {
      type: 'git',
      url: 'git+https://github.com/syntrofic/astryx-vue3.git',
      directory: `packages/theme-${slug}`,
    },
    homepage: 'https://github.com/syntrofic/astryx-vue3#readme',
    bugs: {url: 'https://github.com/syntrofic/astryx-vue3/issues'},
    type: 'module',
    main: './dist/source.cjs',
    module: './dist/source.mjs',
    types: './dist/source.d.ts',
    sideEffects: ['**/*.css'],
    exports: {
      '.': {
        types: './src/source.d.ts',
        development: './src/source.js',
        import: './dist/source.mjs',
        require: './dist/source.cjs',
        default: './dist/source.mjs',
      },
      './built': {
        types: './src/built.d.ts',
        development: './src/built.js',
        import: `./dist/${slug}.js`,
        require: `./dist/${slug}.js`,
        default: `./dist/${slug}.js`,
      },
      './theme.css': {
        types: './theme.css.d.ts',
        development: './src/theme.css',
        default: './dist/theme.css',
      },
      './fonts.css': {
        types: './fonts.css.d.ts',
        default: './fonts.css',
      },
    },
    files: [
      'src',
      '!src/fonts',
      '!src/fonts.css',
      '!src/fonts.css.d.ts',
      'dist',
      'fonts.css',
      'fonts.css.d.ts',
      'fonts',
      'theme.css.d.ts',
      'README.md',
      'palette.config.json',
    ],
    scripts: {build: 'node ./build.mjs'},
    peerDependencies: {'@syntrofic/core': 'workspace:*'},
    publishConfig: {
      exports: {
        '.': {
          import: {types: './dist/source.d.ts', default: './dist/source.mjs'},
          require: {types: './dist/source.d.cts', default: './dist/source.cjs'},
        },
        './built': {
          types: `./dist/${slug}.d.ts`,
          import: `./dist/${slug}.js`,
          require: `./dist/${slug}.js`,
        },
        './theme.css': {types: './theme.css.d.ts', default: './dist/theme.css'},
        './fonts.css': {types: './fonts.css.d.ts', default: './fonts.css'},
      },
    },
  };
  return `${JSON.stringify(payload, null, 2)}\n`;
}

function renderThemeReadme(theme, colorModes, analysis, cssEntries, fontEntries) {
  const slug = theme.slug;
  const themeCss = cssEntries.find(entry => entry.path.endsWith('/theme.css'));
  const fontsCss = cssEntries.find(entry => entry.path.endsWith('/fonts.css'));
  const fontBytes = fontEntries.reduce((total, entry) => total + entry.bytes, 0);
  const lines = [
    `# @syntrofic/theme-${slug}`,
    '',
    `官方 [\`${theme.ownerPackage}@${OFFICIAL_VERSION}\`](https://www.npmjs.com/package/${theme.ownerPackage}) 主题资产（MIT 许可），含 0.7.23 的控件边框令牌。`,
    'CSS/字体资产由 [`scripts/vendor-theme.mjs`](../../scripts/vendor-theme.mjs) 生成；`built`/dist 包装入口是 Vue 迁移版新增的发布层。',
    '',
    '| 项 | 值 |',
    '| --- | --- |',
    `| 主题名 | \`${slug}\` |`,
    `| 显示名 | ${theme.displayName} |`,
    `| 官方描述 | ${theme.description.replaceAll('|', '\\|')} |`,
    `| 来源包 | \`${theme.ownerPackage}@${OFFICIAL_VERSION}\` |`,
    '| 许可 | MIT（字体文件自带许可，随 `src/fonts/` vendor） |',
    `| 颜色模式 | ${colorModes.map(mode => `\`${mode}\``).join(' / ')} |`,
    '| 官方入口 | `./built`（Vue 数据主题对象 + 图标注册表）、`./theme.css`、`./fonts.css` |',
    '',
    '## 文件与 SHA-256',
    '',
    '| 文件 | 字节 | sha256 |',
    '| --- | --- | --- |',
    `| \`src/theme.css\` | ${themeCss.bytes} | \`${themeCss.sha256}\` |`,
  ];
  if (fontsCss) {
    lines.push(`| \`src/fonts.css\` | ${fontsCss.bytes} | \`${fontsCss.sha256}\` |`);
  }
  lines.push(
    `| \`src/fonts/\` | ${fontEntries.length} 个文件 / ${fontBytes} 字节 | 见 \`packages/core/src/styles/VENDORED.json\` |`,
    '| `src/index.ts` / `src/source.js` | 生成 | 主题元信息（name / displayName / colorModes / CSS 入口） |',
    '| `src/built.js` / `src/icons.mjs` | 生成 | Vue 兼容 built 主题描述符与纯数据图标注册表 |',
    '',
    '> 字体文件直接复制。主题 CSS 的上游摘要和实际摘要都记录在 VENDORED.json。',
    '> 重新运行 `node scripts/vendor-theme.mjs` 会逐文件复核 sha256。',
    '',
    '## theme.css 概况',
    '',
    `- 层顺序：\`@layer reset, astryx-base, astryx-theme;\`（${analysis.layerBlocks} 个 layer 块，与官方一致）`,
    `- 主题作用域：\`@scope ([data-astryx-theme="${slug}"])\` → 容器需输出 \`data-astryx-theme="${slug}"\``,
    `- CSS 变量定义：${analysis.variableDefinitions} 处（去重 ${analysis.uniqueVariables} 个）`,
    '- 颜色模式：`html[data-theme="light|dark"]` + `prefers-color-scheme` 兜底（与官方一致）',
    '',
    '## built 主题用法',
    '',
    '```ts',
    "import {Theme} from '@syntrofic/core/theme';",
    `import {${slug}Theme} from '@syntrofic/theme-${slug}/built';`,
    `import '@syntrofic/theme-${slug}/theme.css';`,
    '```',
    '',
    `\`<Theme :theme="${slug}Theme">\` 可直接消费该描述符；\`__built\` 会跳过运行时主题 CSS 注入，`,
    '主题视觉效果由上面的 `theme.css` 提供。',
    '',
    '## 导入顺序',
    '',
    '```bash',
    "import '@syntrofic/core/reset.css';          // @layer reset",
    "import '@syntrofic/core/astryx.css';         // @layer astryx-base（基础令牌 + 组件样式）",
    `import '@syntrofic/theme-${slug}/fonts.css';   // @font-face（需要官方字体时）`,
    `import '@syntrofic/theme-${slug}/theme.css';   // @layer astryx-theme（令牌 + 主题覆盖）`,
    '```',
    '',
    '每个官方样式表自身注册 `@layer reset, astryx-base, astryx-theme;`，因此导入顺序不影响优先级；',
    '消费者的无层 CSS 永远胜过所有 Astryx layer。详情见 [`packages/core/src/styles/README.md`](../../packages/core/src/styles/README.md)。',
    '',
    '## 结构说明',
    '',
    '- `src/theme.css`：官方 `dist/theme.css` 加上 0.7.23 的 `--color-border-control`。',
    '- `src/fonts.css`：官方 `fonts.css` 逐字节副本，`url(\'./fonts/...\')` 指向本包字体。',
    '- `src/fonts/*`：官方 `fonts/` 目录逐字节副本（woff2 与许可文件），保证 `fonts.css` 可直接使用。',
    '- `src/index.ts` / `src/source.js`：导出主题元信息；发布包 `.` 入口解析到 `dist/source.mjs`。',
    `- \`src/built.js\`：官方 \`dist/${slug}.js\` 的 Vue 等价物。它携带完整 \`__built\` 主题描述符`,
    '  （tokens、components、onDark/onLight、adaptations、axes），并通过 `src/icons.mjs` 的纯数据',
    '  IconGlyph 注册表替代官方 React/lucide JSX；视觉令牌与覆盖仍由同名 `theme.css` 提供。',
    '- `src/built.d.ts`： built 入口类型；上游有组件 variant augmentation 的主题也在此声明',
    '  （例如 neutral 的 Badge `gray`、ProgressBar `disabled`）。',
    '- `build.mjs`：把上述运行时代码、d.ts 与 `theme.css` 复制到 `dist/`；随 GitHub Release 分发，',
    `  \`./built\` 解析到 \`dist/${slug}.js\`，\`./theme.css\` 解析到 \`dist/theme.css\`。`,
    '',
    '## 幂等重建',
    '',
    '```bash',
    '# .tools/node 缺失时先运行：bash scripts/setup-node.sh',
    'export PATH=$REPO_ROOT/.tools/node/bin:$PATH',
    'export PNPM=/path/to/pnpm.mjs',
    '',
    'node scripts/setup-reference.mjs    # 安装/复核 .reference 官方包（已就位则跳过）',
    'node scripts/vendor-theme.mjs       # 重新 vendor（幂等，未变化的文件不重写）',
    'node scripts/vendor-theme.mjs --check  # 只校验 sha256，不写入；有差异 exit 1',
    '```',
    '',
  );
  return lines.join('\n');
}

function renderCoreStylesReadme(resetEntry) {
  return [
    '# packages/core/src/styles — 基础 CSS（官方逐字节 vendor）',
    '',
    '本目录存放从官方 `@astryxdesign/core@0.7.17` vendor 的基础样式，由',
    '[`scripts/vendor-theme.mjs`](../../../scripts/vendor-theme.mjs) 生成，**请勿手工编辑**。',
    '',
    '| 文件 | 来源 | 版本 | 字节 | sha256 |',
    '| --- | --- | --- | --- | --- |',
    `| \`reset.css\` | \`@astryxdesign/core/src/reset.css\` | 0.7.17 | ${resetEntry.bytes} | \`${resetEntry.sha256}\` |`,
    '| `README.md` | 本文件（生成） | — | — | — |',
    '| `VENDORED.json` | 全部 vendor 文件清单（含每套主题与字体） | — | — | — |',
    '',
    '> 官方 `@astryxdesign/core@0.7.17` **不提供** `fonts.css`：字体定义由各主题包提供，',
    '> 已 vendor 到 `packages/theme-<slug>/src/fonts.css`（字体文件在其同目录 `fonts/`）。',
    '',
    '## 级联层顺序（与官方一致，ADR-3）',
    '',
    '```text',
    'reset → astryx-base → astryx-theme',
    '```',
    '',
    '| 层 | 分发入口 | 文件 | 内容 |',
    '| --- | --- | --- | --- |',
    '| `reset` | `@syntrofic/core/reset.css` | 本目录 `reset.css` | 元素默认值 reset（`:where()` 零特异度） |',
    '| `astryx-base` | `@syntrofic/core/styles.css` | `packages/core/src/styles/component-styles.css`（后续组件波次构建产出，本任务不生成） | 组件样式（SFC `<style>` 构建结果） |',
    '| `astryx-theme` | `@syntrofic/theme-<slug>/theme.css` | `packages/theme-<slug>/src/theme.css` | 令牌定义 + `.astryx-*[data-*]` 主题覆盖 |',
    '',
    '每个官方样式表**自己注册层顺序**（`@layer reset, astryx-base, astryx-theme;`），因此导入顺序',
    '不影响优先级；**消费者的无层（unlayered）CSS 永远胜过所有 Astryx layer**。组件 SFC 的 `<style>`',
    '必须包在 `@layer astryx-base { ... }` 内，选择器从 `.astryx-<name>` 起（02-porting-conventions §3）。',
    '',
    '## 导入顺序（应用入口）',
    '',
    '```bash',
    "// 1) reset — @layer reset",
    "import '@syntrofic/core/reset.css';",
    '// 2) 组件样式 — @layer astryx-base',
    "import '@syntrofic/core/styles.css';",
    '// 3) 主题 — @layer astryx-theme（以 neutral 为例；需要官方字体时先导入 fonts.css）',
    "import '@syntrofic/theme-neutral/fonts.css';",
    "import '@syntrofic/theme-neutral/theme.css';",
    '```',
    '',
    '## 主题作用域',
    '',
    '官方 `theme.css` 用 `@scope ([data-astryx-theme="<slug>"]) to ([data-astryx-theme])` 限定令牌与覆盖',
    '的作用域，颜色模式通过 `html[data-theme="light"|"dark"]` 切换（`prefers-color-scheme` 兜底）。',
    'Vue 版 `Theme` 组件需要在容器上输出 `data-astryx-theme="<slug>"`，否则主题不生效。',
    '',
    '## 来源与许可',
    '',
    '- `@astryxdesign/core@0.7.17` — MIT（`reset.css` 首行保留官方版权声明）。',
    '- `@astryxdesign/theme-<slug>@0.7.17` — MIT（每套主题的字体文件随包自带许可，见 `src/fonts/*.LICENSE.txt`）。',
    '- 主题 CSS 补入 0.7.23 的 `--color-border-control`。来源、版本和许可记录在',
    '  `packages/theme-<slug>/README.md` 与本目录 `VENDORED.json`。',
    '',
    '## 幂等重建',
    '',
    '```bash',
    '# .tools/node 缺失时先运行：bash scripts/setup-node.sh',
    'export PATH=$REPO_ROOT/.tools/node/bin:$PATH',
    'export PNPM=/path/to/pnpm.mjs',
    '',
    'node scripts/setup-reference.mjs       # 安装官方包到 .reference（已就位则跳过）',
    'node scripts/vendor-theme.mjs          # vendor reset.css + 7 套主题（重复执行结果稳定）',
    'node scripts/vendor-theme.mjs --check  # 只校验，不写入；有缺失/差异时 exit 1',
    '```',
    '',
    '`VENDORED.json` 是机器可读的全部 vendor 文件清单（路径、来源、sha256、字节数、主题变量统计），',
    '可直接用于 CI 或 parity 脚本复核。',
    '',
  ].join('\n');
}

function renderManifest(themeMetas) {
  const payload = {
    generatedBy: 'scripts/vendor-theme.mjs',
    generatedByComment: '由 scripts/vendor-theme.mjs 生成，请勿手工编辑；重建：node scripts/vendor-theme.mjs',
    officialVersion: OFFICIAL_VERSION,
    core: {
      package: CORE_PACKAGE,
      version: OFFICIAL_VERSION,
      license: 'MIT',
      resetCss: {
        path: rel(CORE_RESET_DEST),
        sha256: entries.find(entry => entry.path === rel(CORE_RESET_DEST))?.sha256,
        bytes: entries.find(entry => entry.path === rel(CORE_RESET_DEST))?.bytes,
      },
      note: '官方 @astryxdesign/core@0.7.17 不提供 fonts.css；字体由各主题包的 fonts.css 提供。',
    },
    themes: themeMetas,
    files: entries.map(entry => ({
      path: entry.path,
      source: entry.source,
      kind: entry.kind,
      sha256: entry.sha256,
      bytes: entry.bytes,
    })),
  };
  return `${JSON.stringify(payload, null, 2)}\n`;
}

function fmtState(state) {
  if (state === 'created') return '新建';
  if (state === 'updated') return '更新';
  if (state === 'unchanged') return '未变';
  if (state === 'missing') return '缺失';
  if (state === 'differs') return '不一致';
  return state;
}

function main() {
  if (!fs.existsSync(REFERENCE_DIR)) {
    throw new Error(
      [
        `.reference/ 不存在：${rel(REFERENCE_DIR)}`,
        '请先运行：node scripts/setup-reference.mjs',
      ].join('\n'),
    );
  }

  console.log('syntrofic-ui · 主题与基础 CSS vendor');
  console.log(`  官方版本：@astryxdesign/*@${OFFICIAL_VERSION}（.reference/node_modules）`);
  console.log(`  模式：${CHECK_ONLY ? '--check（只校验，不写入）' : '写入（幂等）'}`);

  // 1) 官方主题清单以 CLI 为准；缺包直接报错并列出包名，绝不静默跳过。
  const themes = listOfficialThemes();
  console.log(`\n官方主题（astryx theme list）：${themes.length} 套 — ${themes.map(theme => theme.slug).join(', ')}`);

  const packageProblems = [];
  const resolved = new Map();
  for (const theme of themes) {
    const resolution = resolveThemePackage(theme);
    if (resolution.error) packageProblems.push(`  - ${resolution.error}`);
    else resolved.set(theme.slug, resolution);
  }
  if (packageProblems.length > 0) {
    throw new Error(
      [
        '.reference/ 中官方主题包不完整，无法 vendor：',
        ...packageProblems,
        '请在 .reference/ 内安装缺少的官方主题包（精确版本），或运行：node scripts/setup-reference.mjs',
      ].join('\n'),
    );
  }

  // 交叉检查：安装了 CLI 未列出的 theme-* 包时给出提示（不是错误）。
  const installedThemeSlugs = fs
    .readdirSync(path.join(REFERENCE_NODE_MODULES, '@astryxdesign'), {withFileTypes: true})
    .filter(entry => entry.isDirectory() && entry.name.startsWith('theme-'))
    .map(entry => entry.name.slice('theme-'.length))
    .sort();
  const listed = new Set(themes.map(theme => theme.slug));
  const extra = installedThemeSlugs.filter(slug => !listed.has(slug));
  if (extra.length > 0) {
    console.warn(`⚠️  发现 CLI 未列出的主题包，已忽略：${extra.join(', ')}`);
  }

  // 2) 校验并 vendor 核心 reset.css。
  if (!isFile(CORE_RESET_SOURCE)) {
    throw new Error(`官方 reset.css 不存在：${rel(CORE_RESET_SOURCE)}（请先运行 setup-reference.mjs）`);
  }
  const resetResult = vendorBytes({
    sourceAbs: CORE_RESET_SOURCE,
    destAbs: CORE_RESET_DEST,
    sourceLabel: `${CORE_PACKAGE}/src/reset.css`,
    kind: 'reset',
  });
  console.log(`\n[core] reset.css   ${resetResult.bytes} B  ${resetResult.sha256.slice(0, 12)}…  ${fmtState(resetResult.state)}`);

  // 3) 逐主题 vendor。
  const themeMetas = [];
  for (const theme of themes) {
    const info = resolved.get(theme.slug);
    const slug = theme.slug;
    const srcDir = path.join(PACKAGES_DIR, `theme-${slug}/src`);
    const destThemeCss = path.join(srcDir, 'theme.css');
    const destFontsCss = path.join(srcDir, 'fonts.css');
    const destFontsDir = path.join(srcDir, 'fonts');

    const colorModes = readColorModes(info.packageDir, slug);

    // 3.1 theme.css（同时做层顺序 / @scope / 变量统计校验）。
    const css = themeSource(info.themeCss, slug);
    const themeCssResult = vendorBytes({
      source: Buffer.from(css),
      sourceAbs: info.themeCss,
      destAbs: destThemeCss,
      sourceLabel: `${theme.ownerPackage}/dist/theme.css`,
      kind: 'theme.css',
    });
    const analysis = analyzeThemeCss(css, slug);

    // 3.2 fonts.css + fonts/*.woff2（保证 url('./fonts/...') 可用）。
    const cssEntries = [
      {
        path: rel(destThemeCss),
        sha256: themeCssResult.sha256,
        bytes: themeCssResult.bytes,
        state: themeCssResult.state,
      },
    ];
    if (info.fontsCss) {
      const fontsCssResult = vendorBytes({
        sourceAbs: info.fontsCss,
        destAbs: destFontsCss,
        sourceLabel: `${theme.ownerPackage}/fonts.css`,
        kind: 'fonts.css',
      });
      cssEntries.push({
        path: rel(destFontsCss),
        sha256: fontsCssResult.sha256,
        bytes: fontsCssResult.bytes,
        state: fontsCssResult.state,
      });
    } else if (fs.existsSync(destFontsCss) && !CHECK_ONLY) {
      fs.rmSync(destFontsCss);
      generatedChanged.push(`移除 ${rel(destFontsCss)}（官方已不提供）`);
    }

    const fontEntries = [];
    if (info.fontsDir) {
      const fontFiles = listFilesRecursive(info.fontsDir);
      for (const relativeFile of fontFiles) {
        const result = vendorBytes({
          sourceAbs: path.join(info.fontsDir, relativeFile),
          destAbs: path.join(destFontsDir, relativeFile),
          sourceLabel: `${theme.ownerPackage}/fonts/${relativeFile}`,
          kind: 'font',
        });
        fontEntries.push({
          path: rel(path.join(destFontsDir, relativeFile)),
          sha256: result.sha256,
          bytes: result.bytes,
          state: result.state,
        });
      }
      // 清理官方已移除的字体文件（只清理 fonts/ 内的多余文件），保持目录与官方一致。
      if (!CHECK_ONLY && fs.existsSync(destFontsDir)) {
        const keep = new Set(fontFiles);
        for (const relativeFile of listFilesRecursive(destFontsDir)) {
          if (!keep.has(relativeFile)) {
            fs.rmSync(path.join(destFontsDir, relativeFile));
            generatedChanged.push(`移除 ${rel(path.join(destFontsDir, relativeFile))}（官方已移除）`);
          }
        }
        removeEmptyDirs(destFontsDir);
      }
    } else if (fs.existsSync(destFontsDir) && !CHECK_ONLY) {
      fs.rmSync(destFontsDir, {recursive: true, force: true});
      generatedChanged.push(`移除 ${rel(destFontsDir)}（官方已不提供 fonts/）`);
    }

    // 3.3 主题包结构：package.json / src/index.ts / README.md。
    // package.json 的 displayName/description 逐字取自官方主题包（不是 CLI 短格式）。
    emitGenerated(
      path.join(PACKAGES_DIR, `theme-${slug}/package.json`),
      renderThemePackageJson(theme, info.packageJson),
      theme.slug,
    );
    emitGenerated(path.join(srcDir, 'index.ts'), renderThemeIndex(theme), theme.slug);
    emitGenerated(
      path.join(PACKAGES_DIR, `theme-${slug}/README.md`),
      renderThemeReadme(theme, colorModes, analysis, cssEntries, fontEntries),
      theme.slug,
    );

    const fontsCssEntry = cssEntries.find(entry => entry.path.endsWith('/fonts.css')) ?? null;

    themeMetas.push({
      slug,
      displayName: theme.displayName,
      description: theme.description,
      package: theme.ownerPackage,
      version: OFFICIAL_VERSION,
      license: 'MIT',
      colorModes,
      path: `packages/theme-${slug}`,
      themeCss: {
        upstreamSha256: sha256(fs.readFileSync(info.themeCss)),
        controlBorderFrom: `@astryxdesign/theme-${slug}@0.7.23`,
        path: rel(destThemeCss),
        sha256: themeCssResult.sha256,
        bytes: themeCssResult.bytes,
        variableDefinitions: analysis.variableDefinitions,
        uniqueVariables: analysis.uniqueVariables,
        layerBlocks: analysis.layerBlocks,
      },
      // 只记录稳定字段；不要混入 created/updated 等运行态，否则清单无法幂等。
      fontsCss: fontsCssEntry
        ? {path: fontsCssEntry.path, sha256: fontsCssEntry.sha256, bytes: fontsCssEntry.bytes}
        : null,
      fonts: {
        count: fontEntries.length,
        bytes: fontEntries.reduce((total, entry) => total + entry.bytes, 0),
      },
    });

    console.log(
      `[${slug}] theme.css ${themeCssResult.bytes} B  ${themeCssResult.sha256.slice(0, 12)}…  ${fmtState(themeCssResult.state)}` +
        `  · fonts.css ${fontsCssEntry ? '✓' : '—'}` +
        `  · fonts ${fontEntries.length} 个` +
        `  · 变量 ${analysis.variableDefinitions}/${analysis.uniqueVariables}`,
    );
  }

  // 4) 生成 core styles README 与 VENDORED.json。
  const resetEntry = {
    path: rel(CORE_RESET_DEST),
    sha256: resetResult.sha256,
    bytes: resetResult.bytes,
  };
  emitGenerated(CORE_README_DEST, renderCoreStylesReadme(resetEntry), 'core styles');
  emitGenerated(MANIFEST_DEST, renderManifest(themeMetas), 'core styles');

  // 5) 汇总。
  const total = entries.length;
  console.log('\n— 汇总 —');
  console.log(`  vendor 文件：${total} 个（新建 ${stats.created} / 更新 ${stats.updated} / 未变化 ${stats.unchanged}）`);
  console.log(`  生成文件：7 × theme package.json、7 × src/index.ts、7 × README.md，core styles README.md / VENDORED.json`);

  if (CHECK_ONLY) {
    const problems = stats.missing + stats.differs + generatedChanged.length;
    if (problems > 0) {
      console.error(`\n❌ 校验失败：${stats.missing} 个文件缺失、${stats.differs} 个 sha256 不一致、${generatedChanged.length} 个生成文件需更新`);
      for (const item of generatedChanged) console.error(`  - ${item}`);
      console.error('\n运行 node scripts/vendor-theme.mjs 重新 vendor。');
      process.exitCode = 1;
      return;
    }
    console.log(`\nsha256 校验：${total}/${total} 与生成清单一致 ✅（reset.css + ${themes.length} 套主题）`);
    console.log('生成文件均与磁盘一致 ✅');
    if (generatedChanged.length > 0) {
      for (const item of generatedChanged) console.log(`  - ${item}`);
    }
    return;
  }

  // 写入模式：重新读取落盘结果，逐文件复核 sha256（防止写入异常）。
  let verified = 0;
  for (const entry of entries) {
    const destAbs = path.join(ROOT, entry.path);
    const actual = sha256(fs.readFileSync(destAbs));
    if (actual !== entry.sha256) {
      throw new Error(`落盘后 sha256 复核失败：${entry.path}（期望 ${entry.sha256}，实际 ${actual}）`);
    }
    verified += 1;
  }
  console.log(`  sha256 复核：${verified}/${verified} 与官方一致 ✅`);
  console.log(`  主题：${themes.length} 套（${themes.map(theme => theme.slug).join(' / ')}）`);
  const neutral = themeMetas.find(theme => theme.slug === 'neutral');
  if (neutral) {
    console.log(
      `  neutral theme.css 变量：${neutral.themeCss.variableDefinitions} 处定义 / ${neutral.themeCss.uniqueVariables} 个唯一变量`,
    );
  }
  if (generatedChanged.length > 0) {
    console.log('\n生成的文件：');
    for (const item of generatedChanged) console.log(`  - ${item}`);
  } else {
    console.log('\n生成的文件均未变化（幂等）✅');
  }
  console.log('\nvendor 完成 ✅');
}

try {
  main();
} catch (error) {
  console.error(`\n❌ ${error.message}`);
  process.exitCode = 1;
}
