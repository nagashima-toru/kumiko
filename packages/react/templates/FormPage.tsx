'use client';

// 入力フォームの画面。入力の確かめ、最初の間違いへの移動、保存中、保存の失敗が入っている。
// 使い方: アプリに写し、FormValues の項目・文言・確かめ方を、アプリのものに替える。使わない部分は消す
import {
  Button,
  Checkbox,
  DateField,
  FileField,
  Radio,
  RadioGroup,
  Select,
  TextArea,
  TextField,
} from '@kumiko-ds/react';
import { useRef, useState } from 'react';
import type { FormEvent } from 'react';

export interface FormValues {
  name: string;
  owner: string;
  dueOn: string | null;
  scope: string;
  note: string;
  file: File | null;
  notify: boolean;
}

export interface FormPageProps {
  owners: string[];
  /** 保存する。終わったら、アプリが次の画面に移す。失敗したら throw する */
  onSave: (values: FormValues) => Promise<void>;
  onCancel: () => void;
}

const maxFileSize = 10 * 1024 * 1024;

/** 間違いの文。画面に並ぶ順に書く（最初の間違いにフォーカスを移すため） */
function validate(values: FormValues) {
  return {
    name: !values.name.trim() && '名前を入れてください',
    owner: !values.owner && '担当を選んでください',
    dueOn: !values.dueOn && '期限を入れてください',
    file: !!values.file && values.file.size > maxFileSize && '10MB までのファイルを選んでください',
  };
}

export function FormPage({ owners, onSave, onCancel }: FormPageProps) {
  const [values, setValues] = useState<FormValues>({
    name: '',
    owner: '',
    dueOn: null,
    scope: 'team',
    note: '',
    file: null,
    notify: true,
  });
  const [submitted, setSubmitted] = useState(false);
  const [state, setState] = useState<'idle' | 'saving' | 'failed'>('idle');
  const submitRef = useRef<HTMLButtonElement>(null);
  const fields = useRef<Record<string, HTMLElement | null>>({});

  const set = (change: Partial<FormValues>) => setValues((now) => ({ ...now, ...change }));
  const errors = validate(values);
  // 送る前は間違いを出さない。送ったあとは、直したらすぐ消す
  const errorOf = (key: keyof typeof errors) => submitted && errors[key];

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (state === 'saving') return;
    setSubmitted(true);
    setState('idle'); // 前の失敗の文を消す
    const firstError = Object.entries(errors).find(([, error]) => error);
    if (firstError) {
      fields.current[firstError[0]]?.focus();
      return;
    }
    // 保存中は欄を止めるので、フォーカスを止めないボタンに移しておく
    submitRef.current?.focus();
    setState('saving');
    try {
      await onSave(values);
      setState('idle');
    } catch {
      setState('failed');
    }
  };

  return (
    <main className="mx-auto grid max-w-2xl grid-cols-1 gap-stack-md p-4">
      <div>
        <h1 className="text-2xl font-semibold text-text-primary">書類を追加</h1>
        <p className="text-sm text-text-secondary">追加すると、チームの一覧に出ます。</p>
      </div>

      {/* 間違いの文は部品で出すので、ブラウザの確かめは止める */}
      <form
        noValidate
        onSubmit={submit}
        className="grid grid-cols-1 gap-6 rounded-lg border border-border-default bg-surface-default p-inset-md shadow-sm sm:p-inset-lg"
      >
        {/* 保存中に変えた内容は保存されないので、その間は欄を止める */}
        <fieldset disabled={state === 'saving'} className="contents">
          <TextField
            ref={(element) => void (fields.current.name = element)}
            label="名前"
            required
            value={values.name}
            onChange={(event) => set({ name: event.target.value })}
            error={errorOf('name')}
          />
          <Select
            ref={(element) => void (fields.current.owner = element)}
            label="担当"
            required
            value={values.owner}
            onChange={(event) => set({ owner: event.target.value })}
            error={errorOf('owner')}
          >
            <option value="">選んでください</option>
            {owners.map((owner) => (
              <option key={owner}>{owner}</option>
            ))}
          </Select>
          <DateField
            ref={(element) => void (fields.current.dueOn = element)}
            label="期限"
            required
            value={values.dueOn}
            onValueChange={(dueOn) => set({ dueOn })}
            error={errorOf('dueOn')}
          />
          <RadioGroup
            label="見せる相手"
            value={values.scope}
            onChange={(event) => set({ scope: event.target.value })}
          >
            <Radio value="team" label="チームの全員" />
            <Radio value="owner" label="担当だけ" />
          </RadioGroup>
          <FileField
            ref={(element) => void (fields.current.file = element)}
            label="添付"
            hint="10MB まで"
            onChange={(event) => set({ file: event.target.files?.[0] ?? null })}
            error={errorOf('file')}
          />
          <TextArea
            label="メモ"
            value={values.note}
            onChange={(event) => set({ note: event.target.value })}
          />
          <Checkbox
            label="担当に知らせる"
            checked={values.notify}
            onChange={(event) => set({ notify: event.target.checked })}
          />
        </fieldset>

        {state === 'failed' && (
          <p role="alert" className="text-sm text-status-danger-text">
            エラー: 保存できませんでした。入れた内容は残っています。もう一度試してください。
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="ghost" onClick={onCancel}>
            キャンセル
          </Button>
          <Button ref={submitRef} type="submit" variant="primary">
            {state === 'saving' ? '保存しています…' : '追加する'}
          </Button>
        </div>
      </form>
    </main>
  );
}
