import {
  Button,
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogTrigger,
  TextField,
} from '@kumiko-ds/react';
import type { DialogContentProps } from '@kumiko-ds/react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, screen, waitFor } from 'storybook/test';
import { Page, Section } from './Page';

const meta = {
  title: '部品/Dialog',
  component: Dialog,
  subcomponents: { DialogContent, DialogBody, DialogFooter, DialogTrigger, DialogClose },
  // 見本は決まった組み合わせで見せるので、効かない操作欄は出さない
  parameters: { docs: { disable: true }, controls: { disable: true } },
} satisfies Meta;
export default meta;

function Demo({
  trigger,
  action = '保存',
  children,
  ...props
}: DialogContentProps & { trigger: string; action?: string }) {
  return (
    <Dialog>
      <DialogTrigger className="kd-demo-button">{trigger}</DialogTrigger>
      <DialogContent {...props}>
        <DialogBody>{children}</DialogBody>
        <DialogFooter>
          <DialogClose className="kd-demo-button">キャンセル</DialogClose>
          <DialogClose className="kd-demo-button kd-demo-button-primary">{action}</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const sizes = [
  { size: 'sm', note: '短い入力や結果の知らせに使う。' },
  { size: 'md', note: 'ふつうの入力に使う（既定）。' },
  { size: 'lg', note: '表やグラフなど、幅の要る中身に使う。' },
] as const;

export const DialogPage: StoryObj = {
  name: 'Dialog',
  render: () => (
    <Page
      title="Dialog"
      lead="手前に開いて、閉じるまで後ろの画面を使えなくする面です。Esc・覆い・閉じるボタンで閉じ、フォーカスは開く前の要素に戻ります。"
    >
      {sizes.map(({ size, note }) => (
        <Section key={size} title={`幅 ${size}`} note={note}>
          <Demo trigger={`${size} を開く`} title={`幅 ${size}`} description={note} size={size}>
            狭い画面では、左右に余白を空けて幅いっぱいになります。
          </Demo>
        </Section>
      ))}
      <Section
        title="長い中身"
        note="画面に収まらないときは、見出しとボタンを残して DialogBody の中だけを送る。"
      >
        <Demo trigger="長い中身を開く" title="利用の決まり" action="同意する">
          <ol className="kd-list">
            {Array.from({ length: 40 }, (_, i) => (
              <li key={i}>決まりの見本の文です。中身が長くても、最後まで送って読めます。</li>
            ))}
          </ol>
        </Demo>
      </Section>
      <Section title="入力欄から始める" note="欄に autoFocus を付けると、開いたときにそこへ移る。">
        <Demo trigger="入力欄のある面を開く" title="項目を追加" size="sm" action="追加">
          <label className="kd-demo-field">
            名前
            <input className="kd-demo-input" autoFocus />
          </label>
        </Demo>
      </Section>
    </Page>
  ),
};

export const OpenDialog: StoryObj = {
  name: '開いた状態',
  render: () => (
    <Page title="Dialog" lead="開いた直後の状態です。autoFocus を付けた欄にフォーカスが移ります。">
      <Dialog>
        <DialogTrigger asChild>
          <Button>項目を追加</Button>
        </DialogTrigger>
        <DialogContent title="項目を追加" size="sm">
          <DialogBody>
            <TextField label="名前" placeholder="例: 会議の資料" autoFocus />
          </DialogBody>
          <DialogFooter>
            <DialogClose asChild>
              <Button>キャンセル</Button>
            </DialogClose>
            <DialogClose asChild>
              <Button variant="primary">追加</Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Page>
  ),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: '項目を追加' }));
    // 面は body の直下に出るので、canvas ではなく画面全体から探す
    const dialog = await screen.findByRole('dialog', { name: '項目を追加' });
    await waitFor(() => expect(dialog).toBeVisible());
    await expect(screen.getByRole('textbox', { name: '名前' })).toHaveFocus();
  },
};
