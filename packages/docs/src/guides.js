import { existsSync, readdirSync, readFileSync } from 'node:fs';

import { slug } from './slug.js';

const root = new URL('../../../', import.meta.url);
const docs = new URL('docs/', root);
const repositoryUrl = 'https://github.com/nagashima-toru/kumiko/blob/main/';

const fence = /^ *(`{3,}|~{3,})[^\n]*\n[\s\S]*?^ *\1[`~]*$/gm;
// コードブロックとインラインコード。中のリンクは例なので、本物のリンクとして扱わない
const code = new RegExp(`${fence.source}|(\`+)(?!\`)[^\\n]*?[^\`\\n]\\2(?!\`)`, 'gm');
const externalUrl = /^[a-z][a-z\d+.-]*:/i;

/**
 * 扱えない書き方（パッケージの中で切れても気づけない）
 * @type {readonly [string, RegExp][]}
 */
const unsupported = [
  ['相対パスの画像', /!\[[^\]]*\]\((?![a-z][a-z\d+.-]*:)[^)]*\)/i],
  ['参照形式のリンク', /^ {0,3}\[[^\]]+\]:.*$/m],
  ['HTML のリンク・画像', /<(?:a|img)\s[^>]*>/i],
];

/**
 * 見出しから、ページ内リンクの名前の一覧を作る。
 *
 * @param {string} text
 * @returns {Set<string>}
 */
function anchors(text) {
  const headings = text.replace(fence, '').matchAll(/^#+ (.+)$/gm);
  return new Set([...headings].map(([, heading = '']) => slug(heading)));
}

/**
 * ガイドの外（リポジトリのほかのファイル）を指す相対リンクを、GitHub の URL に替える。
 * パッケージにはガイドしか入らず、そのままではリンクが切れるため。
 * リンク先のファイルや見出しが無いとき、扱えない書き方があるときは、エラーで止める。
 *
 * @param {string} name ガイドのファイル名
 * @param {string} text ガイドの Markdown
 * @param {ReadonlySet<string>} names 一緒に配るガイドのファイル名
 * @returns {string}
 */
export function rewriteLinks(name, text, names) {
  const prose = text.replace(code, '');
  for (const [label, pattern] of unsupported) {
    const found = prose.match(pattern);
    if (found) throw new Error(`docs/${name}: ${label}は使えません: ${found[0]}`);
  }

  /** @param {string} target */
  const rewrite = (target) => {
    if (externalUrl.test(target)) return target;

    const url = new URL(target, new URL(name, docs));
    const file = new URL(url.pathname, url);
    if (!file.href.startsWith(root.href) || !existsSync(file)) {
      throw new Error(`docs/${name}: リンク先がありません: ${target}`);
    }
    if (url.hash && file.pathname.endsWith('.md')) {
      const linked = target.startsWith('#') ? text : readFileSync(file, 'utf8');
      if (!anchors(linked).has(decodeURIComponent(url.hash.slice(1)))) {
        throw new Error(`docs/${name}: リンク先の見出しがありません: ${target}`);
      }
    }
    const path = file.href.slice(root.href.length);
    if (path.startsWith('docs/') && names.has(path.slice('docs/'.length))) return target;
    return repositoryUrl + path + url.hash;
  };

  // コードを先に読み飛ばし、残りのリンクだけを替える
  return text.replace(
    new RegExp(`${code.source}|(?<=\\]\\()(?<target>[^)\\s]+)`, 'gm'),
    (match, ...rest) => {
      const { target } = /** @type {{ target?: string }} */ (rest.at(-1));
      return target === undefined ? match : rewrite(target);
    },
  );
}

/** @param {string} name packages/ の下のフォルダー名 */
const version = (name) =>
  JSON.parse(readFileSync(new URL(`packages/${name}/package.json`, root), 'utf8')).version;

/**
 * ガイドの先頭に付ける、版の注意書き。古い版のガイドや例を、別の版のアプリで使うのを防ぐ。
 *
 * @returns {string}
 */
export function versionNote() {
  return `<!-- @kumiko-ds/docs ${version('docs')}。前提の版: @kumiko-ds/tokens ${version('tokens')}・@kumiko-ds/react ${version('react')}。GitHub Pages にあるものは main の最新で、この版より新しいことがある -->\n\n`;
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
      versionNote() + rewriteLinks(name, readFileSync(new URL(name, docs), 'utf8'), names),
    ]),
  );
}
