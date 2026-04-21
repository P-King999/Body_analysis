import type { PosePoint } from "../../types";

export function angleAtPoint(a: PosePoint, b: PosePoint, c: PosePoint) {
  const abx = a.x - b.x;
  const aby = a.y - b.y;
  const cbx = c.x - b.x;
  const cby = c.y - b.y;
  const dot = abx * cbx + aby * cby;
  const mag = Math.hypot(abx, aby) * Math.hypot(cbx, cby);
  if (!mag) {
    return 0;
  }
  const cosine = Math.min(1, Math.max(-1, dot / mag));
  return (Math.acos(cosine) * 180) / Math.PI;
}

export function lineAngle(a: PosePoint, b: PosePoint) {
  return (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
}

export function horizontalTilt(a: PosePoint, b: PosePoint) {
  return Math.abs(lineAngle(a, b));
}

export function midPoint(a: PosePoint, b: PosePoint): PosePoint {
  return {
    name: a.name,
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    z: (a.z + b.z) / 2,
    visibility: Math.min(a.visibility, b.visibility)
  };
}

export function verticalLeanDeg(top: PosePoint, bottom: PosePoint) {
  const dx = top.x - bottom.x;
  const dy = bottom.y - top.y;
  return Math.abs((Math.atan2(dx, dy) * 180) / Math.PI);
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function distance(a: PosePoint, b: PosePoint) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function average(values: number[]) {
  if (!values.length) {
    return 0;
  }
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

/**
 * 检测实际拍摄视角
 * @returns "front" | "side" | "unknown"
 */
export function detectView(frame: { landmarks: Record<string, PosePoint | null> }): "front" | "side" | "unknown" {
  const leftShoulder = frame.landmarks.left_shoulder;
  const rightShoulder = frame.landmarks.right_shoulder;
  const leftHip = frame.landmarks.left_hip;
  const rightHip = frame.landmarks.right_hip;
  
  if (!leftShoulder || !rightShoulder || !leftHip || !rightHip) {
    return "unknown";
  }
  
  // 计算左右肩的Y坐标差异(正面视角应该有明显差异)
  const shoulderYDiff = Math.abs(leftShoulder.y - rightShoulder.y);
  // 计算左右肩的X坐标差异(侧面视角X差异大)
  const shoulderXDiff = Math.abs(leftShoulder.x - rightShoulder.x);
  
  // 计算左右髋的Y坐标差异
  const hipYDiff = Math.abs(leftHip.y - rightHip.y);
  const hipXDiff = Math.abs(leftHip.x - rightHip.x);
  
  // 综合判断
  const avgYDiff = (shoulderYDiff + hipYDiff) / 2;
  const avgXDiff = (shoulderXDiff + hipXDiff) / 2;
  
  console.log('视角检测数据:', {
    shoulderYDiff: shoulderYDiff.toFixed(4),
    shoulderXDiff: shoulderXDiff.toFixed(4),
    hipYDiff: hipYDiff.toFixed(4),
    hipXDiff: hipXDiff.toFixed(4),
    avgYDiff: avgYDiff.toFixed(4),
    avgXDiff: avgXDiff.toFixed(4)
  });
  
  // 正面视角: Y差异明显(>0.03),X差异较小(<0.15)
  if (avgYDiff > 0.03 && avgXDiff < 0.15) {
    return "front";
  }
  
  // 侧面视角: Y差异很小(<0.02),X差异较大(>0.08)
  if (avgYDiff < 0.02 && avgXDiff > 0.08) {
    return "side";
  }
  
  // 斜角或其他角度
  return "unknown";
}
