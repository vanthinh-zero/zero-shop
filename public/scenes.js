// Sáu cảnh pixel art 320x180 vẽ bằng mã. Dùng chung cho trình duyệt (chạy động)
// và scripts/art.mjs (xuất ảnh tĩnh). Cùng (id, t) luôn cho cùng một khung hình.
export const W = 320;
export const H = 180;

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const dither = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const noise = (n) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

function painter() {
  const data = new Uint8ClampedArray(W * H * 4);
  const cache = new Map();
  const rgb = (c) => cache.get(c) ?? cache.set(c, hex(c)).get(c);
  const px = (x, y, c) => {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const [r, g, b] = rgb(c);
    const i = (y * W + x) * 4;
    data[i] = r;
    data[i + 1] = g;
    data[i + 2] = b;
    data[i + 3] = 255;
  };
  const rect = (x, y, w, h, c) => {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) px(x + i, y + j, c);
  };
  // Dải chuyển màu nhiều nấc, pha bằng ma trận Bayer.
  const sky = (y0, y1, colors) => {
    for (let y = y0; y < y1; y++) {
      const at = ((y - y0) / (y1 - y0)) * (colors.length - 1);
      const k = Math.min(Math.floor(at), colors.length - 2);
      for (let x = 0; x < W; x++) px(x, y, at - k > dither(x, y) ? colors[k + 1] : colors[k]);
    }
  };
  const disc = (cx, cy, r, c) => {
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r) px(cx + x, cy + y, c);
  };
  // Quầng sáng: càng xa tâm càng thưa hạt.
  const glow = (cx, cy, r, c, strength = 1) => {
    for (let y = -r; y <= r; y++)
      for (let x = -r; x <= r; x++) {
        const d = Math.hypot(x, y) / r;
        if (d < 1 && (1 - d) * strength > dither(cx + x, cy + y)) px(cx + x, cy + y, c);
      }
  };
  const poly = (points, c) => {
    const ys = points.map((p) => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
      const xs = [];
      points.forEach(([x1, y1], i) => {
        const [x2, y2] = points[(i + 1) % points.length];
        if (y1 <= y + 0.5 !== y2 <= y + 0.5) xs.push(x1 + ((y + 0.5 - y1) / (y2 - y1)) * (x2 - x1));
      });
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) rect(Math.round(xs[i]), y, Math.round(xs[i + 1] - xs[i]), 1, c);
    }
  };
  const line = (x1, y1, x2, y2, c) => {
    const n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1);
    for (let i = 0; i <= n; i++) px(x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n, c);
  };
  const ridge = (base, amp, step, seed, c) => {
    const pts = [[0, H]];
    for (let x = 0; x <= W + step; x += step) pts.push([x, base - noise(seed + x) * amp]);
    pts.push([W + step, H]);
    poly(pts, c);
  };
  // Mặt nước: soi ngược phần phía trên, lắc nhẹ theo sóng.
  const reflect = (top, tint, t) => {
    const src = data.slice();
    const [tr, tg, tb] = rgb(tint);
    for (let y = top; y < H; y++) {
      const from = Math.max(0, top - 1 - Math.round((y - top) * 1.3));
      const wave = Math.round(Math.sin(y * 0.9 + t * 3) * ((y - top) / 14));
      for (let x = 0; x < W; x++) {
        const s = (from * W + Math.min(W - 1, Math.max(0, x + wave))) * 4;
        const d = (y * W + x) * 4;
        data[d] = src[s] * 0.45 + tr * 0.55;
        data[d + 1] = src[s + 1] * 0.45 + tg * 0.55;
        data[d + 2] = src[s + 2] * 0.45 + tb * 0.55;
        data[d + 3] = 255;
      }
    }
  };
  return { data, px, rect, sky, disc, glow, poly, line, ridge, reflect };
}

const scenes = {
  'den-long-cuoi-cung'(p, t) {
    p.sky(0, 130, ['#0b0a23', '#171344', '#2c1f5e', '#5a3470']);
    for (let i = 0; i < 70; i++) if (noise(i) + Math.sin(t * 2 + i) * 0.2 > 0.25) p.px(noise(i + 1) * W, noise(i + 2) * 70, '#cfc8ff');
    p.ridge(112, 30, 40, 4, '#2a1c4d');
    p.ridge(130, 16, 24, 9, '#1b1236');
    // nhà mái cong
    [[14, 112, 54], [78, 120, 44], [222, 108, 62], [288, 122, 40]].forEach(([x, y, w], i) => {
      p.rect(x + 5, y, w - 10, 40, '#120c26');
      p.poly([[x - 8, y - 2], [x, y + 3], [x + w, y + 3], [x + w + 8, y - 2], [x + w - 8, y - 14], [x + 8, y - 14]], '#08061a');
      if (i % 2 === 0) {
        p.rect(x + 14, y + 12, 9, 10, '#f2a93b');
        p.rect(x + 18, y + 12, 1, 10, '#7a3d1d');
      }
    });
    p.rect(0, 146, W, 34, '#0e0a1f');
    p.poly([[130, 146], [170, 146], [250, 180], [70, 180]], '#1d1536');
    const sway = Math.round(Math.sin(t * 2.2));
    const flick = 1 + Math.sin(t * 9) * 0.06;
    p.glow(172 + sway, 134, 56, '#6b3a4f', 0.9 * flick);
    p.glow(172 + sway, 134, 30, '#c4652f', 0.9 * flick);
    // đứa trẻ cầm sào đèn
    p.disc(150, 137, 5, '#060410');
    p.poly([[146, 141], [155, 141], [158, 160], [143, 160]], '#060410');
    p.rect(146, 160, 3, 7, '#060410');
    p.rect(153, 160, 3, 7, '#060410');
    p.line(153, 146, 172 + sway, 120, '#060410');
    p.line(172 + sway, 120, 172 + sway, 126, '#060410');
    p.disc(172 + sway, 133, 7, '#ffb53c');
    p.disc(172 + sway, 133, 4, '#ffe58a');
    p.rect(168 + sway, 125, 9, 2, '#3a1a12');
    p.rect(168 + sway, 140, 9, 2, '#3a1a12');
    for (let i = 0; i < 9; i++) p.px(90 + noise(i) * 160 + Math.sin(t + i) * 6, 100 + noise(i + 9) * 55 + Math.cos(t * 1.3 + i) * 4, '#ffd978');
  },

  'bien-sao-ri-set'(p, t) {
    p.sky(0, H, ['#04121c', '#06202b', '#0a2f38']);
    for (let i = 0; i < 120; i++) {
      const x = (noise(i) * W - t * (1 + (i % 3)) + W * 99) % W;
      p.px(x, noise(i + 5) * H, noise(i + 7) > 0.85 ? '#ffffff' : '#5e8f98');
    }
    // hành tinh: chiếu sáng từ trái trên, có vân ngang
    const [cx, cy, r] = [218, 82, 62];
    const tones = ['#31101a', '#6b1f1f', '#a93a22', '#dc6a2c', '#f6a653'];
    for (let y = -r; y <= r; y++)
      for (let x = -r; x <= r; x++) {
        const d2 = x * x + y * y;
        if (d2 > r * r) continue;
        const z = Math.sqrt(r * r - d2);
        const light = Math.max(0, (-x * 0.62 - y * 0.45 + z * 0.64) / r);
        const band = Math.sin((y + x * 0.18) * 0.23) * 0.13 + Math.sin(y * 0.61) * 0.07;
        const v = Math.max(0, Math.min(3.999, (light + band) * 4));
        const k = Math.floor(v);
        p.px(cx + x, cy + y, v - k > dither(cx + x, cy + y) ? tones[k + 1] : tones[k]);
      }
    for (let a = 0; a < 900; a++) {
      const ang = (a / 900) * Math.PI * 2;
      for (let w = 0; w < 9; w += 1) {
        const x = Math.cos(ang) * (86 + w * 2);
        const y = Math.sin(ang) * (18 + w * 0.45) - x * 0.22;
        if (Math.sin(ang) < 0 && x * x + y * y < r * r) continue;
        if (w !== 4) p.px(cx + x, cy + y, w < 4 ? '#e9c27a' : '#9c7a55');
      }
    }
    const bob = Math.round(Math.sin(t * 1.4) * 2);
    const flame = Math.floor(noise(Math.floor(t * 12)) * 9);
    p.poly([[50 - flame - 8, 128 + bob], [52, 124 + bob], [52, 132 + bob]], '#ffb347');
    p.poly([[52, 118 + bob], [96, 116 + bob], [128, 125 + bob], [116, 134 + bob], [56, 137 + bob]], '#b9b3a2');
    p.poly([[52, 130 + bob], [118, 130 + bob], [116, 134 + bob], [56, 137 + bob]], '#6e6a63');
    p.poly([[62, 118 + bob], [70, 106 + bob], [82, 106 + bob], [88, 117 + bob]], '#8d4a32');
    for (let i = 0; i < 4; i++) p.rect(90 + i * 6, 121 + bob, 3, 2, '#8ff0e8');
    p.rect(66, 124 + bob, 14, 5, '#a4552f');
    for (let i = 0; i < 14; i++) {
      const x = (noise(i + 40) * W - t * (4 + (i % 4) * 2) + W * 99) % W;
      const y = 140 + noise(i + 60) * 36;
      p.poly([[x, y], [x + 4 + (i % 5), y - 2], [x + 6, y + 3], [x + 1, y + 4]], i % 3 ? '#14333b' : '#4a3a34');
    }
  },

  'quan-pho-nua-dem'(p, t) {
    p.sky(0, 140, ['#070d1f', '#101b38', '#1d2a4d']);
    for (let i = 0; i < 9; i++) {
      const x = i * 38 - 8;
      const h = 40 + noise(i) * 70;
      p.rect(x, 140 - h, 34, h, '#0b1226');
      for (let j = 0; j < 10; j++) if (noise(i * 11 + j) > 0.75) p.rect(x + 4 + (j % 3) * 10, 146 - h + Math.floor(j / 3) * 12, 4, 5, '#5b6b8f');
    }
    p.rect(0, 140, W, 40, '#141a2e');
    p.glow(160, 104, 110, '#3b2b3a', 0.9);
    p.rect(82, 62, 160, 82, '#7a3b1e');
    p.rect(90, 70, 144, 52, '#e79a3a');
    p.glow(160, 80, 46, '#ffd787', 0.9);
    // bảng hiệu và mái hiên
    p.rect(104, 30, 112, 24, '#a3161c');
    p.rect(106, 32, 108, 20, '#c92a22');
    // chữ PHỞ dạng điểm
    ['111.1.1..111....', '1.1.1.1..1.1.1..', '111.111..1.1....', '1...1.1..1.1....', '1...1.1..111....'].forEach((row, y) =>
      [...row].forEach((c, x) => c === '1' && p.rect(141 + x * 3, 40 + y * 2, 3, 2, '#fff1b8')));
    // dấu hỏi và móc của chữ Ở
    [[167, 34], [169, 34], [171, 35], [169, 37], [174, 38], [174, 40]].forEach(([x, y]) => p.rect(x, y, 2, 2, '#fff1b8'));
    for (let i = 0; i < 9; i++) p.poly([[76 + i * 19, 56], [95 + i * 19, 56], [92 + i * 19, 68], [73 + i * 19, 68]], i % 2 ? '#e9e2cf' : '#c92a22');
    // người nấu và nồi
    p.disc(132, 84, 7, '#3a1b12');
    p.poly([[122, 92], [142, 92], [148, 122], [118, 122]], '#3a1b12');
    p.rect(158, 102, 34, 20, '#6d7688');
    p.rect(156, 100, 38, 3, '#aab4c6');
    for (let i = 0; i < 26; i++) {
      const life = (t * 0.45 + noise(i)) % 1;
      p.glow(166 + noise(i + 3) * 18 + Math.sin(life * 7 + i) * 5, 98 - life * 46, Math.round(2 + life * 5), '#fff3d6', (1 - life) * 0.8);
    }
    p.rect(78, 122, 168, 8, '#4b2314');
    p.rect(82, 130, 160, 14, '#32170f');
    for (let i = 0; i < 4; i++) p.poly([[98 + i * 16, 118], [110 + i * 16, 118], [107 + i * 16, 122], [101 + i * 16, 122]], '#f4eee0');
    // thực khách ngồi ghế đẩu
    p.disc(216, 112, 8, '#0a0b14');
    p.poly([[204, 120], [228, 120], [232, 148], [202, 148]], '#0a0b14');
    p.rect(206, 148, 22, 3, '#2a6db0');
    p.rect(208, 151, 3, 12, '#2a6db0');
    p.rect(223, 151, 3, 12, '#2a6db0');
    p.reflect(158, '#0a1024', t);
    for (let i = 0; i < 90; i++) {
      const y = (noise(i) * H + t * 130) % H;
      const x = (noise(i + 2) * W + 20 - y * 0.25) % W;
      p.line(x, y, x - 1, y + 4, '#6f82ad');
    }
  },

  'duong-dua-mua-lu'(p, t) {
    p.sky(0, 116, ['#2b1f5c', '#7b2f6b', '#d9485a', '#ff8a47', '#ffd166']);
    p.disc(212, 92, 26, '#fff0b0');
    for (let y = 92; y < 118; y += 5) p.rect(180, y, 66, 1 + Math.floor((y - 92) / 9), '#ff9a4d');
    p.ridge(112, 14, 18, 21, '#6a2a55');
    [[6, 84, 48], [50, 96, 38], [244, 90, 44], [284, 78, 40]].forEach(([x, y, w], i) => {
      p.rect(x + 3, y, w - 6, 118 - y, '#2c1436');
      p.poly([[x - 2, y + 1], [x + w / 2, y - 16 + i * 2], [x + w + 2, y + 1]], '#1a0b24');
      p.rect(x + 10, y + 8, 6, 7, '#ffd166');
    });
    for (const x of [96, 156, 270]) {
      p.rect(x, 46, 3, 72, '#1a0b24');
      p.rect(x - 8, 50, 19, 2, '#1a0b24');
    }
    p.line(0, 54, 97, 50, '#1a0b24');
    p.line(97, 50, 157, 52, '#1a0b24');
    p.line(157, 52, 271, 50, '#1a0b24');
    p.line(271, 50, 320, 56, '#1a0b24');
    p.reflect(116, '#10304a', t);
    for (let i = 0; i < 50; i++) p.rect((noise(i) * W - t * 70 * (0.4 + noise(i + 1)) + W * 99) % W, 120 + noise(i + 2) * 58, 3 + noise(i + 3) * 9, 1, '#7fb6c4');
    const bob = Math.round(Math.sin(t * 7));
    for (let i = 0; i < 46; i++) {
      const life = (t * 1.8 + noise(i)) % 1;
      p.rect(112 - life * 90, 154 - Math.sin(life * Math.PI) * noise(i + 8) * 26 + bob + life * 8, 2, 2, life < 0.5 ? '#ffffff' : '#a9d8df');
    }
    p.poly([[104, 142 + bob], [176, 138 + bob], [216, 130 + bob], [190, 156 + bob], [114, 158 + bob]], '#f4efe4');
    p.poly([[108, 149 + bob], [201, 143 + bob], [190, 156 + bob], [114, 158 + bob]], '#d8362b');
    p.disc(146, 119 + bob, 7, '#1a0b24');
    p.rect(146, 114 + bob, 9, 3, '#ffd166');
    p.poly([[136, 125 + bob], [154, 124 + bob], [166, 141 + bob], [134, 142 + bob]], '#1a0b24');
    p.line(154, 130 + bob, 170, 134 + bob, '#1a0b24');
  },

  'kiem-khach-giay'(p, t) {
    p.sky(0, 150, ['#7e1420', '#a81f27', '#d2432f', '#e9784a']);
    p.disc(160, 70, 46, '#f6e7c4');
    p.ridge(122, 52, 44, 31, '#8a2a33');
    p.ridge(134, 30, 26, 57, '#57121f');
    p.rect(0, 146, W, 34, '#19070d');
    for (let x = 0; x < W; x += 3) p.line(x, 147, x + Math.sin(t * 2 + x) * 2, 142 - noise(x) * 6, '#19070d');
    const breathe = Math.round(Math.sin(t * 2.5));
    const figure = (x, dir, light, shade, sash) => {
      const y = 146;
      p.poly([[x - 16, y], [x - 2, y - 30], [x + 3 * dir, y]], shade);
      p.poly([[x + 16, y], [x - 2, y - 30], [x + 3 * dir, y]], light);
      p.poly([[x - 12, y - 24], [x, y - 52 + breathe], [x + 12, y - 24]], light);
      p.poly([[x - 12 * dir, y - 24], [x, y - 52 + breathe], [x - 2 * dir, y - 24]], shade);
      p.poly([[x - 15, y - 54 + breathe], [x, y - 68 + breathe], [x + 15, y - 54 + breathe]], '#19070d');
      p.disc(x, y - 52 + breathe, 4, light);
      p.line(x - 9, y - 30, x + 9, y - 30, sash);
      p.line(x + 8 * dir, y - 34 + breathe, x + 52 * dir, y - 66 + breathe, '#e8eefc');
      p.line(x + 8 * dir, y - 33 + breathe, x + 52 * dir, y - 65 + breathe, '#8d9ab8');
      p.line(x + 5 * dir, y - 38 + breathe, x + 12 * dir, y - 29 + breathe, '#19070d');
    };
    figure(84, 1, '#fbf6ea', '#cdbf9d', '#c92a22');
    figure(240, -1, '#3b3550', '#241f36', '#f6c453');
    for (let i = 0; i < 46; i++) {
      const x = (noise(i) * W + t * (9 + (i % 5) * 4) + Math.sin(t * 2 + i) * 7) % W;
      const y = (noise(i + 3) * H + t * (7 + (i % 3) * 5)) % H;
      const s = 1 + (i % 3);
      p.poly([[x, y], [x + s * 2, y + Math.sin(t * 4 + i) * 2], [x + s, y + s + 1]], i % 4 ? '#fbf1d8' : '#19070d');
    }
  },

  'rung-biet-noi'(p, t) {
    p.sky(0, H, ['#0c3a34', '#0b2e2a', '#061a1a']);
    for (let i = 0; i < 26; i++) {
      const x = noise(i + 70) * W;
      p.rect(x, 0, 3 + noise(i) * 6, H, '#124a3d');
    }
    for (const [x, w] of [[58, 26], [196, 40], [270, 14]])
      for (let y = 0; y < 150; y++)
        for (let i = 0; i < w; i++)
          if (dither(x + i, y) < 0.3 + Math.sin(t * 0.8 + x) * 0.08) p.px(x + i - y * 0.3, y, '#4f9e6a');
    for (let i = 0; i < 12; i++) {
      const x = noise(i + 90) * W;
      const w = 6 + noise(i + 2) * 8;
      if (Math.abs(x - 160) > 60) p.poly([[x, 0], [x + w, 0], [x + w + 4, 160], [x - 4, 160]], '#082421');
    }
    // cây có mặt
    p.poly([[132, 0], [188, 0], [184, 60], [192, 120], [220, 166], [100, 166], [128, 120], [136, 60]], '#2a1d18');
    p.poly([[136, 30], [96, 2], [86, 8], [138, 58]], '#2a1d18');
    p.poly([[184, 36], [236, 6], [246, 14], [182, 66]], '#2a1d18');
    for (let i = 0; i < 30; i++) p.line(138 + noise(i) * 44, noise(i + 1) * 150, 138 + noise(i) * 44, noise(i + 1) * 150 + 6 + noise(i + 2) * 12, '#3f2c22');
    const blink = t % 4 > 3.8 ? 1 : 5;
    for (const x of [146, 175]) {
      p.glow(x, 82, 14, '#8a7a2a', 0.8);
      p.rect(x - 4, 82 - blink / 2, 9, blink, '#ffe27a');
      p.rect(x - 1, 82 - blink / 2, 3, blink, '#3a2a10');
    }
    const talk = 6 + Math.round(Math.abs(Math.sin(t * 3)) * 6);
    p.poly([[148, 104], [174, 104], [168, 104 + talk], [154, 104 + talk]], '#0a0605');
    p.ridge(166, 8, 12, 77, '#04100f');
    // người lữ hành và cây đèn nhỏ
    p.glow(78, 156, 22, '#6d6a33', 0.9);
    p.disc(70, 148, 4, '#020807');
    p.poly([[66, 151], [75, 151], [78, 168], [63, 168]], '#020807');
    p.disc(79, 158, 2, '#ffe27a');
    for (let i = 0; i < 40; i++) {
      const x = noise(i) * W + Math.sin(t * 0.9 + i) * 8;
      const y = 40 + noise(i + 4) * 130 + Math.cos(t * 0.7 + i * 2) * 6;
      if (Math.sin(t * 2 + i * 3) > -0.3) p.px(x, y, '#d8f26a');
    }
  },
};

export function draw(id, t = 0) {
  const p = painter();
  scenes[id](p, t);
  return p.data;
}

export const sceneIds = Object.keys(scenes);
