/**
 * changeset が版を上げるパッケージの名前を返す（none は版を上げないので含めない）。
 *
 * @param {string} text changeset の中身
 * @returns {string[]}
 */
function releasedPackages(text) {
  const header = /^---\r?\n([\s\S]*?)^---/m.exec(text)?.[1] ?? '';
  const release = /^(['"]?)([^'"#\s]+)\1\s*:\s*(['"]?)(?:patch|minor|major)\3\s*$/gm;
  return [...header.matchAll(release)].map(([, , name = '']) => name);
}

/**
 * 配るガイドを変えたのに、版を上げる changeset が無いか。
 *
 * @param {readonly string[]} changed 変えたファイル（リポジトリの根からのパス。消したものも含む）
 * @param {readonly string[]} changesets 足した・直した changeset の中身
 * @param {string} packageName ガイドを配るパッケージの名前
 * @returns {boolean}
 */
export function isChangesetMissing(changed, changesets, packageName) {
  const published = /^(?:docs\/[^/]+\.md|packages\/docs\/README\.md)$/;
  return (
    changed.some((path) => published.test(path)) &&
    !changesets.some((text) => releasedPackages(text).includes(packageName))
  );
}
