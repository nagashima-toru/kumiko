import {
  Button,
  Checkbox,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@kumiko-ds/react';
import type { TableHeaderCellProps } from '@kumiko-ds/react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect } from 'storybook/test';
import { Page, Section } from './Page';

const meta = {
  title: '部品/Table',
  component: Table,
  subcomponents: { TableHead, TableBody, TableRow, TableHeaderCell, TableCell },
  parameters: { docs: { disable: true } },
} satisfies Meta<typeof Table>;
export default meta;

const files = [
  { name: '会議の資料', owner: '山田', pages: 12 },
  { name: '見積もり', owner: '佐藤', pages: 3 },
  { name: '議事録', owner: '鈴木', pages: 128 },
];

function Sortable() {
  const [sort, setSort] = useState<{ key: 'name' | 'pages'; order: TableHeaderCellProps['sort'] }>({
    key: 'name',
    order: 'ascending',
  });
  const rows = files.toSorted((a, b) => {
    const order = sort.key === 'name' ? a.name.localeCompare(b.name, 'ja') : a.pages - b.pages;
    return sort.order === 'ascending' ? order : -order;
  });
  const header = (key: typeof sort.key): TableHeaderCellProps => ({
    sort: sort.key === key ? sort.order : undefined,
    onSort: () =>
      setSort((now) => ({
        key,
        order: now.key === key && now.order === 'ascending' ? 'descending' : 'ascending',
      })),
  });
  return (
    <Table label="並び替えられる書類">
      <TableHead>
        <TableRow>
          <TableHeaderCell {...header('name')}>名前</TableHeaderCell>
          <TableHeaderCell>担当</TableHeaderCell>
          <TableHeaderCell numeric {...header('pages')}>
            枚数
          </TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {rows.map((file) => (
          <TableRow key={file.name}>
            <TableHeaderCell scope="row">{file.name}</TableHeaderCell>
            <TableCell>{file.owner}</TableCell>
            <TableCell numeric>{file.pages}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function Selectable() {
  const [selected, setSelected] = useState(['見積もり']);
  const all = selected.length === files.length;
  const toggle = (name: string) =>
    setSelected((now) => (now.includes(name) ? now.filter((n) => n !== name) : [...now, name]));
  return (
    <Table label="選べる書類">
      <TableHead>
        <TableRow>
          <TableHeaderCell>
            <Checkbox
              label="すべて選ぶ"
              labelHidden
              checked={all}
              indeterminate={selected.length > 0 && !all}
              onChange={() => setSelected(all ? [] : files.map((file) => file.name))}
            />
          </TableHeaderCell>
          <TableHeaderCell>名前</TableHeaderCell>
          <TableHeaderCell>操作</TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {files.map(({ name }) => (
          <TableRow key={name} selected={selected.includes(name)}>
            <TableCell>
              <Checkbox
                label={`${name}を選ぶ`}
                labelHidden
                checked={selected.includes(name)}
                onChange={() => toggle(name)}
              />
            </TableCell>
            <TableHeaderCell scope="row">{name}</TableHeaderCell>
            <TableCell>
              <Button size="sm" aria-label={`${name}を編集`}>
                編集
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

const months = Array.from({ length: 12 }, (_, index) => `${index + 1} 月`);

export const TablePage: StoryObj = {
  name: 'Table',
  render: () => (
    <Page title="Table" lead="同じ項目を持つものを、行と列で見比べる表です。">
      <Section title="並び替え" note="見出しを押すと並び替わります。もう一度押すと逆になります。">
        <Sortable />
      </Section>
      <Section
        title="行の選択"
        note="選んでいることは、背景の色とチェックボックスの両方で伝えます。"
      >
        <Selectable />
      </Section>
      <Section title="幅が足りないとき" note="表だけを横に送れます。キーボードでも送れます。">
        <Table label="月ごとの枚数">
          <TableHead>
            <TableRow>
              <TableHeaderCell>名前</TableHeaderCell>
              {months.map((month) => (
                <TableHeaderCell key={month} numeric>
                  {month}
                </TableHeaderCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {files.map((file) => (
              <TableRow key={file.name}>
                <TableHeaderCell scope="row" style={{ whiteSpace: 'nowrap' }}>
                  {file.name}
                </TableHeaderCell>
                {months.map((month, index) => (
                  <TableCell key={month} numeric>
                    {(file.pages * (index + 7) * 97).toLocaleString('ja')}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Section>
    </Page>
  ),
};

export const Sorted: StoryObj = {
  name: '並び替えた状態',
  render: () => (
    <Page title="Table" lead="「枚数」を 2 回押して、多い順にした状態です。">
      <Sortable />
    </Page>
  ),
  play: async ({ canvas, userEvent }) => {
    const button = canvas.getByRole('button', { name: '枚数' });
    await userEvent.click(button);
    await userEvent.click(button);
    await expect(canvas.getByRole('columnheader', { name: '枚数' })).toHaveAttribute(
      'aria-sort',
      'descending',
    );
    await expect(canvas.getAllByRole('rowheader')[0]).toHaveTextContent('議事録');
  },
};
