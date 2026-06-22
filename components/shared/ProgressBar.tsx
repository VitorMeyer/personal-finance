type ProgressStatus = "on_track" | "warning" | "completed" | "exceeded";

type ProgressBarProps = {
  value: number;
  status?: ProgressStatus;
};

export function ProgressBar({ value, status }: ProgressBarProps) {
  const indicatorClass = status === "exceeded" ? "bg-destructive" : status === "warning" ? "bg-foreground" : "bg-primary";

  return (
    <div className="h-2 rounded-full bg-muted" aria-label={`Progresso ${Math.round(value)}%`} role="img">
      <div className={`h-full rounded-full ${indicatorClass}`} style={{ width: `${value}%` }} />
    </div>
  );
}
