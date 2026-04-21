import type { MotionState } from "../../types";

interface MotionPanelProps {
  motion: MotionState;
}

export function MotionPanel({ motion }: MotionPanelProps) {
  return (
    <div className="glass-panel motion-card">
      <div className="motion-topline">
        <div>
          <span className="motion-kicker">动作追踪</span>
          <h3>{motion.phaseLabel}</h3>
        </div>
        <span className={`motion-mode mode-${motion.mode}`}>{motion.cadenceLabel}</span>
      </div>
      <div className="motion-grid">
        <div className="motion-stat">
          <span>次数</span>
          <strong>{motion.repCount}</strong>
        </div>
        <div className="motion-stat">
          <span>时长</span>
          <strong>{motion.holdSeconds.toFixed(1)}s</strong>
        </div>
        <div className="motion-stat">
          <span>幅度</span>
          <strong>{motion.rangePercent}%</strong>
        </div>
      </div>
      <p className="motion-detail">{motion.detail}</p>
    </div>
  );
}
