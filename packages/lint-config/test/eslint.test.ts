import { Linter } from 'eslint';
import tseslint from 'typescript-eslint';
import { describe, expect, it } from 'vitest';

import sharedConfig from '../src/eslint.js';
import plugin, { checkClassName } from '../src/eslint-plugin.js';

const linter = new Linter({ configType: 'flat' });

/** 共有設定で TSX を lint し、kumiko の規則の結果を返す */
const lint = (code: string, extra: Linter.Config[] = []) =>
  linter
    .verify(
      code,
      [
        { files: ['**/*.tsx'], languageOptions: { parser: tseslint.parser as Linter.Parser } },
        ...sharedConfig,
        ...extra,
      ],
      'app.tsx',
    )
    .map((m) => ({ id: m.messageId ?? m.message, line: m.line }));

const ids = async (code: string) => lint(code).map((m) => m.id);

describe('checkClassName: 1 つのクラス名の判定', () => {
  it.each([
    'bg-gray-500',
    'text-white',
    'bg-black/50',
    'hover:border-red-200',
    'dark:md:hover:bg-slate-900',
    '!text-blue-600',
    'text-blue-600!',
    'ring-offset-zinc-100',
    'from-emerald-50',
    'divide-gray-100',
    'placeholder:text-gray-400',
    '[&>li]:text-rose-700',
    'decoration-amber-500/40',
  ])('Tailwind の既定の色: %s', (className) => {
    expect(checkClassName(className, null)?.messageId).toBe('palette');
  });

  it.each([
    'bg-[#2563eb]',
    'text-[#fff]',
    'border-[rgb(0_0_0)]',
    'bg-[oklch(0.6_0.2_250)]',
    'text-[color:#333]',
    '[color:#fff]',
    'hover:bg-[hsl(0_0%_50%)]/50',
    'bg-[red]',
    'text-[white]',
    'border-[DarkSlateGray]',
  ])('任意値の色: %s', (className) => {
    expect(checkClassName(className, null)?.messageId).toBe('arbitrary');
  });

  it.each([
    'bg-[var(--color-gray-500)]',
    'bg-(--color-red-500)',
    'text-[var(--color-white)]',
    'hover:border-[color:var(--color-blue-600)]/50',
  ])('Tailwind の色の CSS 変数: %s', (className) => {
    expect(checkClassName(className, null)?.messageId).toBe('tailwindVar');
  });

  it.each([
    'bg-surface-default',
    'text-text-primary',
    'border-border-control',
    'bg-action-primary-default',
    'text-app-grade-a',
    'bg-app-line-faint',
    'bg-transparent',
    'text-current',
    'border-inherit',
    'text-sm',
    'text-2xl',
    'border-2',
    'shadow-sm',
    'ring-2',
    'outline-none',
    'decoration-2',
    'bg-fixed',
    'from-10%',
    'text-[13px]',
    'bg-[url(/a.png)]',
    'grid-cols-[1fr_2fr]',
    'bg-[var(--ds-color-surface-default)]',
    'animate-spin',
    'gray-500',
    'bg-[transparent]',
    'text-[currentColor]',
    'border-[inherit]',
    'bg-[var(--color-surface-default)]',
    'bg-[var(--color-app-grade-a)]',
    'bg-[var(--my--color-red-500)]',
    'font-[bold]',
  ])('通す: %s', (className) => {
    expect(checkClassName(className, null)).toBeNull();
  });
});

describe('kumiko/no-raw-color-class（共有設定で TSX を lint）', () => {
  it('className の文字列', async () => {
    expect(await ids('const a = <div className="p-4 bg-gray-50 text-text-primary" />;')).toEqual([
      'palette',
    ]);
  });

  it('class 属性・テンプレート文字列・式の中', async () => {
    expect(
      await ids(
        [
          'const a = <div class="text-white" />;',
          'const b = <div className={`p-2 ${x} border-red-200`} />;',
          'const c = <div className={on ? "bg-blue-600" : "bg-surface-default"} />;',
          'const d = <div className={on && "text-red-700"} />;',
        ].join('\n'),
      ),
    ).toEqual(['palette', 'palette', 'palette', 'palette']);
  });

  it('clsx・cn の引数（文字列・配列・オブジェクトのキー・入れ子）', async () => {
    expect(
      await ids(
        [
          'const a = cn("bg-gray-100", ["text-gray-900"], { "border-red-500": err, "p-4": true });',
          'const b = <div className={clsx("p-2", cn("bg-[#fff]"))} />;',
        ].join('\n'),
      ),
    ).toEqual(['palette', 'palette', 'palette', 'arbitrary']);
  });

  it('cva の variants の値', async () => {
    expect(
      await ids(
        'const button = cva("px-4", { variants: { tone: { danger: "bg-red-600 text-white", ok: "bg-action-primary-default" } } });',
      ),
    ).toEqual(['palette', 'palette']);
  });

  it('TS の as・satisfies を外して見る', async () => {
    expect(
      await ids('const a = cn("bg-gray-100" as string, ("text-black" satisfies string));'),
    ).toEqual(['palette', 'palette']);
  });

  it('任意値の primitive の CSS 変数（共有設定は tokens の一覧を使う）', async () => {
    expect(
      await ids(
        [
          'const a = <div className="bg-[var(--ds-color-blue-600)]" />;',
          'const b = <div className="text-(--ds-color-red-600)" />;',
          'const c = <div className="bg-[var(--ds-color-surface-default)]" />;',
        ].join('\n'),
      ),
    ).toEqual(['primitive', 'primitive']);
  });

  it('対象外の属性や関数の文字列は見ない', async () => {
    expect(
      await ids(
        [
          'const a = <div title="bg-gray-500" data-x="text-white" />;',
          'const b = format("bg-red-500");',
          'const c = "text-white";',
        ].join('\n'),
      ),
    ).toEqual([]);
  });

  it('関数と属性の名前を設定で足せる（既定の className・clsx なども見続ける）', () => {
    const extra: Linter.Config[] = [
      {
        plugins: { kumiko: plugin },
        rules: {
          'kumiko/no-raw-color-class': ['error', { callees: ['tw'], attributes: ['wrapperClass'] }],
        },
      },
    ];
    expect(
      lint(
        [
          'const a = tw("bg-gray-100");',
          'const b = <X wrapperClass="text-white" />;',
          'const c = <div className={clsx("border-red-200")} />;',
        ].join('\n'),
        extra,
      ).map((m) => m.id),
    ).toEqual(['palette', 'palette', 'palette']);
  });

  it('1 つの文字列に複数あれば、それぞれ知らせる', async () => {
    expect(
      await ids('const a = <div className="bg-gray-50 text-gray-900 border-gray-200" />;'),
    ).toHaveLength(3);
  });
});
