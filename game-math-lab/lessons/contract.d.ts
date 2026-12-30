/** 每个章节一个普通脚本。用自执行函数隔离局部名，末尾调用 registerLesson。 */
type Params = Record<string, number>;
type Point = [number, number];
type Section = {title: string, body: string[], math?: string};
interface Experiment {
  stats: [string, string][]; // 三个 [短标签, 简短数值含单位]，在画面下方显示
  calculation: string; // 1 到 3 行当前数字代入
  verdict: string; // 说明当前结果及原因
  benchmark?: {all(): number, grid(): number};
  playDuration?: number;
  [extra: string]: any; // 供 draw / check 共享的结果
}
interface Paint {
  // 固定 720 × 448 逻辑像素，原点左上，Y 向下。画面不覆盖任何 UI。
  ctx: CanvasRenderingContext2D;
  line(a: Point, b: Point, color: string, width?: number, dash?: number[]): void;
  arrow(a: Point, b: Point, color: string, width?: number, dash?: number[]): void;
  circle(center: Point, radius: number, fill: string, stroke?: string, width?: number): void;
  poly(points: Point[], fill: string, stroke?: string, width?: number): void;
  path(points: Point[], color: string, width?: number, dash?: number[]): void;
  label(at: Point, text: string, color?: string, align?: CanvasTextAlign, size?: number): void; // 默认居中，深色衬底，18px
  sprite(kind: "hero" | "gem" | "slime" | "target" | "coin" | "chest", feet: Point, scale?: number, flip?: boolean): void; // 脚底中心，默认约 48 × 54
  handle(at: Point, color?: string): void; // 空心拖动手柄
  grid(origin: Point, spacing: number): void;
}
interface Lesson {
  id: number;
  name: string; // 用在目录，建议 5~9 字
  title: string; // 标题为具体问题，建议 12~23 字
  intro: string; // 场景、约束和需要解答的问题
  concept: string; // 课程检索英文术语
  scene: 'forest' | 'sky' | 'grid' | 'cave'; // 俯视林间遗迹、侧视山谷、深色蓝图、洞窟
  controls: [string, string, number, number, number, number, string][]; // key, 标签, min, max, step, default, 单位
  presets: [string, Params][]; // 2 或 3 组具名对照，只覆盖指定值
  instruction: string; // 一句如何操作，约 25 字
  predict: string; // 明确预测
  trials: [string, Params][]; // 两个独立对照条件，各自在默认值上覆盖指定参数
  observe(r: Experiment): string; // 从实际计算结果提取预测题关心的量
  explain: string; // 预测的独立解释，有可核对的数据
  play?: string; // 点击播放，指定变量从当前值到 max，若已满从 min 开始
  duration?: number; // 全程毫秒
  drag?: (s: Params, x: number, y: number) => Params; // 点或拖动后，返回变化的参数，外部按范围和步长吸附
  compute(s: Params): Experiment;
  draw(p: Paint, s: Params, result: Experiment): void;
  lecture: Section[]; // 3 或 4 个段落组，逐步讲透动机、定义、构造，每组有完整解释。支持 **重点** 与行内反引号
  derivation: Section[]; // 至少两组，含手算与公式。math 为换行的纯 Unicode 数学
  transfer: Section[]; // 工程迁移、成本、失效边界等
  snippet: string; // 可读 TypeScript 实现示例
  bridge: string; // 导向下一课
  task: {
    goal: string;
    hint: string;
    reference: Params; // 一组可行解，完整或默认值上增量
    check(s: Params, r: Experiment): boolean; // 验收结果，初始未完成
    feedback(s: Params, r: Experiment): string; // 失败原因
    success: string;
  };
  quiz: {
    question: string;
    choices: [string, string][]; // 选项与针对性解析，三个选项
    answer: number; // 从 0 开始
  };
  repair: {
    title: string;
    prompt: string; // 明确函数输入含义及应返回什么标量
    inputError?: (values: Params) => string | undefined; // 解释自选输入违反的题设
    starter: string; // 有错误的单行表达式
    solution: string; // 数字、变量、+ - * / % ** ( ) , 及 js/formula.js 所列的 Math 常量和函数
    hint: string;
    cases: [string, Params, number][]; // 至少四组，首个常规，含边界或反例，期望为有限数
  };
  formula: string; // 可速查的一行核心公式
  audit?: (expression: string) => { pass: boolean, message: string };
}
declare function registerLesson(lesson: Lesson): void;
