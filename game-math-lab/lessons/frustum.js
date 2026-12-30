(() => {
    "use strict";

    const mint = "#65e8c2";
    const gold = "#ffc66d";
    const blue = "#87baff";
    const red = "#ff8596";
    const violet = "#c6a3ff";
    const white = "#f2f7ff";

    // 摄像机在 XZ 平面的原点，视线朝 +Z。米制计算与画布坐标分离。
    const near = 2;
    const far = 8;
    const epsilon = 1e-9;
    const unit = 22.5;
    const eye = [262, 331];

    function screen(x, z) {
        return [eye[0] + x * unit, eye[1] - z * unit];
    }

    function number(value, places = 2) {
        if (Math.abs(value) < epsilon) return "0";
        if (Math.abs(value) < 0.005) return String(Number(value.toFixed(6)));
        return String(Number(value.toFixed(places)));
    }

    function signed(value) {
        if (Math.abs(value) < epsilon) return "0.00";
        const places = Math.abs(value) < 0.005 ? 5 : 2;
        if (value < 0) return "−" + Math.abs(value).toFixed(places);
        return "+" + value.toFixed(places);
    }

    function boundary(slope, extra) {
        // 将四个半空间各向外挪 extra 米。斜面法线没有归一化，截距也要按长度缩放。
        const nxz = Math.hypot(1, slope);
        const nearZ = near - extra;
        const farZ = far + extra;
        const nearX = slope * nearZ + extra * nxz;
        const farX = slope * farZ + extra * nxz;
        return [[-nearX, nearZ], [nearX, nearZ], [farX, farZ], [-farX, farZ]];
    }

    function planeTest(s, name, nx, nz, b) {
        const length = Math.hypot(nx, nz);
        const raw = nx * s.x + nz * s.z + b;
        const distance = raw / length;
        return { name, nx, nz, length, raw, distance, margin: distance + s.radius };
    }

    function nearestBoundaryPoint(s, corners) {
        let distance = Infinity;
        let point = null;
        for (let i = 0; i < corners.length; i++) {
            const a = corners[i];
            const b = corners[(i + 1) % corners.length];
            const dx = b[0] - a[0];
            const dz = b[1] - a[1];
            // 保留线段的有限端点，才能区分斜边与斜边延长线。
            const along = (s.x - a[0]) * dx + (s.z - a[1]) * dz;
            const t = Math.max(0, Math.min(1, along / (dx * dx + dz * dz)));
            const x = a[0] + t * dx;
            const z = a[1] + t * dz;
            const candidate = Math.hypot(x - s.x, z - s.z);
            if (candidate < distance) {
                distance = candidate;
                point = [x, z];
            }
        }
        return { distance, point };
    }

    function evaluate(s) {
        const k = s.half / far;
        const corners = boundary(k, 0);
        const outer = boundary(k, s.radius);
        const planes = [
            planeTest(s, "近", 0, 1, -near),
            planeTest(s, "远", 0, -1, far),
            planeTest(s, "左", 1, k, 0),
            planeTest(s, "右", -1, k, 0)
        ];
        let worst = planes[0];
        for (const plane of planes) {
            if (plane.margin < worst.margin) {
                worst = plane;
            }
        }

        const inside = worst.distance >= -epsilon;
        const culled = worst.margin < -epsilon;
        const contained = worst.distance >= s.radius - epsilon;
        let closest = { distance: 0, point: [s.x, s.z] };
        if (!inside) {
            closest = nearestBoundaryPoint(s, corners);
        }
        const gap = Math.max(0, closest.distance - s.radius);
        const intersects = gap <= epsilon;
        const tangent = !inside && Math.abs(closest.distance - s.radius) <= epsilon;
        const falsePositive = !culled && !intersects;

        let verdict;
        let relation;
        if (culled) {
            relation = "分离";
            verdict = `${worst.name}面余量小于零。整个包围圆都在这道边界外，可以安全剔除。`;
        } else if (falsePositive) {
            relation = "分离";
            verdict = `四面都放行了，但圆与视锥仍相隔 ${number(gap, 3)} m。圆心落在橙色尖角里，这是保守测试多留下的对象。`;
        } else if (tangent) {
            relation = "外切";
            verdict = "圆与视锥恰好接触。这里把边界算在视锥内，相切时仍需保留。";
        } else if (contained) {
            relation = "在内";
            verdict = "圆心到每个平面的有符号距离都不小于半径，整个包围圆都落在视锥内。";
        } else if (inside) {
            relation = "相交";
            verdict = "圆心在视锥内，部分包围圆越过了边界。逐面检查会保留它。";
        } else {
            relation = "相交";
            verdict = "只看圆心会错删这个对象。它的一部分仍伸进视锥，包围圆测试把它保留了下来。";
        }

        return {
            k, corners, outer, planes, worst, closest, inside, culled, contained,
            gap, intersects, tangent, falsePositive, relation, verdict,
            stats: [
                ["最小有符号距离", signed(worst.distance) + " m"],
                ["最小余量 d + r", signed(worst.margin) + " m"],
                ["圆与视锥间隙", number(gap, 3) + " m"]
            ],
            calculation: `${worst.name}面 d = ${number(worst.raw, 4)} / ${number(worst.length, 4)} ≈ ${number(worst.distance, 4)} m
d + r ≈ ${number(worst.distance, 4)} + ${number(s.radius)} ≈ ${number(worst.margin, 4)} m
圆心到视锥 D ≈ ${number(closest.distance, 4)} m`
        };
    }

    function screenPath(points) {
        const path = [];
        for (const [x, z] of points) {
            path.push(screen(x, z));
        }
        return path;
    }

    function roundedBoundary(r, radius) {
        // 圆与梯形相交时，圆心所在区域的外边界由四条平行线段与四段圆弧拼成。
        const outline = [];
        const pi = Math.PI;
        const a = Math.atan(r.k);
        const angles = [
            [pi + a, 1.5 * pi],
            [-0.5 * pi, -a],
            [-a, 0.5 * pi],
            [0.5 * pi, pi + a]
        ];
        for (let i = 0; i < 4; i++) {
            const [x, z] = r.corners[i];
            const [start, end] = angles[i];
            for (let j = 0; j <= 24; j++) {
                const theta = start + (end - start) * j / 24;
                outline.push(screen(x + radius * Math.cos(theta), z + radius * Math.sin(theta)));
            }
        }
        return outline;
    }

    function drawMap(p, s, r) {
        p.label([252, 26], "俯视  ·  每格 1 m     +X →     +Z ↑", white, "center", 19);
        p.poly([[47, 60], [477, 60], [477, 358], [47, 358]], "#101e31", blue + "3e", 1);
        for (let x = -9; x <= 9; x++) {
            p.line(screen(x, -1), screen(x, 12), blue + "26", 1);
        }
        for (let z = -1; z <= 12; z++) {
            p.line(screen(-9.5, z), screen(9.5, z), blue + "26", 1);
        }
        p.label([24, screen(0, far)[1]], "8 m", white, "center", 15);
        p.label([24, screen(0, near)[1]], "2 m", white, "center", 15);
        for (const z of [near, far]) {
            p.line(screen(-9.5, z), screen(9.5, z), blue + "80", 1.2, [3, 5]);
        }
        p.arrow(eye, screen(0, 11.4), white + "65", 1.5, [6, 6]);
        const points = screenPath(r.corners);

        // 逐面保留的尖角与精确相交的圆角之间存在差集。
        if (s.radius > 0) {
            const candidate = screenPath(r.outer);
            p.poly(candidate, gold + "55");
            const rounded = roundedBoundary(r, s.radius);
            p.poly(rounded, "#193759", blue, 2.7);
            candidate.push(candidate[0]);
            p.path(candidate, gold, 2, [6, 7]);
        }
        p.poly(points, "#144544", mint, 2.5);
        for (let z = near + 1; z < far; z++) {
            p.line(screen(-z * r.k, z), screen(z * r.k, z), mint + "26", 1);
        }
        for (let x = -5; x <= 5; x++) {
            const from = Math.max(near, Math.abs(x) / r.k);
            if (from < far) {
                p.line(screen(x, from), screen(x, far), mint + "26", 1);
            }
        }

        // 各面的中点和短箭头把向内法线与右侧同一行的余量对应起来。
        const edges = [[0, 1], [2, 3], [3, 0], [1, 2]];
        for (let i = 0; i < edges.length; i++) {
            const [a, b] = edges[i];
            const plane = r.planes[i];
            let tone = mint;
            if (plane.margin < -epsilon) {
                tone = red;
            } else if (plane.distance < -epsilon) {
                tone = gold;
            }
            p.line(points[a], points[b], tone, 2.5);
            const x = (points[a][0] + points[b][0]) / 2;
            const y = (points[a][1] + points[b][1]) / 2;
            const dx = 20 * plane.nx / plane.length;
            const dy = -20 * plane.nz / plane.length;
            p.arrow([x, y], [x + dx, y + dy], tone, 2.1);
        }

        for (const index of [0, 1]) {
            p.line(eye, points[index], mint + "b5", 1.8, [4, 4]);
        }
        p.poly([[248, 326], [276, 326], [269, 339], [255, 339]], "#2a5584", blue, 1.6);
        p.poly([[242, 338], [282, 338], [282, 354], [242, 354]], "#182e50", blue, 1.6);
        p.circle([273, 346], 2.4, mint);
        p.line([248, 346], [260, 346], blue, 2);

        const center = screen(s.x, s.z);
        const radius = s.radius * unit;
        let color = mint;
        if (r.culled) {
            color = red;
        } else if (r.falsePositive) {
            color = gold;
        }
        if (radius > 0) {
            p.circle(center, radius, color + "35", color, 2.6);
            if (radius >= 10) {
                p.sprite("slime", [center[0], center[1] + radius * 0.57], radius / 35);
            }
        }
        if (!r.inside) {
            const nearest = screen(...r.closest.point);
            p.line(center, nearest, white, 1.8, [4, 4]);
            if (!r.intersects) {
                const along = s.radius / r.closest.distance;
                const rim = [
                    center[0] + along * (nearest[0] - center[0]),
                    center[1] + along * (nearest[1] - center[1])
                ];
                p.line(rim, nearest, violet, 3.5);
            }
            p.circle(nearest, 3.7, white, "#132234", 1.4);
        }
        const markerSize = radius >= 10 ? 2.8 : 4.5;
        p.circle(center, markerSize, white, "#122135", 1.4);

        p.line([24, 387], [55, 387], mint, 3);
        p.label([91, 387], "视锥", mint, "center", 17);
        p.line([145, 387], [176, 387], blue, 3);
        p.label([233, 387], "相交范围", blue, "center", 17);
        p.line([304, 387], [335, 387], gold, 2.5, [6, 4]);
        p.label([394, 387], "保留范围", gold, "center", 17);
        const legend = s.radius > 0 ? "蓝线和橙线按圆心位置划分" : "半径为零，三条边界重合";
        p.label([249, 422], legend, white, "center", 17);
    }

    function drawReadings(p, r) {
        p.line([489, 15], [489, 432], blue + "55", 1.5);
        p.label([605, 26], "平面测试  ·  米", white, "center", 20);
        const ctx = p.ctx;
        ctx.save();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = '600 17px "Segoe UI","Microsoft YaHei",sans-serif';
        ctx.fillStyle = blue;
        ctx.fillText("面", 522, 76);
        ctx.fillText("d", 585, 76);
        ctx.fillText("d + r", 669, 76);

        for (let i = 0; i < r.planes.length; i++) {
            const plane = r.planes[i];
            const y = 115 + i * 36;
            let color = mint;
            if (plane.margin < -epsilon) {
                color = red;
            } else if (plane.distance < -epsilon) {
                color = gold;
            }
            if (Math.abs(plane.margin - r.worst.margin) < epsilon) {
                ctx.fillStyle = color + "19";
                ctx.fillRect(499, y - 16, 211, 32);
            }
            ctx.font = '600 17px "Segoe UI","Microsoft YaHei",sans-serif';
            ctx.fillStyle = white;
            ctx.fillText(plane.name, 522, y);
            ctx.font = '600 18px "Consolas",monospace';
            ctx.fillStyle = plane.distance < -epsilon ? gold : white;
            ctx.fillText(signed(plane.distance), 585, y);
            ctx.fillStyle = color;
            ctx.fillText(signed(plane.margin), 669, y, 70);
        }
        ctx.restore();

        p.line([499, 251], [710, 251], blue + "55", 1.5);
        const pointStatus = r.inside ? "在内" : "在外";
        const candidateStatus = r.culled ? "剔除" : "保留";
        const pointColor = r.inside ? mint : gold;
        const candidateColor = r.culled ? red : mint;
        let exactColor = mint;
        if (r.falsePositive) {
            exactColor = gold;
        } else if (r.culled) {
            exactColor = red;
        }
        p.label([502, 279], "只看圆心", white, "left", 17);
        p.label([674, 279], pointStatus, pointColor);
        p.label([502, 322], "逐面检查", white, "left", 17);
        p.label([674, 322], candidateStatus, candidateColor);
        p.label([502, 365], "精确求交", white, "left", 17);
        p.label([674, 365], r.relation, exactColor);
        p.label([605, 419], `间隙 ${number(r.gap, 3)} m`, violet, "center", 18);
    }

    registerLesson({
        id: 22,
        name: "视锥与包围体剔除",
        title: "怪物中心出了画面，就能不画了吗？",
        intro: "镜头朝 +Z 看，近面在 2 米，远面在 8 米。俯视图里用一个圆包住模型。怎样尽早跳过画面外的对象，又让擦到边缘的对象留在候选列表里？",
        concept: "View Frustum Culling · Bounding Sphere · Half-space · Signed Distance · False Positive",
        scene: "grid",
        controls: [
            ["x", "圆心横向 X", -8, 8, 0.1, -4.5, "m"],
            ["z", "圆心前向 Z", 1, 10, 0.1, 5, "m"],
            ["radius", "包围半径 r", 0, 1.5, 0.1, 1, "m"],
            ["half", "远面半宽", 2, 6, 0.5, 6, "m"]
        ],
        presets: [
            ["侧边相切", { x: -5, z: 5, radius: 1, half: 6 }],
            ["完全出界", { x: -5.2, z: 5, radius: 1, half: 6 }],
            ["角落误留", { x: 7.6, z: 8.8, radius: 1, half: 6 }]
        ],
        instruction: "把圆心从绿框内拖向右上角，比较三种判断何时改变。",
        predict: "圆心在 (−4.5, 5)，远面半宽为 6 米。把半径从 1 米缩到 0.6 米，逐面检查会剔除它吗？",
        trials: [['半径 0.6 米', { radius: 0.6 }], ['半径 0.5 米', { radius: 0.5 }]],
        observe(r) {
          return r.culled ? '剔除 · ' + r.relation : '保留 · ' + r.relation;
        },
        explain: "左面的内向法线为 (1, 0.75)，长度 1.25。圆心的有符号距离是 (−4.5 + 0.75 × 5) / 1.25 = −0.6 米。半径缩到 0.6 米时刚好相切，仍保留。再缩到 0.5 米才会剔除。",
        play: "x",
        duration: 8800,
        drag(s, x, y) {
            if (x >= 489) return {};
            return { x: (x - eye[0]) / unit, z: (eye[1] - y) / unit };
        },
        compute: evaluate,
        draw(p, s, result) {
            drawMap(p, s, result);
            drawReadings(p, result);
        },
        lecture: [
            {
                title: "用包围球提前排除画外物体",
                body: [
                    "上一课把大世界坐标换到相机附近。现在相机位于原点，X 向右，Z 向前。近、远、左、右、上、下六个平面围出镜头可能看到的空间，叫作**视锥体**。本课只看水平截面，四条边围成一个梯形，暂不考虑高度。",
                    "给怪物套一个能包住整套动作的球，图里用圆表示。若球与视锥完全分离，模型里的每个顶点也都在外面，可以跳过后续绘制。若只检查圆心，怪物走出画面时可能还有一只手在镜头里。"
                ]
            },
            {
                title: "内向法线给出有符号距离",
                body: [
                    "一个平面把空间分成两个半空间。选一根垂直于平面、朝向视锥内部的法线 n，配上常数 b，使平面上的点 P 满足 n·P + b = 0。内侧取正，外侧取负。图中每条边上的短箭头都指向内侧。",
                    "点积会随法线长度变化。要把结果与米制半径比较，得把整个式子除以法线长度，包括 b。这样得到圆心 C 的**有符号距离** d。负号告诉你圆心越界，绝对值告诉你它越过这条直线多远。"
                ],
                math: "d = (n · C + b) / ‖n‖"
            },
            {
                title: "检查圆上最靠里的一点",
                body: [
                    "从圆心沿内向单位法线走半径 r，得到圆上最靠里的点。它的距离是 d + r。只要这个最大值仍小于零，就能用这一道边界排除整个圆。等于零时圆与边界相切，这里保留它。把 r 调到零就退化成点测试。",
                    "反过来，若每个面的 d − r 都不小于零，整个圆都在内部。介于两者之间时，把它留给后面的步骤即可。多处理一个画外对象会增加工作量，错删一个画内对象却会让画面缺块。这就是**保守剔除**的取舍。"
                ],
                math: "某面 d + r < 0  ⇒  剔除\n各面 d − r ≥ 0  ⇒  完全在内"
            },
            {
                title: "为什么橙色尖角会多留对象",
                body: [
                    "把圆心拖进橙线与蓝线夹出的角落。对每条边单独检查，圆上都能找到一点跨到它的内侧。但帮你跨过右边的点，可能仍在远面之外。通过四次检查用到的点可以各不相同。",
                    "蓝线表示圆能碰到真实梯形的圆心范围。橙色虚线表示四次平面检查均会放行的范围。橙色尖角中的对象被保留，但圆和梯形实际分离。这类结果称为**假阳性**。"
                ]
            }
        ],
        derivation: [
            {
                title: "从镜头宽度写出四个距离",
                body: [
                    "远面半宽为 6 米，前向深度 8 米。由相似三角形，任意深度 Z 处能看到的半宽是 kZ，其中 k = 6/8。左侧内点满足 X ≥ −kZ，移项就得到法线 (1, k)。右侧把 X 的符号反过来。"
                ],
                math: "k = 0.75\nL = √(1 + k²) = 1.25\n近面 d = Z − 2\n远面 d = 8 − Z\n左面 d = ( X + kZ) / L\n右面 d = (−X + kZ) / L"
            },
            {
                title: "手算一次角落误留",
                body: [
                    "取半径 1 米，圆心位于 (7.6, 8.8)。远面和右面的距离都是 −0.8 米，加上半径都余下 0.2 米。另两面也通过，逐面检查保留它。",
                    "圆心在最右、最远的顶点 (6, 8) 的右上方。梯形内没有点比该顶点更近。圆心到这个角的距离约 1.789 米，比半径还大，圆与视锥之间仍有约 0.789 米空隙。"
                ],
                math: "远面 d = 8 − 8.8 = −0.8\n右面 d = (−7.6 + 6.6) / 1.25\n       = −0.8\nD = √(1.6² + 0.8²) ≈ 1.789 m"
            },
            {
                title: "精确判定怎样处理角落",
                body: [
                    "若圆心在梯形内，它到整个区域的距离 D 为零。否则，分别找四条有限线段上离圆心最近的点，再取最小距离。对边 AB，先投影到直线上，再把参数截到 [0, 1]。投影超出边界时，最近点自然落到端点。"
                ],
                math: "v = B − A\nu = (C − A)·v / (v·v)\nt = clamp(u, 0, 1)\nQ = A + t v\nD = min ‖C − Q‖\n间隙 = max(0, D − r)"
            }
        ],
        transfer: [
            {
                title: "从四条边推广到六个面",
                body: [
                    "实际三维相机还要测试上下两面。相机更新时准备内向平面，预存法线长度。每个包围球依次测试，遇到能排除它的平面就返回。若把世界原点移到 O，令 C′ = C − O，就要同步改用 b′ = b + n·O。",
                    "轴对齐包围盒也能使用同一个判断。把法线各分量的绝对值乘以对应轴的包围盒半长，再把三项相加。这个和就是沿未归一化法线的最大投影偏移，用它替换代码中的 r‖n‖ 即可。"
                ]
            },
            {
                title: "判断额外的精度是否值得",
                body: [
                    "圆与截面的精确求交只用来验证本课的保守测试。即使包围球与三维视锥相交，模型也可能没碰到视锥，或者被墙挡住。记录每帧候选数、后续绘制成本与剔除耗时，再决定是否值得对少数昂贵对象加做精确检查。",
                    "计算机把 8 − 9.4 + 1.4 算成约 −4.4 × 10⁻¹⁶。理论上相切的球可能因此被误删。本实验给半径留出 10⁻⁹ 米的容差。实际项目应根据坐标量级和浮点精度选择容差。"
                ]
            }
        ],
        snippet: `type Plane = {
    nx: number, ny: number, nz: number, b: number,
    length: number  // 镜头更新时计算 Math.hypot(nx, ny, nz)
}
type Ball = { x: number, y: number, z: number, radius: number }

// 各平面朝内，球与平面使用同一坐标系。true 才允许剔除。
function outsideFrustum(ball: Ball, planes: Plane[], padding = 1e-9): boolean {
    const r = ball.radius + Math.max(0, padding);
    for (const p of planes) {
        if (p.length <= 0) continue;
        const side = p.nx * ball.x + p.ny * ball.y + p.nz * ball.z + p.b;
        if (side < -r * p.length) {
            return true;
        }
    }
    return false;
}`,
        bridge: "视锥测试减少了绘制，但逐个扫描整张地图仍然很贵。下一课用网格分区，先找出值得检查的那几片区域。",
        task: {
            goal: "远面半宽 6 m、半径 1 m。让逐面检查保留此圆，同时让圆与视锥的间隙为 0.50 ± 0.02 m，左右两侧均可。",
            hint: "选一个远端尖角。把圆心放在橙色虚线以内、蓝色圆弧以外。圆心到最近角应当约为半径再加 0.5 米。",
            reference: { x: 7.2, z: 8.9, radius: 1, half: 6 },
            check(s, r) {
                const fixed = s.half === 6 && s.radius === 1;
                return fixed && !r.culled && Math.abs(r.gap - 0.5) <= 0.02 + epsilon;
            },
            feedback(s, r) {
                if (s.half !== 6 || s.radius !== 1) {
                    return "先把远面半宽设为 6 米、包围半径设为 1 米，再移动圆心。";
                }
                if (r.culled) {
                    return `${r.worst.name}面余量为 ${signed(r.worst.margin)} m。先沿这条边的内向箭头移动，回到橙色虚线以内。`;
                }
                if (r.intersects) {
                    return "圆还碰得到视锥。沿右上或左上方向移动，让圆心越过蓝色圆弧，但留在橙色尖角中。";
                }
                if (r.gap < 0.48) {
                    return `已经出现误留，当前间隙为 ${number(r.gap, 3)} m。再离最近的角远一点。`;
                }
                return `已经出现误留，当前间隙为 ${number(r.gap, 3)} m。向最近的角靠近一点。`;
            },
            success: "四道边界都放行了，圆却与视锥保持约半米的间隙。你找到了逐面测试会多保留对象的具体反例。"
        },
        quiz: {
            question: "四个平面的 d + r 都大于零，可以断言这个圆和梯形一定有公共点吗？",
            choices: [
                ["可以，每个平面都检查过了", "各平面找到的圆内点可能不同。把圆拖到远端尖角，检查这些点能否同时满足其余三道边界。"],
                ["可以，只要四个法线都归一化", "归一化让距离和半径能以米比较。它不会把无限延长的平面变成有限边线，尖角误留仍然存在。"],
                ["不能，只能说明没有单独一个平面排除它", "逐面通过只得到候选对象。角落处还要看圆心到最近顶点的距离是否超过半径。"]
            ],
            answer: 2
        },
        repair: {
            title: "修正随法线缩放而变化的剔除余量",
            prompt: "内侧满足 nx × X + nz × Z + b ≥ 0，法线非零。圆心为 (x, z)，半径 r 以米计。返回米制余量 d + r，负值才剔除。",
            inputError(v) {
                if (v.nx === 0 && v.nz === 0) return '零向量无法给出朝向，不能作为平面的法线。';
                if (v.r < 0) return '包围圆半径不能为负。';
            },
            starter: "nx * x + nz * z + b + r",
            solution: "(nx * x + nz * z + b) / Math.hypot(nx, nz) + r",
            hint: "把法线和 b 一起放大四倍，世界中的平面没动。先把整个平面表达式换成米，再加半径。",
            cases: [
                ["斜侧相交", { nx: 4, nz: 3, b: 0, x: -4.5, z: 5, r: 1 }, 0.4],
                ["恰好外切", { nx: 4, nz: 3, b: 0, x: -5, z: 5, r: 1 }, 0],
                ["放大的远面", { nx: 0, nz: -3, b: 24, x: 2, z: 9.4, r: 0.5 }, -0.9],
                ["退化为点", { nx: 0, nz: 1, b: -2, x: 3, z: 3, r: 0 }, 1],
                ["角落右面", { nx: -8, nz: 6, b: 0, x: 7.6, z: 8.8, r: 1 }, 0.2],
                ["同一斜面", { nx: 1, nz: 0.75, b: 0, x: -4.5, z: 5, r: 1 }, 0.4]
            ]
        },
        formula: "存在内向平面满足 n·C + b < −r‖n‖ 时，可剔除整个包围球"
    });
})();
