/** クラス名をつなぐ。undefined は除く */
export const classNames = (...names: (string | undefined)[]) => names.filter(Boolean).join(' ');
