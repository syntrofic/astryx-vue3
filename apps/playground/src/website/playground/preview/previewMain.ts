// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file previewMain.ts
 * @output Bootstrap of the playground preview document (the sandboxed iframe
 *   entry point referenced by playground-preview.html).
 * @position Playground preview — no site chrome, no routing; the document is
 *   a headless runner driven entirely over the preview channel.
 */
import {createApp} from 'vue';
import PlaygroundPreviewApp from './PlaygroundPreviewApp.vue';
import './preview.css';

const app = createApp(PlaygroundPreviewApp);

// Errors escaping the component tree (async callbacks, watcher explosions in
// user code) must not take the runner down — the boundary around the user
// component owns render-time failures; this is the backstop.
app.config.errorHandler = err => {
  console.error('[playground-preview]', err);
};

app.mount('#app');
