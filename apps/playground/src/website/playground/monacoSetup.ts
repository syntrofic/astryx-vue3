// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue replication of apps/docsite/src/app/playground/monacoSetup.ts (editor
// configuration parts; the React typedefs pipeline does not translate — see
// the playground README for the documented gap).

/**
 * @file monacoSetup.ts
 * @input the monaco-editor ESM runtime
 * @output Self-hosted worker environment + github-light/dark themes + the
 *   editor option set, mirroring upstream's Monaco configuration.
 * @position Playground Code editor — keeps Monaco wiring out of the page.
 *
 * Workers are self-hosted through vite's `?worker` imports (the upstream
 * `public/monaco/vs` equivalent) — nothing loads from a CDN.
 */

import * as monaco from 'monaco-editor';
import editorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker';
import htmlWorker from 'monaco-editor/esm/vs/language/html/html.worker?worker';
import cssWorker from 'monaco-editor/esm/vs/language/css/css.worker?worker';
import tsWorker from 'monaco-editor/esm/vs/language/typescript/ts.worker?worker';
import jsonWorker from 'monaco-editor/esm/vs/language/json/json.worker?worker';
import githubLight from './codeEditorThemes/github-light.json';
import githubDark from './codeEditorThemes/github-dark.json';

let configured = false;

/**
 * Idempotent global Monaco setup: worker factory + theme definitions.
 * Safe to call on every editor mount.
 */
export function configureMonacoEnvironment(): typeof monaco {
  if (!configured) {
    configured = true;
    self.MonacoEnvironment = {
      getWorker(_workerId: string, label: string) {
        switch (label) {
          case 'typescript':
          case 'javascript':
            return new tsWorker();
          case 'css':
          case 'scss':
          case 'less':
            return new cssWorker();
          case 'html':
          case 'handlebars':
          case 'razor':
            return new htmlWorker();
          case 'json':
            return new jsonWorker();
          default:
            return new editorWorker();
        }
      },
    };
    monaco.editor.defineTheme('github-light', githubLight as never);
    monaco.editor.defineTheme('github-dark', githubDark as never);
  }
  return monaco;
}

export type MonacoInstance = typeof monaco;
export type MonacoEditor = monaco.editor.IStandaloneCodeEditor;

/**
 * The editor option set — the same surface upstream uses (fontSize 13,
 * tabSize 2, wordWrap on, hidden scrollbars/minimap, playground file path).
 */
export const EDITOR_OPTIONS: monaco.editor.IStandaloneEditorConstructionOptions = {
  minimap: {enabled: false},
  fontSize: 13,
  lineNumbers: 'on',
  scrollBeyondLastLine: false,
  automaticLayout: true,
  tabSize: 2,
  wordWrap: 'on',
  padding: {top: 12},
  accessibilitySupport: 'off',
  scrollbar: {
    vertical: 'hidden',
    horizontal: 'hidden',
    verticalScrollbarSize: 0,
    horizontalScrollbarSize: 0,
    useShadows: false,
  },
  overviewRulerLanes: 0,
  overviewRulerBorder: false,
  hideCursorInOverviewRuler: true,
};

/**
 * The buffer language. A Vue SFC is HTML-embedded script/style, so Monaco's
 * HTML mode is the closest built-in approximation: tags, attributes and
 * embedded blocks highlight correctly. A dedicated Vue grammar (upstream's
 * typescript+typedefs equivalent) is v2 — see the playground README.
 */
export const EDITOR_LANGUAGE = 'html';
