/**
 * GitHub と同じ決まりで、見出しの文字（Markdown のまま）からページ内リンクの名前を作る。
 * Storybook のガイドのページも、見出しの id に同じものを使う。
 *
 * @param {string} heading
 * @returns {string}
 */
export function slug(heading) {
  return heading
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\p{Pc}\- ]/gu, '')
    .replaceAll(' ', '-');
}
