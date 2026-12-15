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
 * --ds-color-blue-600 は見つけ、--ds-color-blue-600-x のような別名や semantic の --ds-color-text-primary は見つけない
 * @param {readonly string[]} primitiveNames
 */
export function primitiveVarPattern(primitiveNames) {
  return new RegExp(`--ds-(?:${primitiveNames.map(escapeRegExp).join('|')})(?![\\w-])`, 'g');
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
   * @param {Parameters<typeof report>[0]["node"]} node
   * @param {string} text
   */
  const check = (node, text) => {
    for (const match of text.matchAll(pattern)) {
      report({
        result,
        ruleName,
        node,
        message: messages.rejected(match[0]),
        word: match[0],
      });
    }
  };

  root.walkDecls((decl) => check(decl, decl.value));
  root.walkAtRules((atRule) => check(atRule, atRule.params));
};

rule.ruleName = ruleName;
rule.messages = messages;
rule.meta = {
  url: 'https://github.com/nagashima-toru/kumiko/blob/main/packages/lint-config/README.md',
};

export default createPlugin(ruleName, rule);
