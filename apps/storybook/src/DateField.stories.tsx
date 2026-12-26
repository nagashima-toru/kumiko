import {
  Button,
  DateField,
  Dialog,
  DialogBody,
  DialogContent,
  DialogTrigger,
} from '@kumiko-ds/react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, screen, waitFor } from 'storybook/test';
import { useState } from 'react';
import { Page } from './Page';

const meta = {
  title: '部品/DateField',
  parameters: { docs: { disable: true } },
} satisfies Meta;
export default meta;

// アプリが確かめるのは、空かどうかだけ。誤った日付の文は部品が出す
function PublishedOn() {
  const [date, setDate] = useState<string | null>(null);
  return (
    <DateField
      label="公開日"
      required
      value={date}
      onValueChange={setDate}
      error={!date && '日付を入れてください。'}
    />
  );
}

export const DateFieldPage: StoryObj = {
  name: 'DateField',
  render: () => (
    <Page title="DateField" lead="日付の欄です。直接打つか、右端のボタンでカレンダーから選びます。">
      <div className="kd-form">
        <DateField label="開始日" />
        <DateField
          label="締め切り"
          hint="2026 年度の中で選びます。"
          defaultValue="2026-12-26"
          min="2026-04-01"
          max="2027-03-31"
        />
        <PublishedOn />
        <DateField label="変えられない欄" disabled defaultValue="2026-12-26" />
      </div>
    </Page>
  ),
};

export const OpenCalendar: StoryObj = {
  name: 'カレンダーを開いた状態',
  render: () => (
    <Page
      title="DateField"
      lead="選べる日は 12/10 から 12/28 までです。矢印で日を移り、Enter で決めます。"
    >
      <div className="kd-form">
        <DateField label="開始日" defaultValue="2026-12-24" min="2026-12-10" max="2026-12-28" />
      </div>
    </Page>
  ),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: '開始日のカレンダーを開く' }));
    // カレンダーは body の直下に出るので、canvas ではなく画面全体から探す
    const day = await screen.findByRole('button', { name: '2026年12月24日 木曜日' });
    await waitFor(() => expect(day).toHaveFocus());
    await userEvent.keyboard('{ArrowRight}');
    await expect(screen.getByRole('button', { name: '2026年12月25日 金曜日' })).toHaveFocus();
  },
};

export const InvalidDate: StoryObj = {
  name: '誤った日付',
  render: () => (
    <Page
      title="DateField"
      lead="無い日付を打って、欄を離れた直後の状態です。正しい日付に直すと消えます。"
    >
      <div className="kd-form">
        <PublishedOn />
      </div>
    </Page>
  ),
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByRole('textbox', { name: '公開日' });
    await userEvent.type(input, '2026/2/30');
    await userEvent.tab();
    await expect(input).toHaveAccessibleDescription('日付を 2026/12/26 の形で入れてください');
    await expect(input).toHaveValue('2026/2/30');
  },
};

export const InDialog: StoryObj = {
  name: 'ダイアログの中',
  render: () => (
    <Page title="DateField" lead="カレンダーは面の端で切れません。Esc はカレンダーだけを閉じます。">
      <Dialog>
        <DialogTrigger asChild>
          <Button>日付を変える</Button>
        </DialogTrigger>
        <DialogContent title="日付を変える" size="sm">
          <DialogBody>
            <DateField label="開始日" defaultValue="2026-12-26" weekStartsOn={1} />
          </DialogBody>
        </DialogContent>
      </Dialog>
    </Page>
  ),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: '日付を変える' }));
    const opener = await screen.findByRole('button', { name: '開始日のカレンダーを開く' });
    await userEvent.click(opener);
    await screen.findByRole('grid', { name: '2026年12月' });
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('grid')).toBeNull());
    await userEvent.click(opener);
    await expect(await screen.findByRole('grid', { name: '2026年12月' })).toBeVisible();
  },
};
