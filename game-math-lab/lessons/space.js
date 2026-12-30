(() => {
    "use strict";

    const mint = "#65e8c2";
    const gold = "#ffc66d";
    const blue = "#87baff";
    const red = "#ff8596";
    const violet = "#c6a3ff";
    const white = "#f2f7ff";
    const empty = "transparent";

    function radians(angle) {
        return angle * Math.PI / 180;
    }

    function degrees(angle) {
        return angle * 180 / Math.PI;
    }

    function number(value, places = 2) {
        return String(Number(value.toFixed(places)));
    }

    function clamp(value, minimum, maximum) {
        return Math.min(maximum, Math.max(minimum, value));
    }

    function rectangle(p, x, y, width, height, fill, stroke, lineWidth = 1) {
        p.poly([[x, y], [x + width, y], [x + width, y + height], [x, y + height]],
            fill, stroke, lineWidth);
    }

    function bullseye(p, point) {
        p.circle(point, 18, violet + "24", violet, 2);
        p.circle(point, 9, empty, violet, 2);
        p.circle(point, 2.5, violet);
    }

    // 第 5 课的两个视图共用同一组局部坐标。只有在显示时才把纵轴翻转。
    const worldCenter = [214, 221];
    const localCenter = [574, 221];
    const worldStep = 29;
    const localStep = 37;

    function toWorldView(dx, dy) {
        return [worldCenter[0] + dx * worldStep, worldCenter[1] - dy * worldStep];
    }

    function toLocalView(u, v) {
        return [localCenter[0] + u * localStep, localCenter[1] - v * localStep];
    }

    function mountTransform(s) {
        const angle = radians(s.angle);
        const c = Math.cos(angle);
        const sn = Math.sin(angle);

        function offset(u, v) {
            return [s.scale * (u * c - v * sn), s.scale * (u * sn + v * c)];
        }

        function inverse(dx, dy) {
            return {
                u: (c * dx + sn * dy) / s.scale,
                v: (-sn * dx + c * dy) / s.scale
            };
        }

        function screen(u, v) {
            const [dx, dy] = offset(u, v);
            return toWorldView(dx, dy);
        }

        return { offset, inverse, screen };
    }

    function drawShip(p, screen) {
        function hull(points, fill, stroke) {
            const transformed = [];
            for (const [u, v] of points) {
                transformed.push(screen(u, v));
            }
            p.poly(transformed, fill, stroke, 1.8);
        }

        hull([[-1.25, -0.3], [-1.9, 0], [-1.25, 0.3]], gold + "c0", gold);
        hull([[-1.25, -1.2], [0.8, -0.2], [0.8, 0.2], [-1.25, 1.2], [-0.9, 0]],
            "#214575", blue);
        hull([[-1.3, -0.34], [0.57, -0.44], [1.65, 0], [0.57, 0.44], [-1.3, 0.34]],
            "#25365a", white);
        hull([[0.02, -0.22], [0.72, 0], [0.02, 0.22]], blue, blue);
    }

    function drawMount(p, s, r) {
        p.line([429, 15], [429, 432], blue + "51", 1.5);
        p.label([214, 24], "世界坐标  ·  每格 1 m", white, "center", 20);
        p.label([574, 24], "机身坐标  ·  每格 1 m", white, "center", 19);

        rectangle(p, 46, 53, 336, 336, "#101f33", blue + "28");
        for (let i = -5; i <= 5; i++) {
            p.line(toWorldView(-5.5, i), toWorldView(5.5, i), blue + "2c", 1);
            p.line(toWorldView(i, -5.5), toWorldView(i, 5.5), blue + "2c", 1);
        }
        p.arrow(toWorldView(-5.6, -1), toWorldView(5.65, -1), blue, 1.8);
        p.arrow(toWorldView(-2, -5.55), toWorldView(-2, 5.55), blue, 1.8);
        p.label([405, 250], "X", blue);
        p.label([113, 59], "Y", blue);
        p.circle(toWorldView(-2, -1), 3.5, blue);

        const screen = r.transform.screen;
        p.poly([screen(-3, -2), screen(3, -2), screen(3, 2), screen(-3, 2)],
            mint + "0d", mint + "51", 1.5);
        drawShip(p, screen);
        p.arrow(worldCenter, screen(3.2, 0), mint + "a0", 2, [5, 4]);
        p.arrow(worldCenter, screen(0, 2.25), gold + "b0", 2, [5, 4]);
        const target = toWorldView(2, 3);
        const mount = screen(s.u, s.v);
        p.line(mount, target, violet, 1.8, [4, 5]);
        bullseye(p, target);
        p.label([214, 421], "机心 (2, 1)    靶心 (4, 4)", white);

        p.label([574, 74], "u 向前    v 向左", white);
        rectangle(p, 463, 147, 222, 148, "#101f33", blue + "55");
        for (let i = -3; i <= 3; i++) {
            p.line(toLocalView(i, -2), toLocalView(i, 2), blue + "42", 1);
        }
        for (let i = -2; i <= 2; i++) {
            p.line(toLocalView(-3, i), toLocalView(3, i), blue + "42", 1);
        }
        drawShip(p, toLocalView);
        p.arrow(toLocalView(-3.2, 0), toLocalView(3.28, 0), mint + "a0", 1.8);
        p.arrow(toLocalView(0, -2.3), toLocalView(0, 2.43), gold + "b0", 1.8);
        if (r.reachable) {
            bullseye(p, toLocalView(r.aim.u, r.aim.v));
        }

        for (const view of [screen, toLocalView]) {
            const start = view(0, 0);
            const bend = view(s.u, 0);
            const end = view(s.u, s.v);
            p.line(start, bend, mint, 3.5);
            p.line(bend, end, gold, 3.5);
            p.circle(start, 4, white);
            p.circle(end, 5, mint, "#112238", 1.5);
            p.handle(end, mint);
        }

        p.label([574, 338], `炮口 (${number(s.u)}, ${number(s.v)})`, mint);
        p.label([574, 378], `靶心 (${number(r.aim.u)}, ${number(r.aim.v)})`, violet);
        const status = r.reachable ? "靶心在可调范围内" : "靶心超出机身网格";
        const statusColor = r.reachable ? white : gold;
        p.label([574, 418], status, statusColor, "center", 17);
    }

    registerLesson({
        id: 5,
        name: "矩阵与局部坐标",
        title: "飞船转身，炮口该跟到哪里？",
        intro: "飞船中心在世界坐标 (2, 1) 米。炮口挂在机身上，跟着它旋转、缩放。怎样从机身上的两把尺子，算出炮口在世界里的位置？",
        concept: "Matrix · Local to World · Affine Transform",
        scene: "grid",
        controls: [
            ["u", "前向偏移 u", -3, 3, 0.1, 2, "m"],
            ["v", "左向偏移 v", -2, 2, 0.1, 1, "m"],
            ["angle", "机身朝向", -180, 180, 1, 30, "°"],
            ["scale", "等比缩放", 0.5, 1.5, 0.1, 1.2, "倍"]
        ],
        presets: [
            ["朝向右侧", { u: 2, v: 1, angle: 0, scale: 1 }],
            ["转向上方", { u: 2, v: 1, angle: 90, scale: 1 }],
            ["机身缩小", { u: 2, v: 1, angle: 90, scale: 0.5 }]
        ],
        instruction: "在任一视图拖动炮口，再转动机身，观察哪组数字不变。",
        predict: "炮口在机身的 (2, 1)，缩放为 1。机头从向右转到向上，炮口的世界 X 会从 4 变成几？",
        trials: [['机头向右', { angle: 0, scale: 1 }], ['机头向上', { angle: 90, scale: 1 }]],
        observe(r) {
          return '世界坐标 (' + MathLab.format(r.x) + ', ' + MathLab.format(r.y) + ')';
        },
        explain: "机头朝上时，向前 2 米只改变 Y，向左 1 米使 X 减 1。机心在 (2, 1)，所以炮口到达 (1, 3)，世界 X 变成 1。",
        play: "angle",
        duration: 8000,
        drag(s, x, y) {
            if (x > 429) {
                return {
                    u: (x - localCenter[0]) / localStep,
                    v: (localCenter[1] - y) / localStep
                };
            }
            const dx = (x - worldCenter[0]) / worldStep;
            const dy = (worldCenter[1] - y) / worldStep;
            return mountTransform(s).inverse(dx, dy);
        },
        compute(s) {
            const transform = mountTransform(s);
            const [dx, dy] = transform.offset(s.u, s.v);
            const x = 2 + dx;
            const y = 1 + dy;
            const error = Math.hypot(x - 4, y - 4);
            const aim = transform.inverse(2, 3);
            const reachable = Math.abs(aim.u) <= 3 + 1e-9 && Math.abs(aim.v) <= 2 + 1e-9;

            let verdict = `紫色靶心在机身坐标 (${number(aim.u)}, ${number(aim.v)})。把炮口调到这里，两者就能重合。`;
            if (error <= 0.08) {
                verdict = "炮口已对准靶心。现在只转动机身，炮口的局部坐标不变，世界位置却会跟着变。";
            } else if (!reachable) {
                verdict = "靶心在当前机身网格外，调到边缘也无法完全重合。试着放大机身或转向靶心。";
            }

            return {
                transform, aim, reachable, error, x, y,
                stats: [["世界 X", number(x) + " m"], ["世界 Y", number(y) + " m"], ["距靶心", number(error, 3) + " m"]],
                calculation: `偏移 = ${number(s.scale)} × R(${s.angle}°) × (${number(s.u)}, ${number(s.v)})
     ≈ (${number(dx)}, ${number(dy)}) m
世界点 = (2, 1) + 偏移 ≈ (${number(x)}, ${number(y)}) m`,
                verdict
            };
        },
        draw: drawMount,
        lecture: [
            {
                title: "一艘飞船，两套尺子",
                body: [
                    "世界的 X 轴向右，Y 轴向上。机身上另有一套坐标，原点在机心，u 轴沿机头，v 轴指向驾驶员左侧。上一课判断的左右，在这里变成了一根可以量距离的轴。两套坐标都以米为单位。",
                    "炮口是飞船的**子节点**，它的位置相对于父节点保存。设计师只需写下向前 2 米、向左 1 米。飞船转弯时，这两个数可以一直不动。发射炮弹时，客户端才需要知道它们在世界里指向哪儿。"
                ]
            },
            {
                title: "先问走一步会到哪里",
                body: [
                    "令 θ 从世界正 X 轴逆时针量起。沿机头走一步，世界偏移是 (cos θ, sin θ)。把这根箭头再逆时针转 90°，就得到向左的一步 (−sin θ, cos θ)。缩放为 s 时，每一步都再乘 s。",
                    "走 u 步再走 v 步，把两段偏移相加即可。把两根新轴分别放到第一、第二列，就得到一个**矩阵**。矩阵乘列向量的意义，正是用向量里的两个数给这两列加权。"
                ],
                math: "R = ⎡ cos θ   −sin θ ⎤\n    ⎣ sin θ    cos θ ⎦"
            },
            {
                title: "给新的原点留一列",
                body: [
                    "无论两根轴怎么变，局部零向量乘完二维矩阵都还是零。要把机心放到 (2, 1)，还得加一次平移。给局部点补上第三个分量 1，矩阵第三列就能把平移带进来。这种写法称为**齐次坐标**。",
                    "方向只描述两点的差。两点相减时末位变成 0，第三列自然消失。把同一艘船整体平移十米，炮口会跟着走，炮弹朝向会保持原样。"
                ],
                math: "a = s cos θ，b = s sin θ\n⎡ X ⎤   ⎡ a −b 2 ⎤ ⎡ u ⎤\n⎢ Y ⎥ = ⎢ b  a 1 ⎥ ⎢ v ⎥\n⎣ 1 ⎦   ⎣ 0  0 1 ⎦ ⎣ 1 ⎦"
            },
            {
                title: "父子关系怎样变成连乘",
                body: [
                    "机身上再装一座可独立转动的炮塔。炮口先乘炮塔到机身的矩阵，得到机身坐标，再乘机身到世界的矩阵。这里用列向量，写成连乘时最靠近点的矩阵最先作用。检查顺序有个好办法，把炮口暂时放到炮塔原点，再转炮塔。只要炮塔底座固定，炮口就应停在原位。"
                ],
                math: "世界点 = 机身矩阵 × 炮塔矩阵 × 炮口局部点"
            }
        ],
        derivation: [
            {
                title: "机头朝上时手算一次",
                body: [
                    "设 θ 为 90°，缩放为 1。前轴变成 (0, 1)，左轴变成 (−1, 0)。炮口的局部点 (2, 1) 先给出偏移 (−1, 2)，最后再加机心。若先加机心再旋转，连机心也会绕世界原点转。"
                ],
                math: "偏移 = 2 × (0, 1) + 1 × (−1, 0) = (−1, 2)\n炮口 = (2, 1) + (−1, 2) = (1, 3)"
            },
            {
                title: "拖动世界点时倒着算",
                body: [
                    "已知靶心 G，先减掉机心 P，再沿两根单位轴做点积，最后除以缩放。对旋转矩阵来说，行列互换得到的转置 Rᵀ 恰好把两根单位轴放在两行，所以它能一次算出这两个投影。",
                    "机头朝上时，G − P = (2, 3)。它沿前轴的投影为 3，沿左轴的投影为 −2。缩放为 1 时，把炮口放在局部 (3, −2) 就能对准。"
                ],
                math: "世界点 G = P + s R q\n局部点 q = Rᵀ (G − P) / s"
            }
        ],
        transfer: [
            {
                title: "挂点变成弹丸出生点",
                body: [
                    "每帧先更新父节点，再取得挂点的世界位置。若弹丸要挂到独立的特效层，需用特效层的世界逆变换把它换回该层的局部点。多枚弹丸共用一个父节点时，可以复用同一帧的矩阵。",
                    "本例只含正的等比缩放。缩放为零时，不同的局部点可能映到同一位置，无法唯一反推。多层非均匀缩放叠加旋转时，直接使用引擎提供的完整逆矩阵。"
                ]
            }
        ],
        snippet: `type XY = { x: number, y: number }

function mountWorld(parent: XY, local: XY, angleDeg: number, scale: number): XY {
    const a = angleDeg * Math.PI / 180;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const dx = local.x * c - local.y * s;
    const dy = local.x * s + local.y * c;
    return {
        x: parent.x + scale * dx,
        y: parent.y + scale * dy
    };
}`,
        bridge: "拿到世界坐标后，还要把炮口画到屏幕上。下一课让镜头后退，看看深度怎样改变像素位置和大小。",
        task: {
            goal: "让炮口到世界靶心 (4, 4) 的距离不超过 0.08 m，机身朝向与缩放不限。",
            hint: "先把机头转到正上方。此时增加 u 会向上走，减小 v 会向右走。",
            reference: { angle: 90, scale: 1, u: 3, v: -2 },
            check(s, r) {
                return r.error <= 0.08;
            },
            feedback(s, r) {
                if (!r.reachable) {
                    return "靶心超出局部网格。先增大缩放或调整机身朝向，再拖动炮口。";
                }
                const du = r.aim.u - s.u;
                const dv = r.aim.v - s.v;
                return `还差 ${number(r.error, 3)} m。按机身的尺子，u 还需变化 ${number(du)}，v 还需变化 ${number(dv)}。`;
            },
            success: "两套坐标已对准。世界点固定时，机身转动会改变它对应的局部坐标。"
        },
        quiz: {
            question: "机身只向右平移 10 米。炮口的世界位置和炮弹的单位发射方向分别怎样变？",
            choices: [
                ["两者的 X 都加 10", "方向是两个位置之差。给两个位置的 X 都加 10，再相减，平移会抵消。"],
                ["位置的 X 加 10，方向不变", "位置的齐次末位是 1，方向是 0。只有位置会带上平移。"],
                ["两者都不变", "局部挂点确实没动，但世界位置还包含机心。把机心换成 (12, 1) 再试算。"]
            ],
            answer: 1
        },
        repair: {
            title: "修正旋转后炮口的横坐标",
            prompt: "px 是机心世界 X，u 向前、v 向左，s 为等比缩放，a 是从正 X 轴逆时针量的弧度。返回炮口的世界 X。",
            starter: "px + s * (u * Math.cos(a) + v * Math.sin(a))",
            solution: "px + s * (u * Math.cos(a) - v * Math.sin(a))",
            hint: "机头朝上时，驾驶员左侧对应世界负 X。把 a 设为 π/2 检查 v 前的符号。",
            cases: [
                ["斜向左偏", { px: 2, u: 2, v: 1, s: 1, a: Math.PI / 4 }, 2 + Math.SQRT1_2],
                ["零旋转", { px: -3, u: 2, v: -1, s: 1.5, a: 0 }, 0],
                ["机头向上", { px: 2, u: 3, v: -2, s: 1, a: Math.PI / 2 }, 4],
                ["机头向下", { px: 1, u: -2, v: 2, s: 0.5, a: -Math.PI / 2 }, 2],
                ["挂在机心", { px: 4, u: 0, v: 0, s: 1.4, a: 1.25 }, 4]
            ]
        },
        formula: "世界点 = 父节点位置 + s R(θ) × 局部点"
    });

    // 前向为相机空间 +Z，方形视口的横向视场角与纵向视场角相等。
    const eye = [190, 371];
    const planStep = 30;
    const viewportWidth = 300;
    const viewportCenter = [550, 219];

    function planPoint(x, z) {
        return [eye[0] + planStep * x, eye[1] - planStep * z];
    }

    function drawToken(p, center, radius) {
        const [x, y] = center;
        p.circle(center, radius, "#f8aa40");
        p.circle(center, radius * 0.9, "#d67b31", "#ffe5a1", Math.max(1, radius * 0.08));
        p.circle(center, radius * 0.71, "#ffcb64");
        const star = [];
        for (let i = 0; i < 8; i++) {
            const angle = i * Math.PI / 4;
            const length = i % 2 === 0 ? radius * 0.62 : radius * 0.24;
            star.push([x + Math.cos(angle) * length, y + Math.sin(angle) * length]);
        }
        p.poly(star, "#fffae0", "#df8538", Math.max(0.7, radius * 0.045));
    }

    function drawPerspective(p, s, r) {
        p.label([190, 25], "俯视  ·  每格 1 m", white, "center", 20);
        p.label([550, 25], "相机画面  ·  300 × 300 px", white, "center", 20);
        p.line([380, 15], [380, 432], blue + "50", 1.5);
        rectangle(p, 18, 51, 344, 320, "#101f33", blue + "41");

        p.ctx.save();
        p.ctx.beginPath();
        p.ctx.rect(18, 51, 344, 321);
        p.ctx.clip();
        for (let i = -5; i <= 5; i++) {
            p.line(planPoint(i, 0), planPoint(i, 11), blue + "33", 1);
        }
        for (let i = 1; i <= 10; i++) {
            p.line(planPoint(-6, i), planPoint(6, i), blue + "33", 1);
        }
        const left = planPoint(-11 * r.tangent, 11);
        const right = planPoint(11 * r.tangent, 11);
        p.poly([eye, left, right], mint + "14");
        p.line(eye, left, mint, 2);
        p.line(eye, right, mint, 2);
        p.arrow(eye, planPoint(0, 10.45), white + "9a", 1.5, [6, 5]);
        const a = planPoint(s.x - 0.5, s.z);
        const b = planPoint(s.x + 0.5, s.z);
        const coin = planPoint(s.x, s.z);
        p.poly([eye, a, b], gold + "21");
        p.line(eye, a, gold + "b5", 1.5);
        p.line(eye, b, gold + "b5", 1.5);
        p.line(planPoint(-r.tangent, 1), planPoint(r.tangent, 1), blue, 5);
        p.circle(planPoint(s.x / s.z, 1), 3.8, gold, "#102345", 1);
        p.line(a, b, gold, 7);
        p.handle(coin, gold);
        p.ctx.restore();

        p.poly([[176, 364], [204, 364], [197, 377], [183, 377]], "#294669", blue, 1.6);
        rectangle(p, 170, 376, 40, 17, "#243c65", blue, 1.6);
        p.label([31, 73], "+Z ↑", blue, "left", 17);
        p.label([348, 350], "+X →", blue, "right", 17);
        p.label([190, 421], `视场 ${s.fov}°    蓝线 z = 1 m`, blue);

        const [cx, cy] = viewportCenter;
        const x0 = cx - viewportWidth / 2;
        const y0 = cy - viewportWidth / 2;
        const center = [x0 + r.pixelX, cy];
        const radius = r.diameter / 2;
        p.ctx.save();
        p.ctx.beginPath();
        p.ctx.rect(x0, y0, viewportWidth, viewportWidth);
        p.ctx.clip();
        rectangle(p, x0, y0, viewportWidth, viewportWidth, "#0d1c38");
        for (let i = -2; i <= 2; i++) {
            p.line([cx + i * 50, y0], [cx + i * 50, y0 + 300], blue + "2b", 1);
            p.line([x0, cy + i * 50], [x0 + 300, cy + i * 50], blue + "2b", 1);
        }
        p.line([cx, y0], [cx, y0 + 300], blue + "a0", 1.5, [6, 5]);
        p.line([x0, cy], [x0 + 300, cy], blue + "a0", 1.5, [6, 5]);

        if (r.outside) {
            const direction = Math.sign(s.x);
            p.arrow([cx + direction * 62, cy], [cx + direction * 135, cy], red, 3);
            p.label([cx, cy - 38], "金币在画外", red);
        } else {
            drawToken(p, center, radius);
            if (!r.partial && radius < 115) {
                const lineY = cy + radius + 15;
                for (const end of [center[0] - radius, center[0] + radius]) {
                    p.line([end, lineY - 5], [end, lineY + 5], mint, 2);
                }
                p.line([center[0] - radius, lineY], [center[0] + radius, lineY], mint, 2);
            }
        }
        p.ctx.restore();
        rectangle(p, x0, y0, 300, 300, empty, blue, 2);
        p.label([400, 390], "0", blue, "left", 16);
        p.label([550, 390], "150", blue, "center", 16);
        p.label([700, 390], "300 px", blue, "right", 16);
        p.label([550, 421], `完整直径 ${number(r.diameter)} px`, mint);
    }

    registerLesson({
        id: 6,
        name: "透视投影与齐次除法",
        title: "金币离镜头更远，会变小多少？",
        intro: "直径 1 米的金币始终正对相机。已知它在镜头前方的深度、横向偏移和镜头视场角，求它在 300 像素宽的方形画面中的位置与直径。",
        concept: "Perspective Projection · Field of View · Homogeneous Divide · NDC",
        scene: "grid",
        controls: [
            ["x", "横向位置 X", -3, 3, 0.1, 1.2, "m"],
            ["z", "前向深度 Z", 1.5, 10, 0.1, 4, "m"],
            ["fov", "水平视场角", 40, 100, 1, 60, "°"]
        ],
        presets: [
            ["近处 2 m", { x: 1, z: 2, fov: 90 }],
            ["远处 4 m", { x: 1, z: 4, fov: 90 }],
            ["被边缘裁切", { x: 2, z: 2, fov: 90 }]
        ],
        instruction: "拖动左图金币改变深度和位置，点右图调整横向位置。",
        predict: "视场角 90°，横向位置 X 为 1 米。把深度从 2 米改成 4 米，直径和圆心到画面中心的距离各会怎样变？",
        trials: [['深度 2 米', { x: 1, z: 2, fov: 90 }], ['深度 4 米', { x: 1, z: 4, fov: 90 }]],
        observe(r) {
          return '直径 ' + MathLab.format(r.diameter) + ' · 偏移 ' + MathLab.format(r.pixelX - 150) + ' px';
        },
        explain: "焦距为 150 px。直径从 75 px 减到 37.5 px，圆心相对中心的偏移也减半。加回画面中心的 150 px 后，圆心横坐标从 225 变成 187.5。",
        play: "z",
        duration: 6500,
        drag(s, x, y) {
            if (x >= 380) {
                const tangent = Math.tan(radians(s.fov) / 2);
                const focal = viewportWidth / (2 * tangent);
                return { x: (x - viewportCenter[0]) * s.z / focal };
            }
            return { x: (x - eye[0]) / planStep, z: (eye[1] - y) / planStep };
        },
        compute(s) {
            const tangent = Math.tan(radians(s.fov) / 2);
            const focal = viewportWidth / (2 * tangent);
            const ndc = s.x / (s.z * tangent);
            const pixelX = (1 + ndc) * viewportWidth / 2;
            const diameter = focal / s.z;
            const left = pixelX - diameter / 2;
            const right = pixelX + diameter / 2;
            const outside = right <= 1e-9 || left >= viewportWidth - 1e-9;
            const partial = !outside && (left < -1e-9 || right > viewportWidth + 1e-9);

            let verdict = "金币完整可见。固定镜头时，深度翻倍会让直径减半，左右移动只会改变圆心的位置。";
            if (outside) {
                verdict = "金币的投影已经整体越过画面边缘。可以减小横向偏移、增加深度，或扩大视场角找回它。";
            } else if (partial) {
                verdict = "金币只有一部分进入画面。下方的完整直径按投影计算，画面边缘会裁掉越界的部分。";
            }
            return {
                tangent, focal, ndc, pixelX, diameter, outside, partial,
                stats: [["焦距", number(focal) + " px"], ["圆心横坐标", number(pixelX) + " px"], ["完整直径", number(diameter) + " px"]],
                calculation: `f = 150 / tan(${number(s.fov / 2)}°) ≈ ${number(focal)} px
圆心 = 150 + f × (${number(s.x)}) / ${number(s.z)} ≈ ${number(pixelX)} px
直径 = f × 1 / ${number(s.z)} ≈ ${number(diameter)} px`,
                verdict
            };
        },
        draw: drawPerspective,
        lecture: [
            {
                title: "先把世界放到相机的尺子上",
                body: [
                    "上一课学会了换坐标。现在把相机视作一个父节点，把金币中心换到它的局部空间。这里约定 +Z 朝镜头前方，+X 向右。深度 Z 是沿前轴量的投影，金币到镜头的直线距离还要计入横向偏移。",
                    "在左图横向拖动金币，保持 Z 不变。虽然它离镜头的直线距离变了，右图的完整直径却保持不变。对一张和像面平行的平面，控制放大率的是**前向深度**。"
                ]
            },
            {
                title: "蓝线是一张假想的屏幕",
                body: [
                    "把相机缩成一个小孔，在它前方 1 米放一张虚拟像面。连接镜头与金币中心，光线和蓝线的交点就是它在这张像面上的位置。大三角形两条直角边长 X 和 Z，小三角形的高为 1，所以小三角形的横向长度为 X/Z。",
                    "金币左右两端与镜头的前向深度相同。分别投影两端再相减，得到像面宽度 D/Z，其中 D 是金币的实际直径。"
                ]
            },
            {
                title: "把像面上的米换成像素",
                body: [
                    "水平视场角 α 是镜头左右两条边界之间的完整夹角。对称镜头的光轴把它分成两半。在深度为 1 的蓝线上，半宽等于 tan(α/2)，它对应画面的一半，也就是 150 像素。",
                    "把半个画面的像素数除以蓝线半宽的数值，就得到以像素计的焦距 f。镜头越广，同样的画面要装下越大的范围，每个物体自然占用更少的像素。"
                ],
                math: "f = W / (2 tan(α/2))\n圆心横坐标 = W/2 + f X/Z\n完整直径 = f D/Z"
            },
            {
                title: "为什么投影矩阵还要留一个 w",
                body: [
                    "普通矩阵乘法能组合各个分量，却无法直接把 X 除以另一个输入 Z。投影矩阵先写出裁剪坐标 xᶜ = X/tan(α/2)，同时把 Z 放入第四个分量 wᶜ。完成裁剪后再做**齐次除法**，得到归一化设备坐标，常写作 NDC。",
                    "在水平轴上，NDC 的 −1、0、1 分别对应画面左缘、中心、右缘。先加 1 再乘半个视口宽度，便回到了上面的像素公式。"
                ],
                math: "xⁿ = xᶜ / wᶜ\n屏幕横坐标 = (xⁿ + 1) W/2"
            }
        ],
        derivation: [
            {
                title: "一枚金币从近处移到远处",
                body: [
                    "取 W = 300 px、α = 90°、X = 1 m、D = 1 m。因为 tan 45° = 1，焦距便是 150 px。把深度从 2 米增加到 4 米，两次都从画面中心算偏移。"
                ],
                math: "Z = 2 m    圆心 = 150 + 150/2 = 225 px\n           直径 = 150/2 = 75 px\nZ = 4 m    圆心 = 150 + 150/4 = 187.5 px\n           直径 = 150/4 = 37.5 px"
            },
            {
                title: "已知画面尺寸，反求摆放位置",
                body: [
                    "美术希望金币恰好占 50 px。把直径公式反过来，得到 Z = f D / 50。保持上面这支镜头，求得深度 3 米。若圆心还要落在 200 px，就把相对画面中心的 50 px 除以缩放率 f/Z。"
                ],
                math: "Z = 150 × 1 / 50 = 3 m\nX = (200 − 150) × 3 / 150 = 1 m"
            }
        ],
        transfer: [
            {
                title: "给怪物挂一条固定像素宽的血条",
                body: [
                    "投影头顶锚点，用屏幕坐标定位界面，再直接按像素指定血条宽度。若血条放在三维场景里并始终正对镜头，就要用 D = 像素宽 × Z / f 反推世界宽度。",
                    "实际渲染还要检查近远裁剪面。眼前 Z 趋近零会让除法失稳，镜头背后的点也可能给出看似正常的像素数。接入引擎时先核对前轴正负、水平或垂直视场角、视口偏移与屏幕纵轴方向。",
                    "判断整枚金币是否出画，还要给圆心左右各留半个直径。选取边缘裁切预设，圆心恰好在 300 px 处，画面仍能看见左半枚金币。只检查圆心会让物体提前消失。"
                ]
            }
        ],
        snippet: `function projectCoin(x: number, z: number, fovDeg: number, width: number) {
    // 正对镜头的金币直径为 1 米，视口横坐标从左向右增加。
    if (z <= 0 || width <= 0 || fovDeg <= 0 || fovDeg >= 180) {
        return null;
    }
    const halfAngle = fovDeg * Math.PI / 360;
    const focal = width / (2 * Math.tan(halfAngle));
    const centerX = width / 2 + focal * x / z;
    const diameter = focal / z;
    return { centerX, diameter };
}`,
        bridge: "相机位置确定后，还得指定它看向哪里。下一课把视线转过零度，比较两条到达同一姿态的转动路径。",
        task: {
            goal: "让金币完整直径为 50 ± 1 px，圆心横坐标为 200 ± 1 px。两个区间均含端点。",
            hint: "先调深度和视场角，让每米恰好占 50 px。随后只改 X，把圆心向右移 50 px。",
            reference: { x: 1, z: 3, fov: 90 },
            check(s, r) {
                return Math.abs(r.diameter - 50) <= 1 + 1e-9 && Math.abs(r.pixelX - 200) <= 1 + 1e-9;
            },
            feedback(s, r) {
                if (r.diameter > 51 + 1e-9) {
                    return "金币偏大。增加深度或扩大视场角，再观察直径。";
                }
                if (r.diameter < 49 - 1e-9) {
                    return "金币偏小。减小深度或收窄视场角，让它在画面中占更多像素。";
                }
                const delta = 200 - r.pixelX;
                return `直径已达标。保持镜头和深度，X 还需变化约 ${number(delta / r.diameter)} m。`;
            },
            success: "你已用深度和视场角控制尺寸，再用横向位置控制圆心。多种镜头组合都能得到这个画面。"
        },
        quiz: {
            question: "一枚平面金币始终正对镜头，在固定深度向右平移一米，完整投影直径会怎样变化？",
            choices: [
                ["离镜头更远，所以变小", "试着在左图沿水平线移动。直线距离可能增大，但投影公式的分母 Z 保持不变。"],
                ["越靠近画面边缘就越大", "金币平面与像面平行，左右两端的深度一样。分别投影再相减，中心 X 会消掉。"],
                ["完整直径不变", "直径只取决于 f、D、Z。圆心会向右移，边缘裁切可能让可见部分变少。"]
            ],
            answer: 2
        },
        repair: {
            title: "让投影尺寸响应前向深度",
            prompt: "width 是视口宽度（像素），fov 是水平全视场角（度），d 和 z 分别是金币直径和正的前向深度（米）。求完整直径的像素数。",
            inputError(v) {
                if (v.width <= 0 || v.d < 0) return '视口宽度应为正，直径不能为负。';
                if (v.fov <= 0 || v.fov >= 180) return '水平全视场角必须大于 0° 且小于 180°。';
                if (v.z <= 0) return '本题只计算相机前方的物体，深度 z 必须为正。';
            },
            starter: "width * d / (2 * Math.tan(fov * Math.PI / 360))",
            solution: "width * d / (2 * Math.tan(fov * Math.PI / 360) * z)",
            hint: "先用半视场角算焦距，再乘相似三角形给出的 d/z。",
            cases: [
                ["标准镜头", { width: 300, fov: 90, d: 1, z: 3 }, 50],
                ["一米深度", { width: 600, fov: 90, d: 0.5, z: 1 }, 150],
                ["收窄视场", { width: 800, fov: 60, d: 2, z: 4 }, 200 * Math.sqrt(3)],
                ["零直径", { width: 1280, fov: 80, d: 0, z: 5 }, 0],
                ["更远更小", { width: 1920, fov: 90, d: 0.25, z: 20 }, 12]
            ]
        },
        formula: "f = W / (2 tan(α/2))，屏幕横坐标 = W/2 + f X/Z"
    });

    // 四元数按 (x,y,z,w) 排列。先绕 Y 轴转向，再绕机身局部 X 轴抬头。
    function attitude(yaw, pitch) {
        const a = radians(yaw) / 2;
        const b = radians(pitch) / 2;
        const cy = Math.cos(a);
        const sy = Math.sin(a);
        const cp = Math.cos(b);
        const sp = Math.sin(b);
        return [-cy * sp, sy * cp, sy * sp, cy * cp];
    }

    function routeTo(goal, shortest) {
        const start = [0, 0, 0, 1];
        let end = goal;
        // 起点为单位姿态，与目标的四维点积等于目标的 w。
        if (shortest && goal[3] < 0) {
            end = [-goal[0], -goal[1], -goal[2], -goal[3]];
        }
        const dot = clamp(end[3], -1, 1);
        const arc = Math.acos(dot);
        const sinArc = Math.sin(arc);

        function sample(t) {
            if (t <= 0) return start;
            if (t >= 1) return end;
            if (dot > 1 - 1e-12) return start;
            if (dot < -1 + 1e-12) {
                // 未校正的两个端点正好相反时，选定绕 +Y 一整圈作为演示。
                return attitude(360 * t, 0);
            }
            const a = Math.sin((1 - t) * arc) / sinArc;
            const b = Math.sin(t * arc) / sinArc;
            return [end[0] * b, end[1] * b, end[2] * b, a + end[3] * b];
        }

        return { length: degrees(2 * arc), sample };
    }

    function dot3(a, b) {
        return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    }

    function cross3(a, b) {
        return [
            a[1] * b[2] - a[2] * b[1],
            a[2] * b[0] - a[0] * b[2],
            a[0] * b[1] - a[1] * b[0]
        ];
    }

    function unit3(v) {
        const n = Math.hypot(...v);
        return [v[0] / n, v[1] / n, v[2] / n];
    }

    function rotate3(q, v) {
        // 单位四元数作用于空间向量，等价于 q (v,0) q⁻¹ 的向量部分。
        const cross = cross3(q, v);
        const twice = cross3(q, cross);
        const result = [];
        for (let i = 0; i < 3; i++) {
            result.push(v[i] + 2 * (q[3] * cross[i] + twice[i]));
        }
        return result;
    }

    const cameraNormal = unit3([4, 3.6, 6]);
    const viewRight = unit3(cross3([0, 1, 0], cameraNormal));
    const viewUp = cross3(cameraNormal, viewRight);

    function projectBox(centerX, v) {
        const pixelsPerUnit = 574 / (8 - dot3(v, cameraNormal));
        const x = centerX + pixelsPerUnit * dot3(v, viewRight);
        const y = 209 - pixelsPerUnit * dot3(v, viewUp);
        return [x, y];
    }

    // 面板和镜片也贴在三维表面上，让俯仰与前后方向能从不同侧面辨认出来。
    function drawProbePanel(p, face) {
        const { surface, axis, sign, lens } = face;
        function plate(a, b, width, height, fill) {
            p.poly([
                surface(a, b), surface(a + width, b),
                surface(a + width, b + height), surface(a, b + height)
            ], fill);
        }

        if (lens) {
            if (axis === 2 && sign > 0) {
                const glass = [];
                for (let j = 0; j < 24; j++) {
                    const angle = j * Math.PI / 12;
                    glass.push(surface(0.5 + 0.38 * Math.cos(angle), 0.5 + 0.38 * Math.sin(angle)));
                }
                p.poly(glass, "#0a284c", white, 1);
                plate(0.27, 0.54, 0.19, 0.15, "#a1faff");
            }
            return;
        }

        plate(0.08, 0.08, 0.84, 0.84, "#061b3d33");
        if (axis === 0) {
            for (let j = 0; j < 3; j++) {
                plate(0.23, 0.2 + j * 0.16, 0.54, 0.075, "#122a4b");
            }
            plate(0.23, 0.74, 0.54, 0.04, blue);
        } else if (axis === 1) {
            p.poly([
                surface(0.24, 0.24), surface(0.5, 0.5), surface(0.24, 0.76),
                surface(0.47, 0.76), surface(0.74, 0.5), surface(0.47, 0.24)
            ], white + "bf");
        } else if (sign < 0) {
            for (let j = 0; j < 3; j++) {
                plate(0.24 + j * 0.2, 0.27, 0.12, 0.46, "#261f3f");
                plate(0.27 + j * 0.2, 0.32, 0.06, 0.36, violet);
            }
        } else {
            plate(0.14, 0.16, 0.72, 0.045, mint);
            plate(0.14, 0.795, 0.72, 0.045, mint);
        }
    }

    function drawProbe(p, x, route, progress, color) {
        const q = route.sample(progress);

        function projectLocal(point) {
            return projectBox(x, rotate3(q, point));
        }

        function nose(t) {
            return projectBox(x, rotate3(route.sample(t), [0, 0, 1.72]));
        }

        const arc = [];
        const visited = [];
        for (let i = 0; i <= 90; i++) {
            const t = i / 90;
            const point = nose(t);
            arc.push(point);
            if (t < progress) {
                visited.push(point);
            }
        }
        visited.push(nose(progress));
        p.path(arc, color + "ad", 2, [4, 6]);
        p.path(visited, color, 3.5);
        p.circle(arc[0], 4, white);

        // 每个凸盒只保留朝向相机的面。镜筒与机身以 z = 0.73 为分界。
        function boxFaces(lo, hi, palette, lens) {
            const faces = [];
            for (let axis = 0; axis < 3; axis++) {
                const sideA = (axis + 1) % 3;
                const sideB = (axis + 2) % 3;
                for (const sign of [-1, 1]) {
                    const normal = [0, 0, 0];
                    normal[axis] = sign;
                    const facing = rotate3(q, normal);
                    const fixed = sign > 0 ? hi[axis] : lo[axis];
                    if (dot3(cameraNormal, facing) * 8 <= sign * fixed) {
                        continue;
                    }

                    function surface(a, b) {
                        const corner = [0, 0, 0];
                        corner[axis] = fixed;
                        corner[sideA] = lo[sideA] + a * (hi[sideA] - lo[sideA]);
                        corner[sideB] = lo[sideB] + b * (hi[sideB] - lo[sideB]);
                        return projectLocal(corner);
                    }
                    const corners = [surface(0, 0), surface(1, 0), surface(1, 1), surface(0, 1)];
                    const fill = palette[axis][sign > 0 ? 1 : 0];
                    faces.push({ corners, fill, surface, axis, sign, lens });
                }
            }
            return faces;
        }

        const body = boxFaces([-0.77, -0.68, -0.73], [0.77, 0.68, 0.73], [
            ["#274777", "#4263a6"], ["#132745", "#729acb"], ["#433161", "#207b83"]
        ], false);
        const lens = boxFaces([-0.26, -0.26, 0.73], [0.26, 0.26, 1.28], [
            ["#273952", "#2c4e63"], ["#1c2d4e", "#4e7298"], ["#132745", color]
        ], true);

        const cameraZ = 8 * dot3(cameraNormal, rotate3(q, [0, 0, 1]));
        const faces = cameraZ > 0.73 ? body.concat(lens) : lens.concat(body);
        for (const face of faces) {
            p.poly(face.corners, face.fill, "#c0d7fc", 1.6);
            drawProbePanel(p, face);
        }

        const tip = nose(progress);
        const front = projectLocal([0, 0, 1.28]);
        p.line(front, tip, color, 2, [3, 3]);
        p.circle(tip, 5.5, color, "#0b1426", 1.6);
        p.circle(arc[arc.length - 1], 10.5, empty, violet, 2.5);
    }

    function drawAttitude(p, s, r) {
        p.line([360, 16], [360, 365], blue + "55", 1.5);
        p.label([179, 24], "原始端点", gold, "center", 21);
        p.label([541, 24], "最短弧", mint, "center", 21);
        p.label([179, 61], `总转角 ${number(r.raw.length, 1)}°`, white);
        p.label([541, 61], `总转角 ${number(r.short.length, 1)}°`, white);
        drawProbe(p, 179, r.raw, r.t, gold);
        drawProbe(p, 541, r.short, r.t, mint);
        p.label([179, 358], `已转 ${number(r.rawTurn, 1)}°`, gold);
        p.label([541, 358], `已转 ${number(r.shortTurn, 1)}°`, mint);
        p.line([75, 397], [645, 397], blue + "55", 4);
        p.line([75, 397], [75 + r.t * 570, 397], mint, 4);
        for (const x of [75, 217.5, 360, 502.5, 645]) {
            p.line([x, 391], [x, 403], white, 1.5);
        }
        p.handle([75 + r.t * 570, 397], mint);
        p.label([32, 397], "0%", white, "center", 16);
        p.label([686, 397], "100%", white, "center", 16);
        p.label([360, 429], "实点为镜头朝向    紫圈为目标", violet, "center", 16);
    }

    registerLesson({
        id: 7,
        name: "四元数与球面插值",
        title: "镜头转向 300°，为何只需转 60°？",
        intro: "立方探测器起初朝 +Z 看，+Y 向上。让它先绕 Y 轴偏航，再绕自身横轴抬头。两条路径都到达指定姿态，怎样让镜头匀速走较短的那条？",
        concept: "Quaternion · Shortest Arc · Spherical Linear Interpolation · SLERP",
        scene: "grid",
        controls: [
            ["yaw", "目标偏航", 0, 360, 5, 300, "°"],
            ["pitch", "目标仰角", -60, 60, 5, 0, "°"],
            ["progress", "转动进度", 0, 100, 1, 45, "%"]
        ],
        presets: [
            ["跨过零度", { yaw: 300, pitch: 0, progress: 50 }],
            ["抬头转身", { yaw: 255, pitch: 50, progress: 40 }],
            ["一整圈", { yaw: 360, pitch: 0, progress: 50 }]
        ],
        instruction: "拖动下方时间轴或播放，比较两侧镜头走过的角度。",
        predict: "目标偏航 300°、仰角 0°。进度到 50% 时，两侧镜头各转了多少度？此时它们是否朝向同一方向？",
        trials: [['转到 50%', { progress: 50 }], ['转到 100%', { progress: 100 }]],
        observe(r) {
          return '左 ' + MathLab.format(r.rawTurn) + '° · 右 ' + MathLab.format(r.shortTurn) + '°';
        },
        explain: "左侧绕 +Y 转了 150°，右侧向反方向转了 30°。两个朝向相差 180°，此刻正好背对背。进度到 100% 时它们才再次重合。",
        play: "progress",
        duration: 5500,
        drag(s, x) {
            return { progress: 100 * (x - 75) / 570 };
        },
        compute(s) {
            const t = s.progress / 100;
            const goal = attitude(s.yaw, s.pitch);
            const dot = goal[3];
            const raw = routeTo(goal, false);
            const short = routeTo(goal, true);
            const rawTurn = raw.length * t;
            const shortTurn = short.length * t;
            const saved = raw.length - short.length;

            let verdict = "点积为正，给定端点已经选中短弧，两侧路径相同。";
            if (dot < -1 + 1e-12) {
                verdict = "端点正好互为相反数，描述同一姿态。左侧按约定绕 +Y 转一圈，右侧保持原地。";
            } else if (Math.abs(dot) < 1e-12) {
                verdict = "点积为零，左右两种转向都需要 180°。这里保留原始端点来打破平局。";
            } else if (dot < 0) {
                verdict = `原始端点的点积为负。把目标四元数整体变号，最终姿态相同，完整路程少转 ${number(saved, 1)}°。`;
            } else if (dot > 1 - 1e-12) {
                verdict = "两个端点完全一致，镜头已经处于目标姿态。此时直接返回起点就能避开除以零。";
            }
            return {
                raw, short, t, dot, rawTurn, shortTurn, saved, goal,
                stats: [["端点点积", number(dot, 4)], ["短弧总转角", number(short.length, 1) + "°"], ["全程少转", number(saved, 1) + "°"]],
                calculation: `d = cos(${number(s.yaw / 2)}°) × cos(${number(s.pitch / 2)}°) ≈ ${number(dot, 4)}
最短转角 = 2 acos(|d|) ≈ ${number(short.length, 2)}°
已转 = ${number(t)} × ${number(short.length, 2)}° ≈ ${number(shortTurn, 2)}°`,
                verdict
            };
        },
        draw: drawAttitude,
        lecture: [
            {
                title: "真正要插值的量是姿态",
                body: [
                    "从 0° 转到 300°，反过来转 60° 就能到达。只在地面转身时，包裹一次角度就能解决。现在探测器还要抬头和侧倾。转动顺序会影响结果，分别取三个角的平均值，也很难保证整个机身匀速转动。",
                    "把起点和终点视作两个完整的**姿态**。我们希望沿一根固定的空间轴，用最小的实际转角到达目标。这里采用右手坐标系，初始镜头朝 +Z，正偏航让它转向 +X，正仰角则让它抬头。紫圈标出最终朝向，整块机身也随镜头一起转。"
                ]
            },
            {
                title: "一个姿态有两个等价的写法",
                body: [
                    "用单位轴 n 和转角 φ 表示一次转动。**单位四元数**把轴乘上半角的正弦，存入前三个分量，最后一位放半角的余弦。由正弦平方加余弦平方等于 1，这四个数构成四维空间里的单位点。",
                    "把三维向量 v 扩成 (v, 0)，旋转可写作 q (v, 0) q⁻¹。把 q 的四项一起取反，逆也一起变号，两个负号相消。因此 q 和 −q 描述同一个旋转。多转一整圈，半角增加 π，四个分量恰好一起变号。"
                ],
                math: "q = (n sin(φ/2), cos(φ/2))\n前一项是三维向量，后一项是标量"
            },
            {
                title: "点积决定取哪一个代表",
                body: [
                    "设 A、B 是单位四元数，点积 d 是它们在四维单位球面上夹角的余弦。若 d 为负，夹角超过 90°，改用 −B 就能把夹角缩小。若 d 等于零，两种选择都要在真实空间转 180°。",
                    "四维夹角记作 ω。四元数存的是半角，所以真实空间的短转角为 2ω。只对某一个分量取反会改变目标姿态，变号时必须四项一起处理。"
                ],
                math: "ω = acos(|A · B|)\n最短实际转角 = 2ω"
            },
            {
                title: "球面线性插值怎样保证匀速",
                body: [
                    "球面线性插值简称 **Slerp**。想象把球心、A 和选好的目标 B′ 放进一张平面图。我们要在单位圆上沿弧线前进，在进度 t 时恰好走过 tω。直接沿弦取中点以外的位置再归一化，通常不能保证角度与进度成正比。",
                    "试着把进度依次设为 25%、50%、75%。每段走过的角度相同，但朝向标记在屏幕上的三段路程可能相差很大。前一课的透视投影会压缩远处的轨迹，读数比屏幕上的弧长更可靠。"
                ]
            }
        ],
        derivation: [
            {
                title: "半角从哪里来",
                body: [
                    "把四元数写成向量和标量组成的一对 (u, w)。乘积也由向量 V 和标量 h 组成。对单位四元数，逆为 (−u, w)。取绕 Y 轴的 q = ((0, s, 0), c)，其中 s = sin β、c = cos β。让它作用在前向 v = (0, 0, 1) 上。",
                    "左乘一次后，向量部分是 (s, 0, c)。再右乘逆，结果里出现正弦和余弦的二倍角公式。实际转动了 2β，所以要得到转角 φ，就应把 β 取为 φ/2。"
                ],
                math: "(u, w)(v, k) = (V, h)\nV = w v + k u + u × v\nh = w k − u · v\n\nq (v, 0) q⁻¹ 的向量部分\n= (2sc, 0, c² − s²)\n= (sin 2β, 0, cos 2β)"
            },
            {
                title: "从圆上的两根轴推出正弦权重",
                body: [
                    "第一根单位轴取 A。把 B′ 沿 A 的投影减掉，剩余向量的长度是 sin ω，除以长度便得到垂直的第二根单位轴 E。用圆的参数方程写出 Q，再代回 E，合并 A 的系数。"
                ],
                math: "E = (B′ − A cos ω) / sin ω\nQ = A cos(tω) + E sin(tω)\n  = A sin((1−t)ω)/sin ω + B′ sin(tω)/sin ω"
            },
            {
                title: "把 300° 化成反向 60°",
                body: [
                    "起点 A 为 (0, 0, 0, 1)，目标只绕 Y 轴转 300°，它的半角是 150°。点积等于最后一项 −√3/2，故选 −B。四维夹角从 150° 缩到 30°，真实转角从 300° 缩到 60°。"
                ],
                math: "B  = (0,  1/2, 0, −√3/2)\nB′ = (0, −1/2, 0,  √3/2)\n进度 1/2 时，最短路径转过 30°"
            }
        ],
        transfer: [
            {
                title: "什么时候要保留一整圈",
                body: [
                    "镜头锁定通常选短弧。若技能动画指定翻滚一整圈，起止姿态相同，单靠短弧无法表达圈数。应显式保存累计角度或插入足够多的中间姿态。左图的整圈是人为选定的演示路径，互为相反数的端点本身无法确定旋转轴。",
                    "工程中先归一化输入，点积因舍入略超范围时要截回合法区间。两端极近时 sin ω 也很小，可以改用归一化线性插值。固定总时长时，保留起始姿态，用累计时间求 t。"
                ]
            }
        ],
        snippet: `type Q = [number, number, number, number]

// a、b 已归一化，t 在 [0, 1] 内。
function shortestSlerp(a: Q, b: Q, t: number): Q {
    let d = 0;
    for (let i = 0; i < 4; i++) {
        d += a[i] * b[i];
    }
    let goal = b;
    if (d < 0) {
        goal = [-b[0], -b[1], -b[2], -b[3]];
        d = -d;
    }
    d = Math.min(1, d);
    let left = 1 - t;
    let right = t;
    if (d < 0.9995) {
        const omega = Math.acos(d);
        const denominator = Math.sin(omega);
        left = Math.sin((1 - t) * omega) / denominator;
        right = Math.sin(t * omega) / denominator;
    }
    const q: Q = [0, 0, 0, 0];
    for (let i = 0; i < 4; i++) {
        q[i] = left * a[i] + right * goal[i];
    }
    const length = Math.hypot(...q);
    return [q[0] / length, q[1] / length, q[2] / length, q[3] / length];
}`,
        bridge: "镜头转动时，地面的格纹也跟着改变形状。下一课观察一个三角形，找出贴图在斜面上滑动的原因。",
        task: {
            goal: "让两条路径的总转角相差 180°（误差 ≤ 0.2°），同时让短弧已转 45°（误差 ≤ 0.5°）。",
            hint: "仰角归零，选一条超过 180° 的原始路径。此时长短路径加起来是 360°，再根据短弧总长设进度。",
            reference: { yaw: 270, pitch: 0, progress: 50 },
            check(s, r) {
                return Math.abs(r.saved - 180) <= 0.2 && Math.abs(r.shortTurn - 45) <= 0.5;
            },
            feedback(s, r) {
                if (r.saved < 179.8) {
                    return `两条路径只差 ${number(r.saved, 2)}°。试着增加偏航，仰角较大时可向零调整。`;
                }
                if (r.saved > 180.2) {
                    return `两条路径相差 ${number(r.saved, 2)}°，差值偏大。先把偏航往 180° 调。`;
                }
                return `总角度差达标了。短弧一共 ${number(r.short.length, 2)}°，用 45 除以它来求进度。`;
            },
            success: "相同的目标姿态可以对应不同长度的转动。你还用短弧的总角度反求了准确的时间进度。"
        },
        quiz: {
            question: "动画师要求探测器绕 Y 轴完整转一圈，交给你两个完全相同的起止姿态。怎样保证演出正确？",
            choices: [
                ["另存旋转轴和累计角度，按时间计算姿态", "两个端点只保留姿态。明确旋转轴和总角度后，任意进度都能重建正确的转动。"],
                ["把目标四元数取反，再做最短弧插值", "取反后仍是同一姿态。短弧校正会再次变号，得到的总转角依然为零。"],
                ["加长插值时间，让镜头转得慢一点", "延长时间只会改变转速，无法把零路程变成一整圈。试试整圈预设的右图。"]
            ],
            answer: 0
        },
        repair: {
            title: "修复绕远路的转角计算",
            prompt: "d 是两个单位四元数的点积，舍入可能让它略超出 [−1, 1]。返回最短实际转角，单位为度，范围为 [0, 180]。",
            inputError(v) {
                if (Math.abs(v.d) > 1.000001) return '单位四元数的点积在 [−1, 1] 内，这里允许最多 0.000001 的舍入偏差。';
            },
            starter: "2 * Math.acos(Math.min(1, Math.max(-1, d))) * 180 / Math.PI",
            solution: "2 * Math.acos(Math.min(1, Math.abs(d))) * 180 / Math.PI",
            hint: "同一个目标姿态可选 B 或 −B。取两个点积中较大的一个，再处理舍入误差。",
            cases: [
                ["端点需变号", { d: -0.5 }, 120],
                ["已经是短弧", { d: 0.5 }, 120],
                ["恰好半圈", { d: 0 }, 180],
                ["相反数同姿态", { d: -1 }, 0],
                ["正向舍入", { d: 1.0000001 }, 0],
                ["负向舍入", { d: -1.0000001 }, 0]
            ]
        },
        formula: "最短转角 = 2 acos(|A · B|)，A、B 为单位四元数"
    });

    // 三角形的屏幕顶点保持不变，只让远端 C 沿投影视线改变深度。
    const triangleBase = 349;
    const triangleHeight = 257;
    const triangleWidth = 296;

    function triangleView(centerX) {
        const ax = centerX - triangleWidth / 2;
        const bx = centerX + triangleWidth / 2;
        const cx = centerX + 26;

        function point(b, c) {
            return [
                ax + (bx - ax) * b + (cx - ax) * c,
                triangleBase - triangleHeight * c
            ];
        }

        function readPoint(x, y, previous) {
            const c = clamp((triangleBase - y) / triangleHeight, 0, 1);
            if (c >= 1 - 1e-9) {
                // 顶点没有横向宽度，保留上一次的行内比例供离开顶点时使用。
                return { height: 100, along: previous };
            }
            const left = ax + (cx - ax) * c;
            const width = triangleWidth * (1 - c);
            return { height: c * 100, along: 100 * (x - left) / width };
        }

        return { point, readPoint, ax, bx, cx };
    }

    const linearView = triangleView(180);
    const perspectiveView = triangleView(540);

    function drawTriangle(p, view, depth, color, r, u, v) {
        const a = view.point(0, 0);
        const b = view.point(1, 0);
        const c = view.point(0, 1);
        const point = view.point(r.b, r.c);
        const centerX = (a[0] + b[0]) / 2;

        // 从纹理格点正向投影。仿射对照组取 depth = 1，右侧使用真实的 wC。
        function fromUV(uvX, uvY) {
            const w = 1 - uvY + uvY * depth;
            return view.point(uvX / w, uvY * depth / w);
        }

        const n = 8;
        for (let j = 0; j < n; j++) {
            for (let i = 0; i + j < n; i++) {
                const corners = [
                    fromUV(i / n, j / n),
                    fromUV((i + 1) / n, j / n)
                ];
                if (i + j < n - 1) {
                    corners.push(fromUV((i + 1) / n, (j + 1) / n));
                }
                corners.push(fromUV(i / n, (j + 1) / n));
                const shade = (i + j) % 2 === 0 ? "#26587b" : "#112b4c";
                p.poly(corners, shade, "#6492b4", 0.85);
            }
        }

        p.poly([a, b, c], empty, color, 2.3);
        p.line(fromUV(0, 0.5), fromUV(0.5, 0.5), gold, 4);
        p.line(view.point(0, r.c), view.point(1 - r.c, r.c), white, 1.8, [4, 5]);
        for (const vertex of [a, b, c]) {
            p.line(vertex, point, white + "90", 1.25, [5, 5]);
            p.circle(vertex, 4, white);
        }
        p.handle(point, color);
        p.label([view.cx, 58], `C   w = ${number(r.depth)}`, violet, "center", 17);
        p.label([view.ax, 380], "A", white, "center", 17);
        p.label([view.bx, 380], "B", white, "center", 17);
        p.label([centerX, 380], `UV (${number(u, 3)}, ${number(v, 3)})`, color, "center", 19);
    }

    registerLesson({
        id: 8,
        name: "重心坐标与纹理",
        title: "地砖贴到斜坡上，格纹为何会滑动？",
        intro: "左右两块三角形在屏幕上完全相同。近端 A、B 深度都为 1 米，远端 C 可以沿视线后退。一个像素应该读到纹理的哪个位置？",
        concept: "Barycentric Coordinates · Perspective-Correct Interpolation · UV Mapping",
        scene: "grid",
        controls: [
            ["height", "从底边到顶点", 0, 100, 1, 50, "%"],
            ["along", "行内从左到右", 0, 100, 1, 50, "%"],
            ["depth", "远端深度 wC", 1, 6, 0.1, 4, "m"]
        ],
        presets: [
            ["平行像面", { height: 50, along: 50, depth: 1 }],
            ["远端后退", { height: 50, along: 50, depth: 4 }],
            ["落在底边", { height: 0, along: 50, depth: 4 }]
        ],
        instruction: "拖动任一三角形内的光标，再改变深度，观察橙色中线。",
        predict: "点在屏幕半高、该行正中。远端深度从 1 变成 4 米，点在原纹理中的纵坐标 v 仍是 0.5 吗？",
        trials: [['深度 1 米', { depth: 1 }], ['深度 4 米', { depth: 4 }]],
        observe(r) {
          return '纹理 v = ' + MathLab.format(r.v);
        },
        explain: "屏幕权重仍是 (0.25, 0.25, 0.5)。各自除以深度得到 (0.25, 0.25, 0.125)，再除以总和 0.625。远端只占 0.2，所以正确的 v 为 0.2。",
        play: "depth",
        duration: 6300,
        drag(s, x, y) {
            const view = x < 360 ? linearView : perspectiveView;
            return view.readPoint(x, y, s.along);
        },
        compute(s) {
            const c = s.height / 100;
            const b = (1 - c) * s.along / 100;
            const a = (1 - c) * (1 - s.along / 100);
            const k = a + b + c / s.depth;
            const u = b / k;
            const v = c / s.depth / k;
            const midline = s.depth / (1 + s.depth);
            let verdict = `橙线代表纹理中线 v = 0.5。透视校正后，它在屏幕高度的 ${number(midline * 100, 1)}% 处，远端格子更密。`;
            if (s.depth === 1) {
                verdict = "三个顶点深度相同，三份权重都除以相同的数，归一化后恢复原值。两幅格纹完全重合。";
            } else if (c === 1) {
                verdict = "顶点 C 的屏幕权重为 1，其余两个为 0。两种方法都读到 (0, 1)，此处没有可调的行内宽度。";
            } else if (c === 0) {
                verdict = "采样点在底边，远端 C 的权重为 0。只用等深的 A 和 B，就能算出正确的纹理坐标。";
            }
            return {
                a, b, c, u, v, k, midline, depth: s.depth,
                stats: [["屏幕权重 A", number(a, 4)], ["屏幕权重 B", number(b, 4)], ["屏幕权重 C", number(c, 4)]],
                calculation: `K = ${number(a, 4)} + ${number(b, 4)} + ${number(c)} / ${number(s.depth)} ≈ ${number(k, 4)}
u = ${number(b, 4)} / K ≈ ${number(u, 4)}
v = (${number(c)} / ${number(s.depth)}) / K ≈ ${number(v, 4)}`,
                verdict
            };
        },
        draw(p, s, r) {
            p.line([360, 15], [360, 404], blue + "4d", 1.5);
            p.label([180, 22], "屏幕线性插值", blue, "center", 21);
            p.label([540, 22], "透视正确插值", mint, "center", 21);
            drawTriangle(p, linearView, 1, blue, r, r.b, r.c);
            drawTriangle(p, perspectiveView, s.depth, mint, r, r.u, r.v);
            p.label([360, 423], "橙线为纹理中线 v = 0.5    底边 wA = wB = 1", gold, "center", 17);
        },
        lecture: [
            {
                title: "一个像素落在三角形的什么位置",
                body: [
                    "客户端把地面拆成三角形，每个顶点都带着要贴的图片上的位置。这两个坐标通常叫 **UV**。本例把图片左下角定为 (0, 0)，向右是 u 增大，向上是 v 增大。三角形 A、B、C 分别取 (0, 0)、(1, 0)、(0, 1)。",
                    "显卡把投影后的三角形变成一批像素采样点，这一步叫**光栅化**。顶点已经知道该读图片的哪里。对于它们中间的点 P，先要弄清每个顶点该贡献多少。"
                ]
            },
            {
                title: "面积给出三份权重",
                body: [
                    "把 P 连到三个顶点，得到三个小三角形。与 A 相对的小三角形 PBC 占总面积的比例，就是 A 的权重 λA。沿 BC 移动时这块面积一直为零，走到 A 时它占满整个三角形。B、C 同理。",
                    "三份权重称为**重心坐标**。它们之和为 1，按权重把三个顶点相加就能还原 P。本例底边水平，PAB 和 CAB 共用底边 AB。面积等于底乘高的一半，算比例时底边长度和二分之一同时约掉，因此 λC 正好是从底边量起的高度比例。",
                    "沿着这条高度不变的横线，从 AC 走向 BC，A 的贡献逐渐转给 B。走完全行的比例为 r 时，剩余权重中有 r 归 B。"
                ],
                math: "λC = 高度比例\nλB = (1 − λC) r\nλA = (1 − λC) (1 − r)"
            },
            {
                title: "为什么直接拿屏幕权重会滑动",
                body: [
                    "左侧直接把 UV 按屏幕权重混合，得到 u = λB、v = λC。让 C 沿自己的视线远离相机，屏幕轮廓和权重都没有动，左边的格纹也丝毫不动。可现实里相同的地砖越远应当投影得越小。",
                    "第 6 课的齐次除法把每个顶点各自除以 w。这里沿用 w 等于正的前向深度的约定。先投影再混合会改变顶点间的比例，必须先恢复三维表面上的权重，才能读到粘在表面的纹理。"
                ]
            },
            {
                title: "每份权重先除深度，再归一化",
                body: [
                    "把每个屏幕权重除以它自己的 w，较远顶点对同一屏幕位置的贡献就变小了。此时三项之和通常不再是 1。把它们分别除以新总和 K，得到表面权重。三角形只有 B 的 u 为 1，只有 C 的 v 为 1，直接取对应权重便是 UV。"
                ],
                math: "K = λA/wA + λB/wB + λC/wC\nu = (λB/wB) / K\nv = (λC/wC) / K"
            }
        ],
        derivation: [
            {
                title: "给任意三角形算出屏幕权重",
                body: [
                    "取 A = (0, 0)、B = (4, 0)、C = (1, 4) 和采样点 P = (1.5, 2)。沿用第 4 课的二维叉积，得到的数值是有向面积的两倍。算比例时因子 2 约掉。求 B 的权重就用 P 替换 B，求 C 的权重同理。"
                ],
                math: "S = (B − A) × (C − A) = 16\nλB = [(P − A) × (C − A)] / S = 4/16\nλC = [(B − A) × (P − A)] / S = 8/16\nλA = 1 − λB − λC = 1/4"
            },
            {
                title: "从投影的正向公式倒推",
                body: [
                    "设三维表面上的权重为 μᵢ，顶点在裁剪空间中的横坐标为 Xᵢ，分母为 wᵢ。先在表面混合再投影，分子和分母都会按 μᵢ 加权。把分子中的 Xᵢ 改写成 wᵢ 乘它的投影坐标，就能读出屏幕权重。纵坐标的推导完全一样。"
                ],
                math: "W = Σ(μᵢ wᵢ)\nx = Σ(μᵢ Xᵢ) / W\n  = Σ[(μᵢ wᵢ/W) (Xᵢ/wᵢ)]\nλᵢ = μᵢ wᵢ / W\nμᵢ = (λᵢ/wᵢ) / Σ(λⱼ/wⱼ)"
            },
            {
                title: "纹理中线投影到了哪里",
                body: [
                    "令 wA = wB = 1，wC = 4。屏幕高度比 h 等于 λC，因而 v = (h/4) / (1 − h + h/4)。在 h 为 0.5 处，校正后的 v 只有 0.2。反过来，想读到纹理的一半，就令 v = 0.5。"
                ],
                math: "h/4 = 1 − h\n5h = 4，即 h = 0.8\n行内居中时 λ = (0.1, 0.1, 0.8)\nK = 0.4，UV = (0.25, 0.5)"
            }
        ],
        transfer: [
            {
                title: "排查贴图游动与边界错误",
                body: [
                    "常规图形管线通常已对浮点 UV 做透视正确插值。先检查着色器的插值方式，避免手算后又被校正一次。实现软件光栅器时，可以预存每个顶点的 1/w 和 UV/w，在像素处分别混合后相除。",
                    "对于任意屏幕三角形，用二维叉积算有向面积比，分子分母保持同一绕序。总面积接近零时三角形退化，应跳过。跨过相机近面的图元要先裁剪，本实验只处理正深度。"
                ]
            }
        ],
        snippet: `type Weights = [number, number, number]

function surfaceUV(lambda: Weights, w: Weights) {
    // 已裁剪的三角形，顶点 UV 分别为 (0,0)、(1,0)、(0,1)。
    if (w[0] <= 0 || w[1] <= 0 || w[2] <= 0) {
        return null;
    }
    const a = lambda[0] / w[0];
    const b = lambda[1] / w[1];
    const c = lambda[2] / w[2];
    const sum = a + b + c;
    return { u: b / sum, v: c / sum };
}`,
        bridge: "重心坐标让权重随位置变化。下一课把位置换成时间，用一层又一层的线性插值构造贝塞尔曲线。",
        task: {
            goal: "固定远端深度为 4 m，让右图校正后的 u 接近 0.25、v 接近 0.50，每项绝对误差均 ≤ 0.01。",
            hint: "先让光标落在右侧橙色中线上，锁定 v。沿着这条线移动，直到 A 与 B 的权重相等。",
            reference: { height: 80, along: 50, depth: 4 },
            check(s, r) {
                return s.depth === 4 && Math.abs(r.u - 0.25) <= 0.01 + 1e-9 && Math.abs(r.v - 0.5) <= 0.01 + 1e-9;
            },
            feedback(s, r) {
                if (s.depth !== 4) {
                    return "先把远端 C 的深度调到 4 米，这会移动纹理中线。";
                }
                if (r.v < 0.49 - 1e-9) {
                    return "当前 v 偏小。向顶点 C 移动，观察右侧橙线，不要停在左图的中线。";
                }
                if (r.v > 0.51 + 1e-9) {
                    return "当前 v 偏大。往底边移回一点，先对准右图的橙线。";
                }
                if (r.u < 0.25) {
                    return "纵坐标已达标。沿这一行向右移动，让 B 的权重增加。";
                }
                return "纵坐标已达标。沿这一行向左移动，让 B 的权重减少。";
            },
            success: "纹理中线投影在屏幕高度的 80% 处。你用深度恢复了正确的 UV。"
        },
        quiz: {
            question: "一个正对相机的三角形，三个顶点的 w 都等于 5。对内部任意像素，哪种说法成立？",
            choices: [
                ["校正后的 UV 会缩小到原来的 1/5", "每份权重先除以 5，但它们的新总和也等于 1/5。归一化时这个公因子会消失。"],
                ["两种插值方法结果一致", "三个分母相同，除深度后再归一化会还原每个屏幕权重。切到平行像面预设即可验证。"],
                ["只有三角形重心处两种结果一致", "任选一个靠近边的像素，例如权重 (0.7, 0.1, 0.2)，逐项除以 5 再归一化，仍得到原权重。"]
            ],
            answer: 1
        },
        repair: {
            title: "补上透视校正中丢失的归一化",
            prompt: "a、b、c 是 A、B、C 的屏幕重心权重，和为 1。wa、wb、wc 是正的裁剪空间 w。顶点的 v 分别为 0、0、1，返回透视正确的 v。",
            inputError(v) {
                if (Math.min(v.a, v.b, v.c) < 0) return '三角形内部和边上的重心权重不应为负。';
                if (Math.abs(v.a + v.b + v.c - 1) > 1e-6) return '三个屏幕权重 a、b、c 之和应为 1。';
                if (Math.min(v.wa, v.wb, v.wc) <= 0) return '三个顶点的 w 都要大于 0。';
            },
            starter: "c / wc",
            solution: "(c / wc) / (a / wa + b / wb + c / wc)",
            hint: "到达 C 时，无论 wc 是多少，v 都应为 1。先计算三项除以各自 w 之后的新总和。",
            cases: [
                ["远端后退", { a: 0.25, b: 0.25, c: 0.5, wa: 1, wb: 1, wc: 4 }, 0.2],
                ["远端顶点", { a: 0, b: 0, c: 1, wa: 1, wb: 1, wc: 5 }, 1],
                ["近端底边", { a: 0.5, b: 0.5, c: 0, wa: 1, wb: 2, wc: 4 }, 0],
                ["三个深度各异", { a: 0.6, b: 0.1, c: 0.3, wa: 2, wb: 1, wc: 3 }, 0.2],
                ["等深三角形", { a: 0.3, b: 0.1, c: 0.6, wa: 5, wb: 5, wc: 5 }, 0.6]
            ]
        },
        formula: "表面权重 μᵢ = (λᵢ / wᵢ) / Σ(λⱼ / wⱼ)"
    });
})();
