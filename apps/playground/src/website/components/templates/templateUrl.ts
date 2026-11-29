// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue replication of apps/docsite/src/components/templatePreviewUrl.ts + playgroundLink.ts.

/**
 * @file templateUrl.ts
 * @input Template slug + the current hash-route path/query.
 * @output URL builders for the template preview dialog state and playground deep links.
 * @position Shared navigation helpers for the website templates gallery.
 *
 * Hash-query adaptation (documented mapping): the upstream docsite serves real
 * URLs, this replication is hash-routed, so the query string lives INSIDE the
 * hash fragment, after the route path:
 * - upstream `/templates?preview=<slug>`    ↔ here `#/templates?preview=<slug>`
 * - upstream `/templates/<slug>` (redirect) ↔ here `#/templates/<slug>`
 * - upstream `/playground?template=<slug>`  ↔ here `#/playground?template=<slug>`
 * The router (`website/router.ts`) exposes the in-hash query string as
 * `ResolvedRoute.query`, which is what these helpers read and write.
 */

/** Upstream `buildTemplatePreviewHref` — set or delete the `preview` param. */
export function buildTemplatePreviewHref(
  pathname: string,
  search: string,
  slug: string | null,
): string {
  const params = new URLSearchParams(search);
  if (slug == null) {
    params.delete('preview');
  } else {
    params.set('preview', slug);
  }
  const query = params.toString();
  return `${pathname}${query ? `?${query}` : ''}`;
}

/**
 * Upstream `buildTemplatePlaygroundHref` — link the playground at a generated
 * page template by slug. Hash-routed form of upstream `/playground?template=…`.
 * The anchor `href` carries the `#` prefix; router paths never do.
 */
export function buildTemplatePlaygroundHref(slug: string): string {
  return `#/playground?template=${encodeURIComponent(slug)}`;
}

