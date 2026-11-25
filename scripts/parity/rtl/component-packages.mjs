// Package namespaces match the Astryx 0.7.17 component audit registry.
export const COMPONENT_PACKAGES = Object.freeze([
  ['core', 'Core'], ['lab', 'Lab'], ['charts', 'Charts'], ['richtext', 'RichText'], ['vega', 'Vega'],
].map(([name, namespace]) => ({name, storyPrefixes: [`${name}-`], storyNamespaces: [namespace]})));

export const COMPONENT_PACKAGE_NAMES = Object.freeze(COMPONENT_PACKAGES.map(({name}) => name));
