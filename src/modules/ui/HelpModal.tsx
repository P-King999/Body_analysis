import { useState } from "react";
import type { ExerciseDefinition } from "../../types";

interface HelpModalProps {
  isOpen: boolean;
  onClose: () => void;
  exercise?: ExerciseDefinition;
}

export function HelpModal({ isOpen, onClose, exercise }: HelpModalProps) {
  const [activeTab, setActiveTab] = useState<"metrics" | "scoring" | "issues">("metrics");

  if (!isOpen) return null;

  const handleClose = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div className="help-modal-overlay" onClick={handleClose}>
      <div className="help-modal-content">
        <div className="help-modal-header">
          <h2>体态分析帮助文档</h2>
          <button className="help-modal-close" onClick={onClose}>×</button>
        </div>

        <div className="help-modal-tabs">
          <button 
            className={`tab-btn ${activeTab === "metrics" ? "active" : ""}`}
            onClick={() => setActiveTab("metrics")}
          >
            📊 指标计算
          </button>
          <button 
            className={`tab-btn ${activeTab === "scoring" ? "active" : ""}`}
            onClick={() => setActiveTab("scoring")}
          >
            🎯 评分标准
          </button>
          <button 
            className={`tab-btn ${activeTab === "issues" ? "active" : ""}`}
            onClick={() => setActiveTab("issues")}
          >
            ⚠️ 常见问题
          </button>
        </div>

        <div className="help-modal-body">
          {activeTab === "metrics" && <MetricsHelp />}
          {activeTab === "scoring" && <ScoringHelp />}
          {activeTab === "issues" && <IssuesHelp />}
        </div>
      </div>
    </div>
  );
}

function MetricsHelp() {
  return (
    <div className="help-section">
      <h3>📐 核心指标计算方式</h3>
      
      <div className="metric-explanation">
        <h4>1. 肩线倾斜 (Shoulder Tilt)</h4>
        <p><strong>计算方法：</strong>通过左右肩膀关键点的Y坐标差值计算水平角度</p>
        <p><strong>公式：</strong>arctan(|y_left - y_right| / |x_left - x_right|)</p>
        <p><strong>意义：</strong>反映双肩是否水平，数值越大表示高低肩越明显</p>
        <p><strong>正常范围：</strong>0-5° 为优秀，5-10° 需关注，&gt;10° 建议纠正</p>
      </div>

      <div className="metric-explanation">
        <h4>2. 骨盆倾斜 (Pelvis/Hip Tilt)</h4>
        <p><strong>计算方法：</strong>通过左右髋部关键点的Y坐标差值计算水平角度</p>
        <p><strong>公式：</strong>arctan(|y_left_hip - y_right_hip| / |x_left_hip - x_right_hip|)</p>
        <p><strong>意义：</strong>反映骨盆是否水平，过高可能表示骨盆前倾/后倾或旋转</p>
        <p><strong>正常范围：</strong>0-5° 为优秀，5-10° 需关注，&gt;10° 建议纠正</p>
      </div>

      <div className="metric-explanation">
        <h4>3. 躯干倾斜 (Trunk Lean)</h4>
        <p><strong>计算方法：</strong>计算躯干中心线（肩中点到髋中点）与垂直线的夹角</p>
        <p><strong>公式：</strong>arctan(|x_shoulder_center - x_hip_center| / |y_shoulder_center - y_hip_center|)</p>
        <p><strong>意义：</strong>反映身体前后或左右的倾斜程度，影响整体稳定性</p>
        <p><strong>正常范围：</strong>站姿0-6°优秀，深蹲0-10°优秀</p>
      </div>

      <div className="metric-explanation">
        <h4>4. 头前伸指数 (Head Forwardness)</h4>
        <p><strong>计算方法：</strong>鼻尖到躯干中心的水平距离绝对值</p>
        <p><strong>公式：</strong>|nose.x - torso_center.x| × 1000（转换为像素单位）</p>
        <p><strong>意义：</strong>反映头部相对躯干的前移程度，久坐人群常见问题</p>
        <p><strong>正常范围：</strong>0-28pt 优秀，28-46pt 需关注，&gt;46pt 建议纠正</p>
      </div>

      <div className="metric-explanation">
        <h4>5. 对称性 (Symmetry)</h4>
        <p><strong>计算方法：</strong>综合肩线、骨盆和肘角差距的加权评分</p>
        <p><strong>公式：</strong>100 - (肩线×1.8 + 骨盆×1.4 + 肘角差距)</p>
        <p><strong>意义：</strong>综合反映身体左右两侧的对称程度</p>
        <p><strong>正常范围：</strong>&gt;85% 优秀，70-85% 一般，&lt;70% 需改进</p>
      </div>

      <div className="metric-explanation">
        <h4>6. 肘关节角度 (Elbow Angle)</h4>
        <p><strong>计算方法：</strong>肩部-肘部-腕部三点形成的夹角</p>
        <p><strong>公式：</strong>使用向量点积计算三点夹角</p>
        <p><strong>意义：</strong>用于引体向上等动作，评估手臂弯曲程度和发力情况</p>
        <p><strong>应用：</strong>完全伸直约180°，完全弯曲约30-40°</p>
      </div>

      <div className="metric-explanation">
        <h4>7. 膝踝距离比 (Knee-Ankle Ratio)</h4>
        <p><strong>计算方法：</strong>双膝关键点距离 / 双踝关键点距离</p>
        <p><strong>公式：</strong>distance(left_knee, right_knee) / distance(left_ankle, right_ankle)</p>
        <p><strong>意义：</strong>评估下肢力线是否正常，判断膝内扣或O型腿风险</p>
        <p><strong>正常范围：</strong>0.8-1.45 之间为正常</p>
        <p><strong>异常判断：</strong>&lt;0.75 膝内扣风险，&gt;1.45 O型腿风险</p>
      </div>

      <div className="note-box">
        <p>💡 <strong>技术说明：</strong>所有计算基于 MediaPipe Pose 检测的33个身体关键点，通过几何算法实时计算。数据精度受摄像头分辨率、光线条件和身体遮挡程度影响。</p>
      </div>
    </div>
  );
}

function ScoringHelp() {
  return (
    <div className="help-section">
      <h3>🎯 评分系统详解</h3>

      <div className="scoring-explanation">
        <h4>总体评分 (Overall Score)</h4>
        <p>总体评分根据不同动作类型采用不同的权重计算公式，满分为100分。</p>
        
        <div className="formula-box">
          <h5>站姿筛查评分公式：</h5>
          <code>Score = 100 - (躯干倾斜×2.6 + 肩线倾斜×2.1 + 骨盆倾斜×1.8 + 问题数×4)</code>
        </div>

        <div className="formula-box">
          <h5>坐姿筛查评分公式：</h5>
          <code>Score = 100 - (头前伸×900 + 躯干倾斜×2.4 + 肩线倾斜×1.8 + 问题数×4)</code>
        </div>

        <div className="formula-box">
          <h5>深蹲动作评分公式：</h5>
          <code>Score = 100 - (躯干倾斜×2.2 + 骨盆倾斜×1.8 + 问题数×7)</code>
        </div>

        <div className="formula-box">
          <h5>俯卧撑/平板支撑评分公式：</h5>
          <code>Score = 100 - (躯干倾斜×2.1 + 肩线倾斜×1.7 + 骨盆倾斜×1.7 + 问题数×7)</code>
        </div>

        <div className="score-levels">
          <h4>评分等级说明：</h4>
          <div className="level-item excellent">
            <span className="level-badge">优秀</span>
            <span className="level-range">85-100分</span>
            <span className="level-desc">姿态标准，动作规范，继续保持</span>
          </div>
          <div className="level-item good">
            <span className="level-badge">良好</span>
            <span className="level-range">70-84分</span>
            <span className="level-desc">基本达标，存在轻微代偿，可优化</span>
          </div>
          <div className="level-item warning">
            <span className="level-badge">需改进</span>
            <span className="level-range">&lt;70分</span>
            <span className="level-desc">存在明显问题，建议先修正动作再增加强度</span>
          </div>
        </div>
      </div>

      <div className="scoring-explanation">
        <h4>对称性评分 (Symmetry Score)</h4>
        <p>对称性独立于总体评分，专门评估身体左右两侧的平衡程度。</p>
        
        <div className="formula-box">
          <h5>对称性计算公式：</h5>
          <code>Symmetry = clamp(100 - (肩线×1.8 + 骨盆×1.4 + 肘角差距), 0, 100)</code>
        </div>

        <div className="symmetry-levels">
          <div className="level-item excellent">
            <span className="level-badge">&gt;85%</span>
            <span className="level-desc">左右对称性好，发力均衡</span>
          </div>
          <div className="level-item good">
            <span className="level-badge">70-85%</span>
            <span className="level-desc">存在轻微不对称，需注意</span>
          </div>
          <div className="level-item warning">
            <span className="level-badge">&lt;70%</span>
            <span className="level-desc">左右差异明显，建议单侧训练</span>
          </div>
        </div>
      </div>

      <div className="note-box">
        <p>⚠️ <strong>注意：</strong>评分仅供参考，不能替代专业医疗诊断。如有持续疼痛或不适，请咨询医生或物理治疗师。</p>
      </div>
    </div>
  );
}

function IssuesHelp() {
  return (
    <div className="help-section">
      <h3>⚠️ 常见问题及改善建议</h3>

      <div className="issue-category">
        <h4>🦴 肩颈区域问题</h4>
        
        <div className="issue-item">
          <h5>高低肩 (Shoulder Tilt)</h5>
          <p><strong>表现：</strong>左右肩高度不一致，肩线倾斜超过8°</p>
          <p><strong>可能原因：</strong>单侧耸肩习惯、鼠标手、背包过重、脊柱侧弯</p>
          <p><strong>改善建议：</strong></p>
          <ul>
            <li>进行肩胛骨稳定性训练（如YTWL练习）</li>
            <li>调整工作站 ergonomics，确保键盘鼠标居中</li>
            <li>避免单肩背包，改用双肩包</li>
            <li>定期进行肩部拉伸和放松</li>
          </ul>
        </div>

        <div className="issue-item">
          <h5>圆肩/头前伸 (Rounded Shoulders / Head Forward)</h5>
          <p><strong>表现：</strong>头部相对躯干前移超过0.04单位，肩部向前滚动</p>
          <p><strong>可能原因：</strong>长期低头看手机/电脑、胸肌紧张、背部肌肉薄弱</p>
          <p><strong>改善建议：</strong></p>
          <ul>
            <li>加强背部肌肉训练（划船、面拉等）</li>
            <li>拉伸胸大肌和胸小肌</li>
            <li>调整屏幕高度至视线水平</li>
            <li>每30-40分钟起身活动，做颈部后缩练习</li>
          </ul>
        </div>
      </div>

      <div className="issue-category">
        <h4>🔄 骨盆区域问题</h4>
        
        <div className="issue-item">
          <h5>骨盆倾斜 (Pelvic Tilt)</h5>
          <p><strong>表现：</strong>左右髋部高度不一致，倾斜超过7°</p>
          <p><strong>可能原因：</strong>长短腿、单侧站立习惯、核心肌群不平衡</p>
          <p><strong>改善建议：</strong></p>
          <ul>
            <li>进行骨盆稳定性训练（如鸟狗式、死虫式）</li>
            <li>加强臀中肌训练（侧卧抬腿、蚌式开合）</li>
            <li>检查是否有长短腿问题，必要时使用鞋垫</li>
            <li>避免长时间单腿站立或交叉腿坐姿</li>
          </ul>
        </div>

        <div className="issue-item">
          <h5>骨盆前倾/后倾 (Anterior/Posterior Pelvic Tilt)</h5>
          <p><strong>表现：</strong>腰椎曲度过大（前倾）或过平（后倾）</p>
          <p><strong>可能原因：</strong>腹肌薄弱、髋屈肌紧张（前倾）；腘绳肌紧张、臀肌无力（后倾）</p>
          <p><strong>改善建议：</strong></p>
          <ul>
            <li>前倾：加强腹肌和臀肌，拉伸髋屈肌</li>
            <li>后倾：加强臀肌和竖脊肌，拉伸腘绳肌</li>
            <li>学习正确的骨盆中立位感知</li>
            <li>进行核心稳定性训练</li>
          </ul>
        </div>
      </div>

      <div className="issue-category">
        <h4>🦵 下肢区域问题</h4>
        
        <div className="issue-item">
          <h5>膝内扣 (Knee Valgus)</h5>
          <p><strong>表现：</strong>膝盖向内偏移，膝距小于踝距的0.75倍</p>
          <p><strong>可能原因：</strong>臀中肌薄弱、足弓塌陷、股四头肌内侧头无力</p>
          <p><strong>改善建议：</strong></p>
          <ul>
            <li>加强臀中肌训练（弹力带侧步走、单腿硬拉）</li>
            <li>强化足弓控制（短足练习、脚趾抓地）</li>
            <li>深蹲时使用弹力带套在膝盖上方提供外展阻力</li>
            <li>注意膝盖始终对准第二、三脚趾方向</li>
          </ul>
        </div>

        <div className="issue-item">
          <h5>O型腿风险 (Genu Varum)</h5>
          <p><strong>表现：</strong>膝距明显大于踝距的1.45倍</p>
          <p><strong>可能原因：</strong>遗传因素、髋外展肌群紧张、内侧韧带松弛</p>
          <p><strong>改善建议：</strong></p>
          <ul>
            <li>拉伸髋外展肌群和内收肌群</li>
            <li>加强膝关节周围肌肉平衡训练</li>
            <li>避免W型坐姿</li>
            <li>严重情况下咨询骨科医生</li>
          </ul>
        </div>
      </div>

      <div className="issue-category">
        <h4>💪 动作执行问题</h4>
        
        <div className="issue-item">
          <h5>躯干摆动过大 (Excessive Trunk Sway)</h5>
          <p><strong>表现：</strong>动作过程中躯干倾斜超过10-14°</p>
          <p><strong>可能原因：</strong>核心肌群薄弱、动作速度过快、负重过大</p>
          <p><strong>改善建议：</strong></p>
          <ul>
            <li>降低动作速度，注重控制质量</li>
            <li>加强核心训练（平板支撑、卷腹、俄罗斯转体）</li>
            <li>减少负重，先掌握正确动作模式</li>
            <li>保持呼吸节奏，避免憋气</li>
          </ul>
        </div>

        <div className="issue-item">
          <h5>左右发力不均 (Uneven Force Distribution)</h5>
          <p><strong>表现：</strong>两侧肘角差距超过12°，或对称性低于70%</p>
          <p><strong>可能原因：</strong>优势侧过度依赖、弱侧力量不足、神经控制不平衡</p>
          <p><strong>改善建议：</strong></p>
          <ul>
            <li>增加弱侧的单侧训练（单臂划船、单腿深蹲）</li>
            <li>使用哑铃代替杠铃，强制两侧独立发力</li>
            <li>弱侧额外增加1-2组训练</li>
            <li>注重弱侧的神经肌肉连接训练</li>
          </ul>
        </div>
      </div>

      <div className="note-box">
        <p>📌 <strong>重要提示：</strong>以上建议为通用指导，个体情况可能存在差异。如有持续性疼痛、关节弹响或活动受限，请及时就医。体态改善需要时间，建议每周监测1-2次，持续4-8周观察变化。</p>
      </div>
    </div>
  );
}
