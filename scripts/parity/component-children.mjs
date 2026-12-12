// Mount real nested controls in both renderers. Native tags continue to use the
// serializable slots schema. Follow the same reference + Vite instance as the parent.
import {pathToFileURL} from 'node:url';

export async function prepareChildren(fixtures, vite, require) {
  const children = new Map();
  for (const fixture of fixtures) {
    for (const {component} of fixture.members ?? []) {
      if (!/^[A-Z][a-zA-Z0-9]*$/.test(component)) throw new Error('Invalid child component');
      if (children.has(component)) continue;
      const official = await import(pathToFileURL(require.resolve('@astryxdesign/core/' + component)).href);
      const local = await vite.ssrLoadModule('/packages/core/src/components/' + component + '/index.ts');
      const react = official[component] ?? official.default?.[component];
      const vue = local[component];
      if (!react || !vue) throw new Error('Missing child component ' + component);
      children.set(component, {react, vue});
    }
  }
  return fixtures.map(fixture => !fixture.members ? fixture : {
    ...fixture,
    renderMembers(renderer, createElement) {
      return fixture.members.map(({component, props, text}, index) => {
        const child = children.get(component)[renderer];
        const contents = renderer === 'react' ? text : {default: () => text};
        return createElement(child, {key: index, ...props}, contents);
      });
    },
  });
}
