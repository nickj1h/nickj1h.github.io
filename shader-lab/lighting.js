'use strict';

/** 让两份代码共用场景和参数，只替换学生要检查的计算步骤。 */
const lightingLabs = (() => {
  const normalStarter = `vec3 toScene(vec3 rgb, vec2 T, vec2 B) {
    vec3 n = 2.0 * rgb - 1.0;
    // TODO 把局部方向换到场景里
    return normalize(n);
}

// 在玉盘的局部坐标中生成模拟法线贴图
vec3 normalMap(vec2 p) {
    float r = length(p);
    float slope = 3.0 * r;
    if (r > 0.255) {
        slope = sin((r - 0.255) * 114.0);
    }
    vec2 xy = p / max(r, 0.0001) * slope;
    vec3 n = normalize(vec3(xy, 0.8));
    return n * 0.5 + 0.5;
}

vec4 shade(vec2 uv) {
    float a = radians(u_turn);
    vec2 T = vec2(cos(a), sin(a));
    vec2 B = vec2(-T.y, T.x);
    vec2 q = uv - 0.5;
    vec2 p = vec2(dot(q, T), dot(q, B));
    float r = length(p);
    if (r > 0.417) {
        vec3 sky = vec3(0.04, 0.07, 0.16);
        return vec4(sky + 0.5 * (0.72 - r), 1.0);
    }

    vec3 rgb = normalMap(p);
    vec3 n = toScene(rgb, T, B);
    float b = radians(u_sun);
    vec3 L = normalize(vec3(cos(b), sin(b), 0.56));
    float k = max(dot(n, L), 0.0);

    // 金色刻线与指针标出图案的朝向
    float angle = atan(p.y, p.x + 0.00001);
    float spokes = cos(angle * 12.0);
    vec3 jade = vec3(0.065, 0.54, 0.52);
    vec3 gold = vec3(1.0, 0.74, 0.36);
    vec3 base = jade * (0.94 + 0.06 * spokes);
    if (r > 0.255) {
        base = gold;
        if (r > 0.292 && r < 0.375) {
            base = vec3(0.10, 0.17, 0.28);
            if (cos(angle * 36.0) > 0.89) base = gold;
        }
    }
    if (abs(p.x) < 0.065 - 0.31 * abs(p.y)) {
        base = gold;
        if (p.y < 0.0) base *= 0.38;
    }
    if (r < 0.027) base = vec3(1.0, 0.95, 0.72);
    vec3 color = base * (0.24 + 0.88 * k);
    color += vec3(0.35, 0.46, 0.48) * pow(k, 12.0);
    return vec4(mix(color, rgb, u_map), 1.0);
}`;
  const normalSolution = normalStarter.replace(
    'return normalize(n);',
    'vec2 xy = n.x * T + n.y * B;\n    return normalize(vec3(xy, n.z));'
  );

  const encodeRGB = `vec3 encodeSRGB(vec3 x) {
    vec3 low = 12.92 * x;
    vec3 high = 1.055 * pow(x, vec3(1.0 / 2.4)) - 0.055;
    return mix(high, low, step(x, vec3(0.0031308)));
}`;
  const exposureStarter = `vec3 decodeSRGB(vec3 x) {
    vec3 low = x / 12.92;
    vec3 high = pow((x + 0.055) / 1.055, vec3(2.4));
    return mix(high, low, step(x, vec3(0.04045)));
}

${encodeRGB}

vec3 relight(vec3 color) {
    // TODO 让倍率作用在线性光上
    vec3 light = color * u_ratio * exp2(u_ev);
    return clamp(light, 0.0, 1.0);
}

vec4 shade(vec2 uv) {
    vec4 pixel = texture2D(u_image, uv);
    if (uv.y < 0.1) {
        // 从左到右五格灰阶，数值是 sRGB 编码
        float gray = min(floor(uv.x * 5.0), 4.0) / 4.0;
        pixel = vec4(vec3(gray), 1.0);
    }
    return vec4(relight(pixel.rgb), pixel.a);
}`;
  const exposureSolution = exposureStarter
    .replace('light = color *', 'light = decodeSRGB(color) *')
    .replace('return clamp(light, 0.0, 1.0);', 'return encodeSRGB(clamp(light, 0.0, 1.0));');

  const shadowStarter = `float visibility(vec2 p, vec2 lamp, vec2 center) {
    vec2 ray = lamp - p;
    float len2 = dot(ray, ray);
    if (len2 < 0.00001) return 1.0;
    float t = dot(center - p, ray) / len2;
    // TODO 只检测地面点到灯之间的障碍
    vec2 closest = p + t * ray;
    return step(u_radius, distance(closest, center));
}

vec4 shade(vec2 uv) {
    vec2 lamp = vec2(u_x, u_y);
    vec2 center = vec2(0.60, 0.50);
    vec2 offset = uv - center;
    float r = length(offset);
    vec3 brass = vec3(1.0, 0.71, 0.35);
    if (r < u_radius) {
        float s = r / u_radius;
        vec3 top = vec3(0.11, 0.15, 0.28);
        if (s > 0.88 || abs(s - 0.62) < 0.03) {
            top = brass;
        }
        if (abs(offset.x) + abs(offset.y) < 0.32 * u_radius) {
            top = brass;
        }
        float facing = dot(offset, normalize(lamp - center));
        return vec4(top * (0.66 + 0.32 * facing / u_radius), 1.0);
    }

    // 地砖、灯和不受柱子遮挡的微弱底光
    vec2 tile = uv * 8.0;
    vec2 edge = abs(fract(tile) - 0.5);
    float stone = 0.72 + 0.13 * mod(dot(floor(tile), vec2(1.0)), 2.0);
    if (max(edge.x, edge.y) > 0.485) stone *= 0.45;
    float d = distance(lamp, uv);
    float energy = 1.35 / (1.0 + 12.0 * d * d);
    vec3 ambient = vec3(0.12, 0.15, 0.32);
    float seen = visibility(uv, lamp, center);
    vec3 color = stone * (ambient + seen * energy * brass);
    color += vec3(0.86, 0.74, 0.50) * exp(-36.0 * d);
    if (d < 0.023) color = vec3(1.0, 0.99, 0.87);
    return vec4(color, 1.0);
}`;
  const shadowSolution = shadowStarter.replace(
    'p + t * ray',
    'p + clamp(t, 0.0, 1.0) * ray'
  );

  const bounceStarter = `const float PI = 3.14159265;

// P 在地面，S 是墙面受光方块的中心
float coupling(vec3 P, vec3 S) {
    vec3 d = S - P;
    float r2 = dot(d, d);
    vec3 L = d / sqrt(r2);
    float area = 0.30 * 0.30;
    // TODO 用两个面的朝向、面积与距离计算权重
    return 0.038;
}

${encodeRGB}

vec4 shade(vec2 uv) {
    // 世界坐标依次是左右、高度、离墙距离
    float x = (uv.x - 0.5) * 2.0;
    float y = (uv.y - 0.62) * 2.0;
    vec3 S = vec3(0.0, u_height, 0.0);
    vec3 rho = vec3(u_red, 0.09, 0.025);
    vec3 wallLight = rho * u_power / PI;
    vec3 light;

    if (y >= 0.0) {
        vec2 q = abs(vec2(x, y - u_height));
        float border = max(q.x, q.y);
        light = vec3(0.018, 0.026, 0.052);
        if (fract((x + 1.0) * 4.0) < 0.018) light *= 0.42;
        if (y < 0.026) light *= 0.35;
        if (border < 0.182) light = vec3(0.01);
        if (border < 0.17) light = vec3(0.28, 0.18, 0.073);
        if (border < 0.15) light = wallLight;
    } else {
        vec3 P = vec3(x, 0.0, -y);
        vec2 tile = vec2(x, -y) * 4.0;
        vec2 edge = abs(fract(tile) - 0.5);
        float floorRho = 0.58 + 0.16 * mod(dot(floor(tile), vec2(1.0)), 2.0);
        if (max(edge.x, edge.y) > 0.484) floorRho *= 0.38;
        vec3 indirect = PI * wallLight * coupling(P, S);
        vec3 base = vec3(0.11, 0.18, 0.33);
        light = floorRho * (base + indirect) / PI;
    }

    // 高亮压缩后再编码，留住墙面亮部层次
    vec3 mapped = light / (1.0 + light);
    return vec4(encodeSRGB(mapped), 1.0);
}`;
  const bounceSolution = bounceStarter.replace(
    'return 0.038;',
    'float receiver = max(L.y, 0.0);\n    float sender = max(-L.z, 0.0);\n    return area * receiver * sender / (PI * r2);'
  );

  return [
    {
      title: '旋转法线贴图',
      subtitle: '从局部基向量到场景光照',
      question: '转动玉盘，为什么向光的那一侧反而暗了？',
      lead: '把一枚有浮雕的玉盘放在台灯下。旋转玉盘，金针应该跟着转，圆形凸面最亮的位置却应该始终朝灯。左侧两份程序读取同一张法线图，切到另一份，观察亮斑相对灯的方向。你如何判断哪份程序读懂了贴图？',
      sections: [
        {
          title: '为什么值得把朝向单独存一张图？',
          paragraphs: [
            '第八课把灰度当作高度。给平地刷一条白线，就会凭空多出两道坡。更可靠的办法是让美术决定材质的颜色，再由高精度模型提供朝向。把细模型表面的方向预先记录到低精度模型的纹理里，这一步常叫**烘焙法线**。播放时，低精度几何也能显出光线扫过刻痕的变化。',
            '本课用 `normalMap` 在局部坐标里现算一张模拟贴图，方便检查每个数。把「显示法线」调到 1，蓝紫色就是编码后的方向。红、绿两项的 0.5 都代表零，按 `2.0 * rgb - 1.0` 解码。若对它做普通照片的颜色校正，原来竖直的方向也会歪掉。'
          ]
        },
        {
          title: '贴图写的「向右」是谁的右？',
          figure: 'basisFigure',
          paragraphs: [
            '在玉盘上画一根沿纹理横轴的箭头 T，再画一根沿纹理纵轴的箭头 B。垂直盘面、向你伸出的箭头叫 N。这三根单位箭头组成**切线空间**的一组基。T 是切线，B 是副切线。这里它们互相垂直，旋转玉盘时三根箭头跟着盘面走。',
            '一个小斜面朝玉盘右边倾斜，局部法线写成 (0.6, 0, 0.8)。把玉盘逆时针转 90°，T 就指向屏幕上方。数字仍然没变，0.6 现在应该沿着新的 T 方向走。把三个分量各自乘回对应的基向量，再相加，就得到场景方向。'
          ],
          formula: '贴图 (0.8, 0.5, 0.9) → 局部 (0.6, 0, 0.8)\n转 90° 后 T = (0,1,0)，B = (−1,0,0)\n0.6 T + 0 B + 0.8 N = (0,0.6,0.8)'
        },
        {
          title: '代码里为什么看起来转了两次？',
          paragraphs: [
            '先问这个屏幕位置要读玉盘上的哪一点。向量 q 是从中心到片元的偏移，把它向 T 和 B 投影，得到局部横纵坐标 p。你在这里做的是取样寻址。',
            '接下来问取出的方向在场景里指向哪里。把刚才的局部分量沿基向量展开，归一化后再和场景光方向点乘。这次变换作用在法线上。把 `toScene` 中的返回结果暂时改成平面法线 (0, 0, 1)，可以检查哪些图案来自底色，哪些层次来自方向。'
          ],
          formula: 'R 的列为 T、B，盘面法向固定为 +Z\n局部位置 p = Rᵀq\n场景法线的水平分量 = R × (nₓ, nᵧ)ᵀ'
        },
        {
          title: '怎样专门找出坐标系混用的错误？',
          paragraphs: [
            '先把转角设为 0°，此时两个坐标系重合，漏掉换基也能得到正确结果。再固定灯，转 90° 和 180°。对圆对称的凸面，场景里同一点的法线应该保持稳定。把指针放在没有金针的区域，读出数学页的参考方向，和亮斑位置互相验证。',
            '这条检查依赖圆对称，换成一道斜刻痕，刻痕本来就该跟着转。真实网格还可能有镜像 UV，必须检查副切线朝向。法线贴图只改变局部受光，玉盘外轮廓仍然是一条圆。'
          ]
        }
      ],
      prediction: {
        question: '玉盘逆时针转 90°。局部方向 (0, 0.6, 0.8) 换到场景后，水平分量朝哪里？',
        options: ['向上', '向左', '向右'],
        correct: 1,
        explanations: [
          '向上的是转过来的 T。题目中 T 的系数为零，只有 B 的系数为正。',
          'B 原先向上，逆时针转 90° 后向左。新方向是 (−0.6, 0, 0.8)，长度仍为 1。',
          '向右对应顺时针转 90°。这里在把局部方向展开到场景，检查是否误用了转置矩阵。'
        ]
      },
      bridge: '法线的 RGB 是方向数据。照片也用 RGB，为什么把一张照片的数值乘 0.5，屏幕上的光常常只剩约五分之一？',
      code: normalStarter,
      reference: normalSolution.replace('TODO ', ''),
      controls: [
        { uniform: 'u_turn', label: '玉盘转角（度）', min: 0, max: 360, step: 1, value: 90 },
        { uniform: 'u_sun', label: '灯的方位（度）', min: 0, max: 360, step: 1, value: 135 },
        { uniform: 'u_map', label: '显示法线', min: 0, max: 1, step: 0.01, value: 0 }
      ],
      challenge: '修复 toScene。输入是贴图 RGB 和盘面基向量，输出应是场景中的单位法线。固定灯、旋转玉盘时，金针跟盘走，圆形亮斑留在迎光侧。保留法线预览。',
      hint: '水平分量是 n.x 份 T 加 n.y 份 B。用 vec3(新的水平向量, n.z) 组装，再归一化。',
      cases: [
        { label: '重合坐标系', values: { u_turn: 0, u_sun: 135, u_map: 0 } },
        { label: '逆时针转直角', values: { u_turn: 90, u_sun: 135, u_map: 0 } },
        { label: '斜向灯与斜向盘', values: { u_turn: 213, u_sun: 31, u_map: 0.18 } },
        { label: '法线数据保持原样', values: { u_turn: 75, u_sun: 270, u_map: 1 } }
      ],
      demo: [
        { label: '沿用局部方向', caption: '灯在左上方。金针转到左边，凸面的亮斑却跟到左下方。贴图和灯各自在自己的坐标系里。' },
        { label: '换到场景方向', caption: '金针的位置不变，亮斑回到左上方。把局部分量沿玉盘的两根轴展开后再求点积。' }
      ],
      theory: {
        title: '把方向换出去，还是把光换进来？',
        formula: 'Q = [T B N]，QᵀQ = I\n(Qn)ᵀL = nᵀ(QᵀL)\n两边分别在场景与切线空间求点积',
        body: '同一次计算只需统一坐标系。对本课的正交基，转置正好是逆矩阵。也可以把灯方向转回玉盘局部，再和原法线求点积。投影坐标的原点会移动，方向向量只需要旋转。以下按换基后的参考模型计算，固定盘面朝向，忽略显示法线的混合效果。',
        link: '特征脸把向量投影到一组正交基上，再用权重重建。这里保留三根轴，换基没有降维。对任意三维向量，直接舍去一维会丢失信息。如果约定法线长度为 1 且 z 为正，便能用 x、y 重建 z。代价是增加一次平方根计算。',
        experiment: '把灯固定在 0°，指针放到圆心右侧约 0.2 个 UV 单位。转动玉盘，观察局部方向在变，场景方向保持稳定。'
      },
      measure(values, u, v) {
        const x = u - 0.5;
        const y = v - 0.5;
        const r = Math.hypot(x, y);
        if (r > 0.417) return '当前在玉盘外，请把指针移入盘面。';
        const angle = values.u_turn * Math.PI / 180;
        const sun = values.u_sun * Math.PI / 180;
        const c = Math.cos(angle);
        const s = Math.sin(angle);
        let slope = 3 * r;
        if (r > 0.255) slope = Math.sin((r - 0.255) * 114);
        const scale = slope / Math.max(r, 0.0001);
        const nx = (x * c + y * s) * scale;
        const ny = (y * c - x * s) * scale;
        const length = Math.hypot(nx, ny, 0.8);
        const wx = (nx * c - ny * s) / length;
        const wy = (nx * s + ny * c) / length;
        const wz = 0.8 / length;
        const dot = (wx * Math.cos(sun) + wy * Math.sin(sun) + 0.56 * wz) / Math.hypot(1, 0.56);
        const local = [nx / length, ny / length, wz].map(n => n.toFixed(3)).join(', ');
        const world = [wx, wy, wz].map(n => n.toFixed(3)).join(', ');
        return '局部方向 (' + local + ')\n场景方向 (' + world + ')\n迎光因子 ' + Math.max(0, dot).toFixed(3);
      },
      review: {
        question: 'AI 建议把每张纹理都按照片处理。哪组输入最容易检测法线贴图被错误地执行了 sRGB 解码？',
        snippet: 'vec3 n = normalize(2.0 * decodeSRGB(rgb) - 1.0);',
        options: ['用纯白纹素测峰值亮度', '换一张更清晰的底色图', '用平坦法线图，在左右对称的两盏灯下分别取样'],
        correct: 2,
        explanations: [
          '1.0 解码后仍为 1.0，测不到中间值被改变。',
          '底色纹理只会干扰判断。保留恒定底色，单独更换法线图。',
          '平坦法线 (0.5, 0.5, 1) 应该左右等亮。错误解码使 0.5 变成约 0.214，法线偏向负轴。下一课会算这个数。'
        ]
      },
      field: {
        cocos: '用个人练习工程中的同一枚圆形精灵，分别准备底色和线性数据法线贴图。让脚本只改变节点旋转，光方向保持在场景坐标。记录 0°、90°、180° 的盘面亮斑。',
        native: '在 Unreal 材质里显示切线空间法线与转换后的世界法线。把模型复制一份做镜像 UV，分别检查副切线方向和绿色通道约定。先用平坦法线做基线。',
        evidence: '保存三张同灯位截图、一张标有两根基向量的草图，以及一组局部和场景方向的点积验算。能指出换基前后分别在哪个空间取样和照明。'
      },
      usesImage: false,
      source: { title: 'Khronos · glTF 法线纹理约定', url: 'https://github.com/KhronosGroup/glTF/blob/main/specification/2.0/Specification.adoc#additional-textures-normal' }
    },
    {
      title: '线性光与曝光',
      subtitle: 'sRGB 编解码和高亮截断',
      question: '把白灯的光减半，取色器为什么应该读到 188？',
      lead: '第一课用颜色数值乘 0.5，白色从 255 变成约 128。那次要求数字减半。现在美术希望灯照到白纸上的光量减半，白纸在屏幕上该写什么数字？实验底部的五格灰阶给了你一组已知输入，最右格始终从纯白开始。',
      sections: [
        {
          title: '先找一种能把两盏灯加起来的单位',
          paragraphs: [
            '在暗室里，让两盏完全相同的灯照同一张纸。关掉一盏，忽略其他光源，纸上接收的能量就剩一半。能直接把两盏灯的贡献相加、把一盏灯的贡献按比例缩放，这种表示叫**线性光**。渲染里算灯光、求平均、做物理意义上的叠加，都需要先弄清量是否可加。',
            '但图片常用每通道 8 位保存。若把 256 个刻度均匀分给从黑到白的光量，暗部很容易出现能被眼睛分辨的跳变。**sRGB** 的传递函数给暗部分配更密的刻度。代价是相邻两个编码值之间的光量差，在暗部和亮部不一样。'
          ]
        },
        {
          title: '0.5 到底代表多少光？',
          figure: 'energyFigure',
          paragraphs: [
            '把文件里读到的通道数归一化为 c，先用 sRGB 的分段公式把它换算为线性值 x。非常暗的部分用直线，其余部分用幂函数。下面这些常数来自颜色标准，课程的任务是决定在管线的哪一步使用它们。',
            '取白色 c = 1，解码后仍是 1。现在把光减半得到 x = 0.5，再沿相反方向编码，得到约 0.735。回到 8 位表示就是 188。若直接把白色的编码减半，得到的 0.5 解码后只有约 0.214。'
          ],
          formula: '若 c ≤ 0.04045，x = c / 12.92\n其余 x = ((c + 0.055) / 1.055)²·⁴\n编码 0.5 线性光 → 1.055 × 0.5^(1/2.4) − 0.055\n约为 0.73536，乘 255 再取整得 188'
        },
        {
          title: '把曝光做成加法，为什么代码里却有指数？',
          paragraphs: [
            '摄影里一档常对应两倍的曝光量。给滑杆加一档，就让线性数值乘 2，减一档乘 0.5。要连续调档，可把倍率写成 `exp2(u_ev)`。本课约定正值让画面变亮。',
            '允许中间结果大于 1 有什么用？一扇窗的线性值是 2，旁边灯芯是 8。若提前把它们都截到 1，再调暗三档，两处只剩相同的 0.125。先保留超出显示范围的值，调暗后却可以分别得到 0.25 和 1。这就是渲染中保留**高动态范围**的一条实际理由。'
          ],
          formula: '保留比例 0.5，曝光 +1 档\n线性倍率 = 0.5 × 2¹ = 1\n没有发生截断时，各灰阶都应回到原值'
        },
        {
          title: '怎样判断工程里是否已经替你做过转换？',
          paragraphs: [
            '本实验假设普通颜色纹理采样后得到 sRGB 编码，输出端接收编码值。打开代码实验，让 `relight` 调用现成的解码和编码函数，只在二者之间应用倍率。图片最下方的刻度由程序生成，避开了文件来源和采样过滤带来的误差。',
            '真实引擎里，纹理读取和写入目标都可能自动转换。先检查资源格式、渲染目标和颜色管理，再用固定灰阶检验。重复解码会让中间调变暗。Alpha 表示本例的不透明度，不跟着曝光走。底图若在导出时已经丢失高光，调暗曝光也找不回那部分细节。'
          ]
        }
      ],
      prediction: {
        question: '一块白纸的线性值为 1。保留光量 25%，再提高一档曝光。输出为 8 位 sRGB，读数最接近哪个数？',
        options: ['188', '128', '255'],
        correct: 0,
        explanations: [
          '1 × 0.25 × 2 = 0.5。编码后约为 0.735，乘 255 约为 187.5，取整得 188。',
          '0.5 是线性光量。要写进 sRGB 图像，最后还需做一次编码。',
          '从 25% 回到 100% 需要乘 4，也就是加两档曝光。只加一档得到 50%。'
        ]
      },
      bridge: '知道了怎样把光量相加，下一步要决定哪些灯该算进去。一根挡在灯后的柱子，能让灯前的地面变暗吗？',
      code: exposureStarter,
      reference: exposureSolution.replace('TODO ', ''),
      controls: [
        { uniform: 'u_ratio', label: '保留光量', min: 0, max: 1, step: 0.01, value: 0.5 },
        { uniform: 'u_ev', label: '曝光补偿（档）', min: -3, max: 3, step: 0.1, value: 0 }
      ],
      challenge: '修复 relight。输入和输出都是 sRGB 编码，保留比例与曝光在线性域相乘，最后将线性值限到 0 至 1 再编码。默认最右灰阶应约为 #BCBCBC。',
      hint: '使用 decodeSRGB(color) 取得光量。把乘过倍率的结果先传给 clamp，再传给 encodeSRGB。不要修改 Alpha 或底部标尺。',
      cases: [
        { label: '白灯减半', values: { u_ratio: 0.5, u_ev: 0 } },
        { label: '曝光抵消衰减', values: { u_ratio: 0.25, u_ev: 2 } },
        { label: '暗部与线性段', values: { u_ratio: 0.03, u_ev: -1 } },
        { label: '高亮限幅', values: { u_ratio: 0.85, u_ev: 1.5 } }
      ],
      demo: [
        { label: '编码值减半', caption: '底部最右格约为 #808080。按照 sRGB 换回光量，白灯只剩约 21%。' },
        { label: '光量减半', caption: '最右格约为 #BCBCBC。月亮和窗户仍然比前一幅亮，底部各格都保留原来约一半的线性光量。' }
      ],
      theory: {
        title: '给每格灰阶算一张回执',
        formula: 'm = 保留比例 × 2^曝光补偿\ny = clamp(解码(c) × m, 0, 1)\ny ≤ 0.0031308 时，输出 12.92y\n其余输出 1.055 y^(1/2.4) − 0.055',
        body: '将指针左右移动。下面的数值选取同一列底部的已知灰阶，任何图片都能复算。先在理想浮点数上计算，再取最近的 8 位整数。实际渲染受取整与抖动影响，容许相差一个灰阶。',
        link: '在 CV 中，用暗室标定相机的响应曲线可以把数字读数和曝光量联系起来。图像若已经有色调映射或局部增亮，sRGB 解码只能还原显示侧的相对线性值，不能单独恢复拍摄时的原始光照。',
        experiment: '在代码实验中把保留比例改成 0.25，再增加两档曝光。原程序也可能通过这一组输入，换成只增加一档才能分辨两种算法。'
      },
      measure(values, u) {
        const c = Math.min(Math.floor(u * 5), 4) / 4;
        let x = c / 12.92;
        if (c > 0.04045) x = Math.pow((c + 0.055) / 1.055, 2.4);
        const m = values.u_ratio * Math.pow(2, values.u_ev);
        const y = Math.min(1, x * m);
        let encoded = 12.92 * y;
        if (y > 0.0031308) encoded = 1.055 * Math.pow(y, 1 / 2.4) - 0.055;
        return '同列灰阶 ' + c.toFixed(2) + ' → 线性 ' + x.toFixed(5) +
          '\n倍率 ' + m.toFixed(3) + ' → 限幅后 ' + y.toFixed(5) +
          '\n参考 sRGB ' + encoded.toFixed(5) + ' → 8 位 ' + Math.round(encoded * 255);
      },
      review: {
        question: 'AI 建议统一在所有颜色采样后调用 decodeSRGB，但引擎已经配置了硬件 sRGB 读取。怎样用一个数定位多余的转换？',
        snippet: 'vec3 c = decodeSRGB(texture2D(albedo, uv).rgb);',
        options: ['传入纯黑，确认返回零', '传入纯白，检查是否过曝', '给纹理写入约 0.5，用浮点目标读出 c'],
        correct: 2,
        explanations: [
          '零经过两次解码依然是零，无法定位重复处理。',
          '1 的值在解码前后都相同。是否过曝还与后续灯光有关。',
          '硬件先解码到约 0.214，再手动解码会降到约 0.038。浮点目标保留这个中间量，避开后续显示编码的干扰。'
        ]
      },
      field: {
        cocos: '用五格灰度图做一张单独的测试纹理。关掉额外的滤镜和调色，先核对未改色的输出，再验证半光和两档曝光。记录纹理采样及最终写入由谁做转换。',
        native: '在个人 C++ 渲染小样中把同一组颜色字节分别按普通与 sRGB 方式采样，输出到线性浮点目标。抓取中间结果，对照一份独立计算的灰阶表。',
        evidence: '提交输入编码、线性值、曝光、输出编码四列数据。列出一个错误方案能过的输入，再给出一组能使它失败的输入。'
      },
      usesImage: true,
      source: { title: 'W3C · sRGB 传递函数', url: 'https://www.w3.org/TR/css-color-4/#predefined-sRGB' }
    },
    {
      title: '光源与遮挡',
      subtitle: '用投影求一条线段到圆心的距离',
      question: '柱子在灯的另一侧，脚下为什么也有一片阴影？',
      lead: '从上往下看一盏地灯和一根石柱。地砖朝向相同，离灯一样远的两块砖却可能一亮一暗。切换两幅画面，沿着柱心和灯心的连线向左看。哪一段地面能够直接看到灯？用什么计算把这件事讲给 GPU 听？',
      sections: [
        {
          title: '直接光照里还缺一个什么量？',
          paragraphs: [
            '第八课的点积回答表面是否朝着灯。把一张硬纸板插进灯和桌子之间，桌面法线没有变化，亮斑却消失了。灯能贡献多少光，还取决于中间是否有东西挡住它。这给了我们一个新的量，**可见性** V。',
            '本课把灯简化成一个点，把足够高的柱子投影成一个实心圆。地面点到灯之间畅通，V 就是 1，线段穿进圆内则为 0。只让这盏灯的直接光乘 V，保留微弱的蓝色底光。这样阴影里还看得到地砖。'
          ],
          formula: '地砖颜色 = 地砖底色 × (底光 + V × 灯光)\nV = 1，光路畅通\nV = 0，柱子遮住这盏灯'
        },
        {
          title: '不用沿光路逐步走，能直接找到离柱子最近的一点吗？',
          paragraphs: [
            '从地面点 P 向灯心 S 画一根箭头 D。用参数 t 表示走过这根箭头的几倍，沿直线的任意一点便写成 P + tD。假设最近点在中间，从它连向柱心 C 的向量一定垂直于 D。要是仍有沿 D 的分量，再沿那一侧挪一点就会更近。',
            '把垂直写成点积为零，再把 t 解出来。这就是**正交投影**。分母是方向长度的平方，因为 D 没有归一化，我们需要的是走完全程的比例。若地面点恰好在灯心，路径长度为零，本实验的灯位又保证在柱外，直接返回可见。'
          ],
          formula: '(C − P − tD) · D = 0\nt = ((C − P) · D) / (D · D)\nD = S − P'
        },
        {
          title: '只算垂足，为什么会在灯前多画出一条影子？',
          figure: 'occlusionFigure',
          paragraphs: [
            '取同一水平线上的 P = 0.1、S = 0.3、C = 0.6，柱半径 0.1。投影算出 t = 2.5。继续往前走确实能到达柱心，光只需从灯走到地面，根本不经过那一段。只要最近点跑出两端，就把它移回离它更近的端点。',
            '把 t 限制到 [0, 1] 得到**线段**上的最近点。再看它到柱心的距离是否小于半径。代码里的 `step` 在距离恰好等于半径时返回 1，本课将只相切的情况约定为可见，方便在边界上统一判定。'
          ],
          formula: 't = 2.5 → 限制后为 1\n最近点是灯心 0.3\n距离 |0.6 − 0.3| = 0.3 > 0.1，地面可见灯'
        },
        {
          title: '同一个办法能直接搬到整座城吗？',
          paragraphs: [
            '如果每个片元都要遍历一千根柱子，图像分辨率和障碍数量会一起推高成本。先用包围盒或空间网格排除远离这条线段的障碍，再做精确求交，能减少候选数量。另一条路是从灯的位置记录各方向最先碰到的表面深度，给许多片元反复查询。这就是阴影贴图的出发点。',
            '点光源和单个圆只能产生锐利的边界。真实灯管有面积，一块地面可能只看得到灯的一部分。要估计半影，可以在光源上选多个位置，各做一次可见性测试，再按光照贡献加权。'
          ]
        }
      ],
      prediction: {
        question: '同一线上 P = 0.40，S = 0.20，C = 0.60，柱半径为 0.10。投影参数和可见性是什么？',
        options: ['t = −1，光路被挡', 't = −1，光路畅通', 't = 1，光路畅通'],
        correct: 1,
        explanations: [
          '垂足在地面点背后。柱心落在延长线上，但柱子离 P 仍有 0.20，光路没有进入圆内。',
          'D = −0.20，t = −0.04 / 0.04 = −1。限制为 0 后最近点为 P，距柱心 0.20，大于柱半径。',
          '方向从 P 指向 S，可不能把 C − P 的符号也反过来。参数总是相对所选起点和方向定义的。'
        ]
      },
      bridge: '地砖看不到灯，但能看到被灯照亮的墙。如果墙被刷红，阴影里的地砖为什么也会沾上一点红？',
      code: shadowStarter,
      reference: shadowSolution.replace('TODO ', ''),
      controls: [
        { uniform: 'u_x', label: '灯心横坐标', min: 0.06, max: 0.38, step: 0.01, value: 0.32 },
        { uniform: 'u_y', label: '灯心纵坐标', min: 0.08, max: 0.92, step: 0.01, value: 0.64 },
        { uniform: 'u_radius', label: '柱子半径', min: 0.04, max: 0.18, step: 0.01, value: 0.1 }
      ],
      challenge: '修复 visibility。它接收地面点、灯心和柱心，返回 0 或 1。让柱子后方保留阴影，清除灯的另一侧和柱子延长线造成的假影。不改变地砖和灯的颜色。',
      hint: '找最近点前先看 t 的范围。小于 0 的垂足移到地面点，大于 1 的垂足移到灯心。可对 t 使用 clamp。',
      cases: [
        { label: '倾斜光路', values: { u_x: 0.32, u_y: 0.64, u_radius: 0.1 } },
        { label: '水平光路', values: { u_x: 0.3, u_y: 0.5, u_radius: 0.1 } },
        { label: '贴近粗柱', values: { u_x: 0.38, u_y: 0.5, u_radius: 0.18 } },
        { label: '低处灯与细柱', values: { u_x: 0.15, u_y: 0.12, u_radius: 0.05 } }
      ],
      demo: [
        { label: '直线投影', caption: '柱子右下方的阴影之外，灯的左上方也多出一块暗区。程序把延长线上的碰撞也算了进去。' },
        { label: '线段投影', caption: '只检查地面和灯之间的路径。柱后阴影仍在，灯的左上方重新照亮。' }
      ],
      theory: {
        title: '把遮挡写成有区间约束的最小二乘',
        formula: 'f(t) = ‖P + tD − C‖²\nf′(t) = 2D · (P + tD − C)\nf″(t) = 2D · D > 0  （D 非零）',
        body: '距离的平方和距离在同一点取最小值。二阶导数为正，曲线只有一个谷底。如果谷底在允许区间外，区间里的最小值就出现在最近的端点。指向地砖，观察参考模型中的 t 与最近距离。',
        link: '给一个二维关键点求它到检测线段的距离，投影参数完全相同。若只看无限直线的残差，落在门框延长线上的噪点也可能被当作门框的一部分。',
        experiment: '把灯放在 (0.30, 0.50)，柱半径设为 0.10。沿水平中线从左到右移动，记录 t 大于 1、小于 0 和介于两者之间的三个位置。'
      },
      measure(values, u, v) {
        const cx = 0.6 - u;
        const cy = 0.5 - v;
        if (Math.hypot(cx, cy) < values.u_radius) return '指针在柱顶。移到地砖上可查询光路。';
        const dx = values.u_x - u;
        const dy = values.u_y - v;
        const len2 = dx * dx + dy * dy;
        if (len2 < 0.00001) return '光路长度近似为零，按本课约定 V = 1。';
        const t = (cx * dx + cy * dy) / len2;
        const near = Math.min(1, Math.max(0, t));
        const d = Math.hypot(cx - near * dx, cy - near * dy);
        const decision = d < values.u_radius ? 'V = 0，遮挡' : 'V = 1，可见';
        return 't = ' + t.toFixed(3) + ' → 限制后 ' + near.toFixed(3) +
          '\n距离 ' + d.toFixed(4) + '，半径 ' + values.u_radius.toFixed(2) +
          '\n' + decision;
      },
      review: {
        question: 'AI 建议省掉一次开方。下面的实现会误判哪种光路？设半径为 0.1，d 表示最近点到柱心的距离。',
        snippet: 'vec2 delta = closest - center;\nreturn step(u_radius, dot(delta, delta));',
        options: ['d = 0.20，应该通过却被挡', 'd = 0.05，应该遮挡却通过', 'd = 0.60，应该通过却被挡'],
        correct: 0,
        explanations: [
          '0.20² = 0.04，小于 0.1，代码返回 0。比较两边必须使用相同单位，把阈值换成半径的平方即可。',
          '0.05² = 0.0025，两种写法都会返回 0。拿这个输入做回归无法识别错误。',
          '0.60² = 0.36，仍然大于 0.1。这个输入即使通过，也无法说明阈值正确。'
        ]
      },
      field: {
        cocos: '在个人俯视练习场中画一盏灯和一根圆柱。把触点、灯心、柱心先转到同一个局部坐标系，再把最近点画出来。移动父节点复查阴影是否跟着漂移。',
        native: '用 C++ 写点到线段的平方距离函数。给垂足在区间内、两端外、零长度和相切各写一个测试。保持结果一致后，统计引入包围盒筛选前后的精确求交次数。',
        evidence: '交付一张标出两端和垂足的截图、五个输入及期望值，再说明为何只减少开方次数不足以证明整帧更快。'
      },
      usesImage: false,
      source: { title: 'PBRT · 光源采样与遮挡检查', url: 'https://www.pbr-book.org/4ed/Light_Transport_I_Surface_Reflection/A_Better_Path_Tracer' }
    },
    {
      title: '一跳间接光',
      subtitle: '用两块漫反射表面理解全局光照',
      question: '光只打在墙上，为什么脚下的石砖也变红了？',
      lead: '搭一间小暗室。聚光灯只照到墙上一块边长 30 厘米的方砖，地面原本只有微弱的蓝色底光。把方砖染成红色，靠近它的石砖也泛起暖色。若让整个地面一起变红，挪动方砖后，就很容易看出破绽。我们需要知道每块地砖究竟能接到多少反射光。',
      sections: [
        {
          title: '怎样把墙面变成第二个光源？',
          paragraphs: [
            '沿光的路线看，灯先照到墙，墙再把光送到地砖，最后地砖把一部分光送入眼睛。相对于灯直接照地面，这里多了一次表面反射，叫**一跳间接光**。让场景中不同表面互相传递光，是全局光照要解决的问题。',
            '墙面每单位面积收到的光功率叫**辐照度** E。**反照率** ρ 说明其中多少被反射，红墙在红色通道的比例更大。假设它是理想漫反射面，各方向看到的**辐亮度** L 相同。辐亮度描述每单位投影面积沿单位立体角送出的光功率，正好适合把墙当作新的光源。'
          ],
          formula: '墙面反射的总量（每单位面积）= ρ墙 × E墙\n墙面辐亮度 L墙 = ρ墙 × E墙 / π\n各颜色通道在线性空间分别计算'
        },
        {
          title: '一块墙砖在地面点眼里占多大？',
          paragraphs: [
            '在地砖上放一台微型相机，对准方砖。把方砖移远一倍，若方向不变，它在视野中的长和宽都约减半，所占面积就剩四分之一。再让它侧过来，看上去还要变窄。用**立体角**衡量这块视野，最简单的近似是方砖面积 A 乘送光端的余弦，再除以距离平方。',
            '还要问地砖是否正对着这束光。第八课已经算过接收端的余弦。把两端相乘，再像上一课一样加可见性 V，就是几何对传光的影响。这里墙和地砖之间没有遮挡，V 固定为 1。'
          ],
          formula: '代码中的 L 是地面点 P 指向墙砖中心 S 的单位方向\n接收余弦 = max(L.y, 0)\n送光余弦 = max(−L.z, 0)\nF ≈ A × 接收余弦 × 送光余弦 / (πr²)'
        },
        {
          title: '为什么最贴墙的那条缝不一定最红？',
          paragraphs: [
            '想象地面点在方砖正下方，墙面法线沿 +Z，竖直向下的光与它垂直。此时地砖看到的方砖缩成一条边，送光余弦趋近零。向前退一些，两端都能看到对方。退得太远，距离衰减和接收端的斜角又会削弱贡献。',
            '选一个容易验算的地面点。地砖和方砖左右对齐，离墙 0.5 米，方砖中心高 0.5 米，两端余弦都是 1/√2。若灯的辐照度是 20，红色反照率为 0.8，就能按下面的步骤预测红通道增加了多少。'
          ],
          formula: 'r² = 0.5² + 0.5² = 0.5 平方米\nF ≈ 0.09 × 0.5 / (π × 0.5) ≈ 0.02865\n地面新增红色辐照度 ≈ 20 × 0.8 × F ≈ 0.458'
        },
        {
          title: '这能代表一套完整的全局光照系统吗？',
          paragraphs: [
            '程序用方砖中心的距离和朝向代表整块方砖。很靠近它时，各角的方向差异已经很大，可以把方砖分成四片，每片面积减到四分之一，分别算完再求和。继续细分，观察结果是否收敛。这会多做计算，也提供了衡量近似误差的基准。',
            '这里只计算一块墙对地面的第一跳，没有算地砖回照墙面，也没有动态遮挡。底光是人为给定的。墙面和地面分开铺到屏幕上，最后经过高亮压缩和 sRGB 编码，所以颜色读数不会直接等于刚才算出的辐照度。'
          ]
        }
      ],
      prediction: {
        question: '把墙砖面积和灯的辐照度保持不变。若接收点沿远离墙砖的同一条射线移到两倍距离，两端余弦与可见性不变，新增辐照度约为原来的多少？',
        options: ['一半', '不变', '四分之一'],
        correct: 2,
        explanations: [
          '长度尺度减半只算了一个维度。我们需要这块墙砖在视野里占据的二维角面积。',
          '墙砖本身的辐亮度保持不变，但远处看到它占据的立体角更小。',
          '距离平方变为 4 倍，面积、余弦和可见性不变，所以这一跳的辐照度约剩 1/4。题目固定了方向，实际沿地面移动还需要重算余弦。'
        ]
      },
      bridge: '目前用两条公式把墙和地面铺在屏幕上。下一课要绕着一座灯塔移动相机，先看看顶点怎样从模型坐标走到世界和相机坐标。',
      code: bounceStarter,
      reference: bounceSolution.replace('TODO ', ''),
      controls: [
        { uniform: 'u_red', label: '红色反照率', min: 0, max: 1, step: 0.01, value: 0.85 },
        { uniform: 'u_height', label: '墙砖中心高度（米）', min: 0.32, max: 0.56, step: 0.01, value: 0.36 },
        { uniform: 'u_power', label: '墙面辐照度', min: 0, max: 32, step: 1, value: 24 }
      ],
      challenge: '修复 coupling。墙面朝 +Z，地面朝 +Y。用方向 L、面积、距离平方和两个余弦求权重 F。让地面出现局部染色，保留转暗的墙脚和原本的蓝色底光。',
      hint: 'L 从地面指向墙，返回的光方向是 −L。两个余弦取非负值，面积乘它们的积，再除以 PI 和 r2。其余代码已完成反照率、显示转换及墙面亮度计算。',
      cases: [
        { label: '近地红墙', values: { u_red: 0.85, u_height: 0.36, u_power: 24 } },
        { label: '抬高方砖', values: { u_red: 0.8, u_height: 0.5, u_power: 20 } },
        { label: '只剩绿蓝反射', values: { u_red: 0, u_height: 0.32, u_power: 32 } },
        { label: '关掉墙灯', values: { u_red: 1, u_height: 0.46, u_power: 0 } }
      ],
      demo: [
        { label: '统一染色', caption: '所有地砖分到相同的反射光，远处和墙脚也泛红。只有底色纹理在变。' },
        { label: '局部反射', caption: '墙砖附近出现暖色，远处仍然偏蓝。沿地面向墙移动，暖色在到达墙脚前开始减弱。' }
      ],
      theory: {
        title: '理想漫反射公式里为什么有 π？',
        formula: '若半球上的辐亮度 L 为常量\n总出射量 = L ∫半球 cosθ dω\n= L × 2π ∫₀^{π/2} cosθ sinθ dθ = πL\n故 L = ρE / π',
        body: '想象积分覆盖一个单位半球。每块小片按角度余弦投影到下方圆盘，所有投影拼起来恰好是面积为 π 的单位圆。代码把墙砖的出射量乘 F 得到新增辐照度。地面再按自己的反照率除以 π，换成朝眼睛出射的辐亮度。',
        link: '单幅图像中一块红地砖，可能是颜料本来就红，也可能是旁边的墙反射了红光。若用单光源、忽略间接光的成像模型反求反照率，就会把墙色误写进材质。',
        experiment: '把高度设成 0.50、辐照度 20、红色反照率 0.80。把指针移到 UV (0.50, 0.37) 附近，在地面侧核对讲义中的 0.458，再向墙脚移动。'
      },
      measure(values, u, v) {
        const red = values.u_red * values.u_power;
        if (v >= 0.62) return '墙砖红色辐亮度 ' + (red / Math.PI).toFixed(4) + '\n把指针下移到地面，查看接收到的反射光。';
        const x = 2 * (u - 0.5);
        const z = 2 * (0.62 - v);
        const height = values.u_height;
        const r = Math.hypot(x, height, z);
        const receiver = height / r;
        const sender = z / r;
        const factor = 0.09 * receiver * sender / (Math.PI * r * r);
        return '距离 ' + r.toFixed(3) + ' m，权重 F ≈ ' + factor.toFixed(5) +
          '\n接收余弦 ' + receiver.toFixed(3) + '，送光余弦 ' + sender.toFixed(3) +
          '\n地面新增红色辐照度 ≈ ' + (red * factor).toFixed(4);
      },
      review: {
        question: 'AI 用四个小片的中心近似整块墙砖，每片却沿用原来的面积。怎样区分采样位置变化与重复计算面积造成的偏差？',
        snippet: 'float sum = 0.0;\nfor (int i = 0; i < 4; ++i) {\n    sum += coupling(P, centers[i]);\n}',
        options: ['故意把四个采样中心放在同一点，对比一片的贡献', '关掉灯再检查地面是否变暗', '只检查最终图是否还有红色'],
        correct: 0,
        explanations: [
          '在非零贡献处让几何完全相同。面积守恒时总量应和一片相同，原代码却会给出四倍。可以让每项面积为 A/4，或在等面积前提下对这些全权重样本求平均。',
          '灯光为零时错误和正确方案都得到零，测不到重复累加。',
          '两种方案都可能有红色。高亮压缩还会掩盖幅度错误，应该比较显示处理之前的线性量。'
        ]
      },
      field: {
        cocos: '将固定房间的间接光写入一张单独的低分辨率纹理，保留动态直接光。比较不移动墙面时的效果，再挪动墙面观察旧纹理失效的位置。',
        native: '用 C++ 写一份双精度参考计算。把方砖依次切成 1、4、16、64 片，总面积固定。比较墙脚、最亮区域和远处三个点的线性结果以及计算时间。',
        evidence: '提交三点误差表、关灯截图、移动墙面后的失效截图。说明保留几跳、可见性如何处理、何时应重算，以及为什么屏幕颜色不适合作为能量守恒的直接读数。'
      },
      usesImage: false,
      source: { title: 'PBRT · 面积积分和几何耦合', url: 'https://www.pbr-book.org/4ed/Light_Transport_I_Surface_Reflection/The_Light_Transport_Equation' }
    }
  ];
})();
