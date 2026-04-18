import type { PoseFrame } from "../../types";

export interface PoseEngine {
  init(): Promise<void>;
  estimate(video: HTMLVideoElement, timestamp: number): Promise<PoseFrame | null>;
  dispose(): void;
  readonly modeLabel: string;
}
