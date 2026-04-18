import type { RefObject } from "react";

interface CameraFeedProps {
  videoRef: RefObject<HTMLVideoElement>;
}

export function CameraFeed({ videoRef }: CameraFeedProps) {
  return (
    <div className="camera-surface">
      <video ref={videoRef} className="camera-video" autoPlay muted playsInline />
    </div>
  );
}
