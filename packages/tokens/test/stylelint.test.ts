import stylelint from 'stylelint';
import { describe, expect, it } from 'vitest';
// @ts-expect-error ルートの設定は型定義を持たない JS ファイル
import config, { primitiveNames } from '../../../stylelint.config.js';

const lint = async (code: string) => {
  const { results } = await stylelint.lint({ code, config, codeFilename: 'app.css' });
  return results[0]!.warnings.map((w) => w.text);
};

describe('stylelint: primitive の CSS 変数の直接参照を検出する', () => {
  it('primitive の一覧を JSON から作る', () => {
    expect(primitiveNames).toContain('color-blue-600');
    expect(primitiveNames).toContain('space-step-0-5');
    expect(primitiveNames).not.toContain('color-action-primary-default');
  });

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
  ])('許可（semantic）: %s', async (declaration) => {
    expect(await lint(`.a { ${declaration}; }`)).toEqual([]);
  });
});
