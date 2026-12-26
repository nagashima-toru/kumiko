import { FileField } from '@kumiko-ds/react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { useState } from 'react';
import { Page } from './Page';

const meta = {
  title: '部品/FileField',
  parameters: { docs: { disable: true } },
} satisfies Meta;
export default meta;

// 何が間違いかはアプリが決める。正しく入れたら、アプリが error を渡すのをやめる
function Application() {
  const [chosen, setChosen] = useState(false);
  return (
    <FileField
      label="申込書"
      required
      onChange={(e) => setChosen(Boolean(e.target.files?.length))}
      error={!chosen && 'ファイルを選んでください。'}
    />
  );
}

export const FileFieldPage: StoryObj = {
  name: 'FileField',
  render: () => (
    <Page
      title="FileField"
      lead="ファイルを選ぶ欄です。ボタンの文字とファイル名は、ブラウザ標準のものが出ます。"
    >
      <div className="kd-form">
        <FileField label="添付" />
        <FileField label="写真" hint="画像を何枚でも選べます。" accept="image/*" multiple />
        <Application />
        <FileField label="変えられない欄" disabled />
      </div>
    </Page>
  ),
};

export const ChosenFile: StoryObj = {
  name: '選んだあと',
  render: () => (
    <Page title="FileField" lead="長い名前のファイルを選んだ直後の状態です。">
      <div className="kd-form">
        <FileField label="添付" />
      </div>
    </Page>
  ),
  play: async ({ canvas }) => {
    const input = canvas.getByLabelText<HTMLInputElement>('添付');
    // userEvent.upload は files を差し替えるだけで、画面のファイル名が変わらない
    const data = new DataTransfer();
    data.items.add(
      new File(['見本'], '2026年度の会議の資料と議事録をまとめたとても長い名前のファイル.pdf'),
    );
    input.files = data.files;
    await expect(input.files).toHaveLength(1);
  },
};
