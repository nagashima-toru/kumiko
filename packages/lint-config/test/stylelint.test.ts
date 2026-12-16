import { primitiveNames, semanticNames } from '@kumiko-ds/tokens';
import stylelint from 'stylelint';
import { describe, expect, it } from 'vitest';

import rootConfig, { primitiveNames as rootPrimitiveNames } from '../../../stylelint.config.js';
import sharedConfig from '../src/stylelint.js';
import plugin, { ruleName } from '../src/stylelint-plugin.js';

const lintWith = async (config: stylelint.Config, code: string) => {
  const { results } = await stylelint.lint({ code, config, codeFilename: 'app.css' });
  return results[0]!.warnings.map((w) => w.text);
};
const lint = (code: string) => lintWith(sharedConfig, code);

describe('primitive の名前の一覧', () => {
  it('@kumiko-ds/tokens が primitive と semantic を分けて出す', () => {
    expect(primitiveNames).toContain('color-blue-600');
    expect(primitiveNames).toContain('space-step-0-5');
    expect(primitiveNames).not.toContain('color-action-primary-default');
    expect(semanticNames).toContain('color-action-primary-default');
    expect(semanticNames).not.toContain('color-blue-600');
  });

  it('このリポジトリの設定（src の JSON から作る）と、配る一覧が同じ', () => {
    expect([...rootPrimitiveNames].sort()).toEqual([...primitiveNames].sort());
  });
});

describe('kumiko/no-primitive-var: primitive の CSS 変数の直接参照を検出する', () => {
  it.each([
    'color: var(--ds-color-blue-600)',
    'color: var( --ds-color-white )',
    '--accent: var(--ds-color-gray-900)',
    'padding: var(--ds-space-step-4)',
    'font-size: var(--ds-font-size-12)',
    'box-shadow: var(--ds-shadow-level-1)',
  ])('禁止: %s', async (declaration) => {
    expect(await lint(`.a { ${declaration}; }`)).toHaveLength(1);
  });

  it.each([
    'color: var(--ds-color-action-primary-default)',
    'padding: var(--ds-space-4)',
    'font-size: var(--ds-font-size-xs)',
    'box-shadow: var(--ds-shadow-sm)',
    'border-radius: var(--ds-radius-lg)',
    'color: var(--ds-color-blue-600-x)',
  ])('許可（semantic・別名）: %s', async (declaration) => {
    expect(await lint(`.a { ${declaration}; }`)).toEqual([]);
  });

  it('@apply の中の任意値も検出する', async () => {
    expect(await lint('.a { @apply p-4 bg-[var(--ds-color-blue-600)]; }')).toEqual([
      `primitive の CSS 変数 --ds-color-blue-600 は直接使えません。semantic のトークンを使ってください (${ruleName})`,
    ]);
    expect(await lint('.a { @apply bg-[var(--ds-color-surface-default)]; }')).toEqual([]);
  });

  it('1 つの値に複数あれば、それぞれ知らせる', async () => {
    expect(
      await lint(
        '.a { border: 1px solid var(--ds-color-gray-200); color: var(--ds-color-red-600); }',
      ),
    ).toHaveLength(2);
    expect(
      await lint(
        '.a { background: linear-gradient(var(--ds-color-blue-50), var(--ds-color-blue-100)); }',
      ),
    ).toHaveLength(2);
  });

  it('同じ名前が 2 回あっても、それぞれの位置を指す', async () => {
    const code =
      '.a { background: linear-gradient(var(--ds-color-blue-600), var(--ds-color-blue-600)); }';
    const { results } = await stylelint.lint({
      code,
      config: sharedConfig,
      codeFilename: 'app.css',
    });
    const columns = results[0]!.warnings.map((w) => [w.column, w.endColumn]);
    const first = code.indexOf('--ds-color-blue-600') + 1;
    const second = code.lastIndexOf('--ds-color-blue-600') + 1;
    const length = '--ds-color-blue-600'.length;
    expect(columns).toEqual([
      [first, first + length],
      [second, second + length],
    ]);
  });

  it('@apply の中の位置も指す', async () => {
    const code = '.a { @apply  p-4 bg-[var(--ds-color-blue-600)]; }';
    const { results } = await stylelint.lint({
      code,
      config: sharedConfig,
      codeFilename: 'app.css',
    });
    expect(results[0]!.warnings.map((w) => w.column)).toEqual([code.indexOf('--ds-') + 1]);
  });

  it('名前の途中に --ds- を含む別の変数は見つけない', async () => {
    expect(await lint('.a { color: var(--app--ds-color-blue-600); }')).toEqual([]);
    expect(await lint('.a { --app--ds-color-blue-600: red; }')).toEqual([]);
  });

  it('このリポジトリの設定も同じ規則で検出する', async () => {
    expect(await lintWith(rootConfig, '.a { color: var(--ds-color-blue-600); }')).toHaveLength(1);
    expect(
      await lintWith(rootConfig, '.a { @apply text-[var(--ds-color-red-600)]; }'),
    ).toHaveLength(1);
  });

  it.each([
    ['渡さない', true],
    ['空にする', [true, { primitiveNames: [] }]],
  ] as const)(
    'primitiveNames を%sと、設定の誤りとして知らせる（何も検出しない）',
    async (_, option) => {
      const { results } = await stylelint.lint({
        code: '.a { color: var(--ds-color-blue-600); }',
        config: {
          plugins: [plugin],
          rules: { [ruleName]: option as stylelint.ConfigRuleSettings<unknown, object> },
        },
        codeFilename: 'app.css',
      });
      expect(results[0]!.invalidOptionWarnings.map((w) => w.text).join('\n')).toContain(ruleName);
      expect(results[0]!.warnings.filter((w) => w.rule === ruleName)).toEqual([]);
    },
  );
});
