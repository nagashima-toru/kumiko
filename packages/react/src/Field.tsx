import { useId } from 'react';
import type { AriaAttributes, ComponentPropsWithRef, ReactElement, ReactNode } from 'react';
import { classNames } from './classNames.js';

/** 補足とエラーの文。数や配列は、文の無い枠や裸の「0」が出るので受け取らない */
type FieldText = string | ReactElement | false | null;

export interface FieldProps {
  /** ラベル。読み上げの名前になる */
  label: string;
  /** ラベルを見た目だけ隠す（読み上げには残す）。検索など、見れば分かる所だけに使う */
  labelHidden?: boolean;
  /** ラベルの下の補足。読み上げの説明になる */
  hint?: FieldText;
  /** 入力欄の下のエラーの文。渡している間、欄をエラーの見た目にする */
  error?: FieldText;
  /** `required` のとき、ラベルの横に出す文字 */
  requiredLabel?: string;
  /** 一番外の要素に付けるクラス名 */
  className?: string;
}

/** 入力の部品に共通の仕組み（index.ts からは出さない）。props を、枠と入力の要素に渡すものに分ける */
export function useField<
  P extends FieldProps & AriaAttributes & { id?: string; required?: boolean },
>(props: P) {
  const { label, labelHidden, hint, error, requiredLabel = '必須', className, ...rest } = props;
  const autoId = useId();
  const id = props.id ?? autoId;
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  return {
    field: {
      ...{ id, label, labelHidden, hint, hintId, error, errorId, className },
      requiredLabel: props.required ? requiredLabel : undefined,
    },
    control: {
      ...rest,
      id,
      'aria-describedby': classNames(props['aria-describedby'], hintId, errorId) || undefined,
      'aria-invalid': error ? true : props['aria-invalid'],
    },
  };
}

type FieldLayoutProps = ReturnType<typeof useField>['field'] & {
  children: ReactNode;
  /** 欄が 1 つでなく、まとまりのとき。一番外の要素に渡し、ラベルをまとまりの名前にする */
  group?: ComponentPropsWithRef<'div'>;
};

export function Field({ children, group, ...field }: FieldLayoutProps) {
  // ラベルを隠しても「必須」は見せる
  const hidden = field.labelHidden ? 'ds-field-label-hidden' : undefined;
  const labelId = `${field.id}-label`;
  return (
    <div
      {...group}
      aria-labelledby={group && labelId}
      className={classNames('ds-field', field.className)}
    >
      <div className={hidden && !field.requiredLabel ? hidden : 'ds-field-label'}>
        {group ? (
          <span id={labelId} className={hidden}>
            {field.label}
          </span>
        ) : (
          <label htmlFor={field.id} className={hidden}>
            {field.label}
          </label>
        )}
        {/* 読み上げには required で伝わるので、二重に読ませない */}
        {field.requiredLabel && (
          <span className="ds-field-required" aria-hidden="true">
            {field.requiredLabel}
          </span>
        )}
      </div>
      {field.hint && (
        <div className="ds-field-hint" id={field.hintId}>
          {field.hint}
        </div>
      )}
      {children}
      {field.error && (
        <div className="ds-field-error">
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" aria-hidden="true">
            <path
              d="M10 6v5m0 3v.01M2 10a8 8 0 1 1 0 .01"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
          <div id={field.errorId}>{field.error}</div>
        </div>
      )}
    </div>
  );
}
