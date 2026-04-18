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
