export interface ChartSeries {
  label: string;
  values: readonly number[];
}

const COLORS = ['var(--ap-accent)', '#7aa2f7', 'var(--ap-warn)'] as const;

export function SeriesChart({
  series,
  labels,
  ariaLabel,
  unit,
}: {
  series: readonly ChartSeries[];
  labels: readonly string[];
  ariaLabel: string;
  unit?: string;
}) {
  const values = series.flatMap((item) => item.values).filter(Number.isFinite);
  if (values.length === 0) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = Math.max(max - min, 1);
  const left = 28;
  const right = 620;
  const top = 16;
  const bottom = 162;
  const x = (index: number, length: number) =>
    length < 2 ? (left + right) / 2 : left + (index / (length - 1)) * (right - left);
  const y = (value: number) => bottom - ((value - min) / range) * (bottom - top);
  const shownLabels = labels.filter((_, index) => index === 0 || index === labels.length - 1 || index === Math.floor(labels.length / 2));

  return (
    <div className="flex h-full min-h-0 flex-col px-3 pb-2 pt-3">
      <svg className="min-h-0 w-full flex-1 overflow-visible" viewBox="0 0 640 184" role="img" aria-label={ariaLabel}>
        {[0, 1, 2, 3].map((line) => {
          const gridY = top + (line / 3) * (bottom - top);
          const labelValue = max - (line / 3) * (max - min);
          return (
            <g key={line}>
              <line x1={left} x2={right} y1={gridY} y2={gridY} stroke="var(--ap-line)" strokeDasharray="3 5" />
              <text x="0" y={gridY + 3} fill="var(--ap-muted)" fontSize="9">
                {Number.isInteger(labelValue) ? labelValue : labelValue.toFixed(1)}{unit ? ` ${unit}` : ''}
              </text>
            </g>
          );
        })}
        {series.map((item, seriesIndex) => {
          const points = item.values
            .map((value, index) => (Number.isFinite(value) ? `${x(index, item.values.length)},${y(value)}` : null))
            .filter((point): point is string => point !== null)
            .join(' ');
          return (
            <g key={item.label}>
              <polyline
                points={points}
                fill="none"
                stroke={COLORS[seriesIndex % COLORS.length]}
                strokeWidth="2.5"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              {item.values.map((value, index) =>
                Number.isFinite(value) ? (
                  <circle
                    key={`${item.label}-${index}`}
                    cx={x(index, item.values.length)}
                    cy={y(value)}
                    r="2.5"
                    fill={COLORS[seriesIndex % COLORS.length]}
                  />
                ) : null,
              )}
            </g>
          );
        })}
      </svg>
      <div className="flex items-center justify-between pl-7 text-[9.5px] text-dim" aria-hidden="true">
        {shownLabels.map((label, index) => <span key={`${label}-${index}`}>{label}</span>)}
      </div>
      {series.length > 1 ? (
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 pl-7 text-[10px] text-muted" aria-label="Chart legend">
          {series.map((item, index) => (
            <li key={item.label} className="flex items-center gap-1.5">
              <span className="size-2 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} aria-hidden="true" />
              {item.label}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
