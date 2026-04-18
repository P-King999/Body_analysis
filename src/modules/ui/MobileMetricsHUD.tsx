import type { MetricItem } from "../../types";

interface MobileMetricsHUDProps {
  metrics: MetricItem[];
  score: number;
  symmetry: number;
}

export function MobileMetricsHUD({ metrics, score, symmetry }: MobileMetricsHUDProps) {
  if (metrics.length === 0) {
    return null;
  }

  return (
    <div className="mobile-metrics-hud">
      <div className="hud-score-row">
        <div className="hud-score-item">
          <strong className="hud-value">{score}</strong>
        </div>
        <div className="hud-score-item">
          <strong className="hud-value">{symmetry}%</strong>
        </div>
      </div>
      
      <div className="hud-metrics-grid">
        {metrics.map((metric) => (
          <div key={metric.label} className={`hud-metric-tag tone-${metric.tone || 'good'}`}>
            <div className="hud-metric-value">
              {Math.round(metric.value)}{metric.suffix}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
