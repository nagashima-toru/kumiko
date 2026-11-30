import type { Meta, StoryObj } from '@storybook/react-vite';
import { Page, Section } from './Page';
import { semanticTokens, varOf } from './tokens';

const meta = {
  title: 'トークン/余白',
  parameters: { docs: { disable: true } },
} satisfies Meta;
export default meta;

const isStep = (name: string) => /^space-\d+(-\d+)?$/.test(name);

export const Space: StoryObj = {
  name: '余白',
  render: () => {
    const all = semanticTokens('space-');
    const steps = all.filter((t) => isStep(t.name));
    const roles = all.filter((t) => !isStep(t.name));
    return (
      <Page
        title="余白"
        lead="棒の長さが値です。段階の番号は Tailwind の p-4 などと同じです（space-4 = 16px）。"
      >
        <Section
          title="段階"
          note="Tailwind の余白の基準（p-4 など）がそのまま使えるため、theme.css には登録していません。"
        >
          {steps.map((token) => (
            <div className="kd-row" key={token.name}>
              <span className="kd-name">{token.name}</span>
              <span className="kd-value">{String(token.value)}</span>
              <div className="kd-bar" style={{ width: varOf(token) }} />
            </div>
          ))}
        </Section>
        <Section title="役割つき" note="p-inset-md、gap-stack-sm のように使えます。">
          {roles.map((token) => (
            <div className="kd-row" key={token.name}>
              <span className="kd-name">{token.name}</span>
              <span className="kd-value">{String(token.value)}</span>
              <div className="kd-bar" style={{ width: varOf(token) }} />
            </div>
          ))}
        </Section>
      </Page>
    );
  },
};
