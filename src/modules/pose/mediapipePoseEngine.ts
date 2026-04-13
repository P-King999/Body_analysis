import {
  FilesetResolver,
  PoseLandmarker,
  type PoseLandmarkerResult
} from "@mediapipe/tasks-vision";
import type { PoseFrame, PosePointName } from "../../types";
import type { PoseEngine } from "./poseEngine";

const LANDMARK_MAP: Record<number, PosePointName> = {
  0: "nose",
  2: "left_eye",
  5: "right_eye",
  7: "left_ear",
  8: "right_ear",
  11: "left_shoulder",
  12: "right_shoulder",
  13: "left_elbow",
  14: "right_elbow",
  15: "left_wrist",
  16: "right_wrist",
  23: "left_hip",
  24: "right_hip",
  25: "left_knee",
  26: "right_knee",
  27: "left_ankle",
  28: "right_ankle"
};

const MODEL_ASSET =
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task";
const WASM_ROOT =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm";

export class MediaPipePoseEngine implements PoseEngine {
  readonly modeLabel = "\u5b9e\u65f6\u8bc6\u522b";
  private detector: PoseLandmarker | null = null;

  async init() {
    const vision = await FilesetResolver.forVisionTasks(WASM_ROOT);
    this.detector = await PoseLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: MODEL_ASSET
      },
      runningMode: "VIDEO",
      numPoses: 1,
      minPoseDetectionConfidence: 0.55,
      minPosePresenceConfidence: 0.55,
      minTrackingConfidence: 0.55
    });
  }

  async estimate(video: HTMLVideoElement, timestamp: number): Promise<PoseFrame | null> {
    if (!this.detector || video.readyState < 2) {
      return null;
    }

    const result: PoseLandmarkerResult = this.detector.detectForVideo(video, timestamp);
    const landmarks = result.landmarks[0];

    if (!landmarks) {
      return null;
    }

    return {
      timestamp,
      landmarks: Object.fromEntries(
        Object.entries(LANDMARK_MAP).map(([index, name]) => {
          const point = landmarks[Number(index)];
          return [
            name,
            {
              name,
              x: point.x,
              y: point.y,
              z: point.z,
              visibility: point.visibility ?? 1
            }
          ];
        })
      ) as PoseFrame["landmarks"]
    };
  }

  dispose() {
    this.detector?.close();
    this.detector = null;
  }
}