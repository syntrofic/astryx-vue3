// The Vue editor reads the immutable data and font assets of the vendored themes.
import {readFile, readdir} from 'node:fs/promises';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import snapshot from './theme-editor-builtins.generated.json' with {type: 'json'};

const workspace = fileURLToPath(new URL('../', import.meta.url));

export function packagedThemeBase(slug) {
  if (typeof slug !== 'string' || !Object.hasOwn(snapshot.themes, slug)) return undefined;
  return {slug, descriptor: snapshot.themes[slug]};
}

export function inheritedPackagedTheme(theme, parentOf) {
  for (let base = parentOf(theme); base; base = parentOf(base)) {
    const packaged = packagedThemeBase(base.name);
    if (packaged && base.__built && JSON.stringify(base.tokens) === JSON.stringify(packaged.descriptor.tokens)) {
      return packaged;
    }
  }
  return undefined;
}

export async function packagedThemeFonts(slug) {
  // The packages follow the upstream layout: fonts.css + fonts/ at the
  // package root (byte-identical derived copies of the vendored masters in
  // src/, which are the pre-build fallback).
  const packageRoot = join(workspace, 'packages', `theme-${slug}`);
  let source = packageRoot;
  try {
    await readFile(join(packageRoot, 'fonts.css'), 'utf8');
  } catch {
    source = join(packageRoot, 'src');
  }
  const fontsDirectory = join(source, 'fonts');
  const css = await readFile(join(source, 'fonts.css'), 'utf8');
  const pathPattern = /url\((['"]?)\.\/fonts\/([a-z0-9][a-z0-9._-]*\.woff2)\1\)/gi;
  const names = [...new Set(Array.from(css.matchAll(pathPattern), match => match[2]))];
  const assets = new Map(await Promise.all(names.map(async name => [name,
    (await readFile(join(fontsDirectory, name))).toString('base64'),
  ])));
  const licenses = (await readdir(fontsDirectory)).filter(name => /\.LICENSE\.txt$/i.test(name)).sort();
  const notices = await Promise.all(licenses.map(async name => {
    const license = await readFile(join(fontsDirectory, name), 'utf8');
    return `/* ${name}\n${license.replaceAll('*/', '* /')}\n*/`;
  }));
  return css.replace(pathPattern, (_match, _quote, name) => `url("data:font/woff2;base64,${assets.get(name)}")`) +
    `\n${notices.join('\n')}\n`;
}
