import { Marked } from 'marked';
import { useEffect, useRef, type MouseEvent } from 'react';
import { SELECT_STORY } from 'storybook/internal/core-events';
import { addons } from 'storybook/preview-api';

import { slug } from '../../../packages/docs/src/slug.js';
import { currentTheme, tokenByName } from './tokens';

/** ガイドのファイル名（拡張子なし）と、ストーリーの ID */
const storyIds: Record<string, string> = {
  agents: 'guide-agents--page',
  adopting: 'guide-adopting--page',
  layout: 'guide-layout--page',
  checking: 'guide-checking--page',
};

/**
 * 次にガイドを表示したとき、位置を合わせる見出し（最初は URL の #、その後は押したリンクの #）。
 * 1 回使ったら消す。Storybook は別のページへ移っても URL の # を残すので、表示のたびに URL を読むと、前の見出しに戻ってしまう
 */
let pendingHash = window.location.hash;

const escapeHtml = (text: string) =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

/** 色のトークンの名前か、それを使う Tailwind のクラスなら、CSS 変数の名前を返す */
function colorVar(text: string): string | undefined {
  // hover: などの前置きと、bg- などの頭を外した名前でも探す
  const base = text.replace(/^(?:[\w-]+:)+/, '');
  const names = [base, `color-${base}`, `color-${base.replace(/^[a-z]+-/, '')}`];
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
        // 新しいタブで開いても、いまのテーマで表示する
        const url = `?id=${id}&viewMode=story&globals=theme:${currentTheme()}${hash}`;
        return `<a href="${escapeHtml(url)}" target="_self" data-story="${id}">${text}</a>`;
      }
      return `<a href="${escapeHtml(href)}" target="${href.startsWith('#') ? '_self' : '_top'}">${text}</a>`;
    },
  },
});

/** 幅の広い表とコードは、包む要素の中で横に動かして読む */
const scrollable = (kind: string) => `<div class="kd-guide-scroll" data-kind="${kind}">`;

const render = (markdown: string) =>
  marked
    .parse(markdown, { async: false })
    .replaceAll('<table>', `${scrollable('表')}<table>`)
    .replaceAll('</table>', '</table></div>')
    .replaceAll('<pre>', `${scrollable('コード')}<pre>`)
    .replaceAll('</pre>', '</pre></div>');

/**
 * はみ出している表とコードだけ、キーボードでも動かせるようにフォーカスを当てられるようにし、
 * 直前の見出しから名前を付ける
 */
function updateScrollable(root: HTMLElement) {
  let heading = '';
  const counts = new Map<string, number>();
  for (const element of root.querySelectorAll<HTMLElement>('h1, h2, h3, .kd-guide-scroll')) {
    if (!element.matches('.kd-guide-scroll')) {
      heading = element.textContent;
      continue;
    }
    const label = `${heading}の${element.dataset.kind}`;
    const count = (counts.get(label) ?? 0) + 1;
    counts.set(label, count);
    if (element.scrollWidth > element.clientWidth) {
      element.tabIndex = 0;
      element.role = 'region';
      element.ariaLabel = count > 1 ? `${label} ${count}` : label;
    } else {
      for (const name of ['tabindex', 'role', 'aria-label']) element.removeAttribute(name);
    }
  }
}

function scrollToHash(hash: string) {
  const heading = document.getElementById(decodeURIComponent(hash.slice(1)));
  if (heading) heading.scrollIntoView();
  else window.scrollTo(0, 0);
}

/** 別のガイドへのリンクは、Storybook の一覧の選択もそろうように、Storybook に移ってもらう */
function handleClick(event: MouseEvent<HTMLElement>, name: string) {
  const link = (event.target as Element).closest<HTMLAnchorElement>('a[data-story]');
  // 新しいタブで開く操作と、Storybook の枠なしで開いているときは、ふつうのリンクとして扱う
  const newTab = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
  if (!link || newTab || window.parent === window) return;
  event.preventDefault();
  // いま開いているガイドを選び直しても表示は変わらないので、その場で見出しに合わせる
  if (link.dataset.story === storyIds[name]) return scrollToHash(link.hash);
  pendingHash = link.hash;
  addons.getChannel().emit(SELECT_STORY, { storyId: link.dataset.story });
}

/** docs/ のガイドを表示する */
export function Guide({ name, markdown }: { name: string; markdown: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const html = render(markdown);

  useEffect(() => {
    scrollToHash(pendingHash);
    pendingHash = '';
  }, [name]);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    // 画面の幅や文字の大きさが変わったときも、はみ出しているかを見直す
    const observer = new ResizeObserver(() => updateScrollable(root));
    for (const element of root.querySelectorAll('.kd-guide-scroll, .kd-guide-scroll > *')) {
      observer.observe(element);
    }
    return () => observer.disconnect();
  }, [html]);

  return (
    <main className="kd-page kd-guide" onClick={(event) => handleClick(event, name)}>
      <p className="kd-note">
        Markdown のまま読むときは{' '}
        <a href={`./guides/${name}.md`} target="_top">
          {name}.md
        </a>{' '}
        を開いてください（npm の <code>@kumiko-ds/docs</code> にも入っています）。
      </p>
      <div ref={ref} dangerouslySetInnerHTML={{ __html: html }} />
    </main>
  );
}
