'use strict';

/** 第 17 课的两个纹理对象仅缩小过滤状态不同。 */
function floorShader(sampler) {
  return `vec4 shade(vec2 uv) {
    // 屏幕上方是天空，地面在消失线处逐渐隐入薄雾。
    vec3 mist = vec3(0.94, 0.67, 0.53);
    vec3 sky = mix(mist, vec3(0.16, 0.21, 0.43),
                   smoothstep(0.69, 1.0, uv.y));
    float sun = distance(uv, vec2(0.69, 0.81));
    sky += vec3(0.68, 0.56, 0.32)
           * (1.0 - smoothstep(0.039, 0.043, sun));

    float h = max(0.008, 0.72 - uv.y);
    vec2 q = vec2(uv.x - 0.5, 0.48) * u_density / h;
    q.y += u_shift;
    // u_base 仅基础层，u_mip 有完整的 mip 链。
    vec3 tile = texture2D(${sampler}, q).rgb;
    vec3 road = mix(mist, tile, smoothstep(0.0, 0.18, h));
    return vec4(mix(road, sky, step(0.72, uv.y)), 1.0);
}`;
}

/** 第 18 课，两次绘制都调用同一份核，第二次从第一次的颜色纹理读取。 */
function blurShader(axis) {
  return `vec4 shade(vec2 uv) {
    // u_axis 的长度是一个输出像素，方向随绘制轮次改变。
    vec2 d = ${axis} * u_stride;
    vec3 c = texture2D(u_image, uv).rgb * 6.0;
    c += texture2D(u_image, uv - d).rgb * 4.0;
    c += texture2D(u_image, uv + d).rgb * 4.0;
    c += texture2D(u_image, uv - 2.0 * d).rgb;
    c += texture2D(u_image, uv + 2.0 * d).rgb;
    return vec4(c / 16.0, 1.0);
}`;
}

const pointLights = [
  [16, 16, 22, 1, 0.35, 0.12],
  [66, 56, 24, 0.12, 0.65, 1],
  [96, 96, 18, 0.65, 0.30, 1],
  [118, 40, 28, 0.25, 1, 0.60]
];

function vectorText(parts) {
  return 'vec' + parts.length + '(' + parts.map(v => v.toFixed(2)).join(', ') + ')';
}

/** 让推导和着色器从同一组参数构造灯，四个通道依序记录四盏灯。 */
function lightConstants() {
  const lines = [];
  for (const [i, data] of pointLights.entries()) {
    lines.push('const vec3 light' + i + ' = ' + vectorText(data.slice(0, 3)) + ';');
    lines.push('const vec3 color' + i + ' = ' + vectorText(data.slice(3)) + ';');
  }
  return lines.join('\n');
}

function cullShader(nearest) {
  return `// c 是灯心，r 是半径，lo / hi 是当前块的左下与右上角。
float keep(vec2 c, float r, vec2 lo, vec2 hi) {
    vec2 q = ${nearest};
    vec2 delta = c - q;
    return step(dot(delta, delta), r * r);
}`;
}

const tilePass = `
// 一次离屏绘制为每个分块写一个 RGBA 掩码。
vec4 maskAt(vec2 uv) {
    vec2 lo = floor(uv * u_grid) * (128.0 / u_grid);
    vec2 hi = lo + vec2(128.0 / u_grid);
    return vec4(
        keep(light0.xy, light0.z * u_scale, lo, hi),
        keep(light1.xy, light1.z * u_scale, lo, hi),
        keep(light2.xy, light2.z * u_scale, lo, hi),
        keep(light3.xy, light3.z * u_scale, lo, hi));
}

float fadeAt(vec2 delta, float radius) {
    vec2 d = delta / radius;
    float k = max(0.0, 1.0 - dot(d, d));
    return k * k;
}
`;

const lampFooter = tilePass + `
vec3 lamp(vec2 p, vec3 light, vec3 color) {
    return color * fadeAt(light.xy - p, light.z * u_scale);
}

vec4 shade(vec2 uv) {
    if (u_pass == 0.0) return maskAt(uv);
    vec4 flags = vec4(1.0);
    if (u_pass > 0.0) flags = texture2D(u_mask, uv);
    vec2 p = uv * 128.0;
    vec3 sum = vec3(0.0);
    if (flags.r > 0.5) sum += lamp(p, light0, color0);
    if (flags.g > 0.5) sum += lamp(p, light1, color1);
    if (flags.b > 0.5) sum += lamp(p, light2, color2);
    if (flags.a > 0.5) sum += lamp(p, light3, color3);
    vec3 col = sqrt(sum / (sum + 0.42));
    if (u_gridView > 0.5) {
        vec2 cell = fract(uv * u_grid);
        vec2 edge = min(cell, 1.0 - cell);
        float line = 1.0 - step(0.005 * u_grid, min(edge.x, edge.y));
        col += vec3(0.06, 0.14, 0.17) * line;
    }
    return vec4(col, 1.0);
}`;

const nearestPoint = 'clamp(c, lo, hi)';
const sceneHeader = lightConstants() + '\n' + cullShader(nearestPoint) + tilePass + `
float heightAt(vec2 uv) {
    vec3 rgb = texture2D(u_image, uv).rgb;
    return dot(rgb, vec3(0.299, 0.587, 0.114));
}
vec3 normalAt(vec2 uv) {
    vec2 x = vec2(u_texel.x, 0.0);
    vec2 y = vec2(0.0, u_texel.y);
    float dx = heightAt(uv + x) - heightAt(uv - x);
    float dy = heightAt(uv + y) - heightAt(uv - y);
    return normalize(vec3(-0.5 * u_relief * vec2(dx, dy), 1.0));
}
`;

function nightShader(direction, transfer) {
  return `// p 是表面点。所有方向都在同一坐标系里。
vec3 lamp(vec2 p, vec3 n, vec3 light, vec3 color) {
    vec2 delta = ${direction};
    vec3 L = normalize(vec3(delta, 16.0));
    float k = fadeAt(delta, light.z * u_scale);
    return color * k * max(dot(n, L), 0.0);
}

// 传入的 base 为显示编码值，sum 是线性光照。
vec3 displayColor(vec3 base, vec3 sum) {
    vec3 ambient = vec3(0.16, 0.23, 0.40);
    vec3 albedo = ${transfer};
    vec3 hdr = albedo * (ambient + sum * 5.0);
    vec3 mapped = hdr / (1.0 + hdr);
    return pow(mapped, vec3(1.0 / 2.2));
}`;
}

const nightFooter = `
vec4 shade(vec2 uv) {
    if (u_pass == 0.0) return maskAt(uv);
    vec4 flags = vec4(1.0);
    if (u_pass > 0.0) flags = texture2D(u_mask, uv);
    vec2 p = uv * 128.0;
    vec3 n = normalAt(uv);
    vec3 sum = vec3(0.0);
    if (flags.r > 0.5) sum += lamp(p, n, light0, color0);
    if (flags.g > 0.5) sum += lamp(p, n, light1, color1);
    if (flags.b > 0.5) sum += lamp(p, n, light2, color2);
    if (flags.a > 0.5) sum += lamp(p, n, light3, color3);
    return vec4(displayColor(texture2D(u_image, uv).rgb, sum), 1.0);
}`;

/** 计算几何候选数。统计的精确像素归属和第 19 课原生练习均按像素中心定义。 */
function tileStats(p, u, v) {
  const n = p.u_grid;
  const width = 128 / n;
  const currentX = Math.min(n - 1, Math.floor(u * n));
  const currentY = Math.min(n - 1, Math.floor(v * n));
  let candidates = 0;
  let tests = 0;
  const ids = [];
  const mask = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      let count = 0;
      for (const [id, light] of pointLights.entries()) {
        const dx = Math.max(0, x * width - light[0], light[0] - (x + 1) * width);
        const dy = Math.max(0, y * width - light[1], light[1] - (y + 1) * width);
        if (dx * dx + dy * dy > (light[2] * p.u_scale) ** 2) continue;
        count++;
        mask[(y * n + x) * 4 + id] = 255;
        if (x === currentX && y === currentY) ids.push(id);
      }
      const w = Math.ceil((x + 1) * width - 0.5) - Math.ceil(x * width - 0.5);
      const h = Math.ceil((y + 1) * width - 0.5) - Math.ceil(y * width - 0.5);
      candidates += count;
      tests += count * w * h;
    }
  }
  return { mask, candidates, tests, ids, currentX, currentY };
}

function countTiles(p, u, v) {
  const n = p.u_grid;
  const { candidates, tests, ids, currentX, currentY } = tileStats(p, u, v);
  const list = ids.length ? ids.join('、') : '无';
  return '按 128 × 128 参考画幅推算，灯从 0 编号\n分块 (' + currentX + ', ' + currentY + ') 的候选灯 → ' + list +
      '\n粗测 ' + n * n * 4 + ' 次，入选 ' + candidates + ' 次\n逐像素候选 ' + tests + ' / 65536 次，约 ' +
      (100 * tests / 65536).toFixed(2) + '%。不含控制流和建表成本。';
}

const performanceLabs = [
  {
    id: 17, title: '远景与采样', subtitle: '纹理足迹与多级渐远纹理', pipeline: 'floor',
    question: '镜头只挪了一点，远处的砖缝为什么像在闪？',
    lead: '你在做一段走向灯塔的镜头。近处石板的铜色花纹很清楚，远处却浮出几条根本没画过的波纹。停下相机，波纹也停了。先想一想，图案、镜头、屏幕这三者中，哪一个限制了你能保留下来的细节？',
    sections: [
      {title:'同一个像素，在地上能盖住多大一块？',paragraphs:[
        '把显示器贴上一张方眼纸。从相机出发，穿过某一格的四角向地面延伸。四条射线在地上围成的区域，决定了这个像素要代表多少地面。把这个区域换算到纹理上，就得到**纹理足迹**。同样大的一格朝向远处时，会罩住更多砖。这里的相机用一个简化的透视公式模拟，水平线在屏幕高度的 72%。',
        '第三课里，我们让 UV 告诉片元去哪里读颜色。现在还想知道读多大一片。取两个相邻屏幕像素的 UV 做差，再乘纹理尺寸，就能估算走一个像素跨过多少纹素。只在一个轴上估算时已经能看出问题。'],
        formula:'横向有 128 个像素，覆盖 4 次完整的 256 纹素图案\n每个像素约跨过 4 × 256 / 128 = 8 个纹素'},
      {title:'为什么明明做了插值，画面仍然不稳定？',paragraphs:[
        '假设砖面黑白交替，每条宽一个纹素。每隔八格采到一个点，有机会次次读到黑条。镜头只移一格，结果集体变成白色。高频花纹在采样后伪装成低频变化，叫**混叠**。第五课摆灯的时间采样也出现过这种现象。',
        '**双线性过滤**会取临近的四个纹素，按两个方向上的小数距离插值。足迹宽八格时，四个邻居只覆盖中央很小的一块。要得到稳定的颜色，可以先把高于显示能力的起伏平均掉，再采样。想想 CV 里缩小图片时为什么通常先低通滤波。']},
      {title:'能不能把“先平均”这一步提前做完？',paragraphs:[
        '**Mipmap** 为同一张图保存一系列逐级缩小的版本。每级宽和高各减半。第 3 级的一格，对应基础层上约 8 × 8 格。若屏幕足迹宽约八格，读第 3 级就用少量采样近似了大范围的平均值。代价是额外存储和生成时间。',
        '足迹宽度 ρ 翻倍，恰好多走一级，所以用 log₂ 估算层级。ρ 落在 4 和 8 之间时，选最近一层会在切换时露出边界。**三线性过滤**在相邻两级分别做双线性过滤，再按连续层级的小数部分混合。'],
        formula:'ρ = 6 → λ = log₂6 ≈ 2.585\n第 2 级约占 41.5%，第 3 级约占 58.5%\n完整方形链的面积比 ≈ 1 + 1/4 + 1/16 + … ≈ 4/3'},
      {title:'省下闪烁，要付出多少清晰度？',paragraphs:[
        '沿地面斜着看，一个足迹可能横跨 2 格、纵跨 32 格。采用宽 32 格的方形平均，会把横向细节也带走。**各向异性过滤**沿长轴取多个样本，让整体覆盖更接近这条细长的足迹。它会增加采样工作，适合拿斜视地面做前后对照。',
        '实验已经准备好两份内容相同、过滤设置不同的纹理。观察远处是否随小位移改变明暗，再回到近景确认花纹仍在。这个实验用 RGB 数值演示频率变化。制作正式颜色纹理时，还要像第十课那样检查过滤和混合所用的颜色空间。']}
    ],
    prediction:{question:'一张 1024 × 1024 的纹理正好铺满 128 × 128 的方块，没有重复或倾斜。理想情况下，采样中心大约落在第几级？基础层编号为 0。',
      options:['第 3 级','第 8 级','第 6 级'],correct:0,explanations:['每个方向各缩小 8 倍，连续减半三次得到 128。','8 表示线性尺寸之比。第 8 级已经只剩 4 × 4。','64 是面积之比，每降一级面积除以 4，三次就够了。']},
    bridge:'把图像变平滑要取一片邻域。如果每次都读完整的二维邻域，带宽够用吗？',
    code:floorShader('u_base'),reference:floorShader('u_mip'),usesImage:false,
    controls:[{uniform:'u_density',label:'铺砖密度',min:0.3,max:3,step:0.01,value:1.25},{uniform:'u_shift',label:'纵向偏移',min:0,max:1,step:0.001,value:0}],
    challenge:'保留地面透视、天空和颜色。修正地砖的采样来源，让片元能按足迹选择缩略层。把纵向偏移每次增加 0.004，比较远处的跳动。',
    hint:'两个纹理单元里只有 u_mip 生成了完整的层级，且设置了 LINEAR_MIPMAP_LINEAR。找 texture2D 的第一个参数。',
    cases:[{label:'低密度近景',values:{u_density:0.38,u_shift:0}},{label:'移动一格',values:{u_density:1.25,u_shift:0.004}},{label:'密集远景',values:{u_density:2.8,u_shift:0.1}}],
    demo:[{label:'仅基础层',caption:'远处砖缝拧成波纹。它们在原来的小方砖上并不存在。'},{label:'跨层过滤',caption:'薄雾前方的花纹融成了稳定的色块。对比下方的近景砖缝。'}],
    theory:{title:'用差分估算隐式层级',formula:'h = max(0.008, 0.72 − v)\nq = density × (u − 0.5, 0.48) / h\nρ ≈ 256 max(‖Δx q‖, ‖Δy q‖)\nλ ≈ clamp(log₂ρ, 0, 8)',body:'用实际预览的宽度换算相邻像素间隔。这里给出前向差分估计，硬件可以采用不同的导数近似。天空没有地砖的层级意义。',link:'图像金字塔也把输入变成多个尺度的表达。这里选尺度的依据是投影带来的缩小倍率。',experiment:'在同一竖线上移动指针，比较近处和消失线附近的估算层级。'},
    measure(p,u,v,size) {
      if (v >= 0.72) return '这里是天空。把指针移到地面，比较远近两处的足迹。';
      const h = Math.max(0.008,0.72-v);
      const h1 = Math.max(0.008,0.72-v-1/size);
      const dx = 256*p.u_density/(size*h);
      const dy = 256*p.u_density*Math.hypot(u-0.5,0.48)*(1/h1 - 1/h);
      const level = Math.min(8,Math.max(0,Math.log2(Math.max(dx,dy))));
      return '预览边长 ' + size + ' px，横向跨 ' + dx.toFixed(2) + '、纵向跨 ' + dy.toFixed(2) + ' 个纹素\n建议层级约 ' + level.toFixed(2);
    },
    review:{question:'AI 认为把重复坐标提前压进 [0,1) 可以节省硬件工作。哪组实验最容易暴露视觉回归？',snippet:'vec3 tile = texture2D(u_mip, fract(q)).rgb;',options:['只看一块砖正中央的静帧','在 UV 穿过整数的地方缓慢移动相机','把整张砖纹换成纯色'],correct:1,explanations:['块内的坐标连续，两个版本可能几乎一样。','相邻值 0.99 和 1.01 经 fract 变成 0.99 和 0.01，隐式导数突然变大，接缝可能选到过粗层。这里可让采样器用 REPEAT 处理重复。','常量纹理的各级颜色都相同，反而隐藏了错误层级。']},
    field:{cocos:'制作一段斜视地面的相机回放，保持贴图内容与分辨率一致，对照两种缩小过滤设置。把砖缝附近八帧放在一起看。',native:'在三维项目中抓取同一帧的纹理视图，记录实际驻留的最高分辨率、层级数、采样器与相机距离。区分纹理尚未流送到位和采样选层错误。',evidence:'留一份近景截图、远景裁剪序列、驻留字节数和过滤设置。说明接受多少近景细节损失。'},
    source:{title:'WebGL Fundamentals · 纹理缩放和过滤',url:'https://webglfundamentals.org/webgl/lessons/webgl-3d-textures.html'}
  },
  {
    id:18,title:'可分离滤波',subtitle:'从卷积核到两次绘制',pipeline:'blur',usesImage:true,
    question:'相同的柔焦效果，每个像素能少读十五次纹理吗？',
    lead:'你在给过场镜头做柔焦。一次要看周围 5 × 5 个位置。门窗变柔了，分辨率翻倍后，这个效果的成本也跟着涨。先别急着把图缩小。摊开那二十五个权重，看看它们之间藏着怎样的重复。',
    sections:[
      {title:'为什么要给邻居分配不同的权重？',paragraphs:[
        '把一个只有中央亮点的黑色小图放到镜头前。我们想让亮点向四周散开，中央仍然最亮。设想横向从左到右采用 1、4、6、4、1 这五个权重。把它们除以总和 16，就得到一个对称的**滤波核**。在每个位置把邻居和对应系数相乘再求和，就是一次加权平均。',
        '为什么强调系数和为一？拿一整块 0.4 的灰色做测试。理想柔焦只改变空间上的细节，均匀区域仍应是 0.4。若结果变亮，模型对常量的增益就出了问题。核对称时，翻转它再求和与直接求和结果相同。'],
        formula:'k = [1, 4, 6, 4, 1] / 16\n灰墙 → 0.4 × (1 + 4 + 6 + 4 + 1) / 16 = 0.4'},
      {title:'如何发现一个 5 × 5 矩阵只有一条独立信息？',paragraphs:[
        '把刚才的行向量竖过来，再乘原来的行向量，得到一个**外积**。它的每行都是第一行的倍数，因此矩阵秩为 1。左上角邻居得到 1/256，中央得到 36/256。若这是你想要的二维核，横向与纵向就可以分别计算。',
        '回忆特征脸。若一个矩阵只有一个非零奇异值，保留一个方向就可精确重建它。这里的矩阵是滤波系数。任意画出来的圆形散景核可能需要好几个方向。强行只保留一个，形状就会改变。'],
        formula:'K = kᵀk     以下每个元素都除以 256\n 1   4   6   4   1\n 4  16  24  16   4\n 6  24  36  24   6\n 4  16  24  16   4\n 1   4   6   4   1'},
      {title:'节省工作量的那一步发生在哪里？',paragraphs:[
        '同一个横向和会被上下五个输出像素使用。在一个片元里写两层循环、每次都重算内层，仍要读二十五次。我们把一整张横向结果保存起来，让下一个绘制阶段直接读取。于是两个方向各读五次，摊到最终一个像素是十次。',
        '网页把第一轮输出写入一张离屏颜色纹理，随后把这张纹理绑定到第二轮的输入位置。**帧缓冲对象（FBO）**在这里负责描述这一轮往哪里画。两轮共用同一段程序，网页用 u_axis 告诉它本轮该沿哪个方向走。'],
        formula:'H(x,y) = Σᵢ kᵢ I(x+i,y)\nB(x,y) = Σⱼ kⱼ H(x,y+j)\n展开后每个邻居的系数就是 kᵢ kⱼ'},
      {title:'少了六成采样，为什么还要测？',paragraphs:[
        '多出来的一轮要写中间图、换绘制目标、再读回来。若中间格式是每通道 8 位，还会在两次求和之间发生量化。数学上的等式允许你重排运算，实际管线的精度和带宽仍需要单独验证。',
        '先对比窗棂的横边和竖边。若只有竖边糊掉，说明横向变化被抹平了，纵向可能没算。再试一张只有白点的黑图，检查扩散是否对称。这里用显示编码值演示数字滤波，正式场景的光晕一般还要考虑线性光和高亮范围。']}
    ],
    prediction:{question:'把核宽从 5 提到 9，矩阵仍为秩 1，横向结果仍保存下来。忽略所有额外优化，直接法与两轮法分别读几次？',options:['81 次和 9 次','18 次和 18 次','81 次和 18 次'],correct:2,explanations:['9 次只算了一个方向。第二轮读取中间图也要算。','直接法在九行中每行读九次。','一般形式由 N² 变成 2N。这里比较的是纹理读取指令的数量，具体访存量还与缓存、格式和硬件有关。']},
    bridge:'卷积复用了空间上的中间结果。换成许多盏灯照一块地面，哪些判断也能按区域只做一次？',
    code:blurShader('vec2(length(u_axis), 0.0)'),reference:blurShader('u_axis'),
    controls:[{uniform:'u_stride',label:'采样间隔',min:1,max:12,step:1,value:5}],
    challenge:'来回切换 A 与 B，找一条横窗棂。修复两轮滤波的方向，保持原来的五项权重。间隔为 1 时是连续的五点核，大于 1 时是稀疏采样。',
    hint:'第一轮传入 (1/W, 0)，第二轮传入 (0, 1/H)。length 会丢掉方向。保留向量，再把它乘以步距。',
    cases:[{label:'相邻纹素',values:{u_stride:1}},{label:'稀疏步距',values:{u_stride:5}},{label:'边界夹取',values:{u_stride:12}}],
    demo:[{label:'横向做两遍',caption:'窗户的光左右散开，水平屋檐还能看出清晰的上下分界。'},{label:'先横再纵',caption:'留意窗角。第二轮读取第一轮渲染出的纹理，竖向也出现了扩散。'}],
    theory:{title:'把读取次数与中间图大小分开算',formula:'直接读 25WH 次，两轮读 10WH 次\nRGBA8 中间图占用 4WH 字节',body:'两个阶段的输出尺寸相同。这里估算的是一个中间颜色附件的有效数据量，不包含行对齐和其它图形资源。边界沿用最近一格，第一次绘制转换到 8 位，误差会带入第二次。',link:'Sobel 水平核也能分解为一行差分与一列平滑。核越小，额外绘制的固定开销越值得关注。',experiment:'如果轴对了但图像仍有重影，把步距改回 1。大间距跳过了中间的纹素。'},
    measure(p,u,v,size) {
      const n = size * size;
      return '当前间隔 ' + p.u_stride + ' px，最远读到 ±' + 2*p.u_stride + ' px\n' + (25*n).toLocaleString() + ' → ' + (10*n).toLocaleString() + ' 次读取\n中间图 ' + (4*n/1048576).toFixed(2) + ' MiB';
    },
    review:{question:'AI 想省掉第二张纹理，让同一张图在同一轮既作输入又作输出。评审时先检查什么？',snippet:'gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);\ngl.bindTexture(gl.TEXTURE_2D, tex);\n// 着色器读取 tex，同时写入当前帧缓冲',options:['检查当前采样级是否同时作为输出附件，拆开读写并查 WebGL 错误','只比较两次平均 FPS','把步距调成零，确认图没变即可'],correct:0,explanations:['同一轮从当前输出纹理读取会形成反馈。让输入和输出分属不同纹理，下一轮再交换职责。','被拒绝的绘制也可能很快，先确认它真的执行了。','常量画面或零步距无法验证邻域读写和绘制顺序。']},
    field:{cocos:'在个人项目里给同一张 UI 背景做两轮柔焦。窗口缩放、关闭重开后检查中间图尺寸和释放时机。',native:'在渲染图里声明输入、临时颜色附件、输出及读写关系。抓帧检查两轮目标与资源寿命，再比较直接二维核与两次一维核的 GPU 区间。',evidence:'提交白点响应图、常量图、边界像素最大误差、中间图格式及相同分辨率的两组计时。'},
    source:{title:'WebGL Fundamentals · 多轮图像处理',url:'https://webglfundamentals.org/webgl/lessons/webgl-image-processing-continued.html'}
  },
  {
    id:19,title:'分块光照',subtitle:'保守剔除与像素差分',pipeline:'tiles',usesImage:false,
    question:'一盏街灯只照到路口，整条街都要算它吗？',
    lead:'想想路口的地面。离灯很远的位置一定收不到这盏灯的光。若每个像素先算出自己到所有灯的距离，再把大部分贡献乘成零，结果是对的。有没有办法让相邻的一群像素共用一份候选名单？',
    sections:[
      {title:'先把“哪些灯有可能贡献”变成几何问题',paragraphs:[
        '把夜景抽象成 128 × 128 的平面。用一个圆描述每盏灯的作用区，灯心贡献最大，半径之外严格为零。这里特意设计了一个有边界的衰减函数。若你换成没有截断的距离平方反比，便要先约定可忽略的贡献有多小。',
        '把屏幕横竖各切四份，每块 32 × 32。我们先给每块找出所有可能照进来的灯，再让块内的像素只考虑这些灯。这种先粗后细的筛选叫**分块光照**。本例只用二维圆，实际三维渲染还要考虑深度范围和光源包围体。'],
        formula:'d = 像素中心到灯心的距离\nk = max(0, 1 − d²/r²)²\n每盏灯的线性贡献 = RGB × k'},
      {title:'一盏灯的中心在隔壁，窗边为什么会黑？',paragraphs:[
        '灯 0 的中心在 (16,16)，半径 22。右边一块的中心在 (48,16)，离灯有 32。若只测块中心，整块都会把这盏灯删掉。可是像素 (32,16) 的中心在 (32.5,16.5)，距灯约 16.51，红色贡献约为 0.191。左边缘就这样被切出一条黑缝。',
        '这里需要**保守剔除**。多留一盏无关的灯，精确计算还可以把它乘成零。误删一盏能照进来的灯，后面就没法恢复它的贡献。这个不对称的代价决定了如何设计粗筛。']},
      {title:'怎样只做一次比较，就能确定整块都在灯外？',figure:'tileFigure',paragraphs:[
        '在矩形上找离灯最近的点。若灯心横坐标落在左边界外，就取左边界。在范围内就保留原坐标。右侧同理。纵坐标也做一次。因为平方距离是两项非负平方之和，每个维度都取到最小值，和就最小。这正是逐分量的 clamp 操作。',
        '如果最近的点都够不到灯，整块一定不受光。为了让边界规则可复现，这里约定相切也保留。注意灯 1 的圆恰好与 y = 32 相切。把小于等于误写成小于，最终颜色可能完全一样，但候选表会少一项。'],
        formula:'q = clamp(c, lo, hi)\n保留条件   (c − q)ᵀ(c − q) ≤ r²\n右邻块 q = (32,16)，距离 16 ≤ 22'},
      {title:'如何把省下的算术和新增的代价都记在账上？',paragraphs:[
        '本例第一轮只画一张 4 × 4 的小图。每个纹素的 R、G、B、A 分别存四盏灯的入选位。第二轮按最近邻读取掩码，再逐像素求精确贡献。若用线性过滤混合相邻名单，就可能凭空添加或遗漏一盏灯。',
        '默认输入下，十六块里合计有十七次灯入选。这个数能预测候选工作量，却没有计入掩码生成、额外读写和分支。相邻片元走不同路径，硬件可能仍需执行两侧的指令。去实测区比较相同画面，四盏灯的简单场景中，额外开销完全可能吃掉收益。'],
        formula:'基线 128² × 4 = 65,536 次试灯\n分块 17 × 32² = 17,408 次候选试灯\n另有 16 × 4 = 64 次圆与矩形粗测'}
    ],
    prediction:{question:'把四盏灯的半径放大到每盏都覆盖全部分块。全屏仍有 128 × 128 个像素。这时会发生什么？',options:['每块只计算最近的一盏灯','精算回到 65,536 次，仍有粗筛成本','候选次数只由块数决定，仍为 17,408'],correct:1,explanations:['每盏灯都可能有贡献，选最近的一盏会丢光。','所有块都保留四盏，精算工作量回到基线。全屏大灯可以单独走一条路径。','块数固定，块内灯数也会随覆盖率而变化。']},
    bridge:'候选表对了，屋顶仍可能反向受光。最后把几何、颜色和计时放进同一份验收记录。',
    header:lightConstants(),footer:lampFooter,code:cullShader('(lo + hi) * 0.5'),reference:cullShader(nearestPoint),
    controls:[{uniform:'u_grid',label:'每轴分块',min:2,max:16,step:1,value:4},{uniform:'u_scale',label:'半径倍率',min:0.3,max:10,step:0.05,value:1},{uniform:'u_gridView',label:'网格叠加',min:0,max:1,step:1,value:1}],
    challenge:'修复 keep 函数，保留所有与圆相交或相切的分块。比较屏幕上的光斑和离屏的候选表。通过后再测四灯全算与分块两条路径。',
    hint:'把块中心换为距离灯心最近的点。GLSL 的 clamp 可以同时收下三个 vec2。step(edge, x) 在 x ≥ edge 时返回 1。',
    cases:[{label:'相切与邻块',values:{u_grid:4,u_scale:1,u_gridView:0}},{label:'七等分',values:{u_grid:7,u_scale:0.65,u_gridView:0}},{label:'大范围重叠',values:{u_grid:8,u_scale:2.7,u_gridView:0}},{label:'全部覆盖',values:{u_grid:4,u_scale:10,u_gridView:0}}],
    demo:[{label:'只测块中心',caption:'看左下橙灯和右上紫灯。每条生硬的切口都与分块边界重合。'},{label:'测最近点',caption:'跨块的光晕恢复连续。让候选表多收几盏灯，把精确判断留到像素阶段。'}],
    theory:{title:'在 128 × 128 的同一张纸上核对',formula:'灯号   x    y   半径   R     G     B\n0     16   16    22   1    .35   .12\n1     66   56    24  .12   .65    1\n2     96   96    18  .65   .30    1\n3    118   40    28  .25    1    .60',body:'计数按正确的相交规则计算，分块左下角编号 (0,0)。默认参数、从下到上逐行的灯数为 1121、1121、0122、0011。下方实战提供相同输入的 C++17 程序。网页显示经过压缩映射，原生版比较映射前的线性 RGB。',link:'这和在检测管线里先保留高召回率候选，再做精分类有相同的成本取舍。这里有明确的几何边界，可以做到不漏选。',experiment:'把半径倍率设为 10，再由 4 块改到 16 块。记录哪些计算增加了，哪些保持不变。'},
    measure:countTiles,
    review:{question:'AI 建议把每块的灯列表容量固定为 2，超过就只取前两盏。哪组反例最有说服力？',snippet:'if (count < 2) list[count++] = id;',options:['提高屏幕分辨率，只看平均帧率','让每个块恰好有两盏灯','让三盏灯同时照中一点，打乱输入次序再和全灯基线比较'],correct:2,explanations:['如果漏算了光，提速数字无法说明方案合格。','恰好填满时没有执行溢出分支。','第三盏可能最亮，调换顺序还可能产生闪烁。需要报告溢出并走额外列表或全灯回退。']},
    field:{cocos:'先在小场景用相同四个圆画出候选块。固定相机，对照关闭剔除的结果，把半径放大直到全部重叠。',native:'运行配套 C++17 挑战，修复剔除条件。再把稀疏和拥挤两种负载分开跑，检查候选表内存、峰值灯数和尾延迟。',evidence:'记录 (32,16) 的线性颜色、相切块、全图误差、入选次数、构建成本及两组交错计时。写出什么时候停用分块。'},
    source:{title:'Olsson 与 Assarsson · Tiled Shading',url:'https://research.chalmers.se/en/publication/152886'}
  },
  {
    id:20,title:'夜景综合验收',subtitle:'多灯受光、画质回归与实测',pipeline:'tiles',usesImage:true,
    question:'夜景提速后屋檐变亮了，凭什么说这个版本可以交付？',
    lead:'回到第一课的小屋。现在有四盏彩灯、一个带方向的屋顶、一条分块管线。需求是让夜色保留细节，灯光方向可信，移动端还要留出帧预算。接手的代码能编译，画面也很漂亮。先写下一个很小的场景，在那里你可以不靠审美判断它对不对。',
    sections:[
      {title:'第一条验收条件，从一块灰墙开始',paragraphs:[
        '取一块不受局部灯影响的灰墙。红通道显示值是 0.5，基础红光是 0.16。若直接把显示值当反射率，相当于把墙做亮了。按第十课的思路，先把颜色解码到线性域，再乘光照，最后编码。实验为了让你可以手算，特地采用 2.2 的幂律近似。它与精确的分段 sRGB 曲线有差异，尤其在暗部。',
        '几盏灯相加，线性颜色可能超过 1。直接截到 1 会让两处不同亮度的窗都变成白块。这里用**色调映射**把正数压进有限的显示范围。取 x/(1+x)，1 映成 0.5，4 映成 0.8。它单调递增，强光越亮，增加同等能量引起的显示变化越小。'],
        formula:'红色反射率 ≈ 0.5^2.2 ≈ 0.218\n线性红色 ≈ 0.218 × 0.16 ≈ 0.0348\n压缩后再编码 ≈ 0.214，约 55 / 255'},
      {title:'第二条验收条件，让错误无法互相遮掩',paragraphs:[
        '把浮雕强度清零，所有法线都朝屏幕外。这时把灯心和表面点的水平差写反，点积完全不变。把屋顶立起来再测。若坡面朝向左方，从左照来的灯就应比右边的灯贡献更多。用这个例子单独检查方向，避免刚才的颜色错误和朝向错误互相抵消。',
        '这里的**光向量**定义为从表面点指向灯。delta 的正反都能得到相同的平方距离，只有与倾斜法线做点积时才能区分。程序沿用第八课的灰度估高近似，实际制作时要替换为法线资产，还要单独处理自发光。']},
      {title:'第三条验收条件，做一条足够简单的基准路径',paragraphs:[
        '把第十九课的分块名单全部关掉，每个像素都计算四盏灯，就得到一个便于核对的**基准实现**。把两版喂给同样的输入，计算对应像素的绝对差。看最大误差可以发现少数漏光点，均值可以发现全图轻微偏色。两条路径共用材质函数，若材质写错了，它们会一起错，所以还要保留前两个独立的手算条件。',
        '灯的位置、粗筛、遮罩采样、材质着色和最终编码各自承担不同责任。点击「查看管线」可以从入口 shade 跟进这些调用。出错时先找两版第一个不同的中间量，再决定该改哪一层。']},
      {title:'最后一道判断，哪些结论可以写进评审？',paragraphs:[
        '跑两组实验。半径倍率设为 1，许多块只有一盏灯。再设为 10，所有灯覆盖整幅图。固定其余条件，记录各自的中位耗时和第 95 百分位耗时。后者把样本从小到大排好，取覆盖至少 95% 样本的位置，提示你观察慢帧。',
        '网页交错运行两条路径，把提交、绘制和同步读回都计入耗时。这个测量会受到浏览器、排队和计时精度影响。把结论限制在这次实验里。决定是否合入真实项目，还需要在目标设备发布构建中跑同一段镜头，核对 GPU 区间、资源峰值和画面差分，给出退回简单路径的条件。']}
    ],
    prediction:{question:'两条路径都用同一个 displayColor。相互比较时每个像素误差都是零，但灰墙手算期望约 55，实测约 78。先检查哪里？',options:['两边共用的颜色解码和色调映射','只检查分块的右边界','加大分块数再测一次平均耗时'],correct:0,explanations:['两份输出相等只说明一致。改动共用函数会让它们同时偏离独立的手算结果。','若只有优化路径漏灯，两条路径在该处应有差异。','耗时无法解释两边同时偏亮。先定位正确性问题。']},
    bridge:'完成配套工程，带着误差图、复现输入和计时原始数据去做评审。学习路线中可以导出你的作品记录。',
    header:sceneHeader,footer:nightFooter,code:nightShader('p - light.xy','base'),reference:nightShader('light.xy - p','pow(base, vec3(2.2))'),
    controls:[{uniform:'u_relief',label:'浮雕强度',min:0,max:24,step:0.5,value:12},{uniform:'u_scale',label:'半径倍率',min:0.3,max:10,step:0.05,value:1.7},{uniform:'u_grid',label:'每轴分块',min:2,max:16,step:1,value:4}],
    challenge:'修复光方向和颜色空间两处错误。保留显示端的 1/2.2 次幂。先用平面检查颜色，再用倾斜法线检查方向。通过后对比稀疏与全屏覆盖两种负载。',
    hint:'先算从 p 指到 light.xy 的位移。再给 base 做 2.2 次幂得到反射率。验收会将分块版和始终计算四灯的参考版比较。',
    cases:[{label:'平面与暗部',values:{u_relief:0,u_scale:0.7,u_grid:4}},{label:'倾斜屋檐',values:{u_relief:12,u_scale:1.7,u_grid:4}},{label:'跨块边缘',values:{u_relief:18,u_scale:1,u_grid:7}},{label:'高亮重叠',values:{u_relief:7,u_scale:10,u_grid:8}}],
    demo:[{label:'待审版本',caption:'观察远山的暗部与屋顶受光。两处错误可能在某些像素上彼此抵消。'},{label:'修复版本',caption:'保留同一组灯光，颜色回到线性域计算，光向量从屋面指向灯心。'}],
    theory:{title:'能量、方向和预算三份账',formula:'N = normalize(−sHₓ, −sHᵧ, 1)\nLᵢ = normalize(cx − px, cy − py, 16)\nE = ambient + 5 Σᵢ Cᵢ kᵢ max(0, N·Lᵢ)\nx = base^2.2 × E\n输出 = [x/(1+x)]^(1/2.2)',body:'这里用屏幕平面半径定义美术衰减，用固定高度 16 定义入射方向。两者并未组成物理点光的真实传播模型。场景不含遮挡、间接光或真实几何起伏。',link:'把材质和照明看作成像模型中的不同因素。先固定其中一个，就能构造更有诊断力的受控实验。',experiment:'把浮雕强度降为 0。在仅保留光方向错误的情况下尝试判题，观察哪几组能抓住这个错误。'},
    measure:countTiles,
    review:{question:'AI 的优化说明写着“从 65,536 次降到 17,408 次，可保证快 73.4%”。你会要求补交什么？',snippet:'estimatedSaving = 1 - candidateCount / fullCount;',options:['把估算值显示到小数点后四位','同图差分、两种覆盖率下的交错实测和目标机 GPU 时间','只有优化版在开发机上的最好一帧'],correct:1,explanations:['增加小数位不会补上建表、缓存与分支成本。','先验证画面一致，再测稀疏和密集负载，给出真实构建、设备、热状态和回退条件。','单个极值也许来自偶然的空闲。缺少基线就无法归因。']},
    field:{cocos:'做一段 60–90 秒的夜间关卡。镜头从室外走入灯群再返回，录下输入和灯光种子。在三次退出重进后核对纹理、材质和监听器数量。',native:'在个人 C++ 或 Unreal 场景复现同一路径。绘制阶段加标记，抓取一帧，写出 CPU、GPU 与内存三类预算。对照基准与优化，验证低端回退。',evidence:'提交可运行构建、输入回放、帧捕获、原始测量、误差图、失败样本及回退开关。请一位同伴只看说明复现一次，再据反馈修订。'},
    source:{title:'MDN · 独立测量 GPU 命令用时的条件',url:'https://developer.mozilla.org/en-US/docs/Web/API/EXT_disjoint_timer_query'}
  }
];
