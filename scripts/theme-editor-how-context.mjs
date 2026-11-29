// Copyright (c) Meta Platforms, Inc. and affiliates.
// The host `theme editor how` answers in: the project (its root, part data,
// targets, token defaults, Core's stylesheet, installed bases), the theme
// store (the editor themes of the app) and the theme engine (a theme's
// base, and the check each suggested step passes). `options.host` injects
// one (the parity tests inject the fixed oracle's); otherwise the local
// Vue project's is built.

/**
 * @param {{host?: any, cwd?: string}} options
 */
export async function howHost(options) {
  if (options.host) return options.host;
  const {localHowHost} = await import('./theme-editor-how-local.mjs');
  return localHowHost(options);
}
