// Copyright (c) Meta Platforms, Inc. and affiliates.
import './menuPressLit.css';

const MENU_PRESS_LIT = 'data-astryx-menu-press-lit';
const ACTIVE_PAINT = '--_menu-row-active-paint';

/** Marks `row` as the row that a held finger or pen lights. */
export function markMenuPressLit(row: Element): void {
  row.setAttribute(MENU_PRESS_LIT, '');
}

/** Removes the mark from `row`. */
export function clearMenuPressLit(row: Element): void {
  row.removeAttribute(MENU_PRESS_LIT);
}

/** Whether a held finger or pen lights `row`. */
export function isMenuPressLit(row: Element): boolean {
  return row.hasAttribute(MENU_PRESS_LIT);
}

/**
 * Keeps `menu`'s rows off their `:active` paint while a held finger or pen
 * presses in it. The row the press began on stays `:active` as the press
 * moves on. The lit row keeps the pressed overlay through its own mark.
 */
export function holdMenuPressPaint(menu: HTMLElement): void {
  menu.style.setProperty(ACTIVE_PAINT, 'transparent');
}

/** Gives `menu`'s rows their `:active` paint back. */
export function releaseMenuPressPaint(menu: HTMLElement): void {
  menu.style.removeProperty(ACTIVE_PAINT);
}

/** Whether a held finger or pen keeps `menu`'s rows off their `:active` paint. */
export function isMenuPressPaintHeld(menu: HTMLElement): boolean {
  return menu.style.getPropertyValue(ACTIVE_PAINT) !== '';
}

