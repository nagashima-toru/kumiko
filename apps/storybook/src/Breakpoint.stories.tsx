import type { Meta, StoryObj } from '@storybook/react-vite';
import { Page } from './Page';
import { semanticTokens } from './tokens';

const meta = {
  title: 'トークン/画面幅',
  parameters: { docs: { disable: true } },
} satisfies Meta;
export default meta;

export const Breakpoint: StoryObj = {
  name: '画面幅',
  render: () => (
    <Page
      title="画面幅の区切り"
      lead="Tailwind の sm: md: lg: が切り替わる幅です。Tailwind の既定と同じ値で、メディアクエリでは var() が使えないため theme.css には登録していません（tokens.ts からは値を取れます）。"
    >
      {semanticTokens('breakpoint-').map((token) => (
        <div className="kd-row" key={token.name}>
          <span className="kd-name">{token.name}</span>
          <span className="kd-value">{String(token.value)}</span>
          <div
            className="kd-bar"
            style={{ width: `calc(${Number.parseInt(String(token.value))} / 1024 * 100%)` }}
          />
        </div>
      ))}
    </Page>
  ),
};
