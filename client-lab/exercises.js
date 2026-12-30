'use strict';

// 每组最后一项为期望值。它们是独立的固定回归数据，不靠参考式现场生成。
const problems = {
  frame: {
    name: 'requiredFrames', prompt: '已知预算严格大于基础耗时。把非负工作量均摊到最少几帧，才能让每帧都不超预算？没有工作时返回 0。',
    vars: { work: '总工作量 ms', limit: '每帧预算 ms', base: '基础开销 ms' },
    start: 'ceil(work / limit)', solution: 'ceil(work / (limit - base))',
    tip: '先算每帧真正剩余的时间。最后一点余量也需要一帧，因此结果向上取整。',
    cases: [[50, 16.666667, 14.25, 21], [30, 20, 10, 3], [30.1, 20, 10, 4], [0, 10, 8, 0], [4, 12, 7, 1], [70, 8, 6, 35]]
  },
  clock: {
    name: 'stepsThisFrame', prompt: '本帧收到 dt 毫秒，之前还有 carry 毫秒。每步长 h 毫秒，只执行完整的步数，不能超过 cap。',
    vars: { carry: '已累积 ms', dt: '本次增量 ms', h: '固定步长 ms（正）', cap: '最大步数' },
    start: 'floor(dt / h)', solution: 'min(cap, floor((carry + dt) / h))',
    tip: '把本次增量和上一帧剩余时间相加，再用 floor 和 min 完成两种约束。剩余时间由调用方保留。',
    cases: [[0, 16, 20, 3, 0], [4, 16, 20, 3, 1], [9, 52, 20, 5, 3], [1, 200, 20, 3, 3], [60, 0, 20, 2, 2], [0, 20, 20, 0, 0]]
  },
  command: {
    name: 'canConsume', prompt: '现在允许冲刺。输入的年龄不能为负，恰好到期仍可使用。一条输入只能消费一次。返回布尔值。',
    vars: { age: '当前时刻减去按键时刻 ms', window: '缓冲窗口 ms', used: '是否已经消费' },
    start: 'age < window', solution: '!used && age >= 0 && age <= window',
    tip: '把没有消费、不是未来事件、没有过期三项条件用 && 连接起来。',
    cases: [[80, 80, false, true], [10, 80, true, false], [81, 80, false, false], [0, 0, false, true], [-1, 100, false, false], [42, 80, false, true]]
  },
  aim: {
    name: 'inSector', prompt: '给定目标的前向和侧向分量。目标不能和原点重合，且同时满足半径与夹角限制才返回 true。边界算命中。',
    vars: { front: '前向位移 m', side: '侧向位移 m', r: '半径 m', cosHalf: '半视角的余弦值' },
    start: 'front >= cosHalf', solution: 'front*front + side*side > 0 && front*front + side*side <= r*r && front >= cosHalf * sqrt(front*front + side*side)',
    tip: '前向分量等于长度乘夹角余弦。把长度乘到比较式右边，注意原点要单独排除。',
    cases: [[3, 4, 5, 0.6, true], [3, 4, 5, 0.7, false], [-4, 0, 5, 0.1, false], [0, 0, 6, 0.8, false], [5, 0, 4, 0.5, false], [1, -2, 4, 0.4, true], [0, 1, 1, 0, true]]
  },
  sweep: {
    name: 'touchesWall', prompt: '球心从 a 沿直线到 b，墙占据闭区间 [lo, hi]。写出整段运动是否接触墙，兼容反向和静止。',
    vars: { a: '起点 m', b: '终点 m', r: '非负半径 m', lo: '墙左端 m', hi: '墙右端 m' },
    start: 'b >= lo && b <= hi', solution: 'min(a,b) <= hi + r && max(a,b) >= lo - r',
    tip: '把墙左右各扩展 r 后，求球心线段与它是否重叠。用 min 和 max 消除方向差异。',
    cases: [[0, 24, 1, 7, 8, true], [24, 0, 1, 7, 8, true], [2, 6, 1, 7, 8, true], [9, 9, 1, 7, 8, true], [11, 9.1, 1, 7, 8, false], [0, 6, 0, 7, 8, false]]
  },
  stride: {
    name: 'playRate', prompt: '步幅、频率和步幅倍率均为正。已知逻辑速度，求保持平均足底速度一致的动画播放倍率。暂不限制倍率。',
    vars: { speed: '实际速度 m/s', stride: '原始步幅 m/周期', hz: '原始周期数 / s', scale: '步幅倍率' },
    start: 'speed / stride', solution: 'speed / (stride * hz * scale)',
    tip: '每周期覆盖的距离乘每秒周期数就是速度。让真实速度除以调整步幅后的动画速度。',
    cases: [[3, 1.6, 1.5, 1, 1.25], [3, 1.6, 1.5, 1.1, 1.13636363636], [2, 2, 1, 0.8, 1.25], [0, 1, 2, 1, 0], [6, 2, 3, 1, 1]]
  },
  async: {
    name: 'canWrite', prompt: '槽位组件仍存在、处于本次展示中、且请求属于当前代次时才能写回。关闭和发起新请求都会改变代次。',
    vars: { valid: '节点仍有效', active: '处于展示中', issued: '请求发出时的代次', current: '当前代次' },
    start: 'valid && active', solution: 'valid && active && issued == current',
    tip: '可见性检查只能说明此刻可见。用请求号证明它就是发起本次工作的那次展示。',
    cases: [[true, true, 1, 2, false], [true, true, 2, 2, true], [false, true, 3, 3, false], [true, false, 4, 4, false], [true, true, 8, 7, false]]
  },
  pool: {
    name: 'destroyOnReturn', prompt: '池里已有 idle 个空闲对象，再归还 count 个。如果池上限刚刚被调低，旧对象也要按新上限裁剪。求本次销毁数。',
    vars: { idle: '已有空闲个数', count: '新增归还个数', cap: '最新容量' },
    start: 'count - cap', solution: 'max(0, idle + count - cap)',
    tip: '先把现有和新增放在一起考虑。没有超出容量时不能返回负值。',
    cases: [[4, 5, 10, 0], [6, 4, 10, 0], [6, 9, 10, 5], [12, 0, 8, 4], [7, 5, 0, 12], [0, 80, 48, 32]]
  },
  handle: {
    name: 'canResolve', prompt: '只有槽下标合法、对象存活、代次匹配时，句柄才可解析。代码题把槽状态预先作为参数传入，实际程序要先判界再读槽。',
    vars: { i: '槽下标', size: '槽总数', live: '对象存活', saved: '旧标识代次', now: '槽当前代次' },
    start: 'i < size && live', solution: 'i >= 0 && i < size && live && saved == now',
    tip: '合法区间为 [0,size)。槽位的 live 标记无法区分新住户和旧住户。',
    cases: [[1, 3, true, 3, 3, true], [1, 3, true, 3, 4, false], [-1, 3, true, 1, 1, false], [3, 3, true, 1, 1, false], [0, 1, false, 0, 0, false], [0, 0, true, 1, 1, false]]
  },
  cache: {
    name: 'linesTouched', prompt: '一个非空连续数组，起点在第一行内偏移 offset 字节。求扫描全部元素至少涉及多少条不同的缓存行。',
    vars: { offset: '行内起点，0 至 line−1', n: '正元素个数', bytes: '每元素字节数', line: '每行字节数' },
    start: 'ceil(n * bytes / line)', solution: 'ceil((offset + n * bytes) / line)',
    tip: '从第一行起点开始量，总覆盖长度包含首行开头未使用的字节。此题保证非空。',
    cases: [[0, 8, 8, 64, 1], [1, 8, 8, 64, 2], [60, 1, 4, 64, 1], [61, 1, 4, 64, 2], [32, 1024, 8, 64, 129], [4, 32, 4, 128, 2]]
  },
  draw: {
    name: 'blendChannel', prompt: '给定一个未预乘的源颜色通道、它的透明度参数和不透明背景通道。求普通 source-over 的输出通道，不做颜色空间转换。',
    vars: { src: '源通道 0–1', alpha: '源不透明度 0–1', dst: '背景通道 0–1' },
    start: 'src * alpha + dst', solution: 'src * alpha + dst * (1 - alpha)',
    tip: '源占了 alpha，背景只能贡献剩余份额。代入完全遮挡和完全透明两种极端情况检查。',
    cases: [[1, 1, 0.5, 1], [1, 0, 0.35, 0.35], [0.2, 0.25, 0.8, 0.65], [0.9, 0.5, 0.1, 0.5], [0.8, 0.3, 0.15, 0.345]]
  },
  jobs: {
    name: 'criticalPath', prompt: '准备工作后有三条独立轨道。第一条只跑 A，第二条串行跑 B、C，第三条跑主线程逻辑。全部结束才提交。求总跨度。',
    vars: { setup: '准备 ms', a: '任务 A', b: '任务 B', c: '任务 C', main: '主线程', submit: '提交 ms' },
    start: 'setup + a + b + c + main + submit', solution: 'setup + max(main, max(a, b + c)) + submit',
    tip: '串行部分求和，并行分支取最大值。此处 max 接收两个参数，可以嵌套。',
    cases: [[3, 5, 4, 3, 4, 2, 12], [1, 9, 2, 2, 4, 2, 12], [2, 1, 1, 1, 6, 0, 8], [0, 2, 1, 1, 2, 0, 2], [1, 0, 0, 0, 0, 1, 2]]
  },
  predict: {
    name: 'reconcilePosition', prompt: '移动在这道题里是可加的一维位移。已知权威快照与本地指令的两个前缀和，求重算后的位置。服务器处理过的输入可能撞到障碍。',
    vars: { server: '权威确认位置', all: '本地所有输入的位移和', acked: '本地已确认输入的请求位移和' },
    start: 'server + all', solution: 'server + (all - acked)',
    tip: '权威位置已经包含已确认输入的真实效果。只加上剩余输入的请求位移。含碰撞或非线性状态时要逐条重放。',
    cases: [[3, 9, 5, 7], [8, 8, 8, 8], [-1, -3, -2, -2], [2, 0, 3, -1], [4, 5, 0, 9]]
  },
  snapshot: {
    name: 'samplePosition', prompt: '在时刻 t 读取远端位置。两个样本按时间先后排列，b 严格大于 a。禁止向区间外推，超出时使用最近的端点。',
    vars: { t: '显示时刻', a: '前样本时间', b: '后样本时间', x: '前位置', y: '后位置' },
    start: '(x + y) / 2', solution: 'x + (y - x) * clamp((t - a) / (b - a), 0, 1)',
    tip: '先把时间变成 0 到 1 的权重。位置差可以是负的，不要对它取绝对值。',
    cases: [[125, 100, 200, 2, 10, 4], [90, 100, 200, 2, 10, 2], [250, 100, 200, 2, 10, 10], [30, 20, 40, 10, -4, 3], [5, 5, 6, 0, 1, 0]]
  },
  replay: {
    name: 'comesFirst', prompt: '目标距离以非负整数表示，优先选更近者，再选稳定 ID 更小者。两个键都相同不应排在自己之前。返回 A 是否严格优先。',
    vars: { da: 'A 距离', db: 'B 距离', ia: 'A 的 ID', ib: 'B 的 ID' },
    start: 'da <= db', solution: 'da < db || (da == db && ia < ib)',
    tip: '把“更近”和“等距且 ID 更小”分开。不要把小于等于当成严格排序。',
    cases: [[2, 4, 8, 1, true], [4, 2, 1, 8, false], [3, 3, 5, 6, true], [3, 3, 6, 5, false], [1, 1, 2, 2, false]]
  },
  stream: {
    name: 'leadBlocks', prompt: '解码结束后才能上传，一个区块至少要提前多少整块开始预读？各参数均为正整数，单块传输独占上传队列，不计算上游积压。',
    vars: { io: '读盘解码帧数', size: '块大小 MiB', rate: '每帧上传 MiB', interval: '跨一块的帧数' },
    start: 'ceil(io / interval)', solution: 'ceil((io + ceil(size / rate)) / interval)',
    tip: '先把上传量换成完整帧数，与解码帧数相加，再除以跨块间隔。只要超出一帧，就需多提前一块。',
    cases: [[18, 24, 4, 20, 2], [14, 24, 4, 20, 1], [15, 24, 4, 20, 2], [21, 24, 2, 15, 3], [17, 10, 3, 20, 2]]
  },
  tests: {
    name: 'dueTicks', prompt: '效果从 0 开始，首次结算在 period，截止 end 也允许结算。计算区间 (prev, now] 应有多少次结算，0 ≤ prev ≤ now，period > 0。',
    vars: { prev: '上次时刻', now: '当前时刻', end: '到期时刻', period: '间隔' },
    start: 'floor((now - prev) / period)', solution: 'floor(min(now,end) / period) - floor(min(prev,end) / period)',
    tip: '在两个端点分别算从开始到现在的累计次数，相减。两个端点都不能跨过截止时刻。',
    cases: [[0, 5, 6, 2, 2], [3, 4, 6, 2, 1], [4, 7, 6, 2, 1], [0, 9, 6, 2, 3], [8, 10, 6, 2, 0], [5, 5, 6, 2, 0], [1, 20, 7, 3, 2]]
  },
  ship: {
    name: 'frameCost', prompt: '简化的双阶段流水线中，CPU 要额外上传资源。GPU 固定成本不随分辨率改变，像素工作量随宽高同比缩放。求稳定帧间隔。',
    vars: { cpu: '逻辑 ms', upload: '上传 ms', base: 'GPU 固定 ms', pixel: '原分辨率像素 ms', percent: '宽和高的百分比' },
    start: 'cpu + upload + base + pixel * percent / 100', solution: 'max(cpu + upload, base + pixel * (percent/100) * (percent/100))',
    tip: '把百分比换成系数，宽乘一次，高再乘一次。两条流水线吞吐由较慢一方限制。',
    cases: [[9.5, 3, 4, 14, 90, 15.34], [14.5, 3, 5, 12, 90, 17.5], [8.2, 3, 3, 16.5, 90, 16.365], [5, 1, 3, 16, 50, 7], [10, 0, 0, 10, 100, 10]]
  }
};
