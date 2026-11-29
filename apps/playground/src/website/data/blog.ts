import snapshot from './blog.generated.json';
import {COMPONENTS} from './components';
import {TEMPLATES} from './templates';
import {componentSection, templateSection} from '../router';

export interface BlogPost {
  slug: string;
  title: string;
  description: string;
  dek: string | null;
  date: string;
  updatedAt: string | null;
  type: string;
  authors: string[];
  tags: string[];
  draft: boolean;
  coverImage: string | null;
  coverAlt: string | null;
  releasePackage: string | null;
  relatedDocs: Array<{title: string; href: string}> | null;
  readingTimeMinutes: number;
  body: string;
}

export const BLOG_POSTS: BlogPost[] = snapshot.posts;
export const BLOG_TYPES = [
  ['update', 'Update'], ['guide', 'Guide'], ['design', 'Design'],
  ['story', 'Story'], ['perspective', 'Perspective'], ['engineering', 'Engineering'],
] as const;
export const blogTypeLabel = (type: string): string => BLOG_TYPES.find(([value]) => value === type)?.[1] ?? type;
export const blogPath = (slug: string): string => `/blog/${slug}`;
export const blogPublicPath = (path: string): string => `${import.meta.env.BASE_URL}${path}`;
const components = new Set(COMPONENTS.flatMap(group => group.components.map(component => component.name)));
const templates = new Map(TEMPLATES.map(template => [template.id, template.id]));
const official = 'https://astryx.atmeta.com';

const authorProfiles: Readonly<Record<string, {name: string; github: string; role?: string}>> = {
  cvkxx: {name: 'Catherine', github: 'cvkxx', role: 'Design'},
  cixzhang: {name: 'Cindy', github: 'cixzhang', role: 'Engineering'},
  josephfarina: {name: 'Joey', github: 'josephfarina', role: 'Engineering'},
  liya: {name: 'Liya', github: 'liyalabubu'},
  ernest: {name: 'Ernest', github: 'ernestt'},
  nynexman4464: {name: 'Alex', github: 'nynexman4464', role: 'Engineering'},
  potatowagon: {name: 'Sherry', github: 'potatowagon'},
};
const localAvatars: Readonly<Record<string, string>> = {
  cvkxx: blogPublicPath('website/blog/author-catherine.png'),
  liya: blogPublicPath('website/blog/author-liya.png'),
};
export function blogAuthor(key: string) {
  if (key === 'team') return {name: 'Astryx team', avatar: blogPublicPath('website/blog/astryx-team.png'), href: 'https://github.com/meta/astryx', role: undefined};
  const profile: {name: string; github: string; role?: string} =
    authorProfiles[key] ?? {name: key, github: key};
  const href = `https://github.com/${profile.github}`;
  return {...profile, href, avatar: localAvatars[key] ?? `${href}.png?size=128`};
}

const dateFormat = new Intl.DateTimeFormat('en-US', {dateStyle: 'medium', timeZone: 'UTC'});
export const blogDate = (date: string): string => dateFormat.format(new Date(date));
export const blogRelease = (title: string): string | undefined => /^Astryx v(\d+\.\d+\.\d+)(?=:|\s|$)/.exec(title)?.[1];

export function blogImage(path: string, mode: 'light' | 'dark'): string {
  const images: Readonly<Record<string, string>> = snapshot.assets;
  const dark: Readonly<Record<string, string>> = snapshot.darkAssets;
  const asset = (mode === 'dark' ? dark[path] : undefined) ?? images[path];
  if (asset) return blogPublicPath(`website/blog/${asset}`);
  return path.startsWith('/') ? official + path : path;
}

export function blogLink(url: string, slug: string): string {
  if (url.startsWith('#')) return `#${blogPath(slug)}${url}`;
  if (!url.startsWith('/') || url.startsWith('//')) return url;
  const component = /^\/components\/([^/#?]+)$/.exec(url)?.[1];
  if (component && components.has(component)) return `#/components#${componentSection(component)}`;
  const templateName = /^\/templates\/([^/#?]+)$/.exec(url)?.[1];
  const template = templateName && templates.get(templateName);
  if (template) return `#/templates#${templateSection(template)}`;
  if (/^\/(?:blog(?:\/[^/.#?]+)?|docs\/[^?#]+|components|templates|themes|community|changelog)(?:#.*)?$/.test(url)) {
    return `#${url}`;
  }
  return official + url;
}

export function blogMarkdown(markdown: string, slug: string, mode: 'light' | 'dark'): string {
  const segment = /(```[\s\S]*?```|`[^`]+?`)|(!?\[[^\]]*?\]\()([^\s)]+)(\))/g;
  return markdown.replace(segment, (_match, code: string | undefined, prefix: string, url: string, suffix: string) => {
    if (code) return code;
    const href = prefix.startsWith('!') ? blogImage(url, mode) : blogLink(url, slug);
    return prefix + href + suffix;
  });
}
