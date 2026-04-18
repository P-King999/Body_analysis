import type { MetricItem } from "../../types";

interface MetricCardProps {
  item: MetricItem;
}

export function MetricCard({ item }: MetricCardProps) {
  return (
    <div className={`metric-card tone-${item.tone ?? "good"}`}>
      <span className="metric-label">{item.label}</span>
      <strong className="metric-value">
        {item.value}
        {item.suffix ?? ""}
      </strong>
    </div>
  );
}
