// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/DropdownMenu/menuItemRoles.ts

/**
 * @file menuItemRoles.ts
 * @output MENU_ITEM_ROLES / MENU_ITEM_SELECTOR / MENU_ROW_SELECTOR /
 *   MENU_BOUNDARY_SELECTOR / isModifiedClick / activateMenuItem /
 *   keepDisabledRowUnfocused
 * @position DropdownMenu / ContextMenu 共用的行选择器与键盘激活（保持两族同步）。
 *
 * 语义差异：无（纯常量 + 纯函数）。`activateMenuItem` 用 DOM `MouseEvent`
 * 合成 click，载荷（修饰键、detail=0）与官方一致。
 */

/** 菜单行的 role 集合（含可选中行）。 */
export const MENU_ITEM_ROLES: ReadonlySet<string> = new Set([
  'menuitem',
  'menuitemradio',
  'menuitemcheckbox',
]);

/** 按下可以作用到的行：仅启用行。 */
export const MENU_ITEM_SELECTOR: string = [...MENU_ITEM_ROLES]
  .map(role => `[role="${role}"]:not([aria-disabled="true"])`)
  .join(',');

/**
 * 所有行（含禁用行）。方向键、Home/End、typeahead 都会经过禁用行，
 * 让键盘用户能找到它以及它的原因；行本身保持 inert。
 */
export const MENU_ROW_SELECTOR: string = [...MENU_ITEM_ROLES]
  .map(role => `[role="${role}"]`)
  .join(',');

/**
 * 单层菜单的边界选择器。菜单与子菜单 flyout 都是 `role="menu"`，
 * 选择器配合 `closest()` 把行收集/key 处理限制在本层。
 */
export const MENU_BOUNDARY_SELECTOR = '[role="menu"]';

/** click 是否带修饰键或非主键（浏览器对链接行有自己的含义）。 */
export function isModifiedClick(event: {
  metaKey: boolean;
  ctrlKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
  button: number;
}): boolean {
  return (
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    event.button !== 0
  );
}

/**
 * 键盘激活一行（Enter / Space）：合成一个携带按键修饰键的 click，
 * `detail` 保持 0（非指针激活的标记）。
 */
export function activateMenuItem(
  row: HTMLElement,
  key: {
    metaKey: boolean;
    ctrlKey: boolean;
    shiftKey: boolean;
    altKey: boolean;
  },
): void {
  row.dispatchEvent(
    new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
      composed: true,
      metaKey: key.metaKey,
      ctrlKey: key.ctrlKey,
      shiftKey: key.shiftKey,
      altKey: key.altKey,
    }),
  );
}

/**
 * 禁用行的 `mousedown`：行 `tabindex="-1"`，鼠标按下会聚焦并点亮它；
 * 取消默认让焦点留在原处。
 */
export function keepDisabledRowUnfocused(event: {preventDefault(): void}): void {
  event.preventDefault();
}
