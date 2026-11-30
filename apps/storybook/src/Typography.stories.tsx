import type { Meta, StoryObj } from '@storybook/react-vite';
import { Page, Section } from './Page';
import { remToPx, semanticTokens, shortName, varOf } from './tokens';

const meta = {
  title: 'トークン/文字',
  parameters: { docs: { disable: true } },
} satisfies Meta;
export default meta;

const SENTENCE = 'プロフィールを更新しました。入力内容を確認してください。1,234 件・12.5%';

export const Typography: StoryObj = {
  name: '文字',
  render: () => {
    const sizes = semanticTokens('font-size-');
    const lineHeights = new Map(
      semanticTokens('line-height-').map((t) => [shortName(t, 'line-height-'), t]),
    );
    return (
      <Page title="文字" lead="書体・サイズ・太さ・行間の見本です。日本語の文で確認できます。">
        <Section title="書体">
          {semanticTokens('font-family-').map((token) => (
            <div className="kd-type-row" key={token.name}>
              <div className="kd-type-meta">{token.name}</div>
              <p className="kd-type-sample" style={{ fontFamily: varOf(token) }}>
                {SENTENCE} 0123456789
              </p>
              <p className="kd-desc">{token.description}</p>
            </div>
          ))}
        </Section>
        <Section title="サイズ" note="各サイズに対の行間（line-height）が付きます">
          {sizes.map((token) => {
            const key = shortName(token, 'font-size-');
            const lh = lineHeights.get(key);
            return (
              <div className="kd-type-row" key={token.name}>
                <div className="kd-type-meta">
                  {token.name} · {remToPx(token.value)}（{String(token.value)}）
                  {lh ? ` / 行間 ${remToPx(lh.value)}` : ''}
                </div>
                <p
                  className="kd-type-sample"
                  style={{
                    fontSize: varOf(token),
                    lineHeight: lh ? varOf(lh) : undefined,
                  }}
                >
                  {SENTENCE}
                </p>
                <p className="kd-desc">{token.description}</p>
              </div>
            );
          })}
        </Section>
        <Section title="太さ">
          {semanticTokens('font-weight-').map((token) => (
            <div className="kd-type-row" key={token.name}>
              <div className="kd-type-meta">
                {token.name} · {String(token.value)}
              </div>
              <p
                className="kd-type-sample"
                style={{ fontWeight: Number(token.value), fontSize: 'var(--ds-font-size-lg)' }}
              >
                {SENTENCE}
              </p>
              <p className="kd-desc">{token.description}</p>
            </div>
          ))}
        </Section>
      </Page>
    );
  },
};
