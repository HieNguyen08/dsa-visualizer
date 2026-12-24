interface Datum {
  key: string;
  label: string;
  value: number;
}

const tooltip =
  'pointer-events-none absolute z-10 hidden rounded-md border bg-popover px-2 py-1 text-xs whitespace-nowrap text-popover-foreground shadow-md group-hover:block group-focus:block';

/** Rounds up to a round even number, so the middle tick is whole too. */
function niceMax(max: number) {
  const target = Math.max(4, max);
  const power = 10 ** Math.floor(Math.log10(target));
  return ([2, 4, 6, 10].find((m) => m * power >= target) ?? 10) * power;
}

export function DataTable({ data, head }: { data: Datum[]; head: [string, string] }) {
  return (
    <details className="mt-4 text-sm">
      <summary className="w-fit cursor-pointer text-muted-foreground hover:text-foreground">Xem dạng bảng</summary>
      <table className="mt-2 w-full max-w-md">
        <thead>
          <tr className="border-b text-left text-muted-foreground">
            <th className="py-1.5 font-medium">{head[0]}</th>
            <th className="py-1.5 text-right font-medium">{head[1]}</th>
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.key} className="border-b last:border-0">
              <td className="py-1.5">{d.label}</td>
              <td className="py-1.5 text-right tabular-nums">{d.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

export function ColumnChart({ data, unit, title }: { data: Datum[]; unit: string; title: string }) {
  const max = niceMax(Math.max(...data.map((d) => d.value)));
  const ticks = [max, max / 2, 0];
  return (
    <div role="group" aria-label={title} className="flex gap-2 text-xs text-muted-foreground tabular-nums">
      <div className="flex h-44 flex-col justify-between text-right" aria-hidden>
        {ticks.map((t) => (
          <span key={t} className="-my-2">
            {t}
          </span>
        ))}
      </div>
      <div className="min-w-0 flex-1">
        <div className="relative h-44">
          <div className="absolute inset-0 flex flex-col justify-between" aria-hidden>
            {ticks.map((t) => (
              <span key={t} className="border-t" />
            ))}
          </div>
          <div className="absolute inset-0 flex">
            {data.map((d, i) => (
              <div
                key={d.key}
                tabIndex={0}
                role="img"
                aria-label={`${d.label}: ${d.value} ${unit}`}
                className="group relative flex flex-1 items-end justify-center rounded-sm outline-none focus-visible:bg-accent"
              >
                <span
                  className="w-3/5 max-w-6 rounded-t bg-primary transition-opacity group-hover:opacity-80"
                  style={{ height: `${(d.value / max) * 100}%` }}
                />
                <span className={`${tooltip} bottom-full mb-1 ${i < data.length / 2 ? 'left-0' : 'right-0'}`}>
                  <strong>
                    {d.value} {unit}
                  </strong>{' '}
                  {d.label}
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-2 flex justify-between" aria-hidden>
          <span>{data[0].label}</span>
          <span>{data[data.length - 1].label}</span>
        </div>
      </div>
    </div>
  );
}

export function BarList({ data, title }: { data: Datum[]; title: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <ul aria-label={title} className="space-y-3 text-sm">
      {data.map((d) => (
        <li key={d.key}>
          <span className="block truncate">{d.label}</span>
          <span className="mt-1 flex items-center gap-2">
            <span className="h-3 rounded-r bg-primary" style={{ width: `${(d.value / max) * 85}%` }} />
            <span className="text-muted-foreground tabular-nums">{d.value}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
