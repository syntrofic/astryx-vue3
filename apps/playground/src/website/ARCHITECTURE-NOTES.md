# Website server-endpoint architecture notes

This SPA is hash-routed for interactive pages, but the pinned upstream docsite
also exposes server endpoints for machines and for the playground preview
iframe. Those endpoints are implemented by
`upstreamServerEndpoints.ts` as Vite middleware in **both** `vite dev` and
`vite preview`. A purely static production host cannot execute middleware, so
only the preview document has a static-build representation.

Machine-consumed URLs deliberately keep the upstream canonical path form
(`/components/Button`, `/docs/theme#...`). They do **not** use the interactive
SPA's `#/...` hash form. The browser search panel is a separate static-safe
implementation: it ranks the same generated snapshot locally and translates the
canonical result hrefs into hash links in `search/cliSearch.ts`.

## Endpoint matrix

| Endpoint | Upstream contract | This implementation | Static production build |
|---|---|---|---|
| `GET /api/search?q=<query>` | `200 application/json`; CLI-ranked search response | Vite middleware, same generated index and ranker | Not possible without a server/function |
| `GET /api/search?warm=1` | `204`, empty body, `Cache-Control: no-store` | Vite middleware | Not possible without a server/function |
| `GET /mcp` | `405`, empty body, `Allow: POST` | Vite middleware | Not possible without a server/function |
| `DELETE /mcp` | `405`, empty body, `Allow: POST` | Vite middleware | Not possible without a server/function |
| `POST /mcp` | One JSON-RPC message to `astryx mcp --docs-only`; JSON response | Vite middleware spawning the pinned CLI | Not possible without a server/function |
| `GET /playground/preview` | `200 text/html; charset=utf-8`; standalone preview iframe document | Vite middleware serving the production-shaped preview document, with a live-document fallback before the first build | Copied at build time to `dist/playground/preview/index.html` |

`HEAD` is treated like `GET` with no body for the search and preview document
endpoints. Other methods are rejected rather than falling through to the SPA.

## `/api/search`

Upstream source: `apps/docsite/src/app/api/search/route.ts` in the pinned tree.

Contract reproduced by the middleware:

- `q` is trimmed. After trimming it must be 1–200 characters; otherwise the
  response is `400 application/json` with
  `{"error":"q must be 1 to 200 characters"}`.
- A valid query returns the upstream shape:
  `{"type":"search","data":{"query":"...","matchCount":N,"results":[...]}}`.
- Results are produced by the vendored pinned CLI ranker
  (`search/vendor/api/search/rankSearchIndex.mjs`) over
  `data/searchIndex.generated.json`. The files are byte-identical snapshots of
  the upstream generated data, so score/order/match count are upstream's.
- The route enrichment is upstream's `searchLinks.mjs` algorithm over
  `data/searchLinks.generated.json`: each result receives canonical `href`,
  plus optional `siteTitle` and `siteCategory`.
- At most 20 results are returned. Successful responses carry
  `Cache-Control: public, max-age=300, s-maxage=86400`.
- Any `warm` parameter (including `warm=1`) runs the warm-up query and returns
  `204` with `Cache-Control: no-store`.

Verified shape example: `GET /api/search?q=button` returns 10,229 bytes in the
current snapshot, begins with the Button exact-name result, uses
`matchCount: 385`, and its first hrefs are canonical paths such as
`/components/Button`.

### Search adaptation gap

A static deployment cannot answer arbitrary query strings. This is intentional:
the interactive SPA does not depend on the endpoint because it already bundles
the same ranker and snapshot. The middleware exists for local development,
`vite preview`, machine clients, and contract verification.

## `/mcp`

Upstream sources: `apps/docsite/src/app/mcp/route.ts` and
`apps/docsite/src/lib/mcpBridge.mjs`.

Contract reproduced by the middleware:

- `GET` and `DELETE` return `405` with an empty body and `Allow: POST`. The
  endpoint keeps no session and opens no event stream.
- `POST` parses the body as one JSON-RPC message.
- A JSON-RPC notification or response returns `202` with no body and starts no
  CLI process.
- Malformed JSON returns `400` with the JSON-RPC parse-error object.
- Any other message is written to one fresh
  `astryx mcp --docs-only` process. The first stdout line is returned verbatim
  as `application/json`. Consequently batch and invalid-message behavior comes
  from the pinned CLI itself. For example, POSTing `{}` returns
  `{"jsonrpc":"2.0","id":null,"error":{"code":-32600,"message":"Invalid request"}}`.
- The child runs with the upstream reduced environment (`PATH`, a temporary
  `HOME`, `NODE_ENV=production`) and is stopped after 55 seconds without an
  answer.

The CLI executable is resolved from the repository's pinned reference install
(`.reference/node_modules/@astryxdesign/cli/...`), with the root
`node_modules/@astryxdesign/cli` path as a fallback. If neither exists, POST
returns the same style of JSON-RPC internal-error response rather than the SPA
shell.

### MCP adaptation gaps

- Static hosting cannot spawn a CLI process; there is no static representation.
- Connect/Node middleware does not expose the Fetch `Request.signal` used by
  upstream, so client-disconnect cancellation is not propagated. The 55-second
  process-group timeout is still enforced.
- The endpoint is only as available as the pinned reference CLI installation.

## `/playground/preview`

Upstream sources: `apps/docsite/src/app/playground/preview/{layout.tsx,page.tsx}`
and the document Next.js emits for that route.

The upstream route returns a standalone bare HTML document (no site chrome)
used as the playground iframe target. In the pinned audit it was 57,931 bytes;
its exact byte count is a Next.js artifact. The equivalent Vite build document
is currently about 49 KB because Vite/Rolldown emits different modulepreload
links and script markup. The semantic contract is the standalone preview
document, not byte equality with Next.js.

Implementation details:

1. `playground-preview.html` remains the live Vite HTML input. In development
   the interactive playground uses `/playground-preview.html` directly so the
   preview runner remains hot-reloadable.
2. The canonical upstream path `/playground/preview` is served by middleware.
   When `dist/playground-preview.html` exists, the middleware serves those
   production-shaped bytes and serves their immutable hashed dependencies from
   `dist/assets/` under `/assets/`. Before the first build it falls back to a
   live `server.transformIndexHtml()` rendering of `playground-preview.html`,
   with the same reset/token CSS layers inlined for first paint (so that
   fallback is still a substantial standalone document, not the SPA shell).
3. At the end of `vite build`, `writeBundle` copies
   `dist/playground-preview.html` byte-for-byte to
   `dist/playground/preview/index.html`. This is the portable static-file
   representation of `/playground/preview` on hosts that resolve directory
   index files.
4. In production the playground shell navigates the iframe to the canonical
   `/playground/preview`. The root `/playground-preview.html` output remains as
   a direct fallback and as the source bytes copied into the directory index.

### Preview adaptation gaps

- A static host must implement the conventional directory-index lookup for
  `/playground/preview` (or an equivalent rewrite to
  `/playground/preview/index.html`). If it does not, deployment configuration
  must add that rewrite; no client-side redirect is used because iframe
  navigation is part of the preview trust boundary.
- The HTML is not byte-identical to upstream's Next.js document. The document
  role, isolation, channel protocol, runner behavior, cache-keyed asset model,
  and noindex/bare-chrome properties are the adaptations that matter.
- In development, the canonical endpoint intentionally prefers the latest
  production-shaped artifact when one exists. Use the direct
  `/playground-preview.html` entry while developing the preview runner itself;
  that is what the interactive playground does.

## Related machine-consumed surfaces

`data/blog-publication.ts` already publishes `/llms.txt`, `/rss.xml`,
`/robots.txt`, `/sitemap.xml`, `/sitemap-pages.json`, and `/blog/<slug>.txt`
both as dev middleware and as emitted static assets. Those are static files in
production, unlike the dynamic search and MCP endpoints above.
