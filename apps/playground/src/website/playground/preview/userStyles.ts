// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file userStyles.ts
 * @input per-module compiled CSS of the previewed code
 * @output one `<style>` element in the preview document, rewritten per run
 * @position Playground preview iframe — style injection for user SFC
 *   `<style>` blocks (scoped and unscoped alike).
 *
 * A generation of previewed code compiles every reachable module, so the
 * complete stylesheet of a run is exactly the accumulation of that run's
 * modules: the sink resets at run start and any module that compiles styles
 * appends its own.
 */

let styleElement: HTMLStyleElement | null = null;
let parts: string[] = [];

function ensureElement(): HTMLStyleElement | null {
  if (typeof document === 'undefined') {
    return null;
  }
  if (styleElement == null || !styleElement.isConnected) {
    styleElement = document.createElement('style');
    styleElement.setAttribute('data-playground-user-styles', '');
    document.head.appendChild(styleElement);
  }
  return styleElement;
}

/** Start a new generation: the next run's modules rewrite the sheet. */
export function beginUserStyleRun(): void {
  parts = [];
}

/** Append one module's compiled CSS for the current generation. */
export function addUserStyle(path: string, css: string): void {
  parts.push(`/* ${path} */\n${css}`);
}

/** Flush the accumulated generation into the document. */
export function commitUserStyles(): void {
  const element = ensureElement();
  if (element) {
    element.textContent = parts.join('\n');
  }
  parts = [];
}
