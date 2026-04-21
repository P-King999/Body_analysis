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
import { HelpModal } from "./modules/ui/HelpModal";
import type { CameraConfig } from "./types";

// 指标计算说明映射(用于视频区域悬浮提示)
const METRIC_DESCRIPTIONS: Record<string, string> = {
  "肩线": "左右肩膀水平角度差，0-5°优秀",
  "骨盆": "左右髋部水平角度差，0-5°优秀",
  "躯干": "躯干中心线与垂直线的夹角",
  "头前伸": "鼻尖到躯干中心的水平距离",
  "对称": "身体左右两侧对称程度百分比",
  "肘角": "肩-肘-腕三点形成的角度",
  "膝线": "双膝与双踝距离比值",
  "成线": "头肩髋是否保持一条直线",
  "肩胛": "肩胛骨稳定性评估",
  "摆动": "动作过程中躯干摆动幅度",
  "侧偏": "坐姿时躯干左右偏移程度"
};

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
  const [isHelpOpen, setIsHelpOpen] = useState(false);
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
    stop,
    refreshDevices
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
      {/* 顶部标题栏 */}
      <header className="app-header">
        <div className="header-left">
          <span className="eyebrow">AI 体态分析</span>
          <h1>仪表盘</h1>
        </div>
        <div className="header-right">
          <button 
            className="help-button" 
            onClick={() => setIsHelpOpen(true)}
            title="查看帮助文档"
          >
            ❓ 帮助
          </button>
          <span className="top-chip strong-chip">{engineLabel}</span>
          <span className="top-chip muted confidence-chip">{analysis.confidenceText}</span>
          <span className="top-chip status-chip">{analysis.statusText}</span>
          {/* 视角检测指示器 */}
          {frame && (
            <span 
              className={`top-chip view-indicator ${
                analysis.issues.some(i => i.id === 'view-mismatch') ? 'mismatch' : 'matched'
              }`}
              title={analysis.issues.some(i => i.id === 'view-mismatch') ? '视角不匹配，建议调整拍摄角度' : '视角正确'}
            >
              {analysis.issues.some(i => i.id === 'view-mismatch') ? '⚠️ 视角' : '✅ 视角'}
            </span>
          )}
        </div>
      </header>

      {/* 主内容区域 */}
      <div className="app-body">
        {/* 左侧视频区域 */}
        <div className="stage-wrap">
          <section className="stage-panel glass-panel">
            <div className="video-stage" ref={stageRef}>
              <CameraFeed videoRef={videoRef} />
              <SkeletonOverlay frame={frame} videoRef={videoRef} stageRef={stageRef} />
              
              {/* 视频左上角 - 动作信息(放大版) */}
              <div className="video-hud left top-left-hud">
                <ExercisePanel exercise={selectedExercise} />
              </div>
              
              {/* 视频右上角 - 得分 + 实时指标(两行布局) */}
              <div className="video-hud right top-right-hud">
                {/* 第一行: 得分、对称、角度 */}
                <div className="score-panel glass-panel">
                  <div className="score-row">
                    <span>得分</span>
                    <strong className="score-value">{analysis.score}</strong>
                  </div>
                  <div className="score-row">
                    <span>对称</span>
                    <strong>{analysis.symmetry}%</strong>
                  </div>
                  <div className="score-row">
                    <span>角度</span>
                    <strong>{analysis.postureAngle}°</strong>
                  </div>
                </div>
                
                {/* 第二行: 实时指标 */}
                {analysis.metrics.length > 0 && (
                  <div className="metrics-overlay glass-panel">
                    <h4 className="metrics-overlay-title">实时指标</h4>
                    <div className="metrics-overlay-grid">
                      {analysis.metrics.slice(0, 6).map((metric) => (
                        <div 
                          key={metric.label} 
                          className={`metric-tag tone-${metric.tone ?? "good"}`}
                          title={METRIC_DESCRIPTIONS[metric.label] || "点击查看详细计算说明"}
                        >
                          <span className="metric-tag-label">{metric.label}</span>
                          <strong className="metric-tag-value">
                            {metric.value}{metric.suffix ?? ""}
                          </strong>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              
              {/* 移动端底部 HUD */}
              <MobileMetricsHUD metrics={analysis.metrics} score={analysis.score} symmetry={analysis.symmetry} />
            </div>

            {/* 控制栏 */}
            <div className="camera-bar control-strip">
              <label className="field strong-field">
                <span>动作</span>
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
                <span>摄像头 ({devices.length}个)</span>
                <select
                  value={selectedDeviceId}
                  onChange={(event) => {
                    const nextId = event.target.value;
                    console.log('切换摄像头:', nextId, devices.find(d => d.id === nextId)?.label);
                    setSelectedDeviceId(nextId);
                    void start(nextId);
                  }}
                >
                  {devices.length === 0 ? (
                    <option value="">未检测到摄像头</option>
                  ) : (
                    devices.map((device) => (
                      <option key={device.id} value={device.id}>
                        {device.label || `摄像头 ${device.id.slice(0, 8)}`}
                      </option>
                    ))
                  )}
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
                    { value: "720p", label: "720p" },
                    { value: "1080p", label: "1080p" }
                  ]}
                />
              </label>

              <label className="field strong-field">
                <span>方向</span>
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

              <div className="button-group">
                <button 
                  className="ghost-button" 
                  onClick={() => {
                    refreshDevices();
                    void start(selectedDeviceId);
                  }}
                  title="刷新摄像头列表并重新连接"
                >
                  🔄 刷新
                </button>
                <button 
                  className="ghost-button" 
                  onClick={() => void start(selectedDeviceId)}
                  title="重新连接当前摄像头"
                >
                  🔌 重连
                </button>
                <button className="ghost-button" onClick={stop}>⏹️ 停止</button>
                {canRecord && !isRecording && <button className="ghost-button" onClick={startRecording}>📹 录像</button>}
                {isRecording && <button className="record-button recording" onClick={stopRecording}>⏺️ 录制中</button>}
                {downloadUrl && (
                  <a className="ghost-button download-link" href={downloadUrl} download={`analysis-${selectedExerciseId}.webm`}>
                    💾 下载
                  </a>
                )}
              </div>
              
              <span className="bar-info">{videoSize.width || 0} × {videoSize.height || 0}</span>
            </div>
          </section>
        </div>

        {/* 右侧信息面板 */}
        <aside className="insights-column">
          {/* 摘要卡片 */}
          <div className="glass-panel summary-card">
            <div className="summary-header">
              <span className="status-badge">{analysis.statusText}</span>
              <h2>{selectedExercise.name}</h2>
            </div>
            <p className="summary-text">{analysis.summary}</p>
            
            {/* 优先建议(简化版,详细版在视频中间) */}
            {highlightedRecommendation ? (
              <div className={`highlight-card severity-${highlightedRecommendation.severity}`}>
                <span className="highlight-label">优先修正</span>
                <strong>{highlightedRecommendation.label}</strong>
                <p>{highlightedRecommendation.detail}</p>
              </div>
            ) : (
              <div className="highlight-card placeholder">
                <span className="highlight-label">等待分析</span>
                <strong>继续采样中...</strong>
                <p>系统正在收集动作数据以识别主要问题。</p>
              </div>
            )}
          </div>

          {/* 当前重点(问题列表) - 恢复到这里 */}
          <IssueBoard items={recommendations} />

          {/* 动作追踪面板 - 恢复到这里 */}
          <MotionPanel motion={motion} />
        </aside>
      </div>

      {/* 帮助文档模态框 */}
      <HelpModal 
        isOpen={isHelpOpen} 
        onClose={() => setIsHelpOpen(false)}
        exercise={selectedExercise}
      />

      {/* 权限错误提示 */}
      {(permissionState === "denied" || error) && (
        <div className="alert-banner">
          <span className="alert-icon">⚠️</span>
          {error || "摄像头权限被拒绝，请在浏览器设置中允许访问。"}
        </div>
      )}
    </main>
  );
}
