import type { MetricItem } from "../../types";

interface MetricCardProps {
  metric: MetricItem;
  onHelpClick?: () => void;
}

// 指标计算说明映射
const METRIC_DESCRIPTIONS: Record<string, string> = {
  "肩线": "左右肩膀水平角度差，0-5°优秀",
  "骨盆": "左右髋部水平角度差，0-5°优秀",
  "躯干": "躯干中心线与垂直线的夹角",
  "头前伸": "鼻尖到躯干中心的水平距离",
  "对称": "身体左右两侧对称程度百分比",
  "肘角": "肩-肘-腕三点形成的角度",
  "膝线": "双膝与双踝距离比值",
  "成线": "头肩髋是否保持一条直线",
  "肩胛": "肩胛骨稳定性评估",
  "摆动": "动作过程中躯干摆动幅度",
  "侧偏": "坐姿时躯干左右偏移程度"
};

export function MetricCard({ metric, onHelpClick }: MetricCardProps) {
  const description = METRIC_DESCRIPTIONS[metric.label] || "点击查看详细计算说明";
  
  return (
    <div className={`metric-card tone-${metric.tone ?? "good"}`} title={description}>
      <div className="metric-header">
        <span className="metric-label">{metric.label}</span>
        {onHelpClick && (
          <button 
            className="metric-help-btn" 
            onClick={onHelpClick}
            title="查看详细帮助文档"
          >
            ?
          </button>
        )}
      </div>
      <strong className="metric-value">
        {metric.value}
        {metric.suffix ?? ""}
      </strong>
    </div>
  );
}
