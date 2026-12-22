/**
 * 配るガイドを変えたのに、@kumiko-ds/docs の changeset が無いか。
 * 公開しなくてよい変更（誤字など）は、空の changeset で通せる。
 *
 * @param {readonly string[]} changed 変えたファイル（リポジトリの根からのパス。消したものも含む）
 * @param {readonly string[]} changesets 足した・直した changeset の中身
 * @returns {boolean}
 */
export function isChangesetMissing(changed, changesets) {
  const published = /^(?:docs\/[^/]+\.md|packages\/docs\/README\.md)$/;
  if (!changed.some((path) => published.test(path))) return false;

  return !changesets.some((text) => {
    const header = /^---\r?\n([\s\S]*?)^---/m.exec(text)?.[1]?.trim();
    // 空の changeset の頭は、空か {}（changesets の版による）
    return header === '' || header === '{}' || header?.includes('@kumiko-ds/docs');
  });
}
