import { existsSync, readdirSync, readFileSync } from 'node:fs';

const root = new URL('../../../', import.meta.url);
const docs = new URL('docs/', root);
const repositoryUrl = 'https://github.com/nagashima-toru/kumiko/blob/main/';

/**
 * ガイドの外（リポジトリのほかのファイル）を指す相対リンクを、GitHub の URL に替える。
 * パッケージにはガイドしか入らず、そのままではリンクが切れるため。
 *
 * @param {string} text ガイドの Markdown
 * @param {ReadonlySet<string>} names 一緒に配るガイドのファイル名
 * @returns {string}
 */
export function rewriteLinks(text, names) {
  return text.replace(/(?<=\]\()[^)\s]+/g, (target) => {
    // ページ内のリンクと、https: などの URL はそのまま
    if (target.startsWith('#') || /^[a-z][a-z\d+.-]*:/i.test(target)) return target;

    const url = new URL(target, docs);
    const file = new URL(url.pathname, url);
    if (!file.href.startsWith(root.href) || !existsSync(file)) {
      throw new Error(`docs/ のリンク先がありません: ${target}`);
    }
    const path = file.href.slice(root.href.length);
    if (path.startsWith('docs/') && names.has(path.slice('docs/'.length))) return target;
    return repositoryUrl + path + url.hash;
  });
}

/**
 * 配るガイド（docs/ の直下の Markdown すべて）を、ファイル名と中身の組で返す。
 *
 * @returns {Map<string, string>}
 */
export function readGuides() {
  const names = new Set(readdirSync(docs).filter((name) => name.endsWith('.md')));
  return new Map(
    [...names].map((name) => [
      name,
      rewriteLinks(readFileSync(new URL(name, docs), 'utf8'), names),
    ]),
  );
}
