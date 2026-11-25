// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/utils/safeUrl.ts

/**
 * @file safeUrl.ts
 * @output sanitizeUrl / isSafeUrl / isSafeDestination —— 共享的阻断 scheme 决策
 * @position 核心导航策略。
 *
 * TEMP-PENDING utils/safeUrl port：`packages/core/src/utils/` 当前由 Lead/Tier 0
 * 维护且禁止修改，本文件是逐字移植的最小副本。Tier 0 的 `utils/safeUrl.ts`
 * 就位后删除本文件并改为从 utils 导入（Link / useLinkComponent 共用）。
 */

function normalizeUrl(url: string): string {
  // inspect schemes without browser-ignored controls
  return url.replace(/[\x00-\x1f\x7f]/g, '').trim();
}

/**
 * The form a URL's scheme is compared in: lowercase, and without the spaces
 * after the scheme's colon, which a data URL's media type ignores.
 */
function comparableUrl(normalized: string): string {
  return normalized.toLowerCase().replace(/^([a-z][a-z\d+.-]*:) +/, '$1');
}

/** Return a normalized navigation URL, or null for a blocked scheme. */
export function sanitizeUrl(url: string): string | null {
  const normalized = normalizeUrl(url);
  const lower = comparableUrl(normalized);
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('vbscript:') ||
    lower.startsWith('data:text/html')
  ) {
    return null;
  }
  return normalized;
}

/** Inspect a navigation string without changing the value used by its sink. */
export function isSafeUrl(url: string): boolean {
  return sanitizeUrl(url) !== null;
}

/**
 * Inspect router paths/objects and URL instances without serializing or
 * replacing the object handed to the router. Absent destinations remain absent.
 */
export function isSafeDestination(destination: unknown): boolean {
  if (destination == null) {
    return true;
  }
  if (typeof destination === 'string') {
    return isSafeUrl(destination);
  }
  if (typeof destination !== 'object') {
    return false;
  }

  const {pathname, href, protocol, host, hostname} = destination as {
    pathname?: unknown;
    href?: unknown;
    protocol?: unknown;
    host?: unknown;
    hostname?: unknown;
  };
  for (const field of [pathname, href, protocol, host, hostname]) {
    if (field != null && typeof field !== 'string') {
      return false;
    }
  }
  if (typeof pathname === 'string' && !isSafeUrl(pathname)) {
    return false;
  }
  if (typeof href === 'string' && !isSafeUrl(href)) {
    return false;
  }
  if (typeof protocol === 'string' && protocol !== '') {
    const normalizedProtocol = normalizeUrl(protocol);
    const prefix = normalizedProtocol.endsWith(':')
      ? normalizedProtocol
      : `${normalizedProtocol}:`;
    if (!isSafeUrl(prefix)) {
      return false;
    }
    const body = (host || hostname || '') as string;
    const path = typeof pathname === 'string' ? pathname : '';
    if (!isSafeUrl(`${prefix}${body}${path}`)) {
      return false;
    }
  }
  return true;
}
