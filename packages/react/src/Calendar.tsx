import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { addDays, addMonths, clamp, inRange, today, weekday, weeksOfMonth } from './dates.js';

export interface CalendarProps {
  value: string | null;
  onSelect: (value: string) => void;
  min?: string;
  max?: string;
  weekStartsOn: 0 | 1;
}

const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'];
const monthLabel = (iso: string) => `${Number(iso.slice(0, 4))}年${Number(iso.slice(5, 7))}月`;
const dayLabel = (iso: string) =>
  `${monthLabel(iso)}${Number(iso.slice(8))}日 ${WEEKDAYS[weekday(iso)]}曜日`;

/** 1 か月のカレンダー（index.ts からは出さない）。Tab で入れる日は 1 つだけで、日の間は矢印で移る */
export function Calendar({ value, onSelect, min, max, weekStartsOn }: CalendarProps) {
  const [reached, setActive] = useState(value ?? today());
  const active = clamp(reached, min, max);
  const tableRef = useRef<HTMLTableElement>(null);
  const movedByKey = useRef(false);
  const label = monthLabel(active);

  useEffect(() => {
    if (movedByKey.current) tableRef.current!.querySelector<HTMLElement>('[tabindex="0"]')!.focus();
    movedByKey.current = false;
  }, [active]);

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return; // ブラウザの「戻る」など
    const column = (weekday(active) - weekStartsOn + 7) % 7;
    const moves: Record<string, () => string> = {
      ArrowLeft: () => addDays(active, -1),
      ArrowRight: () => addDays(active, 1),
      ArrowUp: () => addDays(active, -7),
      ArrowDown: () => addDays(active, 7),
      PageUp: () => addMonths(active, -1),
      PageDown: () => addMonths(active, 1),
      Home: () => addDays(active, -column),
      End: () => addDays(active, 6 - column),
    };
    const next = moves[event.key]?.();
    if (!next) return;
    event.preventDefault();
    const target = clamp(next, min, max);
    if (target === active) return;
    movedByKey.current = true;
    setActive(target);
  };

  const move = (months: -1 | 1) => {
    const target = clamp(addMonths(active, months), min, max);
    const stuck = monthLabel(target) === label;
    return (
      <button
        type="button"
        className="ds-calendar-move"
        aria-label={months < 0 ? '前の月' : '次の月'}
        // disabled にすると、端の月に着いたときにフォーカスが消える
        aria-disabled={stuck}
        onClick={() => stuck || setActive(target)}
      >
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" aria-hidden="true">
          <path
            d={months < 0 ? 'M12 5l-5 5 5 5' : 'M8 5l5 5-5 5'}
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
    );
  };

  return (
    <div className="ds-calendar">
      <div className="ds-calendar-header">
        {move(-1)}
        <div aria-live="polite">{label}</div>
        {move(1)}
      </div>
      <table ref={tableRef} role="grid" aria-label={label} onKeyDown={onKeyDown}>
        <thead>
          <tr>
            {WEEKDAYS.map((_, i) => WEEKDAYS[(i + weekStartsOn) % 7]!).map((name) => (
              <th key={name} scope="col" abbr={`${name}曜日`}>
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeksOfMonth(active, weekStartsOn).map((week, i) => (
            <tr key={i}>
              {week.map((day, j) => (
                <td key={j} role="gridcell" aria-selected={day ? day === value : undefined}>
                  {day && (
                    <button
                      type="button"
                      className="ds-calendar-day"
                      tabIndex={day === active ? 0 : -1}
                      disabled={!inRange(day, min, max)}
                      aria-label={dayLabel(day)}
                      aria-current={day === today() ? 'date' : undefined}
                      onClick={() => onSelect(day)}
                    >
                      {Number(day.slice(8))}
                    </button>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
