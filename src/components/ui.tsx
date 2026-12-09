export function Sparkline({
  values,
  color = "#b6f36a",
  height = 34,
  fill = true,
}: {
  values: number[];
  color?: string;
  height?: number;
  fill?: boolean;
}) {
  if (values.length < 2) return null;
  const w = 120;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => {
    const x = (i / (values.length - 1)) * w;
    const y = height - 4 - ((v - min) / span) * (height - 8);
    return `${x.toFixed(2)},${y.toFixed(2)}`;
  });
  const id = `g${color.replace("#", "")}`;

  return (
    <svg
      className="sparkline"
      viewBox={`0 0 ${w} ${height}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.35" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {fill && (
        <polygon
          points={`0,${height} ${pts.join(" ")} ${w},${height}`}
          fill={`url(#${id})`}
        />
      )}
      <polyline
        points={pts.join(" ")}
        fill="none"
        stroke={color}
        strokeWidth="1.6"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Gauge({
  value,
  max = 100,
  label,
  unit,
  tone = "lime",
}: {
  value: number;
  max?: number;
  label: string;
  unit: string;
  tone?: "lime" | "amber" | "red";
}) {
  const pct = Math.max(0, Math.min(1, value / max));
  const r = 38;
  const c = 2 * Math.PI * r;
  return (
    <div className="gauge">
      <svg viewBox="0 0 100 100">
        <circle cx="50" cy="50" r={r} className="gauge__track" />
        <circle
          cx="50"
          cy="50"
          r={r}
          className={`gauge__value gauge__value--${tone}`}
          strokeDasharray={`${c * pct} ${c}`}
        />
      </svg>
      <div className="gauge__inner">
        <strong>{value.toFixed(value % 1 === 0 ? 0 : 1)}</strong>
        <span>{unit}</span>
      </div>
      <p>{label}</p>
    </div>
  );
}
