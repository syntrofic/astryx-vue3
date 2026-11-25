// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Link/computeTargetAndRel.ts

const BLANK_TARGET_REL_TOKENS = ['noopener', 'noreferrer'] as const;

export function computeTargetAndRel(
  target: string | undefined,
  rel: string | undefined,
): {rel: string | undefined; target: string | undefined} {
  if (target !== '_blank') {
    return {target, rel};
  }

  const tokens = rel?.split(/\s+/).filter(Boolean) ?? [];
  for (const token of BLANK_TARGET_REL_TOKENS) {
    if (!tokens.includes(token)) {
      tokens.push(token);
    }
  }

  return {target, rel: tokens.join(' ')};
}
