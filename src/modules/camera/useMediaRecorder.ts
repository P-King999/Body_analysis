import { useCallback, useMemo, useRef, useState } from "react";

export function useMediaRecorder(stream: MediaStream | null) {
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState("");

  const canRecord = useMemo(
    () => typeof MediaRecorder !== "undefined" && Boolean(stream),
    [stream]
  );

  const startRecording = useCallback(() => {
    if (!stream || !canRecord) {
      return;
    }

    if (downloadUrl) {
      URL.revokeObjectURL(downloadUrl);
      setDownloadUrl("");
    }

    chunksRef.current = [];
    const recorder = new MediaRecorder(stream, { mimeType: "video/webm;codecs=vp9,opus" });
    recorderRef.current = recorder;

    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        chunksRef.current.push(event.data);
      }
    };

    recorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "video/webm" });
      const url = URL.createObjectURL(blob);
      setDownloadUrl(url);
      setIsRecording(false);
    };

    recorder.start(250);
    setIsRecording(true);
  }, [canRecord, downloadUrl, stream]);

  const stopRecording = useCallback(() => {
    recorderRef.current?.stop();
  }, []);

  return {
    canRecord,
    isRecording,
    downloadUrl,
    startRecording,
    stopRecording
  };
}
