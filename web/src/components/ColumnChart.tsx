'use client';
import { useState, type KeyboardEvent } from 'react';

export interface Column {
  /** Full name, shown when the column is pointed at. */
  name: string;
  /** Short text under the axis; leave out to keep the axis readable. */
  tick?: string;
  value: number;
  /** Extra line in the readout. */
  detail?: string;
}

/** Top of the axis: the next even step above the largest value, so the half-way line is a whole number. */
function axisTop(values: number[]): number {
  const max = Math.max(2, ...values);
  const size = 10 ** Math.floor(Math.log10(max));
  const step = [1, 2, 4, 5, 10].find(s => s * size >= max)! * size;
  return step % 2 ? step + 1 : step;
}

/**
 * Small column chart for counts. Drawn with plain elements instead of a chart library, which would
 * weigh more than the rest of the page. Works with mouse, touch and arrow keys, and has a table.
 */
export function ColumnChart({ label, unit, columns }: { label: string; unit: string; columns: Column[] }) {
  const [active, setActive] = useState<number | null>(null);
  const top = axisTop(columns.map(c => c.value));
  const total = columns.reduce((sum, c) => sum + c.value, 0);
  const shown = active === null ? undefined : columns[active];
  // Keeps the readout inside the chart at both ends
  const left = Math.min(86, Math.max(14, (((active ?? 0) + 0.5) / columns.length) * 100));

  function onKeyDown(event: KeyboardEvent) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const from = active ?? (step > 0 ? -1 : columns.length);
    setActive(Math.min(columns.length - 1, Math.max(0, from + step)));
  }

  return (
    <div className="column-chart">
      <div className="chart" tabIndex={0} role="img" aria-label={`${label}: ${total} ${unit} in total. Use the arrow keys to read each column.`}
        onKeyDown={onKeyDown} onBlur={() => setActive(null)} onPointerLeave={() => setActive(null)}>
        <div className="scale"><span>{top}</span><span>{top / 2}</span><span>0</span></div>
        <div className="plot">
          <div className="columns">
            {columns.map((c, i) => (
              <div key={c.name} className={`slot ${i === active ? 'active' : ''}`} onPointerEnter={() => setActive(i)} onPointerDown={() => setActive(i)}>
                <span className="column" style={{ height: `${(c.value / top) * 100}%` }} />
              </div>
            ))}
          </div>
          {shown && (
            <div className="readout" style={{ left: `${left}%` }}>
              <strong>{shown.value} {unit}</strong>
              <span>{shown.name}</span>
              {shown.detail && <span>{shown.detail}</span>}
            </div>
          )}
        </div>
        <div className="ticks">{columns.map(c => <span key={c.name}>{c.tick}</span>)}</div>
      </div>
      <p className="sr-only" aria-live="polite">{shown && `${shown.name}: ${shown.value} ${unit}`}</p>

      <details>
        <summary>Show as table</summary>
        <div className="table-container">
          <table className="data-table">
            <tbody>
              {columns.map(c => (
                <tr key={c.name}><td>{c.name}</td><td className="number">{c.value}</td>{c.detail && <td className="muted">{c.detail}</td>}</tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
