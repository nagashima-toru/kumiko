/**
 * 開いているメニューの面と、それを開いたボタン（index.ts からは出さない）。
 * id や aria-labelledby はアプリが変えられるので、Dialog はここから開いたボタンを探す
 */
export const menuTriggers = new WeakMap<Element, HTMLElement>();
