#!/usr/bin/env node
// Convenience wrapper for the browser acceptance smoke subset.
process.argv.splice(2, 0, '--smoke');
await import('./parity/browser-acceptance.mjs');
