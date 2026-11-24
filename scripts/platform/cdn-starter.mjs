import { readFile } from 'node:fs/promises'

export async function cdnStarter() {
  const styles = await Promise.all(['astryx/neutral.css', 'tokens.css', 'components.css', 'astryx/neutral-parts.css'].map(file =>
    readFile(new URL('../../src/styles/' + file, import.meta.url), 'utf8')))
  return `<!doctype html>
<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. and affiliates. MIT. -->
<html lang="en" data-sy-theme="system">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Syntrofic UI · CDN starter</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700&display=swap">
  <style>
    @layer syntrofic.tokens, syntrofic.components;
    ${styles.join('\n')}
    body { margin: 0; background: var(--sy-canvas); color: var(--sy-text); font-family: var(--sy-font); }
    main { padding: var(--sy-space-6); }
    article { max-width: 480px; }
    .sy-card__body { display: grid; justify-items: start; gap: var(--sy-space-3); }
    h1, p { margin: 0; }
    h1 { font: var(--sy-astryx-text-heading-1-weight) var(--sy-astryx-text-heading-1-size) / var(--sy-astryx-text-heading-1-leading) var(--sy-font-heading, var(--sy-astryx-font-family-heading)); }
    #app:empty::after { content: 'Loading…'; display: block; padding: var(--sy-space-6); color: var(--sy-text-muted); }
  </style>
</head>
<body>
  <div id="app"></div>
  <script type="module">
    import('https://cdn.jsdelivr.net/npm/vue@3.5.45/dist/vue.esm-browser.prod.js').then(({ createApp, h }) => {
      createApp({
        render: () => h('main', [h('article', { class: 'sy-card', 'data-elevation': 'low' }, [
          h('div', { class: 'sy-card__body' }, [
            h('h1', 'Hello from a CDN'),
            h('p', 'No bundler, no install, no build step.'),
            h('button', { class: 'sy-button', type: 'button', 'data-variant': 'primary' }, 'Try me'),
          ]),
        ])]),
      }).mount('#app')
    }).catch(() => {
      const error = document.createElement('p')
      error.setAttribute('role', 'alert')
      error.textContent = 'The example could not load. Refresh the page to try again.'
      document.querySelector('#app').replaceChildren(error)
    })
  </script>
</body>
</html>
`
}
