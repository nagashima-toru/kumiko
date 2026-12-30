import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useState } from 'react';
import type { ComponentPropsWithRef } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import {
  Checkbox,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '../src/index.js';
import type { TableHeaderCellProps } from '../src/index.js';

const example = (
  props?: Partial<ComponentPropsWithRef<typeof Table>>,
  header?: TableHeaderCellProps,
) => (
  <Table label="書類" {...props}>
    <TableHead>
      <TableRow>
        <TableHeaderCell {...header}>名前</TableHeaderCell>
        <TableHeaderCell numeric>枚数</TableHeaderCell>
      </TableRow>
    </TableHead>
    <TableBody>
      <TableRow selected className="app-row">
        <TableHeaderCell scope="row">議事録</TableHeaderCell>
        <TableCell numeric className="app-cell">
          3
        </TableCell>
      </TableRow>
    </TableBody>
  </Table>
);

afterEach(() => vi.unstubAllGlobals());

it('label が表の名前になり、列と行の見出しが読み上げに伝わる', () => {
  render(example());
  expect(screen.getByRole('table', { name: '書類' })).toBeTruthy();
  expect(screen.getAllByRole('columnheader').map((cell) => cell.textContent)).toEqual([
    '名前',
    '枚数',
  ]);
  expect(screen.getByRole('rowheader', { name: '議事録' })).toBeTruthy();
});

it('onSort を渡すと見出しがボタンになり、sort が aria-sort になる', async () => {
  const onSort = vi.fn();
  const { rerender } = render(example({}, { onSort }));
  const header = screen.getByRole('columnheader', { name: '名前' });
  expect(header.hasAttribute('aria-sort')).toBe(false);
  await userEvent.click(screen.getByRole('button', { name: '名前' }));
  expect(onSort).toHaveBeenCalledExactlyOnceWith();
  rerender(example({}, { onSort, sort: 'descending' }));
  expect(header.getAttribute('aria-sort')).toBe('descending');
});

it('onSort が無ければ、押せるものを作らない', () => {
  render(example({}, { sort: 'ascending' }));
  expect(screen.queryByRole('button')).toBeNull();
});

it('はみ出したときだけ、キーボードで横に送れる名前付きの領域になる', () => {
  let resize = () => {};
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        resize = callback;
      }
      observe() {}
      disconnect() {}
    },
  );
  const { container } = render(example());
  const box = container.firstElementChild!;
  expect(box.hasAttribute('tabindex')).toBe(false);
  vi.spyOn(box, 'scrollWidth', 'get').mockReturnValue(500);
  act(() => resize());
  expect(screen.getByRole('region', { name: '書類' })).toBe(box);
  expect(box.getAttribute('tabindex')).toBe('0');
});

it('className は一番外に、残りの props と ref は table に渡る。行とセルの className も残る', () => {
  const ref = createRef<HTMLTableElement>();
  const { container } = render(example({ ref, className: 'app', 'aria-busy': true }));
  expect(container.firstElementChild!.className).toBe('ds-table-scroll app');
  expect(ref.current).toBe(screen.getByRole('table'));
  expect(ref.current!.getAttribute('aria-busy')).toBe('true');
  expect(container.querySelector('tr.app-row')!.className).toContain('ds-table-row-selected');
  expect(container.querySelector('td.app-cell')!.className).toContain('ds-table-numeric');
});

function SelectableRow() {
  const [selected, setSelected] = useState(false);
  return (
    <Table label="書類">
      <TableBody>
        <TableRow selected={selected}>
          <TableCell>
            <Checkbox
              label="議事録を選ぶ"
              labelHidden
              checked={selected}
              onChange={(event) => setSelected(event.target.checked)}
            />
          </TableCell>
          <TableHeaderCell scope="row">議事録</TableHeaderCell>
        </TableRow>
      </TableBody>
    </Table>
  );
}

it('行の選択はチェックボックスの状態で伝わり、行に aria-selected は付かない', async () => {
  render(<SelectableRow />);
  const row = screen.getByRole('row');
  const checkbox = screen.getByRole<HTMLInputElement>('checkbox', { name: '議事録を選ぶ' });
  for (const selected of [true, false]) {
    await userEvent.click(checkbox);
    expect(checkbox.checked).toBe(selected);
    expect(row.classList.contains('ds-table-row-selected')).toBe(selected);
    // aria-selected は grid などの行にだけ使える。ふつうの表の行には付けない
    expect(row.hasAttribute('aria-selected')).toBe(false);
  }
});

it('label が無いと型のエラーになる', () => {
  // @ts-expect-error 表の名前は必須（pnpm typecheck が確かめる）
  expect(<Table />).toBeTruthy();
});
