import { readdirSync, readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { readGuides, rewriteLinks } from '../src/guides.js';

const names = new Set(['adopting.md', 'layout.md']);
const rewrite = (text: string) => rewriteLinks('adopting.md', text, names);
const repositoryUrl = 'https://github.com/nagashima-toru/kumiko/blob/main/';

describe('readGuides', () => {
  // リンク切れや扱えない書き方があれば、readGuides がエラーで止まる
  it('取り込み方と画面の配置の型を、リンクを確かめて返す', () => {
    const guides = readGuides();
    expect([...guides.keys()]).toEqual(expect.arrayContaining([...names]));
    expect(guides.get('adopting.md')).toContain(`(${repositoryUrl}packages/lint-config/README.md)`);
  });

  it('どのガイドも、先頭に今の版を書く', () => {
    const packages = new URL('../../', import.meta.url);
    for (const name of ['docs', 'tokens', 'react']) {
      const file = readFileSync(new URL(`${name}/package.json`, packages), 'utf8');
      const { version } = JSON.parse(file) as { version: string };
      for (const text of readGuides().values()) {
        expect(text.split('\n')[0]).toContain(`@kumiko-ds/${name} ${version}`);
      }
    }
  });

  it('公開している部品が、すべて agents.md の使い分けにある', () => {
    const index = readFileSync(new URL('../../react/src/index.ts', import.meta.url), 'utf8');
    const components = [...index.matchAll(/from '\.\/(\w+)\.js'/g)].map(([, name]) => name);
    expect(components.length).toBeGreaterThan(0);
    const section = readGuides().get('agents.md')!.split('## 部品の使い分け')[1]!.split('\n## ')[0];
    expect(components.filter((name) => !section!.includes(`\`${name}\``))).toEqual([]);
  });
});

describe('Storybook のサイト', () => {
  const app = new URL('../../../apps/storybook/', import.meta.url);
  const src = new URL('src/', app);
  const stories = readdirSync(src)
    .filter((file) => file.endsWith('.stories.tsx'))
    .map((file) => readFileSync(new URL(file, src), 'utf8'));

  it.each([...readGuides().keys()])('%s が llms.txt とガイドのページにある', (file) => {
    const name = file.replace(/\.md$/, '');
    expect(readFileSync(new URL('public/llms.txt', app), 'utf8')).toContain(`/guides/${file})`);
    expect(readFileSync(new URL('Guide.tsx', src), 'utf8')).toContain(`'guide-${name}--page'`);
    const story = stories.find((text) => text.includes(`id: 'guide-${name}'`));
    expect(story, 'ガイドのページ').toContain(`'@kumiko-ds/docs/${file}?raw'`);
  });
});

describe('rewriteLinks', () => {
  it('ガイドの外を指すリンクを GitHub の URL に替える', () => {
    expect(rewrite('[a](../README.md#開発)')).toBe(
      `[a](${repositoryUrl}README.md${encodeURI('#開発')})`,
    );
  });

  it('文字がインラインコードのリンクも替える', () => {
    expect(rewrite('[`a`](../README.md)')).toBe(`[\`a\`](${repositoryUrl}README.md)`);
  });

  it('ガイド同士・ページ内・URL のリンクは変えない', () => {
    const text =
      '# 型 `a`\n\n[a](./layout.md#4-一括操作) [b](#型-a) [c](https://example.com/) ![d](https://example.com/d.png)';
    expect(rewrite(text)).toBe(text);
  });

  it.each([
    '`[a](./none.md)`',
    '``[a](./none.md) ` <img src="a.png">``',
    '```md\n[a](../README.md)\n[a]: ./none.md\n```',
    '- 例\n\n  ~~~md\n  ![a](./none.png)\n  ~~~',
  ])('コードの中は変えない: %j', (text) => {
    expect(rewrite(text)).toBe(text);
  });

  it.each([
    ['[a](../missing.md)', 'リンク先がありません'],
    ['[a](../../outside.md)', 'リンク先がありません'],
    ['[a](../README.md#無い見出し)', '見出しがありません'],
    ['[a](./layout.md#無い見出し)', '見出しがありません'],
    ['[a](#無い見出し)', '見出しがありません'],
    ['![a](./a.png)', '相対パスの画像'],
    ['[a][b]\n\n[b]: ../README.md', '参照形式のリンク'],
    ['<a href="../README.md">a</a>', 'HTML のリンク・画像'],
    ['<img src="./a.png">', 'HTML のリンク・画像'],
  ])('切れるリンクと扱えない書き方で止まる: %j', (text, message) => {
    expect(() => rewrite(text)).toThrow(message);
  });
});
