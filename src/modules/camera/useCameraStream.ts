import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CameraDeviceOption, CameraConfig } from "../../types";

async function listVideoDevices(): Promise<CameraDeviceOption[]> {
  const devices = await navigator.mediaDevices.enumerateDevices();
  return devices
    .filter((device) => device.kind === "videoinput")
    .map((device, index) => ({
      id: device.deviceId,
      label: device.label || `摄像头 ${index + 1}`
    }));
}

function isLocalHostLike() {
  return ["localhost", "127.0.0.1"].includes(window.location.hostname);
}

const RESOLUTION_MAP = {
  "720p": { width: 1280, height: 720 },
  "1080p": { width: 1920, height: 1080 }
};

export function useCameraStream(config: CameraConfig) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const startTokenRef = useRef(0);
  const [permissionState, setPermissionState] = useState<"idle" | "granted" | "denied">("idle");
  const [error, setError] = useState("");
  const [isReady, setIsReady] = useState(false);
  const [devices, setDevices] = useState<CameraDeviceOption[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState("");
  const [videoSize, setVideoSize] = useState({ width: 0, height: 0 });

  const refreshDevices = useCallback(async () => {
    try {
      const nextDevices = await listVideoDevices();
      setDevices(nextDevices);
      setSelectedDeviceId((current) => current || nextDevices[0]?.id || "");
    } catch {
      setDevices([]);
    }
  }, []);

  const stop = useCallback(() => {
    startTokenRef.current += 1;
    const video = videoRef.current;
    if (video) {
      video.pause();
      video.srcObject = null;
    }
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setIsReady(false);
  }, []);

  const start = useCallback(
    async (deviceId?: string) => {
      const token = ++startTokenRef.current;
      try {
        setError("");
        setIsReady(false);

        if (!window.isSecureContext && !isLocalHostLike()) {
          setPermissionState("denied");
          setError("手机浏览器通过局域网打开时，通常需要 HTTPS 才能调用摄像头。当前链接不是安全上下文，建议先用原生 App，或把网页部署到 HTTPS 地址。");
          return;
        }

        const currentVideo = videoRef.current;
        if (currentVideo) {
          currentVideo.pause();
        }
        const oldStream = streamRef.current;
        // Don't set srcObject to null yet

        const { width, height } = RESOLUTION_MAP[config.resolution];

        const constraints: MediaStreamConstraints = {
          video: deviceId || selectedDeviceId
            ? {
                deviceId: { ideal: deviceId || selectedDeviceId },
                width: { ideal: width },
                height: { ideal: height }
              }
            : {
                facingMode: config.facing,
                width: { ideal: width },
                height: { ideal: height }
              },
          audio: false
        };

        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        if (token !== startTokenRef.current) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        // Set the new stream
        const video = videoRef.current;
        if (!video) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        video.srcObject = stream;
        streamRef.current = stream;
        setPermissionState("granted");
        await refreshDevices();

        const activeTrack = stream.getVideoTracks()[0];
        const activeSettings = activeTrack?.getSettings();
        if (activeSettings?.deviceId) {
          setSelectedDeviceId(activeSettings.deviceId);
        }

        await new Promise<void>((resolve) => {
          if (video.readyState >= 1) {
            resolve();
            return;
          }
          const onLoaded = () => {
            video.removeEventListener("loadedmetadata", onLoaded);
            resolve();
          };
          video.addEventListener("loadedmetadata", onLoaded);
        });

        if (token !== startTokenRef.current) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        try {
          await video.play();
        } catch (playError) {
          if (!(playError instanceof DOMException && playError.name === "AbortError")) {
            throw playError;
          }
          return;
        }

        if (token !== startTokenRef.current) {
          return;
        }

        setVideoSize({ width: video.videoWidth, height: video.videoHeight });
        setIsReady(true);

        // Now stop the old stream
        oldStream?.getTracks().forEach((track) => track.stop());
      } catch (cameraError) {
        if (token !== startTokenRef.current) {
          return;
        }
        setPermissionState("denied");
        setError(
          cameraError instanceof Error
            ? cameraError.message
            : "摄像头启动失败，请检查浏览器权限。"
        );
      }
    },
    [refreshDevices, selectedDeviceId, config]
  );

  useEffect(() => {
    void refreshDevices();

    const handleDeviceChange = () => {
      void refreshDevices();
    };

    navigator.mediaDevices?.addEventListener?.("devicechange", handleDeviceChange);
    return () => {
      navigator.mediaDevices?.removeEventListener?.("devicechange", handleDeviceChange);
      stop();
    };
  }, [refreshDevices, stop]);

  const activeStream = useMemo(() => streamRef.current, [isReady]);

  return {
    videoRef,
    permissionState,
    error,
    isReady,
    devices,
    selectedDeviceId,
    setSelectedDeviceId,
    videoSize,
    stream: activeStream,
    start,
    stop,
    refreshDevices
  };
}
