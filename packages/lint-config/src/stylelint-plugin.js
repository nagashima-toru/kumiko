// stylelint の規則 kumiko/no-primitive-var: primitive の CSS 変数（--ds-color-blue-600 など）の直接参照を検出する。
// 宣言の値に加え、@apply などの at-rule の引数（@apply bg-[var(--ds-color-blue-600)] など）も見る。
// primitive の名前の一覧は 2 つ目の設定（primitiveNames）で受け取る。共有設定（stylelint.js）は @kumiko-ds/tokens の一覧を渡す。
import stylelint from 'stylelint';

const {
  createPlugin,
  utils: { report, ruleMessages, validateOptions },
} = stylelint;

export const ruleName = 'kumiko/no-primitive-var';

export const messages = ruleMessages(ruleName, {
  /** @param {string} name */
  rejected: (name) =>
    `primitive の CSS 変数 ${name} は直接使えません。semantic のトークンを使ってください`,
});

/** @param {string} text */
const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** @param {unknown} value */
const isString = (value) => typeof value === 'string';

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

/** @type {import('stylelint').Rule<boolean, { primitiveNames: string[] }>} */
const rule = (primary, secondaryOptions) => (root, result) => {
  const valid = validateOptions(
    result,
    ruleName,
    { actual: primary, possible: [true] },
    { actual: secondaryOptions, possible: { primitiveNames: [isString] } },
  );
  if (!valid) return;

  const names = secondaryOptions?.primitiveNames ?? [];
  if (names.length === 0) {
    result.warn(`${ruleName}: primitiveNames が空なので、何も検出しません`, {
      stylelintType: 'invalidOption',
    });
    return;
  }
  const pattern = primitiveVarPattern(names);

  /**
   * 見つけた場所を、ノードの文字列の中の位置（index・endIndex）で知らせる。
   * word で渡すと、同じ名前が 2 回あるとき 2 件目も 1 件目の位置になるため
   * @param {Parameters<typeof report>[0]["node"]} node
   * @param {string} text 値（宣言）か引数（at-rule）
   * @param {number} offset ノードの文字列の中で text が始まる位置
   */
  const check = (node, text, offset) => {
    for (const match of text.matchAll(pattern)) {
      const index = offset + match.index;
      report({
        result,
        ruleName,
        node,
        message: messages.rejected(match[0]),
        index,
        endIndex: index + match[0].length,
      });
    }
  };

  // 宣言の文字列は「プロパティ名・区切り（: と空白）・値」の順
  root.walkDecls((decl) =>
    check(decl, decl.value, decl.prop.length + (decl.raws.between ?? '').length),
  );
  // at-rule の文字列は「@・名前・名前の後の空白・引数」の順
  root.walkAtRules((atRule) =>
    check(atRule, atRule.params, 1 + atRule.name.length + (atRule.raws.afterName ?? '').length),
  );
};

rule.ruleName = ruleName;
rule.messages = messages;
rule.meta = {
  url: 'https://github.com/nagashima-toru/kumiko/blob/main/packages/lint-config/README.md',
};

export default createPlugin(ruleName, rule);
