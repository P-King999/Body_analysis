import type { PoseEngine } from "./poseEngine";
import { MediaPipePoseEngine } from "./mediapipePoseEngine";
import { MockPoseEngine } from "./mockPoseEngine";

export async function createPoseEngine(): Promise<PoseEngine> {
  const engine = new MediaPipePoseEngine();

  try {
    await engine.init();
    return engine;
  } catch (error) {
    console.warn("Pose engine fallback to mock mode:", error);
    const fallback = new MockPoseEngine();
    await fallback.init();
    return fallback;
  }
}
