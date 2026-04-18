import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import type { AnalysisIssue, AnalysisResult, ExerciseDefinition, PoseFrame, RecommendationItem } from "../../types";
import { analyzePose } from "../analysis/postureAnalyzer";
import { createPoseEngine } from "../pose";
import type { PoseEngine } from "../pose/poseEngine";
import { useMotionTracker } from "./useMotionTracker";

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
            setFrame(nextFrame);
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
