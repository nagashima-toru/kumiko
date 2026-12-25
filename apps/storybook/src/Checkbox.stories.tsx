import { Checkbox } from '@kumiko-ds/react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Page, Section } from './Page';

const meta = {
  title: '部品/Checkbox',
  parameters: { docs: { disable: true } },
} satisfies Meta;
export default meta;

const names = ['会議の資料', '見積もり', '議事録'];

function SelectableTable() {
  const [selected, setSelected] = useState(['見積もり']);
  const all = selected.length === names.length;
  const toggle = (name: string) =>
    setSelected((now) => (now.includes(name) ? now.filter((n) => n !== name) : [...now, name]));
  return (
    <table className="kd-table">
      <thead>
        <tr>
          <th>
            <Checkbox
              label="すべて選ぶ"
              labelHidden
              checked={all}
              indeterminate={selected.length > 0 && !all}
              onChange={() => setSelected(all ? [] : names)}
            />
          </th>
          <th>名前</th>
        </tr>
      </thead>
      <tbody>
        {names.map((name) => (
          <tr key={name} className={selected.includes(name) ? 'kd-selected' : undefined}>
            <td>
              <Checkbox
                label={`${name}を選ぶ`}
                labelHidden
                checked={selected.includes(name)}
                onChange={() => toggle(name)}
              />
            </td>
            <td>{name}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export const CheckboxPage: StoryObj = {
  name: 'Checkbox',
  render: () => (
    <Page title="Checkbox" lead="選ぶ・選ばないを切り替えます。ラベルを押しても切り替わります。">
      {[false, true].map((disabled) => (
        <Section key={String(disabled)} title={disabled ? '無効' : 'ふつう'}>
          <div className="kd-form">
            <Checkbox label="選択なし" disabled={disabled} />
            <Checkbox label="選択" defaultChecked disabled={disabled} />
            <Checkbox label="一部だけ" indeterminate disabled={disabled} />
          </div>
        </Section>
      ))}
      <Section title="表の行の選択" note="labelHidden で、行が分かる名前を読み上げにだけ残す。">
        <SelectableTable />
      </Section>
    </Page>
  ),
};
