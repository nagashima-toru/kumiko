import { Button } from '@kumiko-ds/react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Page, Section } from './Page';

const meta = {
  title: '部品/Button',
  parameters: { docs: { disable: true } },
} satisfies Meta;
export default meta;

const variants = ['primary', 'secondary', 'ghost', 'danger'] as const;
const sizes = [
  { size: 'md', note: 'ふつうの大きさ（既定）。' },
  { size: 'sm', note: '表の中など、密な所だけに使う。' },
] as const;

export const ButtonPage: StoryObj = {
  name: 'Button',
  render: () => (
    <Page title="Button" lead="押して操作するボタンです。上の段がふつう、下の段が無効です。">
      {sizes.map(({ size, note }) => (
        <Section key={size} title={`大きさ ${size}`} note={note}>
          {[false, true].map((disabled) => (
            <div className="kd-buttons" key={String(disabled)}>
              {variants.map((variant) => (
                <Button key={variant} variant={variant} size={size} disabled={disabled}>
                  {variant}
                </Button>
              ))}
            </div>
          ))}
        </Section>
      ))}
      <Section title="リンクに付ける" note="asChild を付けると、リンクのままボタンの見た目になる。">
        <Button asChild>
          <a href="https://github.com/nagashima-toru/kumiko">リポジトリを開く</a>
        </Button>
      </Section>
    </Page>
  ),
};
