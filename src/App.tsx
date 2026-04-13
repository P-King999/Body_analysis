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

export default function App() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const hasAutoStartedRef = useRef(false);
  const [selectedExerciseId, setSelectedExerciseId] = useState(exercisePresets[0].id);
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
  } = useCameraStream();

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
              <div className="device-note">画面尺寸 {videoSize.width || 0} × {videoSize.height || 0}</div>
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
                <p>系统会把重复出现最多的问题固定排在这里，避免建议一直来回跳。</p>
              </div>
            )}
            <div className="metrics-grid">
              {analysis.metrics.map((metric) => (
                <MetricCard key={metric.label} item={metric} />
              ))}
            </div>
          </div>

          <MotionPanel motion={motion} />
          <IssueBoard items={recommendations} />

          <div className="glass-panel tips-card stable-card">
            <h3>实时建议</h3>
            <div className="tips-stack fixed-tips-stack">
              {analysis.tips.map((tip) => (
                <div key={tip} className="tip-row">{tip}</div>
              ))}
            </div>
            <p className="disclaimer">
              手机上的浏览器如果是通过局域网 HTTP 打开的，很多机型会直接拦截摄像头。想稳定调用摄像头，最稳的方案是 HTTPS 或原生 App。
            </p>
          </div>
        </aside>
      </div>

      {(permissionState === "denied" || error) && (
        <div className="alert-banner">{error || "摄像头权限被拒绝，请在浏览器中允许访问摄像头。"}</div>
      )}
    </main>
  );
}
