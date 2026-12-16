// primitive の CSS 変数（--ds-color-blue-600 など）の参照を見つける正規表現。stylelint と ESLint の規則で共有する。

/** @param {string} text */
const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * primitive の名前の一覧から、CSS 変数の参照を見つける正規表現を作る。
 * --ds-color-blue-600 は見つけ、--ds-color-blue-600-x・--app--ds-color-blue-600 のような別名や semantic の --ds-color-text-primary は見つけない
 * @param {readonly string[]} primitiveNames
 */
export function primitiveVarPattern(primitiveNames) {
  return new RegExp(
    `(?<![\\w-])--ds-(?:${primitiveNames.map(escapeRegExp).join('|')})(?![\\w-])`,
    'g',
  );
}
