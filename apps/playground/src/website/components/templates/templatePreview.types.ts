// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file templatePreview.types.ts
 * @output TemplatePreviewItem — the preview dialog's item contract.
 * @position Shared types for the templates gallery preview chrome.
 *   (Upstream declares this interface inside TemplatePreviewDialog.tsx; Vue
 *   SFC `<script setup>` cannot export types, so it lives in its own module.)
 */
export interface TemplatePreviewItem {
  slug: string;
  name: string;
  description?: string;
  category?: string;
}
