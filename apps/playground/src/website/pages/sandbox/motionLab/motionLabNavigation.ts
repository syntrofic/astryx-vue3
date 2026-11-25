import {defineAsyncComponent, type Component} from 'vue';

const pages: Readonly<Partial<Record<string, Component>>> = {
  'pages/motion-lab': defineAsyncComponent(() => import('../MotionLabOverview.vue')),
  'pages/motion-lab/bugs': defineAsyncComponent(() => import('./MotionBugs.vue')),
  'pages/motion-lab/exit-gap': defineAsyncComponent(() => import('./MotionExitGap.vue')),
  'pages/motion-lab/export': defineAsyncComponent(() => import('./MotionExport.vue')),
  'pages/motion-lab/js-mirror': defineAsyncComponent(() => import('./MotionJsMirror.vue')),
  'pages/motion-lab/library': defineAsyncComponent(() => import('./MotionLibrary.vue')),
  'pages/motion-lab/plan': defineAsyncComponent(() => import('./MotionPlan.vue')),
  'pages/motion-lab/preview-plan': defineAsyncComponent(() => import('./MotionPreviewPlan.vue')),
  'pages/motion-lab/previews': defineAsyncComponent(() => import('./MotionPreviews.vue')),
  'pages/motion-lab/published': defineAsyncComponent(() => import('./MotionPublished.vue')),
  'pages/motion-lab/reduced-motion': defineAsyncComponent(() => import('./MotionReduced.vue')),
  'pages/motion-lab/rubric': defineAsyncComponent(() => import('./MotionRubric.vue')),
  'pages/motion-lab/springs': defineAsyncComponent(() => import('./MotionSprings.vue')),
  'pages/motion-lab/tokens': defineAsyncComponent(() => import('./MotionTokens.vue')),
  'pages/motion-lab/violations': defineAsyncComponent(() => import('./MotionViolations.vue')),
};

function pathWithoutSlashes(href: string): string {
  return (href.split('?', 1)[0] ?? '').replace(/^\/|\/$/g, '');
}

export function motionLabLocalPage(href: string): Component | undefined {
  const slug = pathWithoutSlashes(href);
  return Object.hasOwn(pages, slug) ? pages[slug] : undefined;
}

export function motionLabHref(href: string): string {
  if (!motionLabLocalPage(href)) return `https://astryx.atmeta.com/sandbox${href}`;
  const [pathname, query] = href.split('?', 2);
  return `#/sandbox/${pathWithoutSlashes(pathname ?? '')}${query ? `?${query}` : ''}`;
}

export function sameMotionLabPage(path: string, href: string): boolean {
  return pathWithoutSlashes(path) === pathWithoutSlashes(href);
}
