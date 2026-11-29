<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue replication of apps/docsite/src/app/playground/preview/page.tsx.

/**
 * @file PlaygroundPreviewApp.vue
 * @input Attested preview channel, editor code, and active theme
 * @output Isolated live preview, or a compile error sent to the playground
 * @position Playground preview document root; platform restrictions never
 *   grant parent privileges.
 *
 * Lifecycle (mirrors upstream):
 * 1. On mount the app echoes the URL-fragment nonce to its parent (hello) and
 *    listens for the connect handshake that transfers a MessagePort.
 * 2. In parallel it dynamically imports the in-browser TypeScript compiler
 *    (heavy — split into its own chunk) and tracks this document's `load`.
 * 3. Only when port + document + compiler are ALL ready does it post
 *    `preview-ready`; the playground answers with the current code.
 * 4. `preview-code` compiles + evaluates the SFC (vueRunner) and mounts the
 *    resulting component inside the active Theme, reporting
 *    `preview-rendered` / `preview-error` back over the port.
 */
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  watch,
} from 'vue';
import {Theme, defineTheme, type DefinedTheme, type ThemeMode} from '@syntrofic/core/theme';
import {LayerProvider} from '@syntrofic/core/Layer';
import ErrorBoundary, {ErrorDisplay} from './ErrorBoundary.vue';
import {runCode, setTypeScript, type VirtualFiles} from '../vueRunner';
import {addUserStyle, beginUserStyleRun, commitUserStyles} from './userStyles';
import {
  acceptPreviewConnect,
  announcePreview,
  readPreviewNonce,
} from '../previewChannel';
import {DEFAULT_PLAYGROUND_THEME, themeSeedByValue} from '../previewThemes';

// How long after the compiler is ready the readiness announcement waits for
// this document's own `load` event before giving up on it (see upstream —
// the wait exists so no previewed code runs before the frame's first load,
// which the playground's replacement detection depends on).
const DOCUMENT_LOAD_WAIT_MS = 5000;

type PreviewMessage =
  | {type: 'preview-code'; code: string; files?: VirtualFiles}
  | {type: 'preview-clear'}
  | {
      type: 'preview-theme';
      mode?: string;
      theme?: string;
      customTokens?: Record<string, string>;
      customComponents?: unknown;
    }
  | {type: 'targeting-enable'}
  | {type: 'targeting-disable'};

function isPreviewMessage(data: unknown): data is PreviewMessage {
  return (
    typeof data === 'object' &&
    data !== null &&
    'type' in data &&
    typeof (data as {type: unknown}).type === 'string'
  );
}

// ———————— State ————————

const Component = shallowRef<unknown>(null);
const error = ref<string | null>(null);
const themeMode = ref<ThemeMode>('system');
const themeName = ref(DEFAULT_PLAYGROUND_THEME);
const customTheme = shallowRef<DefinedTheme | null>(null);
const resetKey = ref(0);
const tsReady = ref(false);
const compilerError = ref<string | null>(null);
const documentLoaded = ref(false);
const port = shallowRef<MessagePort | null>(null);
// Whether the rendered output should fill the stage (full-page templates) vs
// be centered as a small example. Defaults to fill so templates are never
// shrunk; the layout measurement downgrades small content to centered.
const fill = ref(true);
const stageRef = ref<HTMLDivElement | null>(null);
const contentRef = ref<HTMLDivElement | null>(null);
// Counts code messages, so a stale run never lands after a newer message.
const codeRunRef = {current: 0};
// The virtual file system of the current template seed. Replaced wholesale
// whenever a `preview-code` message carries `files`.
const filesRef = {current: {} as VirtualFiles};

const portRef = {current: null as MessagePort | null};
const readyRef = {current: null as MessagePort | null};

function postToParent(msg: Record<string, unknown>): void {
  portRef.current?.postMessage(msg);
}

// ———————— Theme ————————

function seedTheme(value: string): DefinedTheme {
  const seed =
    themeSeedByValue[value] ?? themeSeedByValue[DEFAULT_PLAYGROUND_THEME];
  return defineTheme({
    name: seed.value,
    tokens: {...seed.tokens},
    components: seed.components as DefinedTheme['components'],
  });
}

const theme = computed<DefinedTheme>(() => {
  if (customTheme.value) {
    return customTheme.value;
  }
  return seedTheme(themeName.value);
});

function handleTheme(msg: {
  mode?: string;
  theme?: string;
  customTokens?: Record<string, string>;
  customComponents?: unknown;
}): void {
  if (msg.mode === 'light' || msg.mode === 'dark' || msg.mode === 'system') {
    themeMode.value = msg.mode;
  }
  if (msg.customTokens) {
    customTheme.value = defineTheme({
      name: 'custom',
      tokens: {...msg.customTokens},
      components: msg.customComponents as DefinedTheme['components'],
    });
  } else {
    customTheme.value = null;
    if (msg.theme && msg.theme in themeSeedByValue) {
      themeName.value = msg.theme;
    }
  }
}

// ———————— Code execution ————————

function handleCode(code: string, files?: VirtualFiles): void {
  if (files !== undefined) {
    filesRef.current = files;
  }
  const run = ++codeRunRef.current;
  beginUserStyleRun();
  const onCss = (path: string, css: string) => addUserStyle(path, css);
  let result;
  try {
    result = runCode(code, filesRef.current, onCss);
  } catch (e: unknown) {
    result = {
      error: e instanceof Error ? e.message : String(e),
      phase: 'runtime' as const,
    };
  }
  if (run !== codeRunRef.current) {
    return;
  }
  if (result.component) {
    commitUserStyles();
    Component.value = result.component;
    error.value = null;
    fill.value = true;
    resetKey.value += 1;
    postToParent({type: 'preview-rendered'});
  } else {
    commitUserStyles();
    Component.value = null;
    error.value = `[${result.phase}] ${result.error}`;
    postToParent({
      type: 'preview-error',
      error: result.error,
      phase: result.phase,
    });
  }
}

function handleClear(): void {
  Component.value = null;
  error.value = null;
}

function handleMessage(data: PreviewMessage): void {
  switch (data.type) {
    case 'preview-code':
      handleCode(data.code, data.files);
      break;
    case 'preview-clear':
      codeRunRef.current += 1;
      handleClear();
      break;
    case 'preview-theme':
      handleTheme(data);
      break;
    case 'targeting-enable':
    case 'targeting-disable':
      // v2: crosshair targeting + in-preview property editor.
      break;
  }
}

// ———————— Handshake ————————

function onWindowMessage(event: MessageEvent): void {
  // The port handler evaluates attacker-controllable source, so a port is
  // adopted only from a connect handshake sent by our own parent window —
  // nothing else on the window is heard.
  const next = acceptPreviewConnect(event, window.parent);
  if (next == null) {
    return;
  }
  portRef.current?.close();
  portRef.current = next;
  port.value = next;
}

onMounted(() => {
  window.addEventListener('message', onWindowMessage);
  // The nonce came in with the navigation the playground issued; echoing it
  // is what earns this document a port.
  announcePreview(window.parent, readPreviewNonce(window.location.hash));

  // TypeScript compiler — dynamic import so it splits into its own chunk and
  // the document's own scripts stay light. vite bundles the CJS module with
  // full interop; the namespace shape is normalized below.
  void import('typescript')
    .then(module => {
      const tsModule = (module as {default?: unknown}).default ?? module;
      if (
        tsModule != null &&
        typeof (tsModule as {transpileModule?: unknown}).transpileModule === 'function'
      ) {
        setTypeScript(tsModule as Parameters<typeof setTypeScript>[0]);
        tsReady.value = true;
      } else {
        compilerError.value = 'TypeScript compiler failed to load';
      }
    })
    .catch(() => {
      compilerError.value = 'TypeScript compiler failed to load';
    });

  // Document-load tracking: readiness — and with it the first run of
  // previewed code — waits for this document's own `load`.
  if (document.readyState === 'complete') {
    documentLoaded.value = true;
  } else {
    const onLoad = () => {
      documentLoaded.value = true;
    };
    window.addEventListener('load', onLoad, {once: true});
  }
});

onBeforeUnmount(() => {
  window.removeEventListener('message', onWindowMessage);
});

// Cap the document-load wait so a stalled third-party subresource cannot
// stall the preview forever.
let loadCapTimer: number | undefined;
watch([tsReady, documentLoaded], ([ready, loaded]) => {
  if (!ready || loaded || loadCapTimer != null) {
    return;
  }
  loadCapTimer = window.setTimeout(() => {
    documentLoaded.value = true;
  }, DOCUMENT_LOAD_WAIT_MS);
});
onBeforeUnmount(() => {
  if (loadCapTimer != null) {
    clearTimeout(loadCapTimer);
  }
});

// Port wiring + the once-per-port readiness announcement.
watch(
  [port, documentLoaded, tsReady, compilerError],
  ([currentPort, loaded, ready, compileError]) => {
    if (!loaded || currentPort == null || (!ready && compileError == null)) {
      return;
    }

    if (compileError != null) {
      postToParent({
        type: 'preview-error',
        error: compileError,
        phase: 'compile',
      });
      return;
    }

    currentPort.onmessage = (event: MessageEvent) => {
      if (isPreviewMessage(event.data)) {
        handleMessage(event.data);
      }
    };

    // Announce readiness once per adopted port. The playground flushes the
    // current code on hearing it, so this is the moment previewed code first
    // runs — after this document's own load, by the watch's guard.
    if (readyRef.current !== currentPort) {
      readyRef.current = currentPort;
      postToParent({type: 'preview-ready'});
    }
  },
  {immediate: true},
);

// ———————— Fill/center measurement ————————
// After each successful render decide whether the content is a small example
// that should be centered. Full-page templates fill a dimension and stay.
watch(resetKey, async () => {
  await nextTick();
  const stage = stageRef.value;
  const root = contentRef.value?.firstElementChild as HTMLElement | null;
  if (!stage || !root) {
    return;
  }
  const rect = root.getBoundingClientRect();
  const fillsWidth = rect.width >= stage.clientWidth - 2;
  const fillsHeight = rect.height >= stage.clientHeight - 2;
  fill.value = fillsWidth || fillsHeight;
});

function handleBoundaryError(err: Error): void {
  postToParent({
    type: 'preview-error',
    error: err.message,
    phase: 'runtime',
  });
}
</script>

<template>
  <Theme :theme="theme" :mode="themeMode">
    <LayerProvider>
      <div
        ref="stageRef"
        :class="['pg-stage', fill ? 'pg-stage--fill' : 'pg-stage--center']">
        <div v-if="error" class="pg-error-host">
          <ErrorDisplay v-if="error" :message="error" />
        </div>
        <div
          v-if="Component"
          ref="contentRef"
          :class="['pg-content', fill && 'pg-content--fill']">
          <ErrorBoundary
            :reset-key="resetKey"
            :on-error="handleBoundaryError">
            <component :is="Component" :key="resetKey" />
          </ErrorBoundary>
        </div>
      </div>
    </LayerProvider>
  </Theme>
</template>

<style>
/* Unscoped by design: the stage elements are layout primitives, not user content. */
.pg-stage {
  min-height: 100%;
  box-sizing: border-box;
  background-color: var(--color-background-surface);
}
.pg-stage--fill {
  height: 100%;
  display: block;
}
.pg-stage--center {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--spacing-4, 16px);
}
.pg-content--fill {
  height: 100%;
  width: 100%;
}
.pg-error-host {
  align-self: flex-start;
  width: 100%;
}
</style>
