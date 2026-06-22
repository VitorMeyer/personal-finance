type MiniChartProps = {
  points: number[];
  label: string;
};

export function MiniChart({ points, label }: MiniChartProps) {
  const max = Math.max(...points);
  const min = Math.min(...points);
  const range = max - min || 1;
  const path = points
    .map((point, index) => {
      const x = (index / (points.length - 1)) * 100;
      const y = 60 - ((point - min) / range) * 48;
      return `${index === 0 ? "M" : "L"} ${x.toFixed(2)} ${y.toFixed(2)}`;
    })
    .join(" ");

  return (
    <section className="chartCard" aria-label={label}>
      <svg viewBox="0 0 100 64" role="img" aria-hidden="true" preserveAspectRatio="none">
        <path d={path} fill="none" stroke="var(--color-primary)" strokeLinecap="round" strokeWidth="3" />
      </svg>
    </section>
  );
}
