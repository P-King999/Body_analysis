import type { ExerciseDefinition } from "../../types";

interface ExercisePanelProps {
  exercise: ExerciseDefinition;
}

export function ExercisePanel({ exercise }: ExercisePanelProps) {
  return (
    <div className="glass-panel exercise-panel">
      <div className="exercise-header">
        <div className="exercise-badge">{exercise.category === "screening" ? "体态筛查" : "动作分析"}</div>
        <div>
          <h2>{exercise.name}</h2>
          <p className="view-hint">推荐机位：{exercise.viewHint === "side" ? "侧面" : exercise.viewHint === "front" ? "正面" : "全身"}</p>
        </div>
      </div>
      <p className="exercise-description">{exercise.description}</p>
      <ul className="cue-list">
        {exercise.cues.map((cue) => (
          <li key={cue}>{cue}</li>
        ))}
      </ul>
    </div>
  );
}
