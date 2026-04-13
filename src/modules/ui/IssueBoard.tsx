import type { RecommendationItem } from "../../types";

interface IssueBoardProps {
  items: RecommendationItem[];
}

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
        {items.map((item, index) => (
          <article
            key={item.id}
            className={`issue-pill severity-${item.severity} rank-${Math.min(index + 1, 4)}`}
          >
            <div className="issue-topline">
              <strong>{item.label}</strong>
              <span>{item.count} 次</span>
            </div>
            <p>{item.detail}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
