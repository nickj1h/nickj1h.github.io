'use strict';

MathLab.paint = function makePaint(canvas) {
  const ctx = canvas.getContext('2d');
  const width = 720;
  const height = 448;

  function path(points, color, strokeWidth = 2, dash = []) {
    if (points.length < 2) return;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = strokeWidth;
    ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(...points[i]);
    ctx.stroke();
    ctx.restore();
  }

  function line(a, b, color, strokeWidth = 2, dash = []) {
    path([a, b], color, strokeWidth, dash);
  }

  function fillShape(fill, stroke, strokeWidth) {
    if (fill && fill !== 'none') {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke && strokeWidth > 0) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = strokeWidth;
      ctx.stroke();
    }
  }

  function poly(points, fill, stroke, strokeWidth = 2) {
    if (points.length < 2) return;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(...points[i]);
    ctx.closePath();
    fillShape(fill, stroke, strokeWidth);
    ctx.restore();
  }

  function circle(center, radius, fill, stroke, strokeWidth = 2) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(...center, radius, 0, 2 * Math.PI);
    fillShape(fill, stroke, strokeWidth);
    ctx.restore();
  }

  function arrow(a, b, color, strokeWidth = 3, dash = []) {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const length = Math.hypot(dx, dy);
    if (length < 0.01) return;
    const head = Math.min(length * 0.55, 9 + strokeWidth * 2);
    const ux = dx * head / length;
    const uy = dy * head / length;
    const x = b[0] - ux;
    const y = b[1] - uy;
    line(a, [x + 0.35 * ux, y + 0.35 * uy], color, strokeWidth, dash);
    poly([b, [x - uy * 0.46, y + ux * 0.46], [x + ux * 0.22, y + uy * 0.22],
      [x + uy * 0.46, y - ux * 0.46]], color);
  }

  function label(at, text, color = '#f0f7ff', align = 'center', size = 18) {
    ctx.save();
    ctx.font = '600 ' + size + 'px "Segoe UI","Microsoft YaHei",sans-serif';
    const w = Math.min(width - 8, ctx.measureText(text).width + 17);
    const h = size + 12;
    let x = at[0] - w / 2;
    if (align === 'left' || align === 'start') x = at[0] - 6;
    if (align === 'right' || align === 'end') x = at[0] - w + 6;
    x = Math.max(4, Math.min(width - w - 4, x));
    const y = Math.max(4, Math.min(height - h - 4, at[1] - h / 2));
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 6);
    fillShape('#09131fec', '#bdddf422', 1);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(text, x + w / 2, y + h / 2, w - 12);
    ctx.restore();
  }

  function handle(at, color = '#65e8c2') {
    circle(at, 15, '#0a122460', color, 1.6);
    circle(at, 7.3, color, '#101829', 2.5);
  }

  function grid(origin, spacing) {
    for (let x = origin[0] % spacing; x <= width; x += spacing) {
      line([x, 0], [x, height], '#bdebea29', 1.1);
    }
    for (let y = origin[1] % spacing; y <= height; y += spacing) {
      line([0, y], [width, y], '#bdebea29', 1.1);
    }
  }

  function sprite(kind, at, scale = 1, flip = false) {
    MathLab.art.sprite(ctx, kind, at, scale, flip);
  }

  function render(lesson, params, result) {
    ctx.save();
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.drawImage(MathLab.art.background(lesson.scene), 0, 0, width, height);
    lesson.draw(painter, params, result);
    ctx.restore();
  }

  const painter = { ctx, arrow, line, circle, poly, path, label, handle, grid, sprite, render };
  return painter;
};
