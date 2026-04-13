import { useEffect, useRef, useState } from "react";
import type { AnalysisResult, ExerciseDefinition, MotionState, PoseFrame } from "../../types";
import { angleAtPoint, average, clamp } from "../analysis/geometry";

function idle(detail = "等待动作开始"): MotionState {
  return {
    mode: "idle",
    phaseLabel: "待机",
    repCount: 0,
    holdSeconds: 0,
    rangePercent: 0,
    detail,
    cadenceLabel: "未开始"
  };
}

export function useMotionTracker(frame: PoseFrame | null, exercise: ExerciseDefinition, analysis: AnalysisResult) {
  const [motion, setMotion] = useState<MotionState>(() => idle());
  const repCountRef = useRef(0);
  const phaseRef = useRef("ready");
  const repStartRef = useRef(0);
  const holdStartRef = useRef<number | null>(null);
  const lastTickRef = useRef<number>(0);

  useEffect(() => {
    repCountRef.current = 0;
    phaseRef.current = "ready";
    repStartRef.current = 0;
    holdStartRef.current = null;
    lastTickRef.current = 0;
    setMotion(idle(exercise.category === "screening" ? "当前项目是体态筛查，不做动作计数。" : "等待动作进入识别区间。"));
  }, [exercise.id, exercise.category]);

  useEffect(() => {
    if (!frame) {
      return;
    }

    const now = frame.timestamp || performance.now();
    const leftHip = frame.landmarks.left_hip;
    const rightHip = frame.landmarks.right_hip;
    const leftKnee = frame.landmarks.left_knee;
    const rightKnee = frame.landmarks.right_knee;
    const leftAnkle = frame.landmarks.left_ankle;
    const rightAnkle = frame.landmarks.right_ankle;
    const leftShoulder = frame.landmarks.left_shoulder;
    const rightShoulder = frame.landmarks.right_shoulder;
    const leftElbow = frame.landmarks.left_elbow;
    const rightElbow = frame.landmarks.right_elbow;
    const leftWrist = frame.landmarks.left_wrist;
    const rightWrist = frame.landmarks.right_wrist;

    if (exercise.id === "bodyweight-squat" && leftHip && rightHip && leftKnee && rightKnee && leftAnkle && rightAnkle) {
      const leftKneeAngle = angleAtPoint(leftHip, leftKnee, leftAnkle);
      const rightKneeAngle = angleAtPoint(rightHip, rightKnee, rightAnkle);
      const kneeAngle = average([leftKneeAngle, rightKneeAngle]);
      const depth = clamp(((170 - kneeAngle) / 80) * 100, 0, 100);
      let phaseLabel = "站立准备";
      let detail = depth < 40 ? "下蹲还不够深，可以继续坐髋。" : "保持膝盖跟脚尖同向。";

      if (kneeAngle < 115) {
        phaseLabel = "蹲到底";
        if (phaseRef.current !== "bottom") {
          phaseRef.current = "bottom";
          repStartRef.current = now;
        }
      } else if (kneeAngle < 150) {
        phaseLabel = phaseRef.current === "bottom" ? "起身中" : "下蹲中";
      } else {
        phaseLabel = "站立准备";
        if (phaseRef.current === "bottom" && now - repStartRef.current > 180) {
          repCountRef.current += 1;
          phaseRef.current = "ready";
        }
      }

      setMotion({
        mode: "counter",
        phaseLabel,
        repCount: repCountRef.current,
        holdSeconds: 0,
        rangePercent: Math.round(depth),
        detail,
        cadenceLabel: depth > 55 ? "深度达标" : "深度偏浅"
      });
      lastTickRef.current = now;
      return;
    }

    if (exercise.id === "reverse-grip-pull-up" && leftShoulder && rightShoulder && leftElbow && rightElbow && leftWrist && rightWrist) {
      const leftElbowAngle = angleAtPoint(leftShoulder, leftElbow, leftWrist);
      const rightElbowAngle = angleAtPoint(rightShoulder, rightElbow, rightWrist);
      const elbowAngle = average([leftElbowAngle, rightElbowAngle]);
      const pullRange = clamp(((170 - elbowAngle) / 110) * 100, 0, 100);
      let phaseLabel = "悬垂准备";
      let detail = "保持肩胛下沉，避免身体摆动。";

      if (elbowAngle < 85) {
        phaseLabel = "上拉顶点";
        if (phaseRef.current !== "top") {
          phaseRef.current = "top";
          repStartRef.current = now;
        }
      } else if (elbowAngle < 145) {
        phaseLabel = phaseRef.current === "top" ? "下放中" : "上拉中";
        detail = phaseRef.current === "top" ? "控制下放速度，不要直接掉下去。" : "继续发力上拉，注意左右同步。";
      } else {
        phaseLabel = "悬垂准备";
        if (phaseRef.current === "top" && now - repStartRef.current > 200) {
          repCountRef.current += 1;
          phaseRef.current = "ready";
        }
      }

      setMotion({
        mode: "counter",
        phaseLabel,
        repCount: repCountRef.current,
        holdSeconds: 0,
        rangePercent: Math.round(pullRange),
        detail,
        cadenceLabel: pullRange > 70 ? "上拉充分" : "幅度可再完整"
      });
      lastTickRef.current = now;
      return;
    }

    if ((exercise.id === "plank" || exercise.id === "push-up") && leftShoulder && rightShoulder && leftHip && rightHip) {
      const stable = analysis.score >= (exercise.id === "plank" ? 72 : 68);
      if (exercise.id === "plank") {
        if (stable && holdStartRef.current === null) {
          holdStartRef.current = now;
        }
        if (!stable) {
          holdStartRef.current = null;
        }

        const holdSeconds = holdStartRef.current ? Math.max(0, (now - holdStartRef.current) / 1000) : 0;
        setMotion({
          mode: "timer",
          phaseLabel: stable ? "保持中" : "重新调整",
          repCount: 0,
          holdSeconds,
          rangePercent: Math.round(clamp(analysis.score, 0, 100)),
          detail: stable ? "继续收紧腹部和臀部，保持身体一条线。" : "先修正塌腰或翘臀，再重新开始计时。",
          cadenceLabel: stable ? "计时有效" : "姿势未达标"
        });
        lastTickRef.current = now;
        return;
      }

      const leftElbowAngle = leftElbow && leftWrist ? angleAtPoint(leftShoulder, leftElbow, leftWrist) : 180;
      const rightElbowAngle = rightElbow && rightWrist ? angleAtPoint(rightShoulder, rightElbow, rightWrist) : 180;
      const elbowAngle = average([leftElbowAngle, rightElbowAngle]);
      const pushRange = clamp(((170 - elbowAngle) / 95) * 100, 0, 100);
      let phaseLabel = "支撑准备";
      let detail = "保持头肩髋一条线。";

      if (elbowAngle < 95) {
        phaseLabel = "最低点";
        if (phaseRef.current !== "bottom") {
          phaseRef.current = "bottom";
          repStartRef.current = now;
        }
      } else if (elbowAngle < 150) {
        phaseLabel = phaseRef.current === "bottom" ? "撑起中" : "下放中";
        detail = phaseRef.current === "bottom" ? "向上撑起时别塌腰。" : "下放时保持肘部和躯干稳定。";
      } else {
        phaseLabel = "支撑准备";
        if (phaseRef.current === "bottom" && now - repStartRef.current > 180) {
          repCountRef.current += 1;
          phaseRef.current = "ready";
        }
      }

      setMotion({
        mode: "counter",
        phaseLabel,
        repCount: repCountRef.current,
        holdSeconds: 0,
        rangePercent: Math.round(pushRange),
        detail,
        cadenceLabel: pushRange > 68 ? "幅度不错" : "下放还不够"
      });
      lastTickRef.current = now;
      return;
    }

    setMotion(idle(exercise.category === "screening" ? "当前项目以体态筛查为主，不做计数。" : "这个动作的计数逻辑还可以继续扩充。"));
  }, [analysis, exercise, frame]);

  return motion;
}
