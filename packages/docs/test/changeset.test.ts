import { describe, expect, it } from 'vitest';

import { isChangesetMissing } from '../src/changeset.js';

const name = '@kumiko-ds/docs';
const changeset = (header: string) => `---\n${header}\n---\n\n${name} のガイドを直す\n`;
const isMissing = (changed: string[], changesets: string[]) =>
  isChangesetMissing(changed, changesets, name);

describe('isChangesetMissing', () => {
  it.each(['docs/layout.md', 'docs/new.md', 'packages/docs/README.md'])(
    '%s を変えたら要る',
    (path) => {
      expect(isMissing([path], [])).toBe(true);
      expect(isMissing([path], [changeset(`'${name}': patch`)])).toBe(false);
    },
  );

  it('配るガイドを変えていなければ要らない', () => {
    expect(isMissing(['README.md', 'packages/docs/src/guides.js'], [])).toBe(false);
  });

  it.each([
    `"${name}": minor`,
    `'${name}': "major"`,
    `'@kumiko-ds/tokens': patch\n'${name}': patch`,
    `'${name}': patch\r`,
  ])('版を上げるものなら通す: %j', (header) => {
    expect(isMissing(['docs/layout.md'], [changeset(header)])).toBe(false);
  });

  it.each([
    '',
    '{}\n',
    `'${name}': none`,
    `# '${name}': patch`,
    `'${name}-foo': patch`,
    `'@kumiko-ds/tokens': patch`,
  ])('ガイドのパッケージの版を上げないものでは通さない: %j', (header) => {
    expect(isMissing(['docs/layout.md'], [changeset(header)])).toBe(true);
  });
});
