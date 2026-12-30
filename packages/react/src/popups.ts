/** 重ねて出す面（メニュー・候補の一覧・カレンダー）。部品を足したら、ここにも足す */
const selector = '.ds-menu, .ds-combobox-list, .ds-date-popover';

const openers = new WeakMap<Element, HTMLElement>();

/**
 * 重ねて出す面と、それを開いた要素（閉じたあとにフォーカスを戻す先）を結ぶ（index.ts からは出さない）。
 * id や aria-labelledby はアプリが変えられるので、Dialog はここから開いた要素を探す
 */
export function setPopupOpener(popup: Element, opener: HTMLElement) {
  openers.set(popup, opener);
}

/** `inside` を含む面を開いた要素。`inside` を渡さなければ、今開いている面を開いた要素 */
export function findPopupOpener(inside?: Element | null) {
  const popup = inside ? inside.closest(selector) : document.querySelector(selector);
  return (popup && openers.get(popup)) ?? null;
}
