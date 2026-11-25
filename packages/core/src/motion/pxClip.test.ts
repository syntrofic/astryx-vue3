import {describe, expect, it} from 'vitest';

/**
 * 校验 `pxClip` 的内联轴映射与官方 `edgeClip` 的索引逻辑一致：
 * 官方 `index = block-start→0, block-end→2, (edge==='inline-end')!==rtl ? 1(右) : 3(左)`。
 * inset(top right bottom left)：索引 1 = 右侧，3 = 左侧。
 */
import {__testPxClip as pxClip} from './animatedLayout';

describe('pxClip inline axis mapping', () => {
  it('LTR inline-start hides left (inset 4th value)', () => {
    expect(pxClip('inline-start', 10, false)).toBe('inset(0 0 0 10px)');
  });
  it('LTR inline-end hides right (inset 2nd value)', () => {
    expect(pxClip('inline-end', 10, false)).toBe('inset(0 10px 0 0)');
  });
  it('RTL mirrors both', () => {
    expect(pxClip('inline-start', 10, true)).toBe('inset(0 10px 0 0)');
    expect(pxClip('inline-end', 10, true)).toBe('inset(0 0 0 10px)');
  });
  it('block axis unaffected', () => {
    expect(pxClip('block-start', 10, false)).toBe('inset(10px 0 0 0)');
    expect(pxClip('block-end', 10, false)).toBe('inset(0 0 10px 0)');
  });
});
