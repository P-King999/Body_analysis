import { useEffect, useRef, useState } from "react";
import { exercisePresets } from "./data/exercisePresets";
import { CameraFeed } from "./modules/camera/CameraFeed";
import { useCameraStream } from "./modules/camera/useCameraStream";
import { useMediaRecorder } from "./modules/camera/useMediaRecorder";
import { useRealtimeAnalysis } from "./modules/session/useRealtimeAnalysis";
import { ExercisePanel } from "./modules/ui/ExercisePanel";
import { IssueBoard } from "./modules/ui/IssueBoard";
import { MetricCard } from "./modules/ui/MetricCard";
import { MotionPanel } from "./modules/ui/MotionPanel";
import { SkeletonOverlay } from "./modules/ui/SkeletonOverlay";
import { MobileMetricsHUD } from "./modules/ui/MobileMetricsHUD";
import type { CameraConfig } from "./types";

interface CustomSelectProps<T> {
  value: T;
  onChange: (value: T) => void;
  options: Array<{ value: T; label: string }>;
  placeholder?: string;
}

function CustomSelect<T extends string>({ value, onChange, options, placeholder }: CustomSelectProps<T>) {
  const [isOpen, setIsOpen] = useState(false);
  const [hoveredIndex, setHoveredIndex] = useState(-1);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectedOption = options.find(opt => opt.value === value);

  return (
    <div className="custom-select" ref={ref}>
      <div
        className="custom-select-trigger"
        onClick={() => setIsOpen(!isOpen)}
      >
        {selectedOption?.label || placeholder}
        <span className="custom-select-arrow">{isOpen ? '▲' : '▼'}</span>
      </div>
      {isOpen && (
        <div className="custom-select-options">
          {options.map((option, index) => (
            <div
              key={option.value}
              className={`custom-select-option ${index === hoveredIndex ? 'hovered' : ''}`}
              onMouseEnter={() => setHoveredIndex(index)}
              onMouseLeave={() => setHoveredIndex(-1)}
              onClick={() => {
                onChange(option.value);
                setIsOpen(false);
                setHoveredIndex(-1);
              }}
            >
              {option.label}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function App() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const hasAutoStartedRef = useRef(false);
  const [selectedExerciseId, setSelectedExerciseId] = useState(exercisePresets[0].id);
  const [cameraConfig, setCameraConfig] = useState<CameraConfig>({ resolution: "720p", facing: "user" });
  const selectedExercise =
    exercisePresets.find((item) => item.id === selectedExerciseId) ?? exercisePresets[0];

  const {
    videoRef,
    permissionState,
    error,
    isReady,
    devices,
    selectedDeviceId,
    setSelectedDeviceId,
    videoSize,
    stream,
    start,
    stop
  } = useCameraStream(cameraConfig);

  const {
    frame,
    analysis,
    engineLabel,
    recommendations,
    highlightedRecommendation,
    motion
  } = useRealtimeAnalysis(videoRef, selectedExercise, isReady);

  const { canRecord, isRecording, downloadUrl, startRecording, stopRecording } = useMediaRecorder(stream);

  useEffect(() => {
    if (hasAutoStartedRef.current) {
      void start(selectedDeviceId);
    }
  }, [cameraConfig, start, selectedDeviceId]);

  useEffect(() => {
    if (hasAutoStartedRef.current) {
      return;
    }
    hasAutoStartedRef.current = true;
    void start();
    return () => {
      stop();
    };
  }, [start, stop]);

  return (
    <main className="app-shell">
      <div className="app-grid">
        <section className="stage-panel glass-panel">
          <div className="stage-toolbar">
            <div>
              <div className="eyebrow">实时分析</div>
              <h1>体态与动作分析</h1>
            </div>
            <div className="toolbar-pills">
              <span className="top-chip strong-chip">{engineLabel}</span>
              <span className="top-chip muted">{analysis.confidenceText}</span>
            </div>
          </div>

          <div className="video-stage" ref={stageRef}>
            <CameraFeed videoRef={videoRef} />
            <SkeletonOverlay frame={frame} videoRef={videoRef} stageRef={stageRef} />
            <div className="video-hud left stable-panel">
              <ExercisePanel exercise={selectedExercise} />
            </div>
            <div className="video-hud right quick-stats stable-panel">
              <div className="glass-panel score-panel compact fixed-score-panel">
                <div className="score-row"><span>得分</span><strong>{analysis.score}</strong></div>
                <div className="score-row"><span>对称</span><strong>{analysis.symmetry}%</strong></div>
                <div className="score-row"><span>主角度</span><strong>{analysis.postureAngle}°</strong></div>
              </div>
            </div>
            <MobileMetricsHUD metrics={analysis.metrics} score={analysis.score} symmetry={analysis.symmetry} />
          </div>

          <div className="camera-bar control-strip">
            <label className="field strong-field">
              <span>动作 / 筛查</span>
              <select
                value={selectedExerciseId}
                onChange={(event) => setSelectedExerciseId(event.target.value)}
              >
                {exercisePresets.map((exercise) => (
                  <option key={exercise.id} value={exercise.id}>{exercise.shortName}</option>
                ))}
              </select>
            </label>

            <label className="field strong-field">
              <span>当前摄像头</span>
              <select
                value={selectedDeviceId}
                onChange={(event) => {
                  const nextId = event.target.value;
                  setSelectedDeviceId(nextId);
                  void start(nextId);
                }}
              >
                {devices.map((device) => (
                  <option key={device.id} value={device.id}>{device.label}</option>
                ))}
              </select>
            </label>

            <label className="field strong-field">
              <span>分辨率</span>
              <CustomSelect
                value={cameraConfig.resolution}
                onChange={(nextResolution: "720p" | "1080p") => {
                  setCameraConfig((prev) => ({ ...prev, resolution: nextResolution }));
                }}
                options={[
                  { value: "720p", label: "720p (1280x720)" },
                  { value: "1080p", label: "1080p (1920x1080)" }
                ]}
              />
            </label>

            <label className="field strong-field">
              <span>摄像头方向</span>
              <CustomSelect
                value={cameraConfig.facing}
                onChange={(nextFacing: "user" | "environment") => {
                  setCameraConfig((prev) => ({ ...prev, facing: nextFacing }));
                }}
                options={[
                  { value: "user", label: "前置" },
                  { value: "environment", label: "后置" }
                ]}
              />
            </label>

            <button className="ghost-button" onClick={() => void start(selectedDeviceId)}>重新连接摄像头</button>
            <button className="ghost-button" onClick={stop}>停止预览</button>
            <button className="record-button" onClick={() => void start(selectedDeviceId)}>开始分析</button>
            {canRecord && !isRecording && <button className="ghost-button" onClick={startRecording}>开始录像</button>}
            {isRecording && <button className="record-button" onClick={stopRecording}>停止录像</button>}
            {downloadUrl && (
              <a className="ghost-button download-link" href={downloadUrl} download={`analysis-${selectedExerciseId}.webm`}>
                下载录像
              </a>
            )}
          </div>
        </section>

        <aside className="insights-column">
          <div className="glass-panel summary-card stable-card">
            <div className="summary-top">
              <div>
                <span className="footer-label">{analysis.statusText}</span>
                <h2>{selectedExercise.name}</h2>
              </div>
              <div className="device-note">画面 {videoSize.width || 0} × {videoSize.height || 0}</div>
            </div>
            <p className="summary-text min-summary">{analysis.summary}</p>
            {highlightedRecommendation && (
              <div className={`highlight-card severity-${highlightedRecommendation.severity}`}>
                <span>优先修正</span>
                <strong>{highlightedRecommendation.label}</strong>
                <p>{highlightedRecommendation.detail}</p>
              </div>
            )}
            {!highlightedRecommendation && (
              <div className="highlight-card placeholder-highlight">
                <span>优先修正</span>
                <strong>继续采样中</strong>
                <p>系统会把重复出现最多的问题固定排在这里。</p>
              </div>
            )}
          </div>
        </aside>
      </div>

      {(permissionState === "denied" || error) && (
        <div className="alert-banner">{error || "摄像头权限被拒绝，请在浏览器中允许访问摄像头。"}</div>
      )}
    </main>
  );
}
