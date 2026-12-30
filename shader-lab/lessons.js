'use strict';

const lessons = [
  {
    title: '显示原图',
    subtitle: '采样与颜色',
    intro: '先把亮度滑杆拉到最左边，再慢慢拉回 1。观察窗户和天空，它们都由同一段代码着色。',
    code: `vec4 shade(vec2 uv) {
    // 在贴图上读出当前像素的颜色
    vec4 col = texture2D(u_image, uv);

    // 只调整红、绿、蓝，保留透明度
    col.rgb *= u_gain;

    return col;
}`,
    controls: [
      { uniform: 'u_gain', label: '亮度', min: 0, max: 2, step: 0.01, value: 1 }
    ],
    concepts: [
      { term: 'shade', text: '把它想成一个给像素上色的函数。你写一次，GPU 会在画面各处用不同的坐标调用它。' },
      { term: 'texture2D', text: '用坐标 uv 到图片 u_image 上取颜色，这个动作叫采样。取回的 vec4 依次保存红、绿、蓝和不透明度。' },
      { term: 'u_gain', text: '滑杆给这个变量传入一个数。每个像素都收到相同的值，这类参数叫 uniform。' }
    ],
    challenge: '保留原图的色调，把每个像素的红、绿、蓝数值都减半。',
    hint: '乘以 1 会保留原值。想想 1 的一半是多少，试着把亮度调到那里。',
    solution: { u_gain: 0.5 },
    cocos: '在 Cocos Creator 3.8 的 Sprite 片元着色器里，常用 texture(cc_spriteTexture, uv0) 读取精灵贴图。'
  },
  {
    title: '夜色调色',
    subtitle: '颜色通道',
    intro: '只调低红色，看看暖黄的窗光会偏向哪种颜色。再分别调整绿色和蓝色，把整座山染成月夜的冷色调。',
    code: `vec4 shade(vec2 uv) {
    vec4 col = texture2D(u_image, uv);

    // 三个通道各自有一个倍率
    vec3 tint = vec3(u_red, u_green, u_blue);
    col.rgb *= tint;

    return col;
}`,
    controls: [
      { uniform: 'u_red', label: '红色', min: 0, max: 1.5, step: 0.01, value: 0.55 },
      { uniform: 'u_green', label: '绿色', min: 0, max: 1.5, step: 0.01, value: 0.72 },
      { uniform: 'u_blue', label: '蓝色', min: 0, max: 1.5, step: 0.01, value: 1.1 }
    ],
    concepts: [
      { term: 'vec3', text: '把三个数放在一起。这里第一个数控制红色，第二个控制绿色，第三个控制蓝色。' },
      { term: 'col.rgb *= tint', text: '每个通道乘自己的倍率。例如原本红色是 0.8，红色倍率是 0.5，结果就是 0.4。' }
    ],
    challenge: '把冷夜调成暖色黄昏，保留全部红色、四分之三的绿色和一半的蓝色。',
    hint: '先把三个倍率都设为 1，观察原图，再依次降低绿色和蓝色。',
    solution: { u_red: 1, u_green: 0.75, u_blue: 0.5 },
    cocos: '在 Sprite 材质里可以把三个倍率放进一个 vec4 参数，在 frag() 里用它的 .rgb 给采样结果调色。'
  },
  {
    title: 'UV 坐标',
    subtitle: '用颜色看坐标',
    intro: '把坐标占比拉到 1，观察四角的颜色。这里左下角是起点，向右红色增加，向上绿色增加。',
    code: `vec4 shade(vec2 uv) {
    vec4 col = texture2D(u_image, uv);

    // 横坐标画成红色，纵坐标画成绿色
    vec3 uvColor = vec3(uv.x, uv.y, 0.0);
    col.rgb = mix(col.rgb, uvColor, u_mix);

    return col;
}`,
    controls: [
      { uniform: 'u_mix', label: '坐标占比', min: 0, max: 1, step: 0.01, value: 0.65 }
    ],
    concepts: [
      { term: 'vec2 uv', text: '两个数一起标记位置。这里横坐标 uv.x 和纵坐标 uv.y 都从 0 到 1，图片中心是 (0.5, 0.5)。' },
      { term: 'mix(a, b, t)', text: '把两种颜色按比例混合。t 为 0 时只看见 a，为 1 时只看见 b，为 0.5 时各占一半。' },
      { term: 'vec3(1.0, 1.0, 0.0)', text: '右上角的红、绿通道都接近 1，蓝色是 0。屏幕把红光和绿光叠在一起，你就看到了黄色。' }
    ],
    challenge: '让原图和 UV 渐变各占一半，找到窗户在渐变中的位置。',
    hint: '把坐标占比在 0 和 1 之间来回拖动，再停在两端的中点。',
    solution: { u_mix: 0.5 },
    cocos: 'Cocos 中图集里的 SpriteFrame 可能只占一小段 UV，练习时先用独立图片并关闭 Packable。'
  },
  {
    title: '柔光照明',
    subtitle: '距离与衰减',
    intro: '把光圈移到窗边，再慢慢扩大半径。窗边的像素先亮起来，离得越远，暖光就越弱。',
    code: `vec4 shade(vec2 uv) {
    vec4 col = texture2D(u_image, uv);
    vec2 center = vec2(u_x, u_y);

    float d = distance(uv, center);
    float fade = smoothstep(0.0, u_radius, d);
    float light = 1.0 - fade;

    vec3 ambient = vec3(0.48, 0.55, 0.75);
    vec3 warm = vec3(1.50, 0.95, 0.45);
    col.rgb *= ambient + warm * light;
    return col;
}`,
    controls: [
      { uniform: 'u_x', label: '水平位置', min: 0, max: 1, step: 0.01, value: 0.5 },
      { uniform: 'u_y', label: '垂直位置', min: 0, max: 1, step: 0.01, value: 0.58 },
      { uniform: 'u_radius', label: '光圈半径', min: 0.05, max: 0.8, step: 0.01, value: 0.34 }
    ],
    concepts: [
      { term: 'distance', text: '计算当前像素到光心的直线距离。光心处距离为 0，在这张方图里，横跨整幅图的距离为 1。' },
      { term: 'smoothstep', text: '距离从 0 增加到半径时，函数值从 0 平滑升到 1。用 1 减去它，得到中心亮、边缘暗的光圈。' },
      { term: 'ambient', text: '环境光决定光圈外的颜色。试着把最后的乘法改成 col.rgb = vec3(light);，单独观察光圈形状。' }
    ],
    challenge: '把光心放在左上四分之一区域的正中央，让光圈刚好碰到上边和左边。',
    hint: '光心到左边和上边的距离都是画面宽度的四分之一，纵坐标要从下往上数。',
    solution: { u_x: 0.25, u_y: 0.75, u_radius: 0.25 },
    cocos: '要让灯光扫过多张精灵，可把当前像素和光心都换到世界坐标，再用 distance 计算距离，半径也用世界单位。'
  },
  {
    title: '移动光源',
    subtitle: '时间与波动',
    intro: '让光心在窗前来回移动。先缩短周期，再增大摆幅，分清哪个参数决定往返用时，哪个决定能走多远。',
    code: `vec4 shade(vec2 uv) {
    vec4 col = texture2D(u_image, uv);

    // 时间每过一个周期，光心就往返一次
    float angle = 6.283185 * u_time / u_period;
    float x = 0.5 + sin(angle) * u_range;
    vec2 center = vec2(x, 0.58);

    float d = distance(uv, center);
    float fade = smoothstep(0.0, u_radius, d);
    float light = 1.0 - fade;
    vec3 ambient = vec3(0.48, 0.55, 0.75);
    vec3 warm = vec3(1.50, 0.95, 0.45);
    col.rgb *= ambient + warm * light;
    return col;
}`,
    controls: [
      { uniform: 'u_period', label: '周期（秒）', min: 1, max: 10, step: 0.1, value: 4 },
      { uniform: 'u_range', label: '单侧摆幅', min: 0, max: 0.5, step: 0.01, value: 0.32 },
      { uniform: 'u_radius', label: '光圈半径', min: 0.05, max: 0.8, step: 0.01, value: 0.36 }
    ],
    concepts: [
      { term: 'u_time', text: '网页把经过的秒数传给着色器。每帧重新计算一次光心，连续播放就能看到光在移动。' },
      { term: 'sin(angle)', text: '正弦值在 −1 和 1 之间往复。角度用弧度表示，每增加约 6.283185，也就是 2π，就完成一轮。' },
      { term: 'u_range', text: '光心围绕 0.5 摆动。摆幅为 0.3 时，最左到 0.2，最右到 0.8。设为 0，光就停在中间。' }
    ],
    challenge: '让半径为 0.2 的光圈在横坐标 0.1 到 0.9 之间移动，每 6 秒往返一次。',
    hint: '单侧摆幅是最右位置到中点 0.5 的距离。周期要算一次完整的往返。',
    solution: { u_period: 6, u_range: 0.4, u_radius: 0.2 },
    cocos: '在片元程序中引入 #include <builtin/uniforms/cc-global>，再用 cc_time.x 代替 u_time 获取运行秒数。'
  }
];
