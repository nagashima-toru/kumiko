import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { wcagContrast } from 'culori';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error build.mjs は型定義を持たない JS ファイル
import { build } from '../build.mjs';

interface Meta {
  name: string;
  layer: string;
  hex: string | null;
  on: string[];
  description: string;
}

let outDir: string;
let tokens: Map<string, Meta>;

beforeAll(async () => {
  outDir = await mkdtemp(path.join(tmpdir(), 'kumiko-contrast-'));
  await build(outDir);
  const meta = JSON.parse(await readFile(path.join(outDir, 'tokens.meta.json'), 'utf8')) as Meta[];
  tokens = new Map(meta.map((t) => [t.name, t]));
});

afterAll(async () => {
  await rm(outDir, { recursive: true, force: true });
});

/** 文字の基準（WCAG 1.4.3 AA の通常の文字） */
const MIN_CONTRAST = 4.5;

describe('文字のトークンは、想定する背景の上で 4.5:1 以上', () => {
  it('想定する背景（$extensions.kumiko.on）を持つ文字のトークンがある', () => {
    const withOn = [...tokens.values()].filter((t) => t.layer === 'semantic' && t.on.length > 0);
    expect(withOn.length).toBeGreaterThan(0);
  });

  it('文字のトークン（color-text-* と color-status-*-text）は、text-disabled 以外すべて背景を持つ', () => {
    const textTokens = [...tokens.values()].filter(
      (t) =>
        t.layer === 'semantic' &&
        (/^color-text-/.test(t.name) || /^color-status-.+-text$/.test(t.name)) &&
        t.name !== 'color-text-disabled',
    );
    for (const t of textTokens) expect(t.on.length, t.name).toBeGreaterThan(0);
  });

  it('各組み合わせ', () => {
    const failures: string[] = [];
    for (const fg of tokens.values()) {
      for (const bgName of fg.on) {
        const bg = tokens.get(bgName);
        expect(bg, `${fg.name} の背景 ${bgName} が存在する`).toBeDefined();
        const ratio = wcagContrast(fg.hex!, bg!.hex!);
        if (ratio < MIN_CONTRAST) {
          failures.push(`${fg.name} on ${bgName}: ${ratio.toFixed(2)}:1`);
        }
      }
    }
    expect(failures).toEqual([]);
  });

  it('text-disabled は対象外で、無効・飾り専用と説明に書く', () => {
    const t = tokens.get('color-text-disabled')!;
    expect(t.on).toEqual([]);
    expect(t.description).toContain('WCAG 1.4.3');
  });
});
