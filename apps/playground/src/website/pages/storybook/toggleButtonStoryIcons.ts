// Glyphs from Heroicons v2.2.0 (MIT; see templates/shared/LICENSE.heroicons).
import {defineComponent, h} from 'vue';

function glyph(name: string, attrs: Record<string, string>, nodes: [string, Record<string, string>][]) {
  return defineComponent({name, setup: () => () => h('svg', attrs, nodes.map(([tag, props]) => h(tag, props)))});
}

export const BoldIcon = glyph('BoldIcon', {"fill": "none", "viewBox": "0 0 24 24", "stroke-width": "1.5", "stroke": "currentColor", "aria-hidden": "true", "data-slot": "icon"}, [
  ["path", {"stroke-linejoin": "round", "d": "M6.75 3.744h-.753v8.25h7.125a4.125 4.125 0 0 0 0-8.25H6.75Zm0 0v.38m0 16.122h6.747a4.5 4.5 0 0 0 0-9.001h-7.5v9h.753Zm0 0v-.37m0-15.751h6a3.75 3.75 0 1 1 0 7.5h-6m0-7.5v7.5m0 0v8.25m0-8.25h6.375a4.125 4.125 0 0 1 0 8.25H6.75m.747-15.38h4.875a3.375 3.375 0 0 1 0 6.75H7.497v-6.75Zm0 7.5h5.25a3.75 3.75 0 0 1 0 7.5h-5.25v-7.5Z"}],
]);

export const ItalicIcon = glyph('ItalicIcon', {"fill": "none", "viewBox": "0 0 24 24", "stroke-width": "1.5", "stroke": "currentColor", "aria-hidden": "true", "data-slot": "icon"}, [
  ["path", {"stroke-linecap": "round", "stroke-linejoin": "round", "d": "M5.248 20.246H9.05m0 0h3.696m-3.696 0 5.893-16.502m0 0h-3.697m3.697 0h3.803"}],
]);

export const UnderlineIcon = glyph('UnderlineIcon', {"fill": "none", "viewBox": "0 0 24 24", "stroke-width": "1.5", "stroke": "currentColor", "aria-hidden": "true", "data-slot": "icon"}, [
  ["path", {"stroke-linecap": "round", "stroke-linejoin": "round", "d": "M17.995 3.744v7.5a6 6 0 1 1-12 0v-7.5m-2.25 16.502h16.5"}],
]);

export const StrikethroughIcon = glyph('StrikethroughIcon', {"fill": "none", "viewBox": "0 0 24 24", "stroke-width": "1.5", "stroke": "currentColor", "aria-hidden": "true", "data-slot": "icon"}, [
  ["path", {"stroke-linecap": "round", "stroke-linejoin": "round", "d": "M12 12a8.912 8.912 0 0 1-.318-.079c-1.585-.424-2.904-1.247-3.76-2.236-.873-1.009-1.265-2.19-.968-3.301.59-2.2 3.663-3.29 6.863-2.432A8.186 8.186 0 0 1 16.5 5.21M6.42 17.81c.857.99 2.176 1.812 3.761 2.237 3.2.858 6.274-.23 6.863-2.431.233-.868.044-1.779-.465-2.617M3.75 12h16.5"}],
]);

export const ListBulletIcon = glyph('ListBulletIcon', {"fill": "none", "viewBox": "0 0 24 24", "stroke-width": "1.5", "stroke": "currentColor", "aria-hidden": "true", "data-slot": "icon"}, [
  ["path", {"stroke-linecap": "round", "stroke-linejoin": "round", "d": "M8.25 6.75h12M8.25 12h12m-12 5.25h12M3.75 6.75h.007v.008H3.75V6.75Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0ZM3.75 12h.007v.008H3.75V12Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm-.375 5.25h.007v.008H3.75v-.008Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z"}],
]);

export const Squares2X2Icon = glyph('Squares2X2Icon', {"fill": "none", "viewBox": "0 0 24 24", "stroke-width": "1.5", "stroke": "currentColor", "aria-hidden": "true", "data-slot": "icon"}, [
  ["path", {"stroke-linecap": "round", "stroke-linejoin": "round", "d": "M3.75 6A2.25 2.25 0 0 1 6 3.75h2.25A2.25 2.25 0 0 1 10.5 6v2.25a2.25 2.25 0 0 1-2.25 2.25H6a2.25 2.25 0 0 1-2.25-2.25V6ZM3.75 15.75A2.25 2.25 0 0 1 6 13.5h2.25a2.25 2.25 0 0 1 2.25 2.25V18a2.25 2.25 0 0 1-2.25 2.25H6A2.25 2.25 0 0 1 3.75 18v-2.25ZM13.5 6a2.25 2.25 0 0 1 2.25-2.25H18A2.25 2.25 0 0 1 20.25 6v2.25A2.25 2.25 0 0 1 18 10.5h-2.25a2.25 2.25 0 0 1-2.25-2.25V6ZM13.5 15.75a2.25 2.25 0 0 1 2.25-2.25H18a2.25 2.25 0 0 1 2.25 2.25V18A2.25 2.25 0 0 1 18 20.25h-2.25A2.25 2.25 0 0 1 13.5 18v-2.25Z"}],
]);

export const StarIcon = glyph('StarIcon', {"fill": "none", "viewBox": "0 0 24 24", "stroke-width": "1.5", "stroke": "currentColor", "aria-hidden": "true", "data-slot": "icon"}, [
  ["path", {"stroke-linecap": "round", "stroke-linejoin": "round", "d": "M11.48 3.499a.562.562 0 0 1 1.04 0l2.125 5.111a.563.563 0 0 0 .475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 0 0-.182.557l1.285 5.385a.562.562 0 0 1-.84.61l-4.725-2.885a.562.562 0 0 0-.586 0L6.982 20.54a.562.562 0 0 1-.84-.61l1.285-5.386a.562.562 0 0 0-.182-.557l-4.204-3.602a.562.562 0 0 1 .321-.988l5.518-.442a.563.563 0 0 0 .475-.345L11.48 3.5Z"}],
]);

export const BookmarkIcon = glyph('BookmarkIcon', {"fill": "none", "viewBox": "0 0 24 24", "stroke-width": "1.5", "stroke": "currentColor", "aria-hidden": "true", "data-slot": "icon"}, [
  ["path", {"stroke-linecap": "round", "stroke-linejoin": "round", "d": "M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0 1 11.186 0Z"}],
]);

export const BellSlashIcon = glyph('BellSlashIcon', {"fill": "none", "viewBox": "0 0 24 24", "stroke-width": "1.5", "stroke": "currentColor", "aria-hidden": "true", "data-slot": "icon"}, [
  ["path", {"stroke-linecap": "round", "stroke-linejoin": "round", "d": "M9.143 17.082a24.248 24.248 0 0 0 3.844.148m-3.844-.148a23.856 23.856 0 0 1-5.455-1.31 8.964 8.964 0 0 0 2.3-5.542m3.155 6.852a3 3 0 0 0 5.667 1.97m1.965-2.277L21 21m-4.225-4.225a23.81 23.81 0 0 0 3.536-1.003A8.967 8.967 0 0 1 18 9.75V9A6 6 0 0 0 6.53 6.53m10.245 10.245L6.53 6.53M3 3l3.53 3.53"}],
]);

export const HeartIcon = glyph('HeartIcon', {"fill": "none", "viewBox": "0 0 24 24", "stroke-width": "1.5", "stroke": "currentColor", "aria-hidden": "true", "data-slot": "icon"}, [
  ["path", {"stroke-linecap": "round", "stroke-linejoin": "round", "d": "M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z"}],
]);

export const StarIconSolid = glyph('StarIconSolid', {"viewBox": "0 0 24 24", "fill": "currentColor", "aria-hidden": "true", "data-slot": "icon"}, [
  ["path", {"fill-rule": "evenodd", "d": "M10.788 3.21c.448-1.077 1.976-1.077 2.424 0l2.082 5.006 5.404.434c1.164.093 1.636 1.545.749 2.305l-4.117 3.527 1.257 5.273c.271 1.136-.964 2.033-1.96 1.425L12 18.354 7.373 21.18c-.996.608-2.231-.29-1.96-1.425l1.257-5.273-4.117-3.527c-.887-.76-.415-2.212.749-2.305l5.404-.434 2.082-5.005Z", "clip-rule": "evenodd"}],
]);

export const BookmarkIconSolid = glyph('BookmarkIconSolid', {"viewBox": "0 0 24 24", "fill": "currentColor", "aria-hidden": "true", "data-slot": "icon"}, [
  ["path", {"fill-rule": "evenodd", "d": "M6.32 2.577a49.255 49.255 0 0 1 11.36 0c1.497.174 2.57 1.46 2.57 2.93V21a.75.75 0 0 1-1.085.67L12 18.089l-7.165 3.583A.75.75 0 0 1 3.75 21V5.507c0-1.47 1.073-2.756 2.57-2.93Z", "clip-rule": "evenodd"}],
]);

export const HeartIconSolid = glyph('HeartIconSolid', {"viewBox": "0 0 24 24", "fill": "currentColor", "aria-hidden": "true", "data-slot": "icon"}, [
  ["path", {"d": "m11.645 20.91-.007-.003-.022-.012a15.247 15.247 0 0 1-.383-.218 25.18 25.18 0 0 1-4.244-3.17C4.688 15.36 2.25 12.174 2.25 8.25 2.25 5.322 4.714 3 7.688 3A5.5 5.5 0 0 1 12 5.052 5.5 5.5 0 0 1 16.313 3c2.973 0 5.437 2.322 5.437 5.25 0 3.925-2.438 7.111-4.739 9.256a25.175 25.175 0 0 1-4.244 3.17 15.247 15.247 0 0 1-.383.219l-.022.012-.007.004-.003.001a.752.752 0 0 1-.704 0l-.003-.001Z"}],
]);

export const BoldIconSolid = glyph('BoldIconSolid', {"viewBox": "0 0 24 24", "fill": "currentColor", "aria-hidden": "true", "data-slot": "icon"}, [
  ["path", {"fill-rule": "evenodd", "d": "M5.246 3.744a.75.75 0 0 1 .75-.75h7.125a4.875 4.875 0 0 1 3.346 8.422 5.25 5.25 0 0 1-2.97 9.58h-7.5a.75.75 0 0 1-.75-.75V3.744Zm7.125 6.75a2.625 2.625 0 0 0 0-5.25H8.246v5.25h4.125Zm-4.125 2.251v6h4.5a3 3 0 0 0 0-6h-4.5Z", "clip-rule": "evenodd"}],
]);

export const ItalicIconSolid = glyph('ItalicIconSolid', {"viewBox": "0 0 24 24", "fill": "currentColor", "aria-hidden": "true", "data-slot": "icon"}, [
  ["path", {"fill-rule": "evenodd", "d": "M10.497 3.744a.75.75 0 0 1 .75-.75h7.5a.75.75 0 0 1 0 1.5h-3.275l-5.357 15.002h2.632a.75.75 0 1 1 0 1.5h-7.5a.75.75 0 1 1 0-1.5h3.275l5.357-15.002h-2.632a.75.75 0 0 1-.75-.75Z", "clip-rule": "evenodd"}],
]);

export const UnderlineIconSolid = glyph('UnderlineIconSolid', {"viewBox": "0 0 24 24", "fill": "currentColor", "aria-hidden": "true", "data-slot": "icon"}, [
  ["path", {"fill-rule": "evenodd", "d": "M5.995 2.994a.75.75 0 0 1 .75.75v7.5a5.25 5.25 0 1 0 10.5 0v-7.5a.75.75 0 0 1 1.5 0v7.5a6.75 6.75 0 1 1-13.5 0v-7.5a.75.75 0 0 1 .75-.75Zm-3 17.252a.75.75 0 0 1 .75-.75h16.5a.75.75 0 0 1 0 1.5h-16.5a.75.75 0 0 1-.75-.75Z", "clip-rule": "evenodd"}],
]);
