import type { MetricItem } from "../../types";

// 移动端指标说明映射
const MOBILE_METRIC_DESCRIPTIONS: Record<string, string> = {
  "肩线": "双肩水平角度差",
  "骨盆": "骨盆倾斜角度",
  "躯干": "躯干倾斜度",
  "头前伸": "头部前移距离",
  "对称": "左右对称性",
  "肘角": "手臂弯曲角度",
  "膝线": "下肢力线评估",
  "成线": "身体直线保持",
  "肩胛": "肩胛稳定性",
  "摆动": "动作摆动幅度"
};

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
        <div className="hud-score-item" title="综合评分：基于姿态质量和动作规范">
          <strong className="hud-value">{score}</strong>
          <span className="hud-label">得分</span>
        </div>
        <div className="hud-divider"></div>
        <div className="hud-score-item" title="对称性：身体左右平衡程度">
          <strong className="hud-value">{symmetry}%</strong>
          <span className="hud-label">对称</span>
        </div>
      </div>
      
      <div className="hud-metrics-grid">
        {metrics.map((metric) => {
          const description = MOBILE_METRIC_DESCRIPTIONS[metric.label] || metric.label;
          return (
            <div 
              key={metric.label} 
              className={`hud-metric-tag tone-${metric.tone || 'good'}`}
              title={`${description}：${metric.value}${metric.suffix || ''}`}
            >
              <div className="hud-metric-label">{metric.label}</div>
              <div className="hud-metric-value">
                {Math.round(metric.value)}{metric.suffix}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
