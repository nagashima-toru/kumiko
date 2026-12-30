// @vitest-environment node
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { readComponents } from '../build-components.mjs';
import * as react from '../src/index.js';

const list = readComponents();
const component = (name: string) => list.components.find((item) => item.name === name)!;
const prop = (name: string, key: string) => component(name).props.find((item) => item.name === key);

it('公開している部品がすべて、説明付きで一覧にある', () => {
  expect(list.components.map((item) => item.name).sort()).toEqual(Object.keys(react).sort());
  expect(list.components.filter((item) => !item.description)).toEqual([]);
});

it('公開している部品がすべて README にある', () => {
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
  expect(Object.keys(react).filter((name) => !new RegExp(`\\b${name}\\b`).test(readme))).toEqual(
    [],
  );
});

it('一覧の版は、パッケージの版と同じ', () => {
  const file = readFileSync(new URL('../package.json', import.meta.url), 'utf8');
  expect(list.version).toBe((JSON.parse(file) as { version: string }).version);
});

it('型・必須・既定値・説明が、ソースのとおりに出る', () => {
  expect(prop('Button', 'size')).toEqual({
    name: 'size',
    type: "'md' | 'sm'",
    required: false,
    default: "'md'",
    description: '大きさ。`sm` は表の中など密な所だけに使う',
  });
  expect(prop('TextField', 'label')?.required).toBe(true);
  // 共通の仕組み（Field）にある既定値と、公開していない型の中身
  expect(prop('Select', 'requiredLabel')?.default).toBe("'必須'");
  expect(prop('Select', 'error')?.type).toBe('string | ReactElement | false | null');
  // Radix から来る props
  expect(prop('Dialog', 'onOpenChange')?.type).toBe('(open: boolean) => void');
});

it.each([
  ['DialogTrigger', 'button'],
  ['DialogClose', 'button'],
  ['DialogContent', 'div'],
  ['DialogBody', 'div'],
  ['TableHeaderCell', 'th'],
])('%s は、%s の props を渡せると分かる', (name, element) => {
  expect(component(name).element).toBe(element);
});

it('要素を出さない Dialog には、element が無い', () => {
  expect(component('Dialog').element).toBeUndefined();
});

it('HTML に元からある props も、部品が付けた既定値が分かる', () => {
  expect(prop('TableHeaderCell', 'scope')).toMatchObject({ type: 'string', default: "'col'" });
  expect(prop('TableHeaderCell', 'scope')?.description).toBeTruthy();
  expect(prop('TextArea', 'rows')).toMatchObject({ type: 'number', default: '3' });
});

it('元の要素と、受け取らない props が出る。HTML に元からある props は並べない', () => {
  expect(component('Select')).toMatchObject({ element: 'select' });
  expect(component('Select').notAccepted!.sort()).toEqual(['multiple', 'size']);
  expect(prop('Select', 'onChange')).toBeUndefined();
  expect(list.types.map((type) => type.name)).toContain('ComboboxOption');
});
