import type { ExerciseDefinition } from "../types";

export const exercisePresets: ExerciseDefinition[] = [
  {
    id: "standing-posture",
    name: "站姿体态筛查",
    shortName: "站姿体态",
    description: "检查肩线、骨盆、躯干中线，以及圆肩和腿线风险。",
    cues: ["镜头拍到全身", "双脚与髋同宽", "手臂自然下垂", "保持正对镜头 3 秒"],
    category: "screening",
    viewHint: "front"
  },
  {
    id: "sitting-posture",
    name: "坐姿体态筛查",
    shortName: "坐姿体态",
    description: "观察头前伸、圆肩、躯干塌腰和骨盆后倾风险。",
    cues: ["侧身面对镜头更准确", "双脚踩稳地面", "保持自然坐姿 3 秒", "不要刻意挺胸"],
    category: "screening",
    viewHint: "side"
  },
  {
    id: "gait-screen",
    name: "走姿筛查",
    shortName: "走姿筛查",
    description: "用于初步观察左右摆动、步态稳定性和膝踝轨迹。",
    cues: ["镜头尽量拍到全身", "在镜头前缓慢来回走 2 到 3 步", "保持自然步速", "避免遮挡腿部"],
    category: "screening",
    viewHint: "full-body"
  },
  {
    id: "reverse-grip-pull-up",
    name: "二头肌引体向上",
    shortName: "引体向上",
    description: "观察反握引体向上时的对称性、肩胛控制和躯干稳定。",
    cues: ["反握单杠", "双手与肩同宽", "下巴过杠", "缓慢下放"],
    category: "exercise",
    viewHint: "front"
  },
  {
    id: "bodyweight-squat",
    name: "徒手深蹲",
    shortName: "徒手深蹲",
    description: "检查深蹲时膝盖轨迹、躯干稳定和左右重心。",
    cues: ["全身入镜", "双脚略宽于肩", "屈髋屈膝下蹲", "膝盖朝脚尖方向"],
    category: "exercise",
    viewHint: "front"
  },
  {
    id: "push-up",
    name: "俯卧撑",
    shortName: "俯卧撑",
    description: "检查俯卧撑时核心稳定、肩胛位置和身体成线。",
    cues: ["建议侧面拍摄", "双手略宽于肩", "身体保持一直线", "胸部下降时不要塌腰"],
    category: "exercise",
    viewHint: "side"
  },
  {
    id: "plank",
    name: "平板支撑",
    shortName: "平板支撑",
    description: "检查平板支撑时头颈、核心和骨盆控制。",
    cues: ["建议侧面拍摄", "肘在肩下", "收紧腹部", "避免塌腰或翘臀"],
    category: "exercise",
    viewHint: "side"
  },
  {
    id: "reverse-lunge",
    name: "后撤弓步",
    shortName: "后撤弓步",
    description: "检查前膝稳定、骨盆控制和左右侧对称性。",
    cues: ["全身入镜", "单脚后撤", "前膝对齐脚尖", "保持躯干稳定"],
    category: "exercise",
    viewHint: "front"
  }
];
