// Runtime provenance capture for the theme editor's source scans:
// defineTheme() remembers the authored onDark/onLight/adaptations shapes of
// every layer, before defaults, inheritance and resolution merge them into
// the machine-mixed blocks the theme carries. Loaded through Vite's SSR
// pipeline exactly as the compile loads it.
import assert from 'node:assert/strict';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import vue from '@vitejs/plugin-vue';
import {createServer} from 'vite';

const repo = fileURLToPath(new URL('../..', import.meta.url));
const coreSource = name => fileURLToPath(new URL(`../../packages/core/src/theme/${name}`, import.meta.url));

async function loadDefineTheme(t) {
  const loader = await createServer({
    root: repo, configFile: false, logLevel: 'silent', appType: 'custom',
    plugins: [vue()], optimizeDeps: {noDiscovery: true, include: []},
    ssr: {resolve: {conditions: ['module', 'node', 'import', 'development', 'production', 'default']}},
    server: {middlewareMode: true, watch: null, ws: false},
  });
  t.after(() => loader.close());
  return loader.ssrLoadModule('/@fs' + coreSource('defineTheme.ts'));
}

test('defineTheme captures the authored surface shapes, tuples and all', async t => {
  const {defineTheme, definedThemeOwnOnMedia} = await loadDefineTheme(t);
  const theme = defineTheme({
    name: 'surface-probe',
    onDark: {
      tokens: {'--color-accent': ['#ffffff', '#000000'], '--color-text-primary': '#eeeeee'},
      components: {card: {base: {color: 'red', ':hover': {color: 'blue'}}}},

    },
    onLight: {
      tokens: {'--spacing-4': '9px'},
    },
  });
  const own = definedThemeOwnOnMedia(theme);
  assert(own, 'a theme authoring surfaces has a capture');
  // The authored tuple survives: resolution would have lowered it to
  // light-dark() text, but provenance keeps the shape the author wrote.
  assert.deepEqual(own.onDark.tokens['--color-accent'], ['#ffffff', '#000000']);
  assert.equal(own.onDark.tokens['--color-text-primary'], '#eeeeee');
  assert.deepEqual(own.onDark.components, {card: {base: {color: 'red', ':hover': {color: 'blue'}}}});
  assert.deepEqual(own.onLight.tokens, {'--spacing-4': '9px'});
  assert.equal(own.onLight.components, undefined);
  // The resolved surface, in contrast, mixes the machine defaults in.
  assert.equal(theme.__onDark.tokens['--color-accent'], 'light-dark(#ffffff, #000000)');
  assert.equal(theme.__onDark.tokens['color-scheme'], 'dark');
  assert.equal(own.onDark.tokens['color-scheme'], undefined, 'the authored shape holds no machine default');
});

test('a theme authoring no surface has no capture, and own never inherits', async t => {
  const {defineTheme, definedThemeOwnOnMedia} = await loadDefineTheme(t);
  const bare = defineTheme({name: 'bare-probe'});
  assert.equal(definedThemeOwnOnMedia(bare), undefined);
  const base = defineTheme({
    name: 'surface-base-probe',
    onDark: {tokens: {'--color-accent': '#123456'}},
  });
  const child = defineTheme({
    name: 'surface-child-probe',
    extends: base,
    onLight: {tokens: {'--color-accent': '#654321'}},
  });
  const own = definedThemeOwnOnMedia(child);
  assert(own, 'the child has its own capture');
  assert.equal(own.onDark, undefined, 'the base surface is inherited, not own');
  assert.deepEqual(own.onLight.tokens, {'--color-accent': '#654321'});
  // The resolved surface does carry the base's write, which is exactly why
  // scanning it cannot attribute the author.
  assert.equal(child.__onDark.tokens['--color-accent'], '#123456');
  const grandchild = defineTheme({name: 'surface-grandchild-probe', extends: child});
  assert.equal(definedThemeOwnOnMedia(grandchild), undefined, 'a layer authoring nothing captures nothing');
});

test('defineTheme captures the authored adaptation rules before inheritance and resolution', async t => {
  const {defineTheme, definedThemeOwnAdaptations} = await loadDefineTheme(t);
  const base = defineTheme({
    name: 'adaptation-base-probe',
    adaptations: {
      widthBreakpoints: {sm: 600},
      rules: [{
        when: {width: {from: 'sm'}},
        value: {tokens: {'--color-accent': '#111111'}},
      }],
    },
  });
  const child = defineTheme({
    name: 'adaptation-child-probe',
    extends: base,
    adaptations: {
      rules: [{
        when: {pointer: 'coarse'},
        value: {
          tokens: {'--color-accent': ['#222222', '#333333']},
          components: {button: {base: {paddingInline: '12px'}}},
        },
      }],
    },
  });
  const own = definedThemeOwnAdaptations(child);
  assert(own, 'a theme authoring adaptations has a capture');
  assert.equal(own.rules.length, 1, 'only the child rule is own: the base rule is inherited');
  assert.equal(own.rules[0].when.pointer, 'coarse');
  // Authored shapes survive: the tuple is a tuple, not light-dark() text,
  // and the component write is exactly as written.
  assert.deepEqual(own.rules[0].value.tokens['--color-accent'], ['#222222', '#333333']);
  assert.deepEqual(own.rules[0].value.components, {button: {base: {paddingInline: '12px'}}});
  // The normalized and resolved metadata merge the base's rule in front of
  // it, which is the mixture compile must not scan as the author's.
  assert.equal(child.__adaptations.rules.length, 2);
  assert.equal(child.__adaptations.widthBreakpoints.sm, 600);
  assert.equal(own.widthBreakpoints, undefined, 'width point overrides are inherited, not own');
  const ownBase = definedThemeOwnAdaptations(base);
  assert.equal(ownBase.widthBreakpoints.sm, 600);
  assert.equal(ownBase.rules.length, 1);
  const bare = defineTheme({name: 'adaptation-bare-probe'});
  assert.equal(definedThemeOwnAdaptations(bare), undefined);
});

test('the captures are copies of the authored containers, not live input references', async t => {
  const {defineTheme, definedThemeOwnOnMedia, definedThemeOwnAdaptations} = await loadDefineTheme(t);
  const surfaceTokens = {'--color-accent': '#abcdef'};
  const rules = [{
    when: {pointer: 'fine'},
    value: {tokens: {'--color-accent': '#010101'}},
  }];
  const input = {
    name: 'copy-probe',
    onDark: {tokens: surfaceTokens},
    adaptations: {rules},
  };
  const theme = defineTheme(input);
  // Mutating the input containers after the fact must not rewrite history:
  // the capture is what the author gave defineTheme() at the call.
  surfaceTokens['--color-text-primary'] = '#ffffff';
  input.onDark.components = {card: {base: {color: 'red'}}};
  rules.push({when: {pointer: 'coarse'}, value: {tokens: {'--color-accent': '#020202'}}});
  input.adaptations.widthBreakpoints = {sm: 600};
  const ownMedia = definedThemeOwnOnMedia(theme);
  assert.deepEqual(ownMedia.onDark.tokens, {'--color-accent': '#abcdef'});
  assert.equal(ownMedia.onDark.components, undefined);
  const ownAdaptations = definedThemeOwnAdaptations(theme);
  assert.equal(ownAdaptations.rules.length, 1);
  assert.equal(ownAdaptations.widthBreakpoints, undefined);
});
