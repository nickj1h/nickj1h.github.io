# Math Lab · 游戏客户端数学

[进入交互课程](https://nickj1h.github.io/game-math-lab/) · [下载单文件离线版](https://github.com/nickj1h/nickj1h.github.io/raw/refs/heads/main/game-math-lab/Game-Math-Lab.html) · [Shader Lab](https://nickj1h.github.io/shader-lab/) · [Client Lab](https://nickj1h.github.io/client-lab/)

角色从起点走到 (4, 3) 和 (5, 0)，哪次先到？先猜一次，再切换两组实验。等你能解释为什么两条路线用时相同，试着给出一帧该走多远，最后检查角色快到终点时会不会走过头。

24 课都提供交互实验、讲义、推导和 TypeScript 示例。每课有三项练习，分别检验公式修正、参数调试和概念理解。按 `/` 搜索课号或概念，或在「学习指南」按游戏问题选课。

| 课程 | 数学与游戏场景 |
| --- | --- |
| [01–04 向量与方向](https://nickj1h.github.io/game-math-lab/#1) | 移动、跨零转向、扇形与左右判定 |
| [05–08 空间与投影](https://nickj1h.github.io/game-math-lab/#5) | 矩阵、透视、四元数与纹理插值 |
| [09–12 时间与运动](https://nickj1h.github.io/game-math-lab/#9) | 贝塞尔曲线、半衰期、数值积分与弹簧 |
| [13–16 碰撞与渲染](https://nickj1h.github.io/game-math-lab/#13) | 最近点、连续碰撞、表面法线与采样 |
| [17–20 随机与决策](https://nickj1h.github.io/game-math-lab/#17) | 概率分布、条件概率、A* 与最小二乘 |
| [21–24 精度与性能](https://nickj1h.github.io/game-math-lab/#21) | 浮点误差、视锥剔除、空间分区与技能判定优化 |

在[第 15 课](https://nickj1h.github.io/game-math-lab/#15)改变光源方向，从高度差推导法线和亮度。在[第 24 课](https://nickj1h.github.io/game-math-lab/#24)找出平方比较误伤背后目标的原因。修复判定后，先比对目标集合，再测量本机的查询开销。计时不含建表、移动更新和渲染。

## 使用与进度

直接用浏览器打开 `index.html` 或单文件 `Game-Math-Lab.html`。课程无需登录，进度、参数和草稿由当前浏览器保存。在线版和离线版的本机存储可能彼此独立，可通过「学习指南 → 查看学习报告」导出及合并 JSON 进度文件。

代码实验只解释一行算式。可以改动输入构造反例，再与参考值比较。通过给出的样例不能证明公式对所有输入都成立。

## 本地维护

编辑 `lessons/` 中的课程脚本，字段定义见 [contract.d.ts](lessons/contract.d.ts)。在本目录用 Node.js 运行模型测试并重新生成单文件。

```sh
node tests/models.cjs
node tools/offline.cjs
```

已安装 TypeScript 时可运行 `node tests/snippets.cjs` 编译并检查示例。安装 Playwright 和 Chrome 后，运行 `node tests/browser.cjs` 与 `node tests/browser.cjs Game-Math-Lab.html` 验证两个入口、移动端布局和进度迁移。
