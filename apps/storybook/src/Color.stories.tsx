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
        {String(token.value)}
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
  ['success', '成功・良い判定', '判定 A: 割安で業績も安定しています'],
  ['caution', '注意（黄）', '決算発表が近づいています'],
  ['warning', '警告（橙）', '高値圏です。買い増しは慎重に'],
  ['danger', 'エラー・損失・削除', '評価損益 −12,300 円'],
  ['info', '情報', '株価データは 15 分遅れです'],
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

export const Semantic: StoryObj = {
  name: '色（semantic）',
  render: () => (
    <Page
      title="色"
      lead="アプリが参照してよいのは semantic の色だけです。見本・名前・値（← は参照先の primitive）・使いどころを並べています。"
    >
      <Group title="文字" prefix="color-text-" />
      <Group title="背景" prefix="color-surface-" />
      <Group title="線" prefix="color-border-" />
      <Group title="操作" prefix="color-action-" />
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
      <Group title="状態（トークン）" prefix="color-status-" />
    </Page>
  ),
};
