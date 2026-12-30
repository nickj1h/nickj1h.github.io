'use strict';

// 背景只在第一次进入这一类实验时绘制。地形用固定种子，重放时每块石头都在原位。
MathLab.art = (() => {
  const backgrounds = new Map();
  const sprites = new Map();

  function generator(seed) {
    let current = seed;
    return function random() {
      current = (Math.imul(current, 1664525) + 1013904223) >>> 0;
      return current / 4294967296;
    };
  }

  function surface(width, height) {
    const bitmap = document.createElement('canvas');
    bitmap.width = width;
    bitmap.height = height;
    return bitmap;
  }

  function terrain(kind) {
    const bitmap = surface(360, 224);
    const c = bitmap.getContext('2d');
    const random = generator(7103);
    const int = (low, high) => Math.floor(low + random() * (high - low + 1));
    const choose = (items) => items[int(0, items.length - 1)];
    function box(x, y, w, h, color) {
      c.fillStyle = color;
      c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    }
    function oval(x, y, rx, ry, color) {
      for (let i = -ry; i <= ry; i++) {
        const span = Math.round(rx * Math.sqrt(1 - i * i / (ry * ry)));
        box(x - span, y + i, span * 2 + 1, 1, color);
      }
    }
    function glow(x, y, radius, color) {
      const gradient = c.createRadialGradient(x, y, 0, x, y, radius);
      gradient.addColorStop(0, color);
      gradient.addColorStop(1, 'transparent');
      box(x - radius, y - radius, radius * 2, radius * 2, gradient);
    }
    function star(x, y, color) {
      box(x - 1, y, 3, 1, color);
      box(x, y - 2, 1, 5, color);
      box(x, y, 1, 1, '#fffbd9');
    }

    function rock(x, y, w) {
      const h = Math.ceil(w * 0.58);
      oval(x, y, w + 2, Math.max(2, h - 1), '#07152780');
      box(x - w + 2, y - h - 1, 2 * w - 3, h + 2, '#0e1c30');
      box(x - w, y - h + 1, 2 * w, h - 2, '#162941');
      box(x - w + 2, y - h, 2 * w - 5, Math.ceil(h / 2), '#39526a');
      box(x - w + 1, y - h + 2, w - 1, h - 3, '#243a53');
      box(x - w + 3, y - h - 1, w, 2, '#4d7282');
      box(x + 1, y - h + 1, w - 2, 2, '#2e455d');
      if (w > 5) {
        box(x - w + 1, y - h, w, 2, '#27645e');
        box(x - w + 2, y - h, 2, 4, '#27736a');
        box(x - w + 2, y - h - 1, 4, 1, '#50a88c');
      }
    }

    function leaves(x, y, r, light) {
      const colors = light ?
        ['#08182c','#0b2c40','#104256','#115268','#157379','#2d9b8a'] :
        ['#071326','#0a1e36','#102d47','#143c57','#19546d','#287184'];
      oval(x, y + 3, r + 2, r - 1, colors[0]);
      oval(x, y, r + 1, r, colors[1]);
      for (let i = 0; i < r * 3; i++) {
        const a = random() * 6.283;
        const px = Math.cos(a) * r * random();
        const py = Math.sin(a) * r * random();
        let tone = 2;
        if (py < -r * 0.22) tone = 3;
        if (py > r * 0.25) tone = 1;
        const dx = x + px;
        const dy = y + py;
        box(dx - 2, dy, 5, 3, colors[tone]);
        box(dx, dy - 1, 4, 2, colors[tone + 1]);
        if (random() < 0.32) box(dx + 1, dy - 1, int(1, 3), 1, colors[tone + 2]);
      }
    }

    function pine(x, foot, h) {
      const w = Math.round(h * 0.32);
      oval(x, foot, w, 4, '#07182c98');
      box(x - 3, foot - 15, 6, 16, '#0a1b2d');
      box(x - 2, foot - 9, 2, 8, '#2d3843');
      box(x - 4, foot, 9, 2, '#111d30');
      for (let layer = 0; layer < 4; layer++) {
        const base = Math.round(foot - h * (0.1 + layer * 0.18));
        const radius = Math.round(w * (1 - layer * 0.19));
        const height = Math.round(h * 0.37);
        for (let k = 0; k < height; k++) {
          const span = Math.round(radius * (1 - k / height));
          const y = base - k;
          box(x - span, y, span * 2 + 1, 2, '#091a30');
          if (k < 2) continue;
          const left = k > height / 2 ? '#155465' : '#0e384d';
          box(x - span, y, span + 1, 1, left);
          box(x, y, span, 1, '#0b2a42');
          const edge = int(1, 4);
          box(x - span - 1, y, edge, 1, '#19706e');
          if (k % 4 === 0) {
            box(x - span - 2, y + 1, edge + 2, 1, '#19545e');
            box(x + span - 1, y + 1, 3, 1, '#0c243d');
          }
          if (random() < 0.5) box(x - int(0, span), y, int(1, 3), 2, '#23817a');
        }
        for (let i = -radius; i < radius; i += 3) {
          box(x + i, base - 1, 3, int(1, 4), '#081a30');
        }
      }
      box(x, foot - h - 1, 1, 4, '#3da48b');
    }

    function lantern(x, y) {
      oval(x, y, 11, 4, '#06182d90');
      box(x - 6, y - 3, 13, 5, '#14283c');
      box(x - 5, y - 5, 11, 3, '#485971');
      box(x - 3, y - 15, 7, 11, '#1f3046');
      box(x - 2, y - 14, 2, 8, '#506071');
      box(x - 5, y - 16, 11, 4, '#101d32');
      box(x - 6, y - 17, 13, 2, '#746458');
      box(x - 4, y - 25, 9, 8, '#ec772d');
      box(x - 3, y - 25, 7, 7, '#ffc75a');
      box(x - 1, y - 24, 3, 5, '#fff2ab');
      box(x - 5, y - 26, 2, 9, '#673e30');
      box(x + 4, y - 26, 2, 9, '#673e30');
      box(x - 7, y - 27, 15, 2, '#12263e');
      box(x - 5, y - 29, 11, 2, '#41516a');
      box(x - 2, y - 31, 5, 2, '#79919a');
      glow(x, y - 21, 27, '#ff863f63');
      glow(x, y - 21, 12, '#ffb43268');
      box(x, y - 24, 1, 4, '#ffffd1');
    }

    function floor() {
      const wash = c.createRadialGradient(178, 118, 6, 178, 118, 192);
      wash.addColorStop(0, '#1b4450');
      wash.addColorStop(0.65, '#153747');
      wash.addColorStop(1, '#0c2438');
      box(0, 0, 360, 224, wash);
      for (let i = 0; i < 270; i++) {
        const x = int(0, 360);
        const y = int(0, 224);
        oval(x, y, int(4, 22), int(2, 7), choose(['#15434f35','#0b22392c','#32675c18']));
      }
      for (let y = 4; y < 222; y += 14) {
        for (let x = 2 + y % 4 * 6; x < 356; x += 24) {
          const edge = Math.min(x, 360 - x, y, 224 - y);
          if (random() > 0.14 && edge > 32) continue;
          const w = int(13, 22);
          const h = int(8, 13);
          const shade = choose(['#2e526380','#23475a8c','#35596c70']);
          box(x + 1, y + 2, w, h, '#0e243947');
          box(x, y + 1, w, h - 2, shade);
          box(x + 2, y, w - 4, h, shade);
          box(x + 2, y, int(3, w - 4), 1, '#5377855c');
          box(x + w - 2, y + 2, 1, h - 4, '#1732466a');
          if (random() < 0.45) box(x + 2, y + h, 6, 1, '#24736a82');
        }
      }
      for (let i = 0; i < 2400; i++) {
        const x = int(0, 359);
        const y = int(0, 223);
        const edge = Math.min(x, 360 - x, y, 224 - y);
        if (edge > 40 && random() < 0.75) continue;
        const color = choose(['#21615f','#114353','#38736e','#174652','#102f45']);
        box(x, y, int(1, 3), 1, color);
        if (i % 3 === 0) {
          box(x - 1, y - 1, 1, 1, color);
          box(x + 1, y - 2, 1, 2, color);
          if (i % 9 === 0) box(x + 1, y - 2, 1, 1, '#489a83');
        }
      }
    }

    function forest() {
      floor();
      for (let i = 0; i < 35; i++) {
        const x = int(0, 359);
        let y = int(1, 15);
        if (i % 2 === 1) y = int(207, 226);
        rock(x, y, int(4, 11));
      }
      for (let x = -5; x < 370; x += int(10, 22)) {
        leaves(x, int(-6, 10), int(7, 15), random() < 0.45);
      }
      for (let y = 8; y < 224; y += int(11, 21)) {
        leaves(int(-10, 7), y, int(9, 17), random() < 0.35);
        leaves(int(354, 365), y, int(8, 18), random() < 0.5);
      }
      for (const [x, y, h] of [[14,42,50],[38,33,46],[76,24,43],[261,18,50],[303,31,45],[341,54,68],[6,83,45],[351,105,52],[17,181,62],[339,195,51]]) {
        pine(x, y, h);
      }
      for (const [x, y, w] of [[47,42,9],[63,37,6],[19,109,6],[315,38,9],[327,54,5],[338,141,8],[54,200,9],[71,202,6],[323,193,8],[300,206,6],[99,22,5],[209,21,6],[145,209,7]]) {
        rock(x, y, w);
      }
      for (let i = 0; i < 68; i++) {
        const x = int(13, 346);
        let y = int(17, 41);
        if (i % 2 === 0) y = int(184, 211);
        if (i % 4 === 0) y = int(36, 187);
        if (x > 54 && x < 303 && y > 37 && y < 186) continue;
        const flower = choose(['#f1a56a','#7adba2','#df95d4','#71aaff','#79c4e5']);
        box(x, y, 1, 3, '#317963');
        box(x - 1, y - 1, 3, 1, flower);
        box(x, y - 2, 1, 2, '#f8cd91');
      }
      lantern(41, 69);
      lantern(316, 166);
      for (let x = -8; x < 372; x += int(9, 18)) {
        leaves(x, int(215, 232), int(9, 17), random() < 0.55);
      }
      for (const [x, y, height] of [[5,230,54],[31,235,63],[61,237,42],[266,247,46],[313,238,60],[347,239,67]]) {
        pine(x, y, height);
      }
      for (let i = 0; i < 54; i++) {
        const x = int(4, 355);
        const y = int(5, 218);
        if (x > 43 && x < 317 && y > 40 && y < 187) continue;
        glow(x, y, 5, '#cdf98548');
        box(x, y, 1, 1, '#e5ff9a');
      }
      star(65, 62, '#ffc27e');
      star(294, 142, '#fff3a9');
      star(181, 24, '#a4efa9');
    }

    function mountains() {
      const wash = c.createLinearGradient(0, 0, 0, 224);
      wash.addColorStop(0, '#101936');
      wash.addColorStop(0.5, '#2e4165');
      wash.addColorStop(0.8, '#995965');
      wash.addColorStop(1, '#1b2a40');
      box(0, 0, 360, 224, wash);
      for (let i = 0; i < 116; i++) box(int(1, 359), int(1, 118), 1, 1, '#adcade96');
      glow(283, 46, 51, '#ffad8166');
      oval(283, 46, 17, 17, '#ffdba1');
      for (let i = 0; i < 32; i++) {
        const x = int(0, 348);
        const y = int(32, 152);
        const w = int(6, 48);
        box(x, y, w, 2, '#c7b2d123');
        box(x + 8, y - 2, w / 2, 2, '#c7b2d124');
      }
      for (let layer = 0; layer < 4; layer++) {
        const color = ['#394366','#253455','#192d45','#0c2033'][layer];
        for (let x = 0; x < 360; x++) {
          let height = 106 + layer * 22 + 18 * Math.sin(0.035 * x + 3 * layer) + 10 * Math.cos(0.062 * x);
          height += 3 * Math.cos(x * 0.25 + layer) + int(0, 3);
          box(x, height, 1, 224 - height, color);
          if (layer === 3 && x % 4 === 0) {
            for (let y = 0; y < 13; y++) box(x - y / 4, height - 12 + y, y / 2 + 1, 2, color);
          }
        }
      }
      pine(5, 223, 73);
      pine(342, 227, 55);
      pine(364, 220, 75);
      box(0, 0, 360, 224, '#0a143254');
    }

    function cave() {
      floor();
      box(0, 0, 360, 224, '#0b112bbb');
      glow(175, 111, 125, '#24476f66');
      for (let x = -8; x <= 368; x += int(6, 16)) {
        const h = int(3, 19);
        rock(x, h, int(6, 14));
        rock(x, 230, h);
      }
      for (const x of [9, 351]) {
        for (let y = -4; y <= 232; y += 8) rock(x, y, int(5, 13));
        for (const y of [40, 100, 178]) {
          const r = int(6, 13);
          glow(x, y, 29, '#3ad7d664');
          for (let i = -4; i <= 4; i++) {
            const cut = Math.abs(i) * 2;
            const light = i < 0 ? '#7affef' : '#239aaf';
            box(x + i, y - r + cut, 1, 2 * r - cut * 2, light);
          }
        }
      }
    }

    if (kind === 'forest') forest();
    if (kind === 'sky') mountains();
    if (kind === 'cave') cave();
    if (kind === 'grid') {
      box(0, 0, 360, 224, '#0d1523');
      glow(160, 84, 208, '#244b6750');
      for (let x = 0; x < 360; x += 12) box(x, 0, 1, 224, '#aac4eb0b');
      for (let y = 4; y < 224; y += 12) box(0, y, 360, 1, '#aac4eb0b');
      for (let x = 0; x < 360; x += 48) {
        for (let y = 16; y < 224; y += 48) {
          box(x - 1, y, 3, 1, '#b5cceb20');
          box(x, y - 1, 1, 3, '#b5cceb20');
        }
      }
    }
    return bitmap;
  }

  const ink = {
    k: '#071327', d: '#132440', n: '#203960', p: '#385387', s: '#7088bb',
    t: '#4098ad', c: '#5ce6d9', a: '#a7fff1', w: '#fff9de', b: '#bdd7e2',
    f: '#efab74', u: '#a95c4b', r: '#ca3651', v: '#7c2345', h: '#ff5c4b',
    o: '#fb883a', y: '#ffd25b', g: '#ffed97', l: '#f1a636', m: '#86502f',
    e: '#2ba66e', j: '#a0f6ad', z: '#4ad28b', q: '#266c69', i: '#5b3b6e'
  };
  const tiles = {
    hero: [
      '...........kkk..........',
      '.........kkhhkk..kk.....',
      '........khhhrvkkkhrk....',
      '.......khohhrrvrhhvk....',
      '......khhhrrvrvrvkk.....',
      '......krrvkkkkkkk.......',
      '.......kkksbbwwwkk......',
      '......kkbswwwwwwwbk.....',
      '.....kpsbwwwwwwwwbbk....',
      '.....ksbbwwbbbbbbbsk....',
      '....knpsbbbsspppppkk....',
      '....knpsbbskkkkkkkkk....',
      '....knpsbskdddwkdfkk....',
      '.....knpsskdddfkdukk....',
      '...kkkrkkkkssppbbsk.....',
      '.kkhhhrvkhhrrrrrrk......',
      'khrvkkkkrvvrrrhhok..kk..',
      'kkkkrvrdssyyypkkdk.kwk..',
      '..khrvkpbbstcnkkdkkwbk..',
      '.khrvkksssptcnkffkwsk...',
      '.krvkkddnnpppdkukysk....',
      'kvvkkkffkylllykkyyk.....',
      'kkk..kukppnndnkymk......',
      '.....kkppndkppkkk.......',
      '.....kndddkknddk........',
      '....kkmmukk.kmmukk......',
      '....kdddnk..kddnnk......',
      '....kkkkkk..kkkkkk......'
    ],
    target: [
      '....kkk..................',
      '...kygyk.................',
      '...kgwyk.................',
      '....klkkkkkkk............',
      '....kykgyyyykkkk......kk.',
      '....kykyhhhhhhookkkkkoyk',
      '....klkyhhrrhhhhhhooyyk..',
      '....kykyhrvrhghrrrhoyk...',
      '....klkyhrvrgygrvrhoyk...',
      '....kykyhrvrrghrvrroyyk..',
      '....klkyhhrrhhhrrvrhhoyk.',
      '....kykoyyohhhrhhhhooyyyk',
      '....klkkkkkoyyyooooyykkk.',
      '....kyk....kkkkkkkkkk....',
      '....klk..................',
      '....kyk..................',
      '....klk..................',
      '....kyk..................',
      '....klk..................',
      '....kyk..................',
      '....klk..................',
      '....kyk..................',
      '....kmk..................',
      '...kmmmk.................',
      '..kpssspk................',
      '.knnnnnnkk...............'
    ],
    slime: [
      '...........kkk....',
      '..........kjzk....',
      '........kkzzk.....',
      '.....kkkkkkk......',
      '....kjjjjjjzkk....',
      '..kkjwwjzzzzzzk...',
      '..kjwwjzzzzzzzek..',
      '.kjjzzzzzzzzzzeek.',
      '.kjzzzkzzzzkzzzek.',
      'kjzzzzkzzzzkzzzeek',
      'kzzfhzzzeeezzfhzek',
      'kezzzzzzzzzzzzzeqk',
      'kqeeeeeeeeezeeeqqk',
      '.kqqqqqqqqqqqqqqk.',
      '..kkkkkkkkkkkkkk..'
    ],
    gem: [
      '.......k.......',
      '......kak......',
      '.....kawwk.....',
      '....kawwaak....',
      '...kcwwaaack...',
      '..kcwwaaaactk..',
      '.kcwaaaaaacttk.',
      'kccccaaaacccttk',
      '.ktccccccccttk.',
      '..ktccccccttk..',
      '...kttcccttk...',
      '....kttcttk....',
      '.....ktttk.....',
      '......ktk......',
      '.......k.......'
    ],
    coin: [
      '....kkkkkk....',
      '..kkygggglkk..',
      '.kygwwyyyylmk.',
      '.kgwylllllymk.',
      'kywyllygglylmk',
      'kgwyllyyylylmk',
      'kgyyllgyylylmk',
      'kyyyllyyylglmk',
      'klyylllllyglmk',
      '.klyyyyygglmk.',
      '.kmlyyyyylmmk.',
      '..kkmllllmkk..',
      '....kkkkkk....'
    ],
    chest: [
      '...kkkkkkkkkkkk...',
      '..kgyyyyyyyyyyyk..',
      '.kgllmmoooommlllk.',
      '.kylmmoooooummlyk.',
      'kgyummmmmmmmmmulyk',
      'kykkkkkkkkkkkkkklk',
      'kggyyyyggggyyyyylk',
      'kyllmmlykkyllmmllk',
      'kylmoommkkmmoomllk',
      'kyummmmyyylmmmumlk',
      'kylmmmmmmmmmmmulmk',
      'kllmmmmmmmmmmmllmk',
      '.kkkkkkkkkkkkkkkk.'
    ]
  };

  function makeSprite(kind) {
    const rows = tiles[kind];
    let width = 0;
    for (const row of rows) width = Math.max(row.length, width);
    const bitmap = surface(width, rows.length);
    const c = bitmap.getContext('2d');
    for (let y = 0; y < rows.length; y++) {
      const row = rows[y];
      for (let x = 0; x < row.length; x++) {
        if (row[x] === '.') continue;
        c.fillStyle = ink[row[x]];
        c.fillRect(x, y, 1, 1);
      }
    }
    return bitmap;
  }

  function background(kind) {
    if (!backgrounds.has(kind)) backgrounds.set(kind, terrain(kind));
    return backgrounds.get(kind);
  }

  function sprite(ctx, kind, feet, scale = 1, flip = false) {
    if (!sprites.has(kind)) sprites.set(kind, makeSprite(kind));
    const image = sprites.get(kind);
    const tallSprite = kind === 'hero' || kind === 'target';
    const size = tallSprite ? 2 : 2.6;
    const width = image.width * size;
    const height = image.height * size;
    let anchor = width / 2;
    if (kind === 'target') anchor = 5.5 * size;
    ctx.save();
    ctx.translate(Math.round(feet[0]), Math.round(feet[1]));
    ctx.scale(scale, scale);
    ctx.fillStyle = '#040d22a8';
    ctx.beginPath();
    ctx.ellipse(0, 0, width * 0.41, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    if (flip) ctx.scale(-1, 1);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(image, -anchor, -height + 1, width, height);
    ctx.restore();
  }

  return { background, sprite };
})();
