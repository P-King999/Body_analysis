export type PosePointName =
  | "nose"
  | "left_eye"
  | "right_eye"
  | "left_ear"
  | "right_ear"
  | "left_shoulder"
  | "right_shoulder"
  | "left_elbow"
  | "right_elbow"
  | "left_wrist"
  | "right_wrist"
  | "left_hip"
  | "right_hip"
  | "left_knee"
  | "right_knee"
  | "left_ankle"
  | "right_ankle";

export interface PosePoint {
  name: PosePointName;
  x: number;
  y: number;
  z: number;
  visibility: number;
}

export interface PoseFrame {
  landmarks: Partial<Record<PosePointName, PosePoint>>;
  timestamp: number;
}

export interface MetricItem {
  label: string;
  value: number;
  suffix?: string;
  tone?: "good" | "warn" | "bad";
}

export type ExerciseCategory = "screening" | "exercise";

export interface ExerciseDefinition {
  id: string;
  name: string;
  shortName: string;
  description: string;
  cues: string[];
  category: ExerciseCategory;
  viewHint: "front" | "side" | "full-body";
}

export interface AnalysisIssue {
  id: string;
  label: string;
  detail: string;
  severity: 1 | 2 | 3;
  area: "neck" | "shoulder" | "spine" | "pelvis" | "knee" | "ankle" | "core" | "movement";
}

export interface RecommendationItem {
  id: string;
  label: string;
  detail: string;
  severity: 1 | 2 | 3;
  count: number;
}

export interface MotionState {
  mode: "idle" | "counter" | "timer";
  phaseLabel: string;
  repCount: number;
  holdSeconds: number;
  rangePercent: number;
  detail: string;
  cadenceLabel: string;
}

export interface AnalysisResult {
  score: number;
  symmetry: number;
  postureAngle: number;
  statusText: string;
  summary: string;
  metrics: MetricItem[];
  tips: string[];
  issues: AnalysisIssue[];
  confidenceText: string;
}

export interface CameraDeviceOption {
  id: string;
  label: string;
}

export type CameraResolution = "720p" | "1080p";

export type CameraFacing = "user" | "environment";

export interface CameraConfig {
  resolution: CameraResolution;
  facing: CameraFacing;
}
