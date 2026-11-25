import {inject, type InjectionKey} from 'vue';

export const sandboxPreviewLink: InjectionKey<(path: string) => string> = Symbol('sandboxPreviewLink');

export function useSandboxSceneLink() {
  const decorate = inject(sandboxPreviewLink, (path: string) => path);
  return (href: string) => '#/sandbox' + decorate(href.replace(/\/(?=\?|$)/, ''));
}
