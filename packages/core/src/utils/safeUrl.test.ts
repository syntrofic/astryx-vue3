// Copyright (c) Meta Platforms, Inc. and affiliates.

import {describe, expect, it} from 'vitest';
import {isSafeDestination, isSafeUrl, sanitizeUrl} from './safeUrl';

describe('safeUrl（官方 utils/safeUrl.ts 逐字契约）', () => {
  it('接受普通导航并只做官方归一化（控制字符 + trim）', () => {
    expect(sanitizeUrl('  https://example.com/a  ')).toBe('https://example.com/a');
    expect(sanitizeUrl('/docs?a=1#top')).toBe('/docs?a=1#top');
    expect(sanitizeUrl('\u0001https://example.com/\u007f')).toBe('https://example.com/');
  });

  it('阻断 javascript: / vbscript: / data:text/html（大小写与冒号后空格混淆）', () => {
    for (const url of [
      'javascript:alert(1)',
      '  JAVA\tSCRIPT:alert(1)',
      'vbscript:msgbox(1)',
      'data:text/html,<script>alert(1)</script>',
      'data:   text/html;base64,xx',
    ]) {
      expect(sanitizeUrl(url)).toBeNull();
      expect(isSafeUrl(url)).toBe(false);
    }
  });

  it('不阻断非 html 的 data 媒体类型（共享导航规则；Markdown 的额外 data: 阻断不在此层）', () => {
    expect(isSafeUrl('data:image/png;base64,aaaa')).toBe(true);
  });

  it('isSafeDestination 检查字符串与结构化目的地的 pathname/href/protocol/host', () => {
    expect(isSafeDestination(undefined)).toBe(true);
    expect(isSafeDestination('/safe')).toBe(true);
    expect(isSafeDestination({pathname: '/safe'})).toBe(true);
    expect(isSafeDestination({pathname: 'javascript:alert(1)'})).toBe(false);
    expect(isSafeDestination({href: 'data:text/html,evil'})).toBe(false);
    expect(isSafeDestination({protocol: 'javascript:', host: 'x', pathname: '/y'})).toBe(false);
    expect(isSafeDestination({protocol: 'https', host: 'example.com', pathname: '/y'})).toBe(true);
    expect(isSafeDestination({pathname: 1})).toBe(false);
    expect(isSafeDestination(1)).toBe(false);
  });
});
