import type { Meta, StoryObj } from '@storybook/react-vite';
import { Page } from './Page';
import { semanticTokens, varOf } from './tokens';

const meta = {
  title: 'トークン/影',
  parameters: { docs: { disable: true } },
} satisfies Meta;
export default meta;

export const Shadow: StoryObj = {
  name: '影',
  render: () => (
    <Page title="影" lead="影の強さの見本です。">
      <div className="kd-grid">
        {semanticTokens('shadow-').map((token) => (
          <div className="kd-card" key={token.name}>
            <div className="kd-box-wrap">
              <div
                className="kd-box"
                style={{ borderRadius: 'var(--ds-radius-lg)', boxShadow: varOf(token) }}
              />
            </div>
            <div className="kd-name">{token.name}</div>
            <div className="kd-value">{String(token.value)}</div>
            <p className="kd-desc">{token.description}</p>
          </div>
        ))}
      </div>
    </Page>
  ),
};
