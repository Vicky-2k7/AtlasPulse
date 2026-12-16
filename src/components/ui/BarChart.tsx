export function BarChart({
  labels,
  values,
  ariaLabel,
}: {
  labels: readonly string[];
  values: readonly number[];
  ariaLabel: string;
}) {
  const max = Math.max(1, ...values.filter(Number.isFinite));
  const width = 600;
  const height = 184;
  const left = 32;
  const right = width - 8;
  const top = 12;
  const bottom = 146;
  const slot = (right - left) / Math.max(labels.length, 1);

  return (
    <div className="h-full px-3 pb-2 pt-3">
      <svg className="h-full w-full" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={ariaLabel}>
        {[0, 1, 2, 3].map((line) => {
          const y = top + (line / 3) * (bottom - top);
          const value = Math.round(max * (1 - line / 3));
          return (
            <g key={line}>
              <line x1={left} x2={right} y1={y} y2={y} stroke="var(--ap-line)" strokeDasharray="3 5" />
              <text x="0" y={y + 3} fill="var(--ap-muted)" fontSize="9">{value}</text>
            </g>
          );
        })}
        {labels.map((label, index) => {
          const value = Math.max(0, values[index] ?? 0);
          const barHeight = ((value / max) * (bottom - top));
          const x = left + index * slot + slot * 0.2;
          const barWidth = slot * 0.6;
          return (
            <g key={label}>
              <rect x={x} y={bottom - barHeight} width={barWidth} height={barHeight} rx="3" fill="var(--ap-accent)" />
              <text x={x + barWidth / 2} y={Math.max(top - 1, bottom - barHeight - 5)} textAnchor="middle" fill="var(--ap-muted)" fontSize="9">{value}</text>
              <text x={x + barWidth / 2} y={bottom + 20} textAnchor="middle" fill="var(--ap-muted)" fontSize="10">{label}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
