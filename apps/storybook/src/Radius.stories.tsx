import type { Meta, StoryObj } from '@storybook/react-vite';
import { Page } from './Page';
import { semanticTokens, varOf } from './tokens';

const meta = {
  title: 'トークン/角丸',
  parameters: { docs: { disable: true } },
} satisfies Meta;
export default meta;

export const Radius: StoryObj = {
  name: '角丸',
  render: () => (
    <Page title="角丸" lead="角の丸みの見本です。">
      <div className="kd-grid">
        {semanticTokens('radius-').map((token) => (
          <div className="kd-card" key={token.name}>
            <div className="kd-box" style={{ borderRadius: varOf(token) }} />
            <div className="kd-name">{token.name}</div>
            <div className="kd-value">{String(token.value)}</div>
            <p className="kd-desc">{token.description}</p>
          </div>
        ))}
      </div>
    </Page>
  ),
};
