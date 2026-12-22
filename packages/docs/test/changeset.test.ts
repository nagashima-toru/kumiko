import { describe, expect, it } from 'vitest';

import { isChangesetMissing } from '../src/changeset.js';

const docs = "---\n'@kumiko-ds/docs': patch\n---\n\nガイドを直す\n";
const tokens = "---\n'@kumiko-ds/tokens': patch\n---\n\n@kumiko-ds/docs ではない変更\n";

describe('isChangesetMissing', () => {
  it.each(['docs/layout.md', 'docs/new.md', 'packages/docs/README.md'])(
    '%s を変えたら、docs の changeset が要る',
    (path) => {
      expect(isChangesetMissing([path], [])).toBe(true);
      expect(isChangesetMissing([path], [tokens])).toBe(true);
      expect(isChangesetMissing([path], [tokens, docs])).toBe(false);
    },
  );

  it.each(['---\n---\n', '---\n{}\n\n---\n', '---\r\n---\r\n'])(
    '空の changeset でも通す: %j',
    (empty) => {
      expect(isChangesetMissing(['docs/layout.md'], [empty])).toBe(false);
    },
  );

  it('配るガイドを変えていなければ要らない', () => {
    expect(isChangesetMissing(['README.md', 'packages/docs/src/guides.js'], [])).toBe(false);
  });
});
