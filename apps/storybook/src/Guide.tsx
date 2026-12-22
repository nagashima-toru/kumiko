import { Marked } from 'marked';
import { useEffect, type MouseEvent } from 'react';
import { SELECT_STORY } from 'storybook/internal/core-events';
import { addons } from 'storybook/preview-api';

import { slug } from '../../../packages/docs/src/slug.js';
import { tokenByName } from './tokens';

/** ガイドのファイル名（拡張子なし）と、ストーリーの ID */
const storyIds: Record<string, string> = {
  adopting: 'guide-adopting--page',
  layout: 'guide-layout--page',
};

/**
 * 次にガイドを表示したとき、位置を合わせる見出し（最初は URL の #、その後は押したリンクの #）。
 * 1 回使ったら消す。Storybook は別のページへ移っても URL の # を残すので、表示のたびに URL を読むと、前の見出しに戻ってしまう
 */
let pendingHash = window.location.hash;

const escapeHtml = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

/** 色のトークンの名前か、それを使う Tailwind のクラスなら、CSS 変数の名前を返す */
function colorVar(text: string): string | undefined {
  const names = [text, `color-${text}`, `color-${text.replace(/^[a-z]+-/, '')}`];
  return names
    .filter((name) => name.startsWith('color-'))
    .map(tokenByName)
    .find((token) => token?.layer === 'semantic')?.cssVar;
}

// ガイドはこのリポジトリの文書なので、HTML の無害化はしない
const marked = new Marked({
  renderer: {
    heading({ tokens, depth, text }) {
      return `<h${depth} id="${slug(text)}">${this.parser.parseInline(tokens)}</h${depth}>`;
    },
    codespan({ text }) {
      const color = colorVar(text);
      const swatch = color
        ? `<span class="kd-guide-swatch" style="background: var(${color})"></span>`
        : '';
      return `<code>${swatch}${escapeHtml(text)}</code>`;
    },
    link({ href, tokens }) {
      const text = this.parser.parseInline(tokens);
      // Storybook の iframe は <base target="_parent"> なので、行き先の枠を必ず書く
      const [, name, hash = ''] = /^(?:(?:\.\/)?([\w-]+)\.md)?(#.*)?$/.exec(href) ?? [];
      const id = name && storyIds[name];
      if (id) {
        return `<a href="?id=${id}&amp;viewMode=story${hash}" target="_self" data-story="${id}">${text}</a>`;
      }
      return `<a href="${href}" target="${href.startsWith('#') ? '_self' : '_top'}">${text}</a>`;
    },
  },
});

/** 幅の広い表とコードは横に動かして読む。キーボードでも動かせるよう、包む要素にフォーカスを当てられるようにする */
const scrollable = (label: string) =>
  `<div class="kd-guide-scroll" role="region" aria-label="${label}" tabindex="0">`;

const render = (markdown: string) =>
  marked
    .parse(markdown, { async: false })
    .replaceAll('<table>', `${scrollable('表')}<table>`)
    .replaceAll('</table>', '</table></div>')
    .replaceAll('<pre>', `${scrollable('コード')}<pre>`)
    .replaceAll('</pre>', '</pre></div>');

/** 別のガイドへのリンクは、Storybook の一覧の選択もそろうように、Storybook に移ってもらう */
function handleClick(event: MouseEvent<HTMLElement>) {
  const link = (event.target as Element).closest<HTMLAnchorElement>('a[data-story]');
  // 新しいタブで開く操作と、Storybook の枠なしで開いているときは、ふつうのリンクとして扱う
  const newTab = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
  if (!link || newTab || window.parent === window) return;
  event.preventDefault();
  pendingHash = link.hash;
  addons.getChannel().emit(SELECT_STORY, { storyId: link.dataset.story });
}

/** docs/ のガイドを表示する */
export function Guide({ name, markdown }: { name: string; markdown: string }) {
  useEffect(() => {
    const heading = document.getElementById(decodeURIComponent(pendingHash.slice(1)));
    pendingHash = '';
    if (heading) heading.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [name]);

  return (
    <main className="kd-page kd-guide" onClick={handleClick}>
      <p className="kd-note">
        Markdown のまま読むときは{' '}
        <a href={`./guides/${name}.md`} target="_top">
          {name}.md
        </a>{' '}
        を開いてください（npm の <code>@kumiko-ds/docs</code> にも入っています）。
      </p>
      <div dangerouslySetInnerHTML={{ __html: render(markdown) }} />
    </main>
  );
}
