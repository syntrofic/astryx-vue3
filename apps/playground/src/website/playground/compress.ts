// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 apps/docsite/src/lib/compress.ts。

/**
 * @file compress.ts
 * @input Raw playground source code (string)
 * @output URL-safe compressed string (base64url-encoded deflate)
 * @position website/playground — share-URL encoding for the playground.
 *
 * Uses fflate (deflate level 9 + base64url), byte-compatible with upstream's
 * format, so a `#code=` URL produced by the upstream docsite decodes here and
 * vice versa.
 *
 * Divergence (documented): upstream additionally falls back to lz-string for
 * legacy URLs shared before the fflate migration. This replication is a new
 * product with no legacy URLs in the wild, and lz-string is not in the
 * dependency tree, so the legacy decode path is intentionally omitted.
 */

import {deflateSync, inflateSync} from 'fflate';

/**
 * Compress source code to a URL-safe string (base64url-encoded deflate).
 */
export function compressCode(code: string): string {
  const encoded = new TextEncoder().encode(code);
  const deflated = deflateSync(encoded, {level: 9});
  return bufferToBase64Url(deflated);
}

/**
 * Decompress a URL param back to source code, or null when the payload is
 * not valid deflate/base64url.
 */
export function decompressCode(compressed: string): string | null {
  try {
    const bytes = base64UrlToBuffer(compressed);
    const inflated = inflateSync(bytes);
    return new TextDecoder().decode(inflated);
  } catch {
    return null;
  }
}

function bufferToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function base64UrlToBuffer(str: string): Uint8Array {
  const base64 = str.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}
