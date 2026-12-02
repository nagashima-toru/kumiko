import type { Meta, StoryObj } from '@storybook/react-vite';
import { Page, Section } from './Page';
import { semanticTokens, varOf, type TokenInfo } from './tokens';

const meta = {
  title: 'トークン/色',
  parameters: { docs: { disable: true } },
} satisfies Meta;
export default meta;

function ColorCard({ token }: { token: TokenInfo }) {
  return (
    <div className="kd-card">
      <div className="kd-swatch" style={{ background: varOf(token) }} />
      <div className="kd-name">{token.name}</div>
      <div className="kd-value">
        {token.hex ?? String(token.value)}
        {token.ref ? ` ← ${token.ref}` : ''}
      </div>
      <p className="kd-desc">{token.description}</p>
    </div>
  );
}

function Group({ title, note, prefix }: { title: string; note?: string; prefix: string }) {
  return (
    <Section title={title} note={note}>
      <div className="kd-grid">
        {semanticTokens(prefix).map((token) => (
          <ColorCard key={token.name} token={token} />
        ))}
      </div>
    </Section>
  );
}

const STATUSES = [
  ['success', '成功', '保存しました'],
  ['caution', '注意（黄）', '入力内容を確認してください'],
  ['warning', '警告（橙）', 'まもなく期限です'],
  ['danger', 'エラー・削除', '削除すると元に戻せません'],
  ['info', '情報', '新しい機能があります'],
] as const;

function StatusSample({ id, label, text }: { id: string; label: string; text: string }) {
  const color = (part: string) => `var(--ds-color-status-${id}-${part})`;
  return (
    <div className="kd-card">
      <div className="kd-name">color-status-{id}-*</div>
      <p
        className="kd-sample"
        style={{ color: color('text'), background: color('bg'), borderColor: color('border') }}
      >
        <strong>{label}</strong>
        <br />
        {text}
      </p>
    </div>
  );
}

/** 色の帯（並び順のまま）。グラフの色の順序・濃淡を一目で見るための見本 */
function Ramp({ prefix, label }: { prefix: string; label: string }) {
  const tokens = semanticTokens(prefix);
  return (
    <div className="kd-ramp" role="img" aria-label={label}>
      {tokens.map((token) => (
        <div key={token.name} className="kd-ramp-step">
          <div className="kd-ramp-swatch" style={{ background: varOf(token) }} />
          <span className="kd-value">{token.name.slice(prefix.length)}</span>
        </div>
      ))}
    </div>
  );
}

export const Semantic: StoryObj = {
  name: '色（semantic）',
  render: () => (
    <Page
      title="色"
      lead="アプリが参照してよいのは semantic の色だけです。見本・名前・値（← は参照先の primitive）・使いどころを並べています。"
    >
      <Group
        title="文字"
        note="想定する背景は各説明に書いています。text-disabled だけは例外で、無効の部品と飾り専用です。"
        prefix="color-text-"
      />
      <Group title="背景" prefix="color-surface-" />
      <Group title="線" prefix="color-border-" />
      <Group title="操作" prefix="color-action-" />
      <Section
        title="覆い（見本）"
        note="ダイアログ・ドロワーの後ろに敷きます。手前の面の縁が、覆いの重なった背景に対して 3:1 以上になることをテストで確かめています。"
      >
        <div className="kd-scrim-sample">
          <p className="kd-desc">後ろの画面の文字。覆いで暗くなります。</p>
          <div className="kd-scrim" />
          <div className="kd-scrim-panel">
            <strong>ダイアログ</strong>
            <p className="kd-desc">手前の面は surface-default。覆いの上に文字を直接置きません。</p>
          </div>
        </div>
      </Section>
      <Group title="覆い（トークン）" prefix="color-overlay-" />
      <Section
        title="状態（見本）"
        note="文字・背景・線の組み合わせ。success / caution / warning / danger / info"
      >
        <div className="kd-grid">
          {STATUSES.map(([id, label, text]) => (
            <StatusSample key={id} id={id} label={label} text={text} />
          ))}
        </div>
      </Section>
      <Section title="状態の使い方（色だけで伝えない）">
        <ul className="kd-list">
          <li>
            注意（caution・黄）と警告（warning・橙）は 2
            段階に分けていますが、色の違いだけで区別しません（WCAG
            1.4.1）。「注意」「警告」の見出し・アイコン・文言を必ず添えます。
          </li>
          <li>
            成功とエラー（success と danger）も、色に加えて「完了 /
            エラー」の文言やアイコンを付けます。
          </li>
          <li>
            文字のトークンは、説明にある背景の上で 4.5:1 以上になることをテストで確かめています。
            <code>color-text-disabled</code> は無効の部品と飾り専用で、対象外です。
          </li>
        </ul>
      </Section>
      <Section
        title="グラフ（並び）"
        note="分類（系列）・量の段階・差の段階。分類は 1 番から順に割り当て、8 系列を超えたら「その他」にまとめます。"
      >
        <Ramp prefix="color-data-categorical-" label="分類（系列）の色の並び" />
        <Ramp prefix="color-data-sequential-" label="量の段階の並び（淡→濃）" />
        <Ramp prefix="color-data-diverging-" label="差の段階の並び（低い側→基準→高い側）" />
      </Section>
      <Section title="グラフの色の使い方（色だけで伝えない）">
        <ul className="kd-list">
          <li>
            系列には凡例か系列名のラベルを必ず添えます（WCAG
            1.4.1）。数値・ラベルの文字は系列の色ではなく text の色で書きます。
          </li>
          <li>
            分類の色は、隣り合う番号どうしが色覚の違い（P 型・D 型・T
            型）があっても見分けられることと、surface-default・canvas で 3:1 以上であることを、light
            と dark の両方でテストで確かめています。surface-subtle
            の上には置きません。散布図など、どの 2 色も隣り合いうるグラフでは 3 系列までにします。
          </li>
          <li>
            量・差の淡い段階（背景に近い段階）は背景に対して 3:1
            に届きません。値を数字のラベル・表・凡例の目盛りでも示します。
          </li>
          <li>
            状態（成功・エラーなど）を表す系列には、分類の色ではなく状態の色を使います。1
            つのグラフで両方を混ぜません。
          </li>
        </ul>
      </Section>
      <Group title="グラフ（トークン）" prefix="color-data-" />
      <Group
        title="状態（トークン）"
        note="値の hex は tokens.ts と同じ（グラフ・画像の書き出し用）。CSS は Tailwind v4 と同じ oklch で持ちます。"
        prefix="color-status-"
      />
    </Page>
  ),
};
