import type { AnalysisIssue, AnalysisResult, ExerciseDefinition, PoseFrame } from "../../types";
import { angleAtPoint, clamp, distance, horizontalTilt, midPoint, verticalLeanDeg, detectView } from "./geometry";

function hasPoints(frame: PoseFrame | null, names: string[]) {
  if (!frame) {
    return false;
  }
  return names.every((name) => Boolean(frame.landmarks[name as keyof PoseFrame["landmarks"]]));
}

function issue(id: string, label: string, detail: string, severity: 1 | 2 | 3, area: AnalysisIssue["area"]): AnalysisIssue {
  return { id, label, detail, severity, area };
}

function buildBase(frame: PoseFrame) {
  const leftShoulder = frame.landmarks.left_shoulder!;
  const rightShoulder = frame.landmarks.right_shoulder!;
  const leftElbow = frame.landmarks.left_elbow!;
  const rightElbow = frame.landmarks.right_elbow!;
  const leftWrist = frame.landmarks.left_wrist!;
  const rightWrist = frame.landmarks.right_wrist!;
  const leftHip = frame.landmarks.left_hip!;
  const rightHip = frame.landmarks.right_hip!;
  const leftKnee = frame.landmarks.left_knee;
  const rightKnee = frame.landmarks.right_knee;
  const leftAnkle = frame.landmarks.left_ankle;
  const rightAnkle = frame.landmarks.right_ankle;
  const nose = frame.landmarks.nose;

  console.log('关键点坐标:', {
    leftShoulder: { x: leftShoulder.x, y: leftShoulder.y },
    rightShoulder: { x: rightShoulder.x, y: rightShoulder.y },
    leftHip: { x: leftHip.x, y: leftHip.y },
    rightHip: { x: rightHip.x, y: rightHip.y }
  });

  const rawShoulderTilt = horizontalTilt(leftShoulder, rightShoulder);
  const rawHipTilt = horizontalTilt(leftHip, rightHip);
  const shoulderTilt = Math.min(Math.abs(rawShoulderTilt), Math.abs(180 - rawShoulderTilt));
  const hipTilt = Math.min(Math.abs(rawHipTilt), Math.abs(180 - rawHipTilt));
  
  console.log('原始角度:', {
    rawShoulderTilt,
    rawHipTilt,
    shoulderTilt,
    hipTilt
  });
  
  const torsoTop = midPoint(leftShoulder, rightShoulder);
  const torsoBottom = midPoint(leftHip, rightHip);
  const trunkLean = verticalLeanDeg(torsoTop, torsoBottom);
  const leftElbowAngle = angleAtPoint(leftShoulder, leftElbow, leftWrist);
  const rightElbowAngle = angleAtPoint(rightShoulder, rightElbow, rightWrist);
  const elbowGap = Math.abs(leftElbowAngle - rightElbowAngle);
  const shoulderWidth = distance(leftShoulder, rightShoulder);
  const hipWidth = distance(leftHip, rightHip);
  const shoulderForwardness = nose ? Math.abs(nose.x - torsoTop.x) : 0;

  let kneeGap = 0;
  let ankleGap = 0;
  if (leftKnee && rightKnee && leftAnkle && rightAnkle) {
    kneeGap = distance(leftKnee, rightKnee);
    ankleGap = distance(leftAnkle, rightAnkle);
  }

  return {
    shoulderTilt,
    hipTilt,
    trunkLean,
    leftElbowAngle,
    rightElbowAngle,
    elbowGap,
    shoulderWidth,
    hipWidth,
    shoulderForwardness,
    kneeGap,
    ankleGap,
    torsoTop,
    torsoBottom,
    nose,
    leftKnee,
    rightKnee,
    leftAnkle,
    rightAnkle,
    leftShoulder,
    rightShoulder,
    leftHip,
    rightHip
  };
}

function defaultResult(): AnalysisResult {
  return {
    score: 0,
    symmetry: 0,
    postureAngle: 0,
    statusText: "等待进入取景框",
    summary: "请让头顶到脚踝尽量完整出现在画面中。",
    metrics: [],
    tips: ["先站稳 1 到 2 秒", "保证光线均匀", "尽量减少遮挡"],
    issues: [],
    confidenceText: "识别中"
  };
}

function classifyTone(value: number, goodMax: number, warnMax: number): "good" | "warn" | "bad" {
  if (value <= goodMax) {
    return "good";
  }
  if (value <= warnMax) {
    return "warn";
  }
  return "bad";
}

export function analyzePose(frame: PoseFrame | null, exercise: ExerciseDefinition): AnalysisResult {
  const required = [
    "left_shoulder",
    "right_shoulder",
    "left_elbow",
    "right_elbow",
    "left_wrist",
    "right_wrist",
    "left_hip",
    "right_hip"
  ];

  if (!hasPoints(frame, required)) {
    // 调试信息：检查缺少哪些关键点
    if (frame) {
      const missing = required.filter(name => !frame.landmarks[name as keyof PoseFrame["landmarks"]]);
      console.log('缺少的关键点:', missing);
      console.log('当前检测到的关键点:', Object.keys(frame.landmarks));
    }
    return defaultResult();
  }

  const base = buildBase(frame!);
  const issues: AnalysisIssue[] = [];
  
  // 检测实际拍摄视角
  const detectedView = detectView(frame!);
  const isSideView = exercise.viewHint === "side";
  
  // 视角不匹配警告
  if (detectedView !== "unknown" && detectedView !== (isSideView ? "side" : "front")) {
    console.warn(`视角不匹配: 建议${isSideView ? '侧面' : '正面'}, 检测到${detectedView === 'front' ? '正面' : '侧面'}`);
    // 添加视角不匹配的提示(但不作为严重问题)
    issues.push(issue(
      "view-mismatch", 
      "视角建议", 
      `建议使用${isSideView ? '侧面' : '正面'}视角拍摄以获得更准确的结果`, 
      1, 
      "movement"
    ));
  }
  
  console.log('视角分析:', {
    detectedView,
    recommendedView: isSideView ? 'side' : 'front',
    match: detectedView === (isSideView ? "side" : "front")
  });
  
  // 根据视角计算对称性
  let symmetry: number;
  if (isSideView || detectedView === "side") {
    // 侧面视角：不使用左右对称性，改用前后稳定性
    symmetry = clamp(100 - base.trunkLean * 2 - base.elbowGap * 0.5, 0, 100);
  } else {
    // 正面视角：使用传统的左右对称性
    symmetry = clamp(100 - (base.shoulderTilt * 1.8 + base.hipTilt * 1.4 + base.elbowGap), 0, 100);
  }

  console.log('基础数据:', {
    shoulderTilt: base.shoulderTilt,
    hipTilt: base.hipTilt,
    trunkLean: base.trunkLean,
    elbowGap: base.elbowGap,
    symmetry,
    isSideView,
    detectedView
  });

  if (exercise.id === "standing-posture") {
    if (base.shoulderTilt > 8) {
      issues.push(issue("shoulder-tilt", "高低肩", "左右肩线不平，可能有单侧耸肩或偏移。", 2, "shoulder"));
    }
    if (base.hipTilt > 7) {
      issues.push(issue("pelvis-tilt", "骨盆倾斜", "站姿时骨盆不平，左右受力可能不均。", 2, "pelvis"));
    }
    if (base.trunkLean > 8) {
      issues.push(issue("trunk-lean", "躯干侧偏", "身体中线偏离较明显，站姿稳定性不足。", 2, "spine"));
    }
    if (base.shoulderForwardness > 0.04) {
      issues.push(issue("rounded-shoulder", "圆肩风险", "头肩位置偏前，存在圆肩或头前伸风险。", 3, "shoulder"));
    }
    if (base.kneeGap && base.ankleGap) {
      if (base.kneeGap < base.ankleGap * 0.75) {
        issues.push(issue("valgus-risk", "膝内扣风险", "膝线靠得过近，提示膝内扣或腿线内旋风险。", 2, "knee"));
      }
      if (base.kneeGap > base.ankleGap * 1.45) {
        issues.push(issue("varus-risk", "O 型腿风险", "膝距明显大于踝距，提示腿线外张风险。", 2, "knee"));
      }
    }

    // 站姿得分计算：限制每项最大扣分，保证最低10分
    const trunkLeanPenalty = Math.min(base.trunkLean * 1.8, 30); // 最大扣30分
    const shoulderTiltPenalty = Math.min(base.shoulderTilt * 1.5, 25); // 最大扣25分
    const hipTiltPenalty = Math.min(base.hipTilt * 1.2, 20); // 最大扣20分
    const issuesPenalty = Math.min(issues.length * 3, 15); // 最多扣15分
    
    const score = clamp(100 - trunkLeanPenalty - shoulderTiltPenalty - hipTiltPenalty - issuesPenalty, 10, 100);
    
    console.log('站姿得分计算:', {
      trunkLeanPenalty,
      shoulderTiltPenalty,
      hipTiltPenalty,
      issuesPenalty,
      rawScore: 100 - trunkLeanPenalty - shoulderTiltPenalty - hipTiltPenalty - issuesPenalty,
      finalScore: score
    });
    
    return {
      score: Math.round(score),
      symmetry: Math.round(symmetry),
      postureAngle: Math.round(base.trunkLean),
      statusText: score > 85 ? "站姿较稳定" : score > 70 ? "有轻微代偿" : "建议先调整体态",
      summary: issues.length
        ? "当前主要是肩线、骨盆或腿线存在代偿，适合先做体态纠正再上强度。"
        : "站姿中线和对称性都比较稳定，可以继续做更多动作测试。",
      metrics: [
        { label: "肩线", value: Math.round(base.shoulderTilt), suffix: "°", tone: classifyTone(base.shoulderTilt, 5, 10) },
        { label: "骨盆", value: Math.round(base.hipTilt), suffix: "°", tone: classifyTone(base.hipTilt, 5, 10) },
        { label: "躯干", value: Math.round(base.trunkLean), suffix: "°", tone: classifyTone(base.trunkLean, 6, 12) }
      ],
      tips: issues.length ? issues.map((item) => item.detail).slice(0, 3) : ["保持现在的站姿控制", "可以继续测坐姿和走姿", "如长期不适建议结合侧面视角复测"],
      issues,
      confidenceText: "前视站姿筛查"
    };
  }

  if (exercise.id === "sitting-posture") {
    // 侧面视角：主要检测头前伸和躯干前后倾斜，不检测左右对称
    if (base.shoulderForwardness > 0.05) {
      issues.push(issue("head-forward", "头前伸", "头部相对躯干明显前移，久坐时颈肩压力会更大。", 3, "neck"));
    }
    if (base.trunkLean > 10) {
      issues.push(issue("sitting-lean", "坐姿侧偏", "躯干前后倾斜过大，坐姿不稳定。", 2, "spine"));
    }
    
    // 侧面视角：使用不同的评分逻辑
    const headForwardPenalty = Math.min(base.shoulderForwardness * 150, 35); // 降低权重
    const trunkLeanPenalty = Math.min(base.trunkLean * 1.2, 25);
    const issuesPenalty = issues.length * 3;
    
    const score = clamp(100 - headForwardPenalty - trunkLeanPenalty - issuesPenalty, 10, 100);
    
    console.log('坐姿得分计算（侧面）:', {
      shoulderForwardness: base.shoulderForwardness,
      headForwardPenalty,
      trunkLeanPenalty,
      issuesPenalty,
      rawScore: 100 - headForwardPenalty - trunkLeanPenalty - issuesPenalty,
      finalScore: score
    });
    
    return {
      score: Math.round(score),
      symmetry: Math.round(symmetry),
      postureAngle: Math.round(base.shoulderForwardness * 1000),
      statusText: score > 85 ? "坐姿较稳" : score > 70 ? "坐姿可优化" : "久坐风险较高",
      summary: issues.length
        ? "当前坐姿更像是头肩前移和躯干控制不足，需要优先调坐姿习惯。"
        : "坐姿整体比较稳，继续保持屏幕高度和腰背支撑。",
      metrics: [
        { label: "头前伸", value: Math.round(base.shoulderForwardness * 1000), suffix: "pt", tone: classifyTone(base.shoulderForwardness * 1000, 28, 46) },
        { label: "躯干", value: Math.round(base.trunkLean), suffix: "°", tone: classifyTone(base.trunkLean, 6, 12) },
        { label: "稳定", value: Math.round(symmetry), suffix: "%", tone: symmetry > 85 ? "good" : symmetry > 70 ? "warn" : "bad" }
      ],
      tips: issues.length ? issues.map((item) => item.detail).slice(0, 3) : ["屏幕抬高到视线附近", "键盘尽量靠近身体", "每 40 分钟起身活动一次"],
      issues,
      confidenceText: "坐姿筛查建议用侧面机位"
    };
  }

  if (exercise.id === "gait-screen") {
    if (base.trunkLean > 9) {
      issues.push(issue("gait-sway", "走路摆动偏大", "躯干左右摆动明显，提示步态稳定性一般。", 2, "movement"));
    }
    
    // 只在正面视角时检查骨盆左右倾斜
    if (!isSideView && base.hipTilt > 7) {
      issues.push(issue("gait-pelvis", "骨盆摆动偏大", "步态中骨盆控制不足，可能影响走路效率。", 2, "pelvis"));
    }
    
    if (base.kneeGap && base.ankleGap && base.kneeGap < base.ankleGap * 0.8) {
      issues.push(issue("gait-knee", "行走膝内扣风险", "走路时膝线偏内，建议加强臀中肌和足弓控制。", 3, "knee"));
    }
    
    // 修复：根据视角调整评分权重
    const trunkLeanPenalty = Math.min(base.trunkLean * 1.5, 25);
    const hipTiltPenalty = isSideView ? 0 : Math.min(base.hipTilt * 1.5, 25); // 侧面不检查骨盆左右倾斜
    const issuesPenalty = Math.min(issues.length * 4, 20);
    
    const score = clamp(100 - trunkLeanPenalty - hipTiltPenalty - issuesPenalty, 10, 100);
    
    console.log('走姿得分计算:', {
      isSideView,
      trunkLeanPenalty,
      hipTiltPenalty,
      issuesPenalty,
      rawScore: 100 - trunkLeanPenalty - hipTiltPenalty - issuesPenalty,
      finalScore: score
    });
    
    return {
      score: Math.round(score),
      symmetry: Math.round(symmetry),
      postureAngle: Math.round(base.trunkLean),
      statusText: score > 82 ? "走姿较稳定" : score > 68 ? "有轻微步态代偿" : "建议优先调整走姿",
      summary: issues.length
        ? "走姿筛查里已经看到重心和膝线问题，建议慢走状态下多观察几组。"
        : "走姿基础稳定，后面可以加入侧面机位看摆臂和步长。",
      metrics: [
        { label: "摆动", value: Math.round(base.trunkLean), suffix: "°", tone: classifyTone(base.trunkLean, 5, 10) },
        { label: "骨盆", value: Math.round(base.hipTilt), suffix: "°", tone: classifyTone(base.hipTilt, 5, 9) },
        { label: "对称", value: Math.round(symmetry), suffix: "%", tone: symmetry > 86 ? "good" : symmetry > 70 ? "warn" : "bad" }
      ],
      tips: issues.length ? issues.map((item) => item.detail).slice(0, 3) : ["保持自然步速", "多采样几次再综合判断", "如果需要更准，建议同时拍侧面"],
      issues,
      confidenceText: "走姿属于初筛结果"
    };
  }

  if (exercise.id === "bodyweight-squat") {
    if (base.trunkLean > 14) {
      issues.push(issue("squat-trunk", "深蹲前倾较多", "躯干前倾偏大，核心和髋控制需要加强。", 2, "core"));
    }
    if (base.kneeGap && base.ankleGap && base.kneeGap < base.ankleGap * 0.88) {
      issues.push(issue("squat-knee", "深蹲膝内扣", "下蹲时膝盖轨迹向内偏，优先修正膝线。", 3, "knee"));
    }
    if (base.hipTilt > 8) {
      issues.push(issue("squat-pelvis", "深蹲骨盆偏移", "左右髋部高度不一致，可能存在单侧借力。", 2, "pelvis"));
    }
    // 修复：限制每项最大扣分，保证最低10分
    const trunkLeanPenalty = Math.min(base.trunkLean * 1.5, 30);
    const hipTiltPenalty = Math.min(base.hipTilt * 1.2, 25);
    const issuesPenalty = Math.min(issues.length * 5, 20);
    
    const score = clamp(100 - trunkLeanPenalty - hipTiltPenalty - issuesPenalty, 10, 100);
    
    console.log('深蹲得分计算:', {
      trunkLeanPenalty,
      hipTiltPenalty,
      issuesPenalty,
      rawScore: 100 - trunkLeanPenalty - hipTiltPenalty - issuesPenalty,
      finalScore: score
    });
    
    return {
      score: Math.round(score),
      symmetry: Math.round(symmetry),
      postureAngle: Math.round(base.trunkLean),
      statusText: score > 86 ? "深蹲较标准" : score > 72 ? "深蹲基本达标" : "先修正深蹲轨迹",
      summary: issues.length ? "当前深蹲主要问题集中在膝线和躯干控制。" : "深蹲轨迹比较干净，可以逐渐增加次数或负重。",
      metrics: [
        { label: "躯干", value: Math.round(base.trunkLean), suffix: "°", tone: classifyTone(base.trunkLean, 10, 18) },
        { label: "骨盆", value: Math.round(base.hipTilt), suffix: "°", tone: classifyTone(base.hipTilt, 5, 9) },
        { label: "对称", value: Math.round(symmetry), suffix: "%", tone: symmetry > 85 ? "good" : symmetry > 72 ? "warn" : "bad" }
      ],
      tips: issues.length ? issues.map((item) => item.detail).slice(0, 3) : ["可以尝试更慢节奏深蹲", "继续保持膝盖朝脚尖", "注意呼吸和核心收紧"],
      issues,
      confidenceText: "深蹲建议全身正面入镜"
    };
  }

  if (exercise.id === "push-up" || exercise.id === "plank") {
    // 侧面视角：主要检测身体成线和核心稳定
    if (base.trunkLean > 16) {
      issues.push(issue("core-line", exercise.id === "push-up" ? "俯卧撑身体不成线" : "平板支撑身体不成线", "头肩髋没有保持在一条线，核心稳定不足。", 3, "core"));
    }
    
    // 侧面视角：不检查左右肩/髋倾斜（因为从侧面看不出来）
    // 改为检查躯干前后稳定性
    
    // 修复：侧面视角使用不同的评分逻辑
    const trunkLeanPenalty = Math.min(base.trunkLean * 2, 40); // 成线度最重要
    const stabilityPenalty = Math.min((100 - symmetry) * 0.3, 25); // 稳定性
    const issuesPenalty = Math.min(issues.length * 5, 20);
    
    const score = clamp(100 - trunkLeanPenalty - stabilityPenalty - issuesPenalty, 10, 100);
    
    console.log('俯卧撑/平板支撑得分计算（侧面）:', {
      trunkLean: base.trunkLean,
      trunkLeanPenalty,
      symmetry,
      stabilityPenalty,
      issuesPenalty,
      rawScore: 100 - trunkLeanPenalty - stabilityPenalty - issuesPenalty,
      finalScore: score
    });
    
    return {
      score: Math.round(score),
      symmetry: Math.round(symmetry),
      postureAngle: Math.round(base.trunkLean),
      statusText: score > 85 ? "核心控制不错" : score > 70 ? "还能更稳" : "优先修正身体成线",
      summary: issues.length ? "这一组主要问题是核心稳定和身体成线。" : "身体成线不错，可以继续保持动作节奏。",
      metrics: [
        { label: "成线", value: Math.round(base.trunkLean), suffix: "°", tone: classifyTone(base.trunkLean, 10, 18) },
        { label: "稳定", value: Math.round(symmetry), suffix: "%", tone: symmetry > 85 ? "good" : symmetry > 70 ? "warn" : "bad" },
        { label: "核心", value: Math.round(100 - trunkLeanPenalty), suffix: "分", tone: trunkLeanPenalty < 15 ? "good" : trunkLeanPenalty < 30 ? "warn" : "bad" }
      ],
      tips: issues.length ? issues.map((item) => item.detail).slice(0, 3) : ["保持肋骨回收", "头颈保持中立", "每次下降都先稳核心"],
      issues,
      confidenceText: "侧面机位更适合地面动作"
    };
  }

  if (exercise.id === "reverse-lunge") {
    if (base.kneeGap && base.ankleGap && base.kneeGap < base.ankleGap * 0.82) {
      issues.push(issue("lunge-knee", "弓步膝线偏内", "前腿膝盖向内偏，优先修正膝盖对齐脚尖。", 3, "knee"));
    }
    if (base.hipTilt > 8) {
      issues.push(issue("lunge-pelvis", "弓步骨盆偏移", "左右髋高低不一致，单侧借力较明显。", 2, "pelvis"));
    }
    if (base.trunkLean > 12) {
      issues.push(issue("lunge-trunk", "弓步躯干偏移", "躯干稳定性不足，前后脚发力没有完全平衡。", 2, "core"));
    }
    // 修复：限制每项最大扣分，保证最低10分
    const trunkLeanPenalty = Math.min(base.trunkLean * 1.3, 25);
    const hipTiltPenalty = Math.min(base.hipTilt * 1.2, 25);
    const issuesPenalty = Math.min(issues.length * 5, 20);
    
    const score = clamp(100 - trunkLeanPenalty - hipTiltPenalty - issuesPenalty, 10, 100);
    
    console.log('弓步得分计算:', {
      trunkLeanPenalty,
      hipTiltPenalty,
      issuesPenalty,
      rawScore: 100 - trunkLeanPenalty - hipTiltPenalty - issuesPenalty,
      finalScore: score
    });
    
    return {
      score: Math.round(score),
      symmetry: Math.round(symmetry),
      postureAngle: Math.round(base.trunkLean),
      statusText: score > 84 ? "弓步稳定" : score > 70 ? "有代偿" : "建议先降难度",
      summary: issues.length ? "当前弓步主要问题在膝线和骨盆控制。" : "弓步整体稳定，继续注意左右侧均衡。",
      metrics: [
        { label: "膝线", value: Math.round(base.kneeGap * 100), suffix: "pt", tone: issues.some((item) => item.id === "lunge-knee") ? "bad" : "good" },
        { label: "骨盆", value: Math.round(base.hipTilt), suffix: "°", tone: classifyTone(base.hipTilt, 5, 9) },
        { label: "躯干", value: Math.round(base.trunkLean), suffix: "°", tone: classifyTone(base.trunkLean, 8, 14) }
      ],
      tips: issues.length ? issues.map((item) => item.detail).slice(0, 3) : ["前腿脚掌稳定发力", "躯干保持正直", "左右侧各做一组再对比"],
      issues,
      confidenceText: "弓步建议正面全身入镜"
    };
  }

  // 默认使用引体向上分析逻辑（兼容旧版本）
  if (base.elbowGap > 12) {
    issues.push(issue("pull-up-balance", "左右发力不均", "两侧肘部角度差异明显，发力节奏不同步。", 3, "movement"));
  }
  if (base.shoulderTilt > 8) {
    issues.push(issue("pull-up-shoulder", "肩胛控制不足", "上拉过程中有一侧肩更早抬起。", 2, "shoulder"));
  }
  if (base.trunkLean > 10) {
    issues.push(issue("pull-up-core", "躯干摆动偏大", "身体借力较多，核心稳定性不足。", 2, "core"));
  }

  const elbowCompression = 180 - (base.leftElbowAngle + base.rightElbowAngle) / 2;
  
  // 修复：确保elbowCompression为正数，限制每项权重，保证最低10分
  const positiveElbowCompression = Math.max(elbowCompression, 0); // 确保非负
  const elbowScore = Math.min(positiveElbowCompression * 0.5, 50); // 最大50分
  const symmetryScore = Math.min(symmetry * 0.4, 40); // 最大40分
  const issuesPenalty = Math.min(issues.length * 5, 30); // 最多扣30分
  
  const score = clamp(elbowScore + symmetryScore - issuesPenalty + 10, 10, 100); // 基础10分
  
  console.log('引体向上计算:', {
    leftElbowAngle: base.leftElbowAngle,
    rightElbowAngle: base.rightElbowAngle,
    elbowCompression,
    positiveElbowCompression,
    elbowScore,
    symmetry,
    symmetryScore,
    issuesCount: issues.length,
    issuesPenalty,
    rawScore: elbowScore + symmetryScore - issuesPenalty + 10,
    finalScore: score
  });
  
  return {
    score: Math.round(score),
    symmetry: Math.round(symmetry),
    postureAngle: Math.round((base.leftElbowAngle + base.rightElbowAngle) / 2),
    statusText: score > 86 ? "动作标准" : score > 72 ? "基本达标" : "建议先修动作",
    summary: issues.length ? "这一组引体主要问题集中在对称性和核心稳定。" : "左右发力和躯干稳定都不错。",
    metrics: [
      { label: "肘角", value: Math.round((base.leftElbowAngle + base.rightElbowAngle) / 2), suffix: "°", tone: elbowCompression > 55 ? "good" : elbowCompression > 40 ? "warn" : "bad" },
      { label: "肩线", value: Math.round(base.shoulderTilt), suffix: "°", tone: classifyTone(base.shoulderTilt, 5, 9) },
      { label: "摆动", value: Math.round(base.trunkLean), suffix: "°", tone: classifyTone(base.trunkLean, 7, 12) }
    ],
    tips: issues.length ? issues.map((item) => item.detail).slice(0, 3) : ["继续保持肩胛下沉", "上拉和下放都要控制速度", "保持核心收紧"],
    issues,
    confidenceText: "正面机位引体分析"
  };
}
