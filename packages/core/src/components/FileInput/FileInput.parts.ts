// Copyright (c) Meta Platforms, Inc. and affiliates.
// File validation ported from Astryx 0.7.17 FileInput.tsx.

import type {TranslatorFn} from '../../i18n';
import {formatFileSize, formatList} from './FileInput.format';

/**
 * 官方 `validateFiles`：按 accept / maxSize / maxFiles 逐层过滤并收集错误文案。
 * 返回有效文件与错误消息数组（顺序与官方一致：类型 → 大小 → 数量）。
 */
export function validateFiles(
  files: File[],
  accept: string | undefined,
  maxSize: number | undefined,
  maxFiles: number | undefined,
  isMultiple: boolean,
  t: TranslatorFn,
): {valid: File[]; errors: string[]} {
  const errors: string[] = [];
  let valid = files;

  if (accept) {
    const acceptedTypes = accept.split(',').map(s => s.trim().toLowerCase());
    valid = valid.filter(file => {
      const matches = acceptedTypes.some(type => {
        if (type.startsWith('.')) {
          return file.name.toLowerCase().endsWith(type);
        }
        if (type.endsWith('/*')) {
          return file.type.startsWith(type.slice(0, -1));
        }
        return file.type.toLowerCase() === type;
      });
      if (!matches) {
        errors.push(
          t('@astryx.fileInput.errorInvalidType', {fileName: file.name}),
        );
      }
      return matches;
    });
  }

  if (maxSize != null) {
    valid = valid.filter(file => {
      if (file.size > maxSize) {
        errors.push(
          t('@astryx.fileInput.errorMaxSize', {
            fileName: file.name,
            maxSize: formatFileSize(maxSize, t),
          }),
        );
        return false;
      }
      return true;
    });
  }

  if (isMultiple && maxFiles != null && valid.length > maxFiles) {
    errors.push(t('@astryx.fileInput.errorMaxFiles', {maxFiles}));
    valid = valid.slice(0, maxFiles);
  }

  return {valid, errors};
}

/** 官方 `formatList`：错误文案按 narrow conjunction 合并为一条状态消息（locale 来自 Provider）。 */
export function joinErrorMessages(
  errors: readonly string[],
  locale = 'en',
): string {
  return formatList(errors, locale);
}

/** 官方 `mergeProps` 之外的自用工具：拼 aria id 列表（去空、去重）。 */
export function joinIDs(...values: (string | null | undefined | false)[]): string | undefined {
  const ids = values
    .flatMap(value => (typeof value === 'string' ? value.trim().split(/\s+/) : []))
    .filter(Boolean);
  if (ids.length === 0) return undefined;
  return Array.from(new Set(ids)).join(' ');
}
