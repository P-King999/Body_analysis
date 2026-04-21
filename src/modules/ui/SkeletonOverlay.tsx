import { useEffect, useMemo, useState, type RefObject } from "react";
import type { PoseFrame, PosePointName } from "../../types";

const CONNECTIONS: Array<[PosePointName, PosePointName]> = [
  ["left_wrist", "left_elbow"],
  ["left_elbow", "left_shoulder"],
  ["right_wrist", "right_elbow"],
  ["right_elbow", "right_shoulder"],
  ["left_shoulder", "right_shoulder"],
  ["left_shoulder", "left_hip"],
  ["right_shoulder", "right_hip"],
  ["left_hip", "right_hip"],
  ["left_hip", "left_knee"],
  ["left_knee", "left_ankle"],
  ["right_hip", "right_knee"],
  ["right_knee", "right_ankle"]
];

interface LayoutBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface SkeletonOverlayProps {
  frame: PoseFrame | null;
  videoRef: RefObject<HTMLVideoElement>;
  stageRef: RefObject<HTMLDivElement>;
}

function projectPoint(x: number, y: number, layout: LayoutBox) {
  return {
    x: layout.x + (1 - x) * layout.width,
    y: layout.y + y * layout.height
  };
}

export function SkeletonOverlay({ frame, videoRef, stageRef }: SkeletonOverlayProps) {
  const [layout, setLayout] = useState<LayoutBox | null>(null);

  useEffect(() => {
    const stage = stageRef.current;
    const video = videoRef.current;
    if (!stage || !video) {
      return;
    }

    let timeoutId: number;
    const compute = () => {
      clearTimeout(timeoutId);
      timeoutId = window.setTimeout(() => {
        const stageWidth = stage.clientWidth;
        const stageHeight = stage.clientHeight;
        const videoWidth = video.videoWidth || stageWidth;
        const videoHeight = video.videoHeight || stageHeight;
        const stageRatio = stageWidth / stageHeight;
        const videoRatio = videoWidth / videoHeight;

        let width = stageWidth;
        let height = stageHeight;
        let x = 0;
        let y = 0;

        if (videoRatio > stageRatio) {
          height = stageHeight;
          width = height * videoRatio;
          x = (stageWidth - width) / 2;
        } else {
          width = stageWidth;
          height = width / videoRatio;
          y = (stageHeight - height) / 2;
        }

        setLayout({ x, y, width, height });
      }, 100); // 节流100ms
    };

    compute();
    const observer = new ResizeObserver(compute);
    observer.observe(stage);
    video.addEventListener("loadedmetadata", compute);
    window.addEventListener("resize", compute);

    return () => {
      clearTimeout(timeoutId);
      observer.disconnect();
      video.removeEventListener("loadedmetadata", compute);
      window.removeEventListener("resize", compute);
    };
  }, [stageRef, videoRef]);

  const projected = useMemo(() => {
    if (!frame || !layout) {
      return null;
    }

    return Object.fromEntries(
      Object.entries(frame.landmarks).map(([key, point]) => {
        if (!point) {
          return [key, null];
        }
        return [key, { ...projectPoint(point.x, point.y, layout), visibility: point.visibility }];
      })
    ) as Record<string, { x: number; y: number; visibility: number } | null>;
  }, [frame, layout]);

  return (
    <svg className="skeleton-overlay">
      {projected &&
        CONNECTIONS.map(([start, end]) => {
          const a = projected[start];
          const b = projected[end];
          if (!a || !b) {
            return null;
          }
          // 根据可见度调整线条透明度
          const opacity = Math.min(a.visibility, b.visibility);
          return (
            <line
              key={`${start}-${end}`}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              strokeWidth="3"
              strokeOpacity={opacity}
            />
          );
        })}
      {projected &&
        Object.entries(projected).map(([name, point]) => {
          if (!point) {
            return null;
          }
          // 根据可见度调整关键点大小和透明度
          const radius = 4 + point.visibility * 3; // 5-7px范围
          return (
            <circle
              key={name}
              cx={point.x}
              cy={point.y}
              r={radius}
              fillOpacity={point.visibility}
              strokeWidth="2"
              stroke="#ffffff"
              strokeOpacity={0.8}
            />
          );
        })}
    </svg>
  );
}
