/**
 * Static contributor-wall snapshot for the hash-routed docsite.
 *
 * The upstream page fetches GitHub at request time. This replication is fully
 * static, so the first twelve contributor avatars are embedded instead; there
 * is deliberately no random/Unsplash fallback. Live upstream DOM evidence used
 * avatar IDs 3582514, 64865235, 239676, in/29110, 682132, 45975811, 1260305,
 * 61107289, 52351095, 125307910, 24259636, and 268945886 — the first twelve
 * facebook/stylex contributors. This confirms the pinned upstream source's
 * facebook/stylex stand-in despite the integration punchlist's meta/astryx
 * expectation; upstream ground truth wins for strict fidelity.
 */
export interface CommunityContributor {
  login: string;
  avatarUrl: string;
}

export const COMMUNITY_CONTRIBUTORS: readonly CommunityContributor[] = [
  {login: 'nmn', avatarUrl: 'https://avatars.githubusercontent.com/u/3582514?v=4'},
  {login: 'mellyeliu', avatarUrl: 'https://avatars.githubusercontent.com/u/64865235?v=4'},
  {login: 'necolas', avatarUrl: 'https://avatars.githubusercontent.com/u/239676?v=4'},
  {login: 'dependabot[bot]', avatarUrl: 'https://avatars.githubusercontent.com/in/29110?v=4'},
  {login: 'henryqdineen', avatarUrl: 'https://avatars.githubusercontent.com/u/682132?v=4'},
  {login: 'nedjulius', avatarUrl: 'https://avatars.githubusercontent.com/u/45975811?v=4'},
  {login: 'skovhus', avatarUrl: 'https://avatars.githubusercontent.com/u/1260305?v=4'},
  {login: 'Prakshal-Jain', avatarUrl: 'https://avatars.githubusercontent.com/u/61107289?v=4'},
  {login: 'nonzzz', avatarUrl: 'https://avatars.githubusercontent.com/u/52351095?v=4'},
  {login: 'dwei-figma', avatarUrl: 'https://avatars.githubusercontent.com/u/125307910?v=4'},
  {login: 'Jta26', avatarUrl: 'https://avatars.githubusercontent.com/u/24259636?v=4'},
  {login: 'chunw-meta', avatarUrl: 'https://avatars.githubusercontent.com/u/268945886?v=4'},
];

function sizedAvatar(url: string, cssPixels: number, density: number): string {
  const parsed = new URL(url);
  parsed.searchParams.delete('s');
  parsed.searchParams.set('s', String(Math.ceil(cssPixels * density)));
  return parsed.href;
}

/** Match upstream githubAvatarImage(url, 48): 2x src plus explicit 1x/2x srcset. */
export function communityAvatarImage(url: string): {src: string; srcset: string} {
  const once = sizedAvatar(url, 48, 1);
  const twice = sizedAvatar(url, 48, 2);
  return {src: twice, srcset: `${once} 1x, ${twice} 2x`};
}
