import { describe, expect, it } from 'vitest';

import { readGuides, rewriteLinks } from '../src/guides.js';

const guides = readGuides();

/** GitHub と同じ決まりで、見出しからページ内リンクの名前を作る */
function anchors(text: string): Set<string> {
  const withoutCode = text.replace(/^```[\s\S]*?^```/gm, '');
  return new Set(
    [...withoutCode.matchAll(/^#+ (.+)$/gm)].map((match) =>
      match[1]!
        .toLowerCase()
        .replace(/[^\p{L}\p{M}\p{N}\p{Pc}\- ]/gu, '')
        .replaceAll(' ', '-'),
    ),
  );
}

describe('配るガイド', () => {
  it('取り込み方と画面の配置の型を含む', () => {
    expect([...guides.keys()]).toEqual(expect.arrayContaining(['adopting.md', 'layout.md']));
  });

  it.each([...guides])('%s のリンクは、配布物の中か URL を指す', (name, text) => {
    for (const [, target] of text.matchAll(/\]\(([^)\s]+)/g)) {
      if (target!.startsWith('https://')) continue;
      const [file, hash] = target!.split('#');
      const linked = guides.get(file ? file.replace(/^\.\//, '') : name);
      expect(linked, target).toBeDefined();
      if (hash) expect(anchors(linked!), target).toContain(hash);
    }
  });
});

describe('rewriteLinks', () => {
  const names = new Set(['adopting.md', 'layout.md']);

  it('ガイドの外を指すリンクを GitHub の URL に替える', () => {
    expect(rewriteLinks('[a](../README.md#開発)', names)).toBe(
      `[a](https://github.com/nagashima-toru/kumiko/blob/main/README.md${encodeURI('#開発')})`,
    );
  });

  it('ガイド同士・ページ内・URL のリンクは変えない', () => {
    const text = '[a](./layout.md#型) [b](#型) [c](https://example.com/)';
    expect(rewriteLinks(text, names)).toBe(text);
  });

  it('リンク先が無ければ止める', () => {
    expect(() => rewriteLinks('[a](../missing.md)', names)).toThrow('../missing.md');
  });
});
