'use strict';

const comparisonGray = `float gray(vec2 p) {
    vec3 rgb = texture2D(u_image, p).rgb;
    return dot(rgb, vec3(0.299, 0.587, 0.114));
}`;

/** 固定光球的轨迹和周期，只改变采样时刻。 */
function sampleOrbit(time) {
  return `vec4 shade(vec2 uv) {
    float t = ${time};
    float phase = fract(t);
    float x = 0.5 + 0.32 * sin(6.283185 * phase);
    float d = distance(uv, vec2(x, 0.5));
    float light = 1.0 - smoothstep(0.0, 0.12, d);
    return vec4(vec3(light), 1.0);
}`;
}

/** 两种梯度显示共用相同步距、增益和相关核。 */
function displaySobel(result) {
  return `${comparisonGray}

vec4 shade(vec2 uv) {
    vec2 x = vec2(2.0 * u_texel.x, 0.0);
    vec2 y = vec2(0.0, 2.0 * u_texel.y);

    float tl = gray(uv - x + y);
    float t  = gray(uv + y);
    float tr = gray(uv + x + y);
    float l  = gray(uv - x);
    float r  = gray(uv + x);
    float bl = gray(uv - x - y);
    float b  = gray(uv - y);
    float br = gray(uv + x - y);

    float gx = tr - tl + 2.0*(r - l) + br - bl;
    float gy = tl - bl + 2.0*(t - b) + tr - br;
    vec2 g = vec2(gx, gy) / 8.0;
    float value = ${result};
    return vec4(vec3(value), 1.0);
}`;
}

/** 固定高度、环境光和浮雕强度，只改变光源的方位角。 */
function lightFrom(angle) {
  return `${comparisonGray}

vec4 shade(vec2 uv) {
    vec4 col = texture2D(u_image, uv);
    vec2 x = vec2(u_texel.x, 0.0);
    vec2 y = vec2(0.0, u_texel.y);

    float dx = gray(uv + x) - gray(uv - x);
    float dy = gray(uv + y) - gray(uv - y);
    vec2 slope = vec2(dx, dy) * 0.5;
    vec3 n = normalize(vec3(-10.0 * slope, 1.0));

    float a = radians(${angle});
    vec3 l = normalize(vec3(cos(a), sin(a), 0.65));
    col.rgb *= 0.45 + max(dot(n, l), 0.0);
    return col;
}`;
}

const comparisons = [
  [
    {
      label: '逐点采样',
      source: `vec4 shade(vec2 uv) {
    return texture2D(u_image, uv);
}`,
      caption: '每个片元用自己所在位置的 UV 取色。同一段代码拿到不同的坐标，便能拼出完整的小屋。'
    },
    {
      label: '固定中心',
      source: `vec4 shade(vec2 uv) {
    return texture2D(u_image, vec2(0.5, 0.5));
}`,
      caption: '把所有取色位置固定在图片中心。每个片元都读到同一个颜色，窗户和屋檐的形状就消失了。'
    }
  ],
  [
    {
      label: '统一减半',
      source: `vec4 shade(vec2 uv) {
    vec4 col = texture2D(u_image, uv);
    col.rgb *= vec3(0.5, 0.5, 0.5);
    return col;
}`,
      caption: '三个通道同时减半，红绿蓝的数值比例保持不变。留意窗光变暗后还保留了多少暖色。'
    },
    {
      label: '冷色月光',
      source: `vec4 shade(vec2 uv) {
    vec4 col = texture2D(u_image, uv);
    col.rgb *= vec3(0.4, 0.6, 1.0);
    return col;
}`,
      caption: '要给暗处染上冷色，可以保留蓝色，分别压低红、绿通道。观察远山和窗光的颜色如何一起变化。'
    }
  ],
  [
    {
      label: '向上递增',
      source: `vec4 shade(vec2 uv) {
    return vec4(uv.x, uv.y, 0.0, 1.0);
}`,
      caption: '让红色记录横坐标，绿色记录纵坐标。左下角接近黑色，向上走时绿色越来越亮。'
    },
    {
      label: '向下递增',
      source: `vec4 shade(vec2 uv) {
    return vec4(uv.x, 1.0 - uv.y, 0.0, 1.0);
}`,
      caption: '若图像数组从最上排开始编号，用 1 − v 表示向下递增的归一化行坐标。黑色原点移到了左上角。'
    }
  ],
  [
    {
      label: '线性衰减',
      source: `vec4 shade(vec2 uv) {
    float d = distance(uv, vec2(0.5));
    float light = 1.0 - clamp(d / 0.45, 0.0, 1.0);
    return vec4(vec3(light), 1.0);
}`,
      caption: '从光心到边界，每走相同距离就减去相同亮度。到半径 0.45 处，衰减突然停止。'
    },
    {
      label: '平滑衰减',
      source: `vec4 shade(vec2 uv) {
    float d = distance(uv, vec2(0.5));
    float light = 1.0 - smoothstep(0.0, 0.45, d);
    return vec4(vec3(light), 1.0);
}`,
      caption: '半径和中点亮度都保持不变。平滑曲线让明暗变化集中在中段，光心和边界附近的斜率都趋近于零。'
    }
  ],
  [
    {
      label: '每秒采样',
      source: sampleOrbit('floor(u_time)'),
      caption: '光球一秒往返一次，每秒只在整秒取样，总会撞上同一个位置。这种时间混叠让运动看起来像静止。'
    },
    {
      label: '逐帧采样',
      source: sampleOrbit('u_time'),
      caption: '保留时间的小数部分，逐帧计算光球位置。每秒采到多个不同的相位，就能看清同一次往返的轨迹。'
    }
  ],
  [
    {
      label: '等权平均',
      source: `vec4 shade(vec2 uv) {
    vec4 col = texture2D(u_image, uv);
    vec3 w = vec3(1.0 / 3.0);
    float y = dot(col.rgb, w);
    return vec4(vec3(y), col.a);
}`,
      caption: '让每个通道对灰度贡献相同的权重。只要三个分量的和相等，两种颜色就会融成同一片灰。'
    },
    {
      label: '加权灰度',
      source: `vec4 shade(vec2 uv) {
    vec4 col = texture2D(u_image, uv);
    vec3 w = vec3(0.299, 0.587, 0.114);
    float y = dot(col.rgb, w);
    return vec4(vec3(y), col.a);
}`,
      caption: '给绿色更高权重，给蓝色更低权重。比较金色窗户和蓝色天空，看看权重怎样改变它们之间的明暗差。'
    }
  ],
  [
    {
      label: '水平分量',
      source: displaySobel('0.5 + g.x * 3.0'),
      caption: '用中灰表示水平变化为零。向右变亮的边缘偏白，向右变暗的边缘偏黑，能看出变化的正负。'
    },
    {
      label: '梯度模长',
      source: displaySobel('length(g) * 3.0'),
      caption: '合并水平和竖直分量的长度，平坦处变黑。两种明暗顺序都能画出亮线，代价是丢失方向。'
    }
  ],
  [
    {
      label: '左侧来光',
      source: lightFrom('180.0'),
      caption: '光从左侧照来，朝左的法线与光源方向夹角更小，点积更大。记住窗框左右两边哪条更亮。'
    },
    {
      label: '右侧来光',
      source: lightFrom('0.0'),
      caption: '把光转到右侧，保持光强和高度不变。法线的水平分量对点积的贡献变号，窗框两侧的受光随之交换。'
    }
  ]
];
