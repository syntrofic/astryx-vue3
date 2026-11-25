// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * resolve 单元测试：locale 链、override > catalog > english 的查找顺序、
 * 缺失 key 的 warnOnce 回退，以及 values 提供时的 ICU 格式化。
 */

import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {getResolve, resolveLocaleChain, __resetForTests} from './resolve';

beforeEach(() => {
  __resetForTests();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('resolveLocaleChain', () => {
  it('从最具体到最宽松展开 BCP 47 tag', () => {
    expect(resolveLocaleChain('pt-BR')).toEqual(['pt-BR', 'pt']);
    expect(resolveLocaleChain('zh-Hans-CN')).toEqual(['zh-Hans-CN', 'zh-Hans', 'zh']);
    expect(resolveLocaleChain('en')).toEqual(['en']);
  });

  it('通过 Intl.Locale.baseName 规范化大小写', () => {
    expect(resolveLocaleChain('pt-br')).toEqual(['pt-BR', 'pt']);
  });

  it('非法 tag 回退为原字符串（不抛错）', () => {
    expect(resolveLocaleChain('not a locale!!')).toEqual(['not a locale!!']);
  });
});

describe('getResolve — 查找顺序', () => {
  const messages = {
    pt: {'@astryx.selector.placeholder': 'Selecionar…'},
    'pt-BR': {'@astryx.pagination.next': 'Próxima página'},
  };

  it('精确 locale 的 catalog 命中', () => {
    const translate = getResolve('pt-BR', messages);
    expect(translate('@astryx.pagination.next', undefined)).toBe('Próxima página');
  });

  it('区域 locale 回退到父语言 catalog', () => {
    const translate = getResolve('pt-BR', messages);
    expect(translate('@astryx.selector.placeholder', undefined)).toBe('Selecionar…');
  });

  it('override 优先于 catalog（精确 locale 与父 locale 都适用）', () => {
    const translate = getResolve('pt-BR', messages, {
      'pt-BR': {'@astryx.pagination.next': 'Avançar'},
      pt: {'@astryx.selector.placeholder': 'Escolher…'},
    });
    expect(translate('@astryx.pagination.next', undefined)).toBe('Avançar');
    expect(translate('@astryx.selector.placeholder', undefined)).toBe('Escolher…');
  });

  it('catalog 缺 key 时回退到传入的 shipped English', () => {
    const translate = getResolve('pt-BR', messages, undefined, {
      '@astryx.pagination.next': 'Go to next page',
      '@astryx.pagination.first': 'Go to first page',
    });
    // catalog 命中优先于 english
    expect(translate('@astryx.pagination.next', undefined)).toBe('Próxima página');
    // catalog 未命中的 key 用 english
    expect(translate('@astryx.pagination.first', undefined)).toBe('Go to first page');
  });

  it('rich catalog（{defaultMessage}）与 runtime catalog 都接受', () => {
    const rich = {
      'fr-FR': {
        '@astryx.pagination.next': {defaultMessage: 'Aller à la page suivante'},
      },
    };
    expect(getResolve('fr-FR', rich)('@astryx.pagination.next', undefined)).toBe(
      'Aller à la page suivante',
    );
  });

  it('所有来源都缺失时返回 key，并只 warnOnce 一次', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const translate = getResolve('xx-YY', {}, undefined, {});
    expect(translate('@astryx.missing.key', undefined)).toBe('@astryx.missing.key');
    expect(translate('@astryx.missing.key', undefined)).toBe('@astryx.missing.key');
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain('@astryx.missing.key');
  });
});

describe('getResolve — 格式化', () => {
  it('values 为 undefined 时返回原始模板（不做 ICU 解析）', () => {
    const translate = getResolve('en', {
      en: {'@astryx.pagination.previousBy': 'Go back {step, number} {step, plural, one {page} other {pages}}'},
    });
    expect(translate('@astryx.pagination.previousBy', undefined)).toBe(
      'Go back {step, number} {step, plural, one {page} other {pages}}',
    );
  });

  it('values 提供时格式化 ICU（number + plural）', () => {
    const translate = getResolve('en', {
      en: {'@astryx.pagination.previousBy': 'Go back {step, number} {step, plural, one {page} other {pages}}'},
    });
    expect(translate('@astryx.pagination.previousBy', {step: 1})).toBe('Go back 1 page');
    expect(translate('@astryx.pagination.previousBy', {step: 3})).toBe('Go back 3 pages');
  });

  it('override 的值同样走 ICU 格式化', () => {
    const translate = getResolve('en', {}, {
      en: {'@astryx.pagination.previousBy': 'Back {step, plural, one {# page} other {# pages}}'},
    });
    expect(translate('@astryx.pagination.previousBy', {step: 2})).toBe('Back 2 pages');
  });
});
