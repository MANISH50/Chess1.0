import * as THREE from 'three';

/**
 * Textures painted in code on a <canvas>: marble, stone, earth, fog, fire and glow.
 * No image files, so nothing to download or license.
 */

/** A small seeded random generator, so the scene looks the same on every visit. */
export function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvas(w: number, h = w): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function texture(c: HTMLCanvasElement, srgb = true): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Thin wandering veins, drawn as faint random walks. */
function veins(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string, rand: () => number, count: number) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.strokeStyle = color;
  for (let i = 0; i < count; i++) {
    let px = x + rand() * w;
    let py = y + rand() * h;
    let angle = rand() * Math.PI * 2;
    ctx.lineWidth = 0.4 + rand() * 1.3;
    ctx.globalAlpha = 0.15 + rand() * 0.35;
    ctx.beginPath();
    ctx.moveTo(px, py);
    for (let s = 0; s < 40; s++) {
      angle += (rand() - 0.5) * 0.7;
      px += Math.cos(angle) * (w / 30);
      py += Math.sin(angle) * (h / 30);
      ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** The 8x8 board: white marble and black marble squares. a1 (bottom-left for White) is dark. */
export function boardTexture(): THREE.CanvasTexture {
  const size = 1024;
  const sq = size / 8;
  const [c, ctx] = canvas(size);
  const rand = seeded(64);
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const light = (row + col) % 2 === 0; // row 0 is rank 8 (the top of the canvas): a8 is light
      const x = col * sq;
      const y = row * sq;
      const g = ctx.createLinearGradient(x, y, x + sq, y + sq);
      if (light) {
        g.addColorStop(0, '#e9e7e1');
        g.addColorStop(1, '#cfccc4');
      } else {
        g.addColorStop(0, '#17181b');
        g.addColorStop(1, '#0b0b0d');
      }
      ctx.fillStyle = g;
      ctx.fillRect(x, y, sq, sq);
      veins(ctx, x, y, sq, sq, light ? '#8d8a84' : '#4a4d55', rand, light ? 5 : 4);
    }
  }
  // Fine lines between the squares, like inlaid stone.
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 8; i++) {
    ctx.beginPath();
    ctx.moveTo(i * sq, 0);
    ctx.lineTo(i * sq, size);
    ctx.moveTo(0, i * sq);
    ctx.lineTo(size, i * sq);
    ctx.stroke();
  }
  return texture(c);
}

/** Rough dark stone for the board frame, pillars and walls. */
export function stoneTexture(seed = 7, base = '#3a3b3f'): THREE.CanvasTexture {
  const [c, ctx] = canvas(256);
  const rand = seeded(seed);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) {
    const v = Math.floor(rand() * 60) - 30;
    ctx.fillStyle = `rgba(${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${Math.abs(v) / 400})`;
    ctx.fillRect(rand() * 256, rand() * 256, 1 + rand() * 3, 1 + rand() * 3);
  }
  veins(ctx, 0, 0, 256, 256, '#16171a', rand, 6);
  const t = texture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Scorched earth for the battlefield ground. */
export function groundTexture(): THREE.CanvasTexture {
  const [c, ctx] = canvas(512);
  const rand = seeded(11);
  ctx.fillStyle = '#25221e';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 260; i++) {
    const r = 10 + rand() * 50;
    const x = rand() * 512;
    const y = rand() * 512;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const dark = rand() < 0.6;
    g.addColorStop(0, dark ? 'rgba(10,9,8,0.35)' : 'rgba(70,62,52,0.25)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 4000; i++) {
    ctx.fillStyle = rand() < 0.5 ? 'rgba(0,0,0,0.25)' : 'rgba(120,110,95,0.12)';
    ctx.fillRect(rand() * 512, rand() * 512, 1 + rand() * 2, 1 + rand() * 2);
  }
  const t = texture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** A soft round glow, for the moon halo, the check warning and embers. */
export function glowTexture(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)'): THREE.CanvasTexture {
  const [c, ctx] = canvas(128);
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, inner);
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return texture(c);
}

/** The moon: a pale disc with darker seas. */
export function moonTexture(): THREE.CanvasTexture {
  const [c, ctx] = canvas(256);
  const rand = seeded(3);
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(236,236,226,1)');
  g.addColorStop(0.42, 'rgba(214,218,214,1)');
  g.addColorStop(0.47, 'rgba(160,175,200,0.35)');
  g.addColorStop(1, 'rgba(120,140,180,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  ctx.save();
  ctx.beginPath();
  ctx.arc(128, 128, 54, 0, Math.PI * 2);
  ctx.clip();
  for (let i = 0; i < 14; i++) {
    const r = 6 + rand() * 18;
    ctx.fillStyle = `rgba(120,124,128,${0.15 + rand() * 0.25})`;
    ctx.beginPath();
    ctx.arc(80 + rand() * 96, 80 + rand() * 96, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  return texture(c);
}

/** A wisp of fog or cloud: overlapping soft blobs. */
export function fogTexture(seed = 5): THREE.CanvasTexture {
  const [c, ctx] = canvas(256);
  const rand = seeded(seed);
  for (let i = 0; i < 40; i++) {
    const r = 20 + rand() * 60;
    const x = 40 + rand() * 176;
    const y = 70 + rand() * 116;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,0.18)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  return texture(c);
}

/** A flame: hot white core, orange body, fading at the top. */
export function flameTexture(): THREE.CanvasTexture {
  const [c, ctx] = canvas(64, 128);
  const g = ctx.createRadialGradient(32, 96, 2, 32, 80, 60);
  g.addColorStop(0, 'rgba(255,246,214,1)');
  g.addColorStop(0.25, 'rgba(255,176,72,0.95)');
  g.addColorStop(0.6, 'rgba(214,72,20,0.55)');
  g.addColorStop(1, 'rgba(120,20,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(32, 2);
  ctx.bezierCurveTo(58, 52, 62, 100, 32, 126);
  ctx.bezierCurveTo(2, 100, 6, 52, 32, 2);
  ctx.fill();
  return texture(c);
}

/** A torn banner: dark cloth with a faded emblem and a ragged lower edge. */
export function bannerTexture(cloth: string, emblem: string, seed: number): THREE.CanvasTexture {
  const [c, ctx] = canvas(128, 256);
  const rand = seeded(seed);
  ctx.fillStyle = cloth;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(128, 0);
  let y = 200;
  for (let x = 128; x >= 0; x -= 8) {
    ctx.lineTo(x, y + rand() * 50);
    y = 190 + rand() * 30;
  }
  ctx.closePath();
  ctx.fill();
  // Holes from arrows and fire.
  ctx.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.arc(rand() * 128, 40 + rand() * 170, 2 + rand() * 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
  // A simple emblem: a tower, the rook.
  ctx.fillStyle = emblem;
  ctx.globalAlpha = 0.75;
  ctx.fillRect(46, 70, 36, 60);
  for (let i = 0; i < 3; i++) ctx.fillRect(42 + i * 16, 58, 12, 14);
  ctx.fillRect(40, 128, 48, 10);
  return texture(c);
}

/** The engraved letters and numbers around the board edge. */
export function labelTexture(text: string): THREE.CanvasTexture {
  const [c, ctx] = canvas(64);
  ctx.font = '600 40px Cinzel, Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillText(text, 33, 35);
  ctx.fillStyle = '#b39b68';
  ctx.fillText(text, 32, 33);
  return texture(c);
}
