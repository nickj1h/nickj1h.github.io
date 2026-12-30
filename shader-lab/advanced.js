'use strict';

const advancedLessons = [
  {
    title: '颜色投影',
    subtitle: '点积与降维',
    intro: '把一个像素看作三维向量。拖动去色比例，观察金色窗光和蓝色天空丢失颜色后，哪些轮廓还看得清。',
    code: `vec4 shade(vec2 uv) {
    vec4 col = texture2D(u_image, uv);
    vec3 w = vec3(0.299, 0.587, 0.114);

    // 三个通道压缩成一个灰度值
    float y = dot(col.rgb, w);
    col.rgb = mix(col.rgb, vec3(y), u_gray);
    return col;
}`,
    controls: [
      { uniform: 'u_gray', label: '去色比例', min: 0, max: 1, step: 0.01, value: 1 }
    ],
    concepts: [
      { term: 'dot', text: '把对应通道相乘再求和。三个权重之和为 1，所以原本中性的灰色保持不变。这里直接用编码后的 RGB 估计灰度。' },
      { term: '特征脸投影', text: '特征脸把整张人脸减去均值，再与学到的单位特征向量做点积。这里每次只处理一个像素，权重固定，长度也不等于 1。' },
      { term: 'vec3(y)', text: '把同一个灰度值写入红、绿、蓝三个通道。不同颜色可能得到同一灰度，单靠 y 无法还原原色。' }
    ],
    challenge: '让原图贡献四分之一，灰度图贡献四分之三，观察窗户还剩下多少暖色。',
    hint: 'mix 的第三个参数决定第二种颜色的占比。先看两个端点，再把滑杆移到接近灰度图的一侧。',
    solution: { u_gray: 0.75 },
    cocos: '在 Sprite 的片元程序中，采样后只改 col.rgb，保留 col.a，让原有透明轮廓继续生效。'
  },
  {
    title: 'Sobel 梯度',
    subtitle: '邻域与边缘',
    intro: '用上一课的灰度寻找屋顶边缘。增大步距，观察边缘有多宽，再调高增益，看看远山的细节何时出现。',
    code: `float gray(vec2 p) {
    vec3 rgb = texture2D(u_image, p).rgb;
    return dot(rgb, vec3(0.299, 0.587, 0.114));
}

vec4 shade(vec2 uv) {
    vec2 x = vec2(u_texel.x * u_step, 0.0);
    vec2 y = vec2(0.0, u_texel.y * u_step);

    // 上、中、下三行，中心权重为零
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
    float edge = length(vec2(gx, gy)) / 8.0;
    return vec4(vec3(edge * u_gain), 1.0);
}`,
    controls: [
      { uniform: 'u_step', label: '采样步距', min: 1, max: 6, step: 1, value: 2 },
      { uniform: 'u_gain', label: '梯度增益', min: 1, max: 16, step: 0.5, value: 5 }
    ],
    concepts: [
      { term: 'u_texel', text: '纹素是纹理里的一个像素。把 1 分别除以纹理宽高，就得到跨过一个纹素所需的 UV 偏移。' },
      { term: 'Sobel', text: '右列减左列得到 gx，上行减下行得到 gy，中间位置的权重加倍。这里固定除以 8，改变步距也会改变响应幅度。' },
      { term: 'length', text: '把两个方向的变化合成欧氏长度。由暗到亮和由亮到暗都能产生明亮的边线。增益过高时，强边缘会一起变白。' }
    ],
    challenge: '让左右采样点相隔 6 个纹素，显示的梯度强度放大 4 倍。',
    hint: '步距表示从中心到单侧采样点的距离。左右两侧的距离相加才是总跨度。',
    solution: { u_step: 3, u_gain: 4 },
    cocos: '在 Cocos 中用实际纹理宽高的倒数传入 u_texel。图集边缘的偏移可能采到相邻精灵，练习时选独立纹理。'
  },
  {
    title: '法线受光',
    subtitle: '梯度与漫反射',
    intro: '把较亮的像素暂时当作较高的表面。转动光源，观察屋檐两侧的明暗交替，再把浮雕强度降到零做对照。',
    code: `float gray(vec2 p) {
    vec3 rgb = texture2D(u_image, p).rgb;
    return dot(rgb, vec3(0.299, 0.587, 0.114));
}

vec4 shade(vec2 uv) {
    vec4 col = texture2D(u_image, uv);
    vec2 x = vec2(u_texel.x, 0.0);
    vec2 y = vec2(0.0, u_texel.y);

    // 中心差分保留坡度的正负号
    float dx = gray(uv + x) - gray(uv - x);
    float dy = gray(uv + y) - gray(uv - y);
    vec2 slope = vec2(dx, dy) * 0.5;
    vec3 n = vec3(-u_strength * slope, 1.0);

    float a = radians(u_angle);
    vec3 l = vec3(cos(a), sin(a), 0.65);
    float nl = dot(normalize(n), normalize(l));
    col.rgb *= u_ambient + max(nl, 0.0);
    return col;
}`,
    controls: [
      { uniform: 'u_angle', label: '方位角（度）', min: 0, max: 360, step: 1, value: 135 },
      { uniform: 'u_strength', label: '浮雕强度', min: 0, max: 24, step: 0.5, value: 10 },
      { uniform: 'u_ambient', label: '环境光', min: 0, max: 1, step: 0.01, value: 0.45 }
    ],
    concepts: [
      { term: '伪高度', text: '窗户很亮，算法就会把它当作凸起。亮度也可能来自颜色、反光或阴影，原图无法唯一确定真实形状。' },
      { term: 'normalize', text: '把法线和指向光源的向量都缩放到单位长度。方位角从正右方开始逆时针增加，90° 指向上方。' },
      { term: 'Lambert', text: '两个单位向量的点积等于夹角的余弦。正对光源时最亮，背光时用 max 截去负值，只留下环境光。' }
    ],
    challenge: '把默认的左上方光源转到右下方，保持浮雕强度和环境光不变。比较屋檐上哪一侧变亮了。',
    hint: '起点是 135°，绕画面中心转半圈。光源的高度分量仍然为正。',
    solution: { u_angle: 315, u_strength: 10, u_ambient: 0.45 },
    cocos: '静态精灵可离线保存法线贴图，与原图共用 UV。镜像或旋转精灵时，要把法线和光线转换到同一坐标系再求点积。'
  }
];
