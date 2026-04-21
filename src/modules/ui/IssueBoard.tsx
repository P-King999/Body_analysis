import type { RecommendationItem } from "../../types";

interface IssueBoardProps {
  items: RecommendationItem[];
}

// 问题类型的计算说明映射
const ISSUE_DESCRIPTIONS: Record<string, string> = {
  "高低肩": "通过左右肩膀Y坐标差值计算水平角度，反映双肩平衡程度",
  "骨盆倾斜": "通过左右髋部Y坐标差值计算，评估骨盆稳定性",
  "躯干侧偏": "计算肩中点到髋中点连线与垂直线的夹角",
  "圆肩风险": "测量鼻尖到躯干中心的水平距离，判断头前伸程度",
  "膝内扣风险": "比较膝距与踝距的比值，评估下肢力线",
  "O 型腿风险": "膝距明显大于踝距时的异常状态",
  "头前伸": "头部相对躯干前移的距离，久坐常见问题",
  "坐姿高低肩": "坐姿状态下左右肩高度差异",
  "坐姿侧偏": "坐姿时躯干左右偏移角度",
  "骨盆后倾风险": "坐姿时骨盆控制能力评估",
  "走路摆动偏大": "步态过程中躯干左右摆动幅度",
  "骨盆摆动偏大": "行走时骨盆控制稳定性",
  "行走膝内扣风险": "动态步态中的膝线轨迹评估",
  "深蹲前倾较多": "深蹲动作中躯干前倾角度过大",
  "深蹲膝内扣": "下蹲过程中膝盖向内偏移",
  "深蹲骨盆偏移": "深蹲时左右髋部高度不一致",
  "核心稳定不足": "俯卧撑或平板支撑时身体不成直线",
  "肩胛控制不足": "肩胛骨稳定性不够，左右肩高度不一致",
  "骨盆控制不足": "骨盆高度不稳定，容易塌腰或翘臀",
  "弓步膝线偏内": "弓步动作中前腿膝盖向内偏移",
  "弓步骨盆偏移": "弓步时左右髋高低不一致",
  "弓步躯干偏移": "弓步动作中躯干稳定性不足",
  "左右发力不均": "两侧肘角差距超过12度，发力不同步"
};

export function IssueBoard({ items }: IssueBoardProps) {
  if (!items.length) {
    return (
      <div className="glass-panel issue-board empty">
        <h3>当前重点</h3>
        <p>还没有累计到明显问题，先保持动作稳定继续采样。</p>
      </div>
    );
  }

  return (
    <div className="glass-panel issue-board">
      <h3>当前重点</h3>
      <div className="issue-list">
        {items.map((item, index) => {
          const description = ISSUE_DESCRIPTIONS[item.label] || "系统检测到的动作问题，点击帮助查看详细改善建议";
          
          return (
            <article
              key={item.id}
              className={`issue-pill severity-${item.severity} rank-${Math.min(index + 1, 4)}`}
              title={description}
            >
              <div className="issue-topline">
                <strong>{item.label}</strong>
                <span>{item.count} 次</span>
              </div>
              <p className="issue-detail">{item.detail}</p>
            </article>
          );
        })}
      </div>
    </div>
  );
}
