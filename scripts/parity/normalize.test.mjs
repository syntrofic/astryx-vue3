// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file normalize.test.mjs
 * @output normalize.mjs 的回归用例（vitest：`node_modules/.bin/vitest run scripts/parity/normalize.test.mjs`）
 * @position 归一化规则是 parity:dom 的判定基础，规则错误会同时造成误报与漏报，故单独测试。
 */

import {readFileSync} from 'node:fs';
import {join} from 'node:path';

import {describe, expect, it} from 'vitest';

import {
  STYLEX_PROPERTY_ALIASES,
  stylexCompiledPropertyName,
  diffTrees,
  isGeneratedId,
  normalizeClassList,
  normalizeCssValue,
  normalizeHtml,
  normalizeStyleAttribute,
  parseStyleDeclarations,
  formatTree,
} from './normalize.mjs';

describe('normalizeClassList', () => {
  it('丢弃官方 StyleX 哈希类与内部结构/修饰类，保留稳定类与调用方类', () => {
    const result = normalizeClassList(
      'astryx-aspect-ratio x1n2onr6 user-hero astryx-aspect-ratio__child ' +
        'astryx-text--display-inline xh8yej3',
    );
    expect(result).toBe('astryx-aspect-ratio user-hero');
  });

  it('排序并去重，空 class 返回空串', () => {
    expect(normalizeClassList('b a a')).toBe('a b');
    expect(normalizeClassList('')).toBe('');
    expect(normalizeClassList(undefined)).toBe('');
  });
});

describe('normalizeStyleAttribute', () => {
  it('忽略自定义属性名差异、保留存在性与值，普通声明按属性名排序', () => {
    const reactStyle = '--x-aspectRatio:1.5;margin-bottom:8px;position:relative';
    const vueStyle = 'position:relative;--astryx-aspect-ratio:1.5;margin-bottom:8px';
    expect(normalizeStyleAttribute(reactStyle)).toBe(normalizeStyleAttribute(vueStyle));
    expect(normalizeStyleAttribute(reactStyle)).toBe(
      '--custom-0:1.5;margin-bottom:8px;position:relative',
    );
  });

  it('自定义属性按归一化值排序，值不同则归一化结果不同', () => {
    const a = normalizeStyleAttribute('--x-a:2;--y-b:1');
    const b = normalizeStyleAttribute('--astryx-b:1;--astryx-a:2');
    expect(a).toBe(b);
    expect(normalizeStyleAttribute('--x-a:2')).not.toBe(
      normalizeStyleAttribute('--x-a:3'),
    );
  });

  it('空 style 归一化为 undefined（视为无属性）', () => {
    expect(normalizeStyleAttribute('')).toBeUndefined();
    expect(normalizeStyleAttribute('  ; ')).toBeUndefined();
  });

  it('解析带 url(data:...) 的值不被分号/冒号截断', () => {
    const declarations = parseStyleDeclarations(
      'background-image:url(data:image/png;base64,AAA);margin:0',
    );
    expect(declarations.get('background-image')).toBe('url(data:image/png;base64,AAA)');
    expect(declarations.get('margin')).toBe('0');
  });
});

describe('normalizeCssValue', () => {
  it('8 ≡ 8px、0 ≡ 0px', () => {
    expect(normalizeCssValue('width', '8')).toBe(normalizeCssValue('width', '8px'));
    expect(normalizeCssValue('top', '0')).toBe(normalizeCssValue('top', '0px'));
  });

  it('无单位属性不补 px', () => {
    expect(normalizeCssValue('flex-shrink', '0')).toBe('0');
    expect(normalizeCssValue('aspect-ratio', '1.5')).toBe('1.5');
  });

  it('自定义属性保留单位语义（0 ≠ 0px）', () => {
    expect(normalizeCssValue('--x', '1.5')).toBe('1.5');
    expect(normalizeCssValue('--x', '0')).not.toBe(normalizeCssValue('--x', '0px'));
  });

  it('去掉值内引号并折叠空白', () => {
    expect(normalizeCssValue('font-family', "'Inter',  sans-serif")).toBe(
      'Inter, sans-serif',
    );
  });
});

// vitest runs from the repository root; the jsdom environment gives import.meta.url no file scheme.
const REFERENCE = join(process.cwd(), '.reference/node_modules/');
const kebab = name => name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();

/** The single-target aliases of the style resolution the compiler uses by default. */
function compilerAliases() {
  const source = readFileSync(
    `${REFERENCE}.pnpm/@stylexjs+babel-plugin@0.19.2/node_modules/@stylexjs/babel-plugin/lib/index.js`,
    'utf8',
  );
  const fallback = /options\.styleResolution \?\? '([a-z-]+)'\]\[key\]/.exec(source)[1];
  const table = new RegExp(`'${fallback}': (expansions\\$?\\d*),`).exec(source)[1];
  const tableBody = new RegExp(`const ${table.replace('$', '\\$')} = \\{([^}]*)\\};`).exec(source)[1];
  const aliasVar = /\.\.\.(aliases\$?\d*)/.exec(tableBody)[1];
  const start = source.indexOf(`const ${aliasVar} = {`);
  const body = source.slice(start, source.indexOf('\n};', start));
  const aliases = {};
  for (const match of body.matchAll(/^ {2}(\w+): (\w+) => \[\['(\w+)', \2\]\],?$/gm)) {
    aliases[kebab(match[1])] = kebab(match[3]);
  }
  return {fallback, aliases};
}

describe('StyleX 编译期属性别名', () => {
  it('与 @stylexjs/babel-plugin 默认 styleResolution 的别名表逐条一致', () => {
    const {fallback, aliases} = compilerAliases();
    expect(fallback).toBe('property-specificity');
    expect(STYLEX_PROPERTY_ALIASES).toEqual(aliases);
  });

  it('astryx.css 不含任何别名源名的声明', () => {
    const css = readFileSync(`${REFERENCE}@astryxdesign/core/dist/astryx.css`, 'utf8');
    const declared = new Set([...css.matchAll(/[{;]([a-z-]+):/g)].map(match => match[1]));
    for (const [source, compiled] of Object.entries(STYLEX_PROPERTY_ALIASES)) {
      expect(declared.has(source), source).toBe(false);
      if (['padding-top', 'margin-top', 'height', 'width', 'top', 'overflow-x'].includes(compiled)) {
        expect(declared.has(compiled), compiled).toBe(true);
      }
    }
  });

  it('camelCase 源名编译为物理名，自定义属性与非别名原样', () => {
    expect(stylexCompiledPropertyName('paddingBlockStart')).toBe('padding-top');
    expect(stylexCompiledPropertyName('maxInlineSize')).toBe('max-width');
    expect(stylexCompiledPropertyName('overflowInline')).toBe('overflow-x');
    expect(stylexCompiledPropertyName('paddingBlock')).toBe('padding-block');
    expect(stylexCompiledPropertyName('insetInlineStart')).toBe('inset-inline-start');
    expect(stylexCompiledPropertyName('--block-size')).toBe('--block-size');
  });
});

describe('normalizeHtml', () => {
  it('忽略注释、空白差异与 React 资源预加载 link', () => {
    const react =
      '<link rel="preload" as="image" href="/x.jpg"/><div class="astryx-aspect-ratio x1abc">' +
      '<!-- 注释 --><img src="/x.jpg" alt=""/></div>';
    const vue =
      '<div class="astryx-aspect-ratio"><!--[--><img alt="" src="/x.jpg"><!--]--></div>';
    const a = normalizeHtml(react);
    const b = normalizeHtml(vue);
    expect(diffTrees(a, b)).toBeNull();
  });

  it('属性顺序无关', () => {
    expect(
      diffTrees(
        normalizeHtml('<div id="a" data-shape="ellipse" aria-label="x"></div>'),
        normalizeHtml('<div aria-label="x" data-shape="ellipse" id="a"></div>'),
      ),
    ).toBeNull();
  });

  it('稳定类缺失/多余会报告差异（内部 BEM 类除外）', () => {
    const extraStable = diffTrees(
      normalizeHtml('<div class="astryx-button"></div>'),
      normalizeHtml('<div class="astryx-button user-extra"></div>'),
    );
    expect(extraStable).not.toBeNull();
    expect(extraStable.path).toContain('@class');

    const missingStable = diffTrees(
      normalizeHtml('<div class="astryx-button"></div>'),
      normalizeHtml('<div></div>'),
    );
    expect(missingStable).not.toBeNull();
    expect(missingStable.path).toContain('@class');

    // 内部修饰类被忽略：astryx-button--primary 不参与比较
    expect(
      diffTrees(
        normalizeHtml('<div class="astryx-button"></div>'),
        normalizeHtml('<div class="astryx-button astryx-button--primary"></div>'),
      ),
    ).toBeNull();
  });

  it('内部结构类不参与比较', () => {
    expect(
      diffTrees(
        normalizeHtml('<div class="astryx-aspect-ratio"></div>'),
        normalizeHtml('<div class="astryx-aspect-ratio astryx-aspect-ratio__child"></div>'),
      ),
    ).toBeNull();
  });

  it('data-* 差异 + 文本差异可定位', () => {
    const attrDiff = diffTrees(
      normalizeHtml('<div data-shape="rectangle">x</div>'),
      normalizeHtml('<div data-shape="ellipse">x</div>'),
    );
    expect(attrDiff.kind).toBe('attribute');
    expect(attrDiff.path).toContain('data-shape');

    const textDiff = diffTrees(
      normalizeHtml('<div>hello</div>'),
      normalizeHtml('<div>world</div>'),
    );
    expect(textDiff.kind).toBe('text');
    expect(textDiff.expected).toBe('hello');
    expect(textDiff.actual).toBe('world');
  });

  it('子节点顺序不同会报告差异', () => {
    const diff = diffTrees(
      normalizeHtml('<div><span>a</span><span>b</span></div>'),
      normalizeHtml('<div><span>b</span><span>a</span></div>'),
    );
    expect(diff).not.toBeNull();
  });
});

describe('生成 id / aria 引用归一化', () => {
  it('React useId（_R_0_）与 Vue useId（v-0）视为等价，保留引用关系', () => {
    const react = normalizeHtml(
      '<div role="separator" aria-labelledby="_R_0_"><div id="_R_0_">or</div></div>',
    );
    const vue = normalizeHtml(
      '<div role="separator" aria-labelledby="v-0"><div id="v-0">or</div></div>',
    );
    expect(diffTrees(react, vue)).toBeNull();
    expect(jet(react)).toBe('id-0');
  });

  it('id 数量/引用关系不同仍能检出', () => {
    const withReference = normalizeHtml(
      '<div aria-labelledby="_R_0_"><div id="_R_0_">x</div></div>',
    );
    const brokenReference = normalizeHtml(
      '<div aria-labelledby="missing-id"><div id="_R_0_">x</div></div>',
    );
    expect(diffTrees(withReference, brokenReference)).not.toBeNull();

    const withTwoIds = normalizeHtml(
      '<div aria-labelledby="a b"><div id="a"></div><div id="b"></div></div>',
    );
    const withOneId = normalizeHtml(
      '<div aria-labelledby="a"><div id="a"></div><div></div></div>',
    );
    expect(diffTrees(withTwoIds, withOneId)).not.toBeNull();
  });

  it('label for 引用同样归一化', () => {
    const react = normalizeHtml('<label for="_R_1_">x</label><input id="_R_1_">');
    const vue = normalizeHtml('<label for="v-1">x</label><input id="v-1">');
    expect(diffTrees(react, vue)).toBeNull();
  });

  it('支持 React 19 的 tree-hash 形态（_R_0H1_ / _R_2ddH1_）', () => {
    const react = normalizeHtml(
      '<div aria-controls="_R_2ddH1_"><span id="_R_0H1_">x</span></div>',
    );
    const vue = normalizeHtml('<div aria-controls="v-0"><span id="v-1">x</span></div>');
    // react: 引用悬空 → #ref-0；id → id-0；vue 同理（v-0 悬空、v-1 是 id）
    expect(diffTrees(react, vue)).toBeNull();
  });
});

describe('悬空 id 引用归一化', () => {
  it('关闭态 layer id 悬空引用按出现顺序归一化（React _R_* ≡ Vue v-*）', () => {
    // 属性按名字排序后遍历：aria-controls 先于 aria-describedby → #ref-0 / #ref-1
    const react = normalizeHtml(
      '<button aria-describedby="_R_0H2_" aria-controls="_R_0H1_">x</button>',
    );
    const vue = normalizeHtml('<button aria-controls="v-1" aria-describedby="v-2">x</button>');
    expect(diffTrees(react, vue)).toBeNull();
    const attrs = react.children[0].attrs;
    expect(attrs['aria-controls']).toBe('#ref-0');
    expect(attrs['aria-describedby']).toBe('#ref-1');
  });

  it('同一悬空 token 被多个属性引用时复用同一编号', () => {
    const react = normalizeHtml(
      '<button aria-controls="_R_4_" aria-describedby="_R_4_">x</button>',
    );
    const vue = normalizeHtml('<button aria-controls="v-4" aria-describedby="v-4">x</button>');
    expect(diffTrees(react, vue)).toBeNull();
    const attrs = react.children[0].attrs;
    expect(attrs['aria-controls']).toBe('#ref-0');
    expect(attrs['aria-describedby']).toBe('#ref-0');
  });

  it('已存在 id 与悬空引用混合：存在的走 id-N，未知的走 #ref-N', () => {
    const react = normalizeHtml(
      '<div aria-labelledby="_R_0_ _R_9_"><span id="_R_0_">x</span></div>',
    );
    const vue = normalizeHtml(
      '<div aria-labelledby="v-0 v-9"><span id="v-0">x</span></div>',
    );
    expect(diffTrees(react, vue)).toBeNull();
    expect(react.children[0].attrs['aria-labelledby']).toBe('id-0 #ref-0');
  });

  it('悬空计数两侧独立：每侧第一个悬空引用都是 #ref-0', () => {
    // React 侧第一个 token 是已存在 id，Vue 侧第一个 token 悬空；
    // 两侧的悬空计数互不影响，但归一化结果因「已知/未知」位置不同而报差异。
    const react = normalizeHtml(
      '<div aria-controls="_R_8_"></div><span id="_R_9_"></span>',
    );
    const vue = normalizeHtml('<div aria-controls="v-9"></div><span id="v-9"></span>');
    const diff = diffTrees(react, vue);
    expect(diff).not.toBeNull();
    expect(diff.path).toContain('aria-controls');
    expect(diff.expected).toBe('#ref-0');
    expect(diff.actual).toBe('id-0');
  });
});

describe('悬空引用的顺序敏感性', () => {
  it('distinguishes two generated listboxes from two triggers incorrectly sharing one', () => {
    const separate = normalizeHtml('<input aria-controls="_R_39dH1_"><input aria-controls="_R_2ddH1_">');
    const shared = normalizeHtml('<input aria-controls="v-8"><input aria-controls="v-8">');
    const correct = normalizeHtml('<input aria-controls="v-8"><input aria-controls="v-14">');
    expect(diffTrees(separate, correct)).toBeNull();
    expect(diffTrees(separate, shared)?.path).toContain('aria-controls');
    expect(diffTrees(shared, correct)?.path).toContain('aria-controls');
  });

  it('keeps literal references and fragments even without a matching element', () => {
    for (const name of ['aria-controls', 'aria-describedby', 'aria-labelledby', 'popovertarget', 'for', 'href']) {
      const prefix = name === 'href' ? '#' : '';
      const tree = id => normalizeHtml(`<a ${name}="${prefix}${id}">link</a>`);
      expect(tree('user-menu').children[0].attrs[name]).toBe(prefix + 'user-menu');
      expect(diffTrees(tree('user-menu'), tree('other-menu'))?.path).toContain(name);
      expect(diffTrees(tree('user-menu'), tree('v-7'))?.path).toContain(name);
    }
  });

  it('does not consume a generated slot for explicit IDs or partially matching tokens', () => {
    const tree = normalizeHtml('<input aria-controls="panel _R_2ddH1_ panel v-7">');
    expect(tree.children[0].attrs['aria-controls']).toBe('panel #ref-0 panel #ref-1');
    for (const literal of ['_R_1', '_R_ABC_', '_R_0_-description', 'hint-v-0', 'v-2-listbox', 'v-0abc']) {
      const markup = normalizeHtml(`<input aria-controls="${literal}">`);
      expect(markup.children[0].attrs['aria-controls']).toBe(literal);
    }
  });

  it('同一属性内 token 顺序不同必须报差异', () => {
    // react: 已知 id-0 + 悬空 #ref-0；vue: 悬空 #ref-0 + 已知 id-0
    const react = normalizeHtml(
      '<div aria-labelledby="_R_0_ _R_9_"><span id="_R_0_">x</span></div>',
    );
    const vue = normalizeHtml(
      '<div aria-labelledby="v-9 v-0"><span id="v-0">x</span></div>',
    );
    const diff = diffTrees(react, vue);
    expect(diff).not.toBeNull();
    expect(diff.path).toContain('aria-labelledby');
    expect(diff.expected).toBe('id-0 #ref-0');
    expect(diff.actual).toBe('#ref-0 id-0');
  });

  it('跨元素/跨属性的悬空引用顺序不同必须报差异', () => {
    // react: 第一个元素的引用是悬空的；vue: 第一个元素的引用指向已存在 id。
    const react = normalizeHtml(
      '<div role="group"><button aria-controls="_R_8_">a</button>' +
        '<button aria-controls="_R_9_">b</button></div><span id="_R_9_"></span>',
    );
    const vue = normalizeHtml(
      '<div role="group"><button aria-controls="v-9">a</button>' +
        '<button aria-controls="v-7">b</button></div><span id="v-9"></span>',
    );
    const diff = diffTrees(react, vue);
    expect(diff).not.toBeNull();
    // react 第一个按钮 #ref-0（_R_8_ 悬空）、第二个按钮 id-0；
    // vue 第一个按钮 id-0、第二个按钮 #ref-0。
    expect(diff.path).toContain('aria-controls');
    expect(diff.expected).toBe('#ref-0');
    expect(diff.actual).toBe('id-0');
  });

  it('悬空 token 数量/位置差异必须报差异', () => {
    const oneRef = normalizeHtml('<button aria-describedby="_R_9_">x</button>');
    const twoRefs = normalizeHtml(
      '<button aria-describedby="_R_8_ _R_9_">x</button>',
    );
    expect(diffTrees(oneRef, twoRefs)).not.toBeNull();

    const refOnFirst = normalizeHtml(
      '<div><button aria-describedby="_R_9_">a</button><button>b</button></div>',
    );
    const refOnSecond = normalizeHtml(
      '<div><button>a</button><button aria-describedby="v-9">b</button></div>',
    );
    const diff = diffTrees(refOnFirst, refOnSecond);
    expect(diff).not.toBeNull();
    expect(diff.kind).toBe('attribute');
  });
});

describe('未知形态 id 严格比较', () => {
  it('不匹配已知生成形态的 id 保持字面比较', () => {
    const diff = diffTrees(
      normalizeHtml('<div id="alpha"></div>'),
      normalizeHtml('<div id="beta"></div>'),
    );
    expect(diff).not.toBeNull();
    expect(diff.path).toContain('@id');
    expect(diff.expected).toBe('alpha');
    expect(diff.actual).toBe('beta');
  });

  it('字面 id 与其引用两侧一致时通过，引用值不同时报差异', () => {
    const react = normalizeHtml('<div aria-describedby="hint-a"><span id="hint-a"></span></div>');
    const sameVue = normalizeHtml('<div aria-describedby="hint-a"><span id="hint-a"></span></div>');
    expect(diffTrees(react, sameVue)).toBeNull();

    const differentVue = normalizeHtml(
      '<div aria-describedby="hint-b"><span id="hint-b"></span></div>',
    );
    const diff = diffTrees(react, differentVue);
    expect(diff).not.toBeNull();
    expect(diff.path).toContain('aria-describedby');
    expect(diff.expected).toBe('hint-a');
    expect(diff.actual).toBe('hint-b');
  });

  it('语义前缀 + 生成 id（astryx-*-v-N）只归一化生成段，前缀差异仍可检出', () => {
    const react = normalizeHtml(
      '<div aria-describedby="astryx-hint-_R_0_"><span id="astryx-hint-_R_0_"></span></div>',
    );
    const vue = normalizeHtml(
      '<div aria-describedby="astryx-hint-v-0"><span id="astryx-hint-v-0"></span></div>',
    );
    expect(diffTrees(react, vue)).toBeNull();
    expect(react.children[0].attrs['aria-describedby']).toBe('astryx-hint-id-0');

    const differentPrefix = normalizeHtml(
      '<div aria-describedby="astryx-tip-v-0"><span id="astryx-tip-v-0"></span></div>',
    );
    const diff = diffTrees(react, differentPrefix);
    expect(diff).not.toBeNull();
    expect(diff.expected).toBe('astryx-hint-id-0');
    expect(diff.actual).toBe('astryx-tip-id-0');
  });
});

describe('跨属性引用归一化（popovertarget / href="#…" / for）', () => {
  it('所有引用型属性共用同一套 id 映射', () => {
    const react = normalizeHtml(
      '<form id="_R_1_"><label for="_R_1_">L</label>' +
        '<input id="_R_2_" aria-activedescendant="_R_2_" aria-owns="_R_2_ _R_3_">' +
        '<button popovertarget="_R_4_" aria-controls="_R_4_">B</button>' +
        '<a href="#_R_5_">link</a></form>',
    );
    const vue = normalizeHtml(
      '<form id="v-1"><label for="v-1">L</label>' +
        '<input id="v-2" aria-activedescendant="v-2" aria-owns="v-2 v-3">' +
        '<button popovertarget="v-4" aria-controls="v-4">B</button>' +
        '<a href="#v-5">link</a></form>',
    );
    expect(diffTrees(react, vue)).toBeNull();

    const form = react.children[0];
    const label = form.children[0];
    const input = form.children[1];
    const button = form.children[2];
    const link = form.children[3];
    expect(label.attrs.for).toBe('id-0');
    expect(input.attrs['aria-activedescendant']).toBe('id-1');
    expect(input.attrs['aria-owns']).toBe('id-1 #ref-0');
    expect(button.attrs.popovertarget).toBe('#ref-1');
    expect(button.attrs['aria-controls']).toBe('#ref-1');
    expect(link.attrs.href).toBe('#ref-2');
  });

  it('href 指向文档内 id 时映射为 #id-N；非 fragment href 不参与归一化', () => {
    const react = normalizeHtml(
      '<a href="#_R_0_">a</a><a href="/docs">b</a><span id="_R_0_"></span>',
    );
    const vue = normalizeHtml(
      '<a href="#v-0">a</a><a href="/docs">b</a><span id="v-0"></span>',
    );
    expect(diffTrees(react, vue)).toBeNull();
    expect(react.children[0].attrs.href).toBe('#id-0');
    expect(react.children[1].attrs.href).toBe('/docs');
  });

  it('非 fragment href 的差异仍严格比较', () => {
    const diff = diffTrees(
      normalizeHtml('<a href="/a">x</a>'),
      normalizeHtml('<a href="/b">x</a>'),
    );
    expect(diff).not.toBeNull();
    expect(diff.path).toContain('@href');
  });
});

describe('isGeneratedId 形态判定', () => {
  it('识别 React / Vue 生成 id，不接受字面 id', () => {
    expect(isGeneratedId('_R_0_')).toBe(true);
    expect(isGeneratedId('_R_0H1_')).toBe(true);
    expect(isGeneratedId('_R_2ddH1_')).toBe(true);
    expect(isGeneratedId('v-0')).toBe(true);
    expect(isGeneratedId('v-12')).toBe(true);
    expect(isGeneratedId('astryx-hint-v-0')).toBe(false);
    expect(isGeneratedId('email')).toBe(false);
  });
});

function jet(tree) {
  const element = tree.children[0];
  const child = element.children[0];
  return child.attrs.id;
}

describe('formatTree', () => {
  it('输出稳定的树形文本（用于 --verbose）', () => {
    const tree = normalizeHtml('<div class="astryx-x x1abc" data-a="1">hi</div>');
    expect(formatTree(tree)).toContain('<div class="astryx-x" data-a="1">');
    expect(formatTree(tree)).toContain('"hi"');
  });
});
