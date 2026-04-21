import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import type { AnalysisIssue, AnalysisResult, ExerciseDefinition, PoseFrame, RecommendationItem } from "../../types";
import { analyzePose } from "../analysis/postureAnalyzer";
import { createPoseEngine } from "../pose";
import type { PoseEngine } from "../pose/poseEngine";
import { useMotionTracker } from "./useMotionTracker";

// 平滑处理配置
const SMOOTHING_CONFIG = {
  alpha: 0.3, // EMA系数，越小越平滑（0-1之间）
  minConfidence: 0.5 // 最小可见度阈值
};

interface SmoothedPoint {
  x: number;
  y: number;
  z?: number;
  visibility: number;
}

type PointKey = string;

function lerp(start: number, end: number, alpha: number): number {
  return start + (end - start) * alpha;
}

function smoothPoints(
  current: Record<string, { x: number; y: number; z?: number; visibility: number } | null>,
  previous: Map<PointKey, SmoothedPoint>,
  alpha: number,
  minConfidence: number
): Map<PointKey, SmoothedPoint> {
  const smoothed = new Map<PointKey, SmoothedPoint>();

  for (const [key, point] of Object.entries(current)) {
    if (!point || point.visibility < minConfidence) {
      // 如果当前点不可见或置信度低，使用之前的值并逐渐降低可见度
      const prev = previous.get(key);
      if (prev) {
        smoothed.set(key, {
          ...prev,
          visibility: Math.max(0, prev.visibility - 0.1)
        });
      }
      continue;
    }

    const prev = previous.get(key);
    if (prev) {
      // 使用指数移动平均进行平滑
      smoothed.set(key, {
        x: lerp(prev.x, point.x, alpha),
        y: lerp(prev.y, point.y, alpha),
        z: point.z !== undefined ? lerp(prev.z ?? 0, point.z, alpha) : undefined,
        visibility: lerp(prev.visibility, point.visibility, alpha * 0.5) // 可见度变化更缓慢
      });
    } else {
      // 第一帧，直接使用当前值
      smoothed.set(key, {
        x: point.x,
        y: point.y,
        z: point.z,
        visibility: point.visibility
      });
    }
  }

  return smoothed;
}

function mergeIssues(history: RecommendationItem[], issues: AnalysisIssue[]) {
  const next = new Map(history.map((item) => [item.id, item]));

  for (const issue of issues) {
    const current = next.get(issue.id);
    if (current) {
      next.set(issue.id, {
        ...current,
        detail: issue.detail,
        severity: Math.max(current.severity, issue.severity) as 1 | 2 | 3,
        count: current.count + 1
      });
    } else {
      next.set(issue.id, {
        id: issue.id,
        label: issue.label,
        detail: issue.detail,
        severity: issue.severity,
        count: 1
      });
    }
  }

  return Array.from(next.values())
    .sort((a, b) => b.count * b.severity - a.count * a.severity)
    .slice(0, 8);
}

export function useRealtimeAnalysis(
  videoRef: RefObject<HTMLVideoElement>,
  exercise: ExerciseDefinition,
  isReady: boolean
) {
  const engineRef = useRef<PoseEngine | null>(null);
  const loopRef = useRef<number | null>(null);
  const busyRef = useRef(false);
  const mergeTickRef = useRef(0);
  const analysisTickRef = useRef(0);
  const smoothedPointsRef = useRef<Map<PointKey, SmoothedPoint>>(new Map()); // 新增：保存平滑后的点
  const [frame, setFrame] = useState<PoseFrame | null>(null);
  const [analysis, setAnalysis] = useState<AnalysisResult>(() => analyzePose(null, exercise));
  const [engineLabel, setEngineLabel] = useState("加载中");
  const [recommendations, setRecommendations] = useState<RecommendationItem[]>([]);

  useEffect(() => {
    let mounted = true;

    async function setup() {
      const engine = await createPoseEngine();
      if (!mounted) {
        engine.dispose();
        return;
      }
      engineRef.current = engine;
      setEngineLabel(engine.modeLabel);
    }

    void setup();

    return () => {
      mounted = false;
      if (loopRef.current) {
        cancelAnimationFrame(loopRef.current);
      }
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    setFrame(null);
    setRecommendations([]);
    analysisTickRef.current = 0;
  }, [exercise.id]);

  useEffect(() => {
    analysisTickRef.current += 1;
    if (analysisTickRef.current % 8 !== 0 && frame) {
      return;
    }

    const nextAnalysis = analyzePose(frame, exercise);
    setAnalysis(nextAnalysis);

    mergeTickRef.current += 1;
    if (nextAnalysis.issues.length && mergeTickRef.current % 3 === 0) {
      setRecommendations((current) => mergeIssues(current, nextAnalysis.issues));
    }
  }, [exercise, frame]);

  useEffect(() => {
    if (!isReady || !videoRef.current || !engineRef.current) {
      return;
    }

    const tick = async () => {
      if (!videoRef.current || !engineRef.current) {
        return;
      }

      if (!busyRef.current) {
        busyRef.current = true;
        try {
          const nextFrame = await engineRef.current.estimate(videoRef.current, performance.now());
          if (nextFrame) {
            // 应用平滑处理
            const smoothed = smoothPoints(
              nextFrame.landmarks,
              smoothedPointsRef.current,
              SMOOTHING_CONFIG.alpha,
              SMOOTHING_CONFIG.minConfidence
            );
            smoothedPointsRef.current = smoothed;

            // 将平滑后的点转换为PoseFrame格式
            const smoothedFrame: PoseFrame = {
              ...nextFrame,
              landmarks: Object.fromEntries(smoothed) as any
            };
            
            setFrame(smoothedFrame);
          }
        } finally {
          busyRef.current = false;
        }
      }

      loopRef.current = requestAnimationFrame(tick);
    };

    loopRef.current = requestAnimationFrame(tick);

    return () => {
      if (loopRef.current) {
        cancelAnimationFrame(loopRef.current);
        loopRef.current = null;
      }
    };
  }, [isReady, videoRef]);

  const highlightedRecommendation = useMemo(() => recommendations[0] ?? null, [recommendations]);
  const motion = useMotionTracker(frame, exercise, analysis);

  return {
    frame,
    analysis,
    engineLabel,
    recommendations,
    highlightedRecommendation,
    motion
  };
}
