import { Badge } from "./Badge";
import type { QuickStat } from "../types";

type MetricCardProps = {
  stat: QuickStat;
};

export function MetricCard({ stat }: MetricCardProps) {
  return (
    <div className="metric-card">
      <div className="metric-card__label">{stat.label}</div>
      <div className="metric-card__value">{stat.value}</div>
      <Badge tone={stat.tone}>{stat.label}</Badge>
    </div>
  );
}
