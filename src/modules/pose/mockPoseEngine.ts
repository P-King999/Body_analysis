import type { PoseFrame, PosePointName } from "../../types";
import type { PoseEngine } from "./poseEngine";

const mockLandmarks: Record<PosePointName, [number, number, number, number]> = {
  nose: [0.5, 0.16, 0, 1],
  left_eye: [0.48, 0.145, 0, 1],
  right_eye: [0.52, 0.145, 0, 1],
  left_ear: [0.45, 0.16, 0, 1],
  right_ear: [0.55, 0.16, 0, 1],
  left_shoulder: [0.32, 0.28, 0, 1],
  right_shoulder: [0.68, 0.275, 0, 1],
  left_elbow: [0.24, 0.2, 0, 1],
  right_elbow: [0.76, 0.2, 0, 1],
  left_wrist: [0.18, 0.1, 0, 1],
  right_wrist: [0.82, 0.1, 0, 1],
  left_hip: [0.42, 0.58, 0, 1],
  right_hip: [0.58, 0.58, 0, 1],
  left_knee: [0.44, 0.77, 0, 1],
  right_knee: [0.56, 0.77, 0, 1],
  left_ankle: [0.43, 0.97, 0, 1],
  right_ankle: [0.57, 0.97, 0, 1]
};

export class MockPoseEngine implements PoseEngine {
  readonly modeLabel = "\u6f14\u793a\u6a21\u5f0f";

  async init() {
    return Promise.resolve();
  }

  async estimate(_: HTMLVideoElement, timestamp: number): Promise<PoseFrame> {
    return {
      timestamp,
      landmarks: Object.fromEntries(
        Object.entries(mockLandmarks).map(([name, point]) => [
          name,
          {
            name: name as PosePointName,
            x: point[0],
            y: point[1],
            z: point[2],
            visibility: point[3]
          }
        ])
      ) as PoseFrame["landmarks"]
    };
  }

  dispose() {}
}