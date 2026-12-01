/**
 * Medallion "light burst" artwork for the activity intro splash.
 *
 * One parameterised system for all ten games: every game supplies an emblem
 * drawing plus an accent colour, and the same burst/tick/streak/sweep rig
 * renders it. Layers are pre-rendered once into offscreen canvases, so the
 * per-frame cost is a handful of drawImage calls and a slow drift of a few
 * dozen particles. No WebGL, no shadow maps, no post-processing.
 */

export type MedallionKind =
  | 'quiz' | 'wheel' | 'championship' | 'plan' | 'escape'
  | 'poll' | 'order' | 'box' | 'cards' | 'scenario';

/** Accent per game. Matches the accents already used by the 3D stage. */
export const MEDALLION_ACCENT: Record<MedallionKind, string> = {
  quiz: '#47c8ff',
  championship: '#ffd278',
  wheel: '#f2ab48',
  escape: '#23dcb4',
  box: '#e2ab55',
  poll: '#6abaff',
  plan: '#4ff0ce',
  order: '#c694ff',
  cards: '#ffc57b',
  scenario: '#e79673'
};

export function normalizeKind(type: string): MedallionKind {
  const map: Record<string, MedallionKind> = {
    'Quiz': 'quiz',
    'Ultimate Game Show': 'championship',
    'Wheel of Fortune': 'wheel',
    'Spin Wheel': 'wheel',
    'Escape Room': 'escape',
    'Open the Box': 'box',
    'Live Poll': 'poll',
    'Meta Plan': 'plan',
    'Categorize': 'plan',
    'Order It': 'order',
    'Flashcards': 'cards',
    'Scenario Challenge': 'scenario'
  };
  return map[type] || 'quiz';
}

type Ctx = CanvasRenderingContext2D;

const make = (size: number): { canvas: HTMLCanvasElement; ctx: Ctx } => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = Math.max(64, Math.round(size));
  const ctx = canvas.getContext('2d') as Ctx;
  return { canvas, ctx };
};

const roundedRect = (ctx: Ctx, w: number, h: number, r: number) => {
  ctx.beginPath();
  ctx.moveTo(-w / 2 + r, -h / 2);
  ctx.arcTo(w / 2, -h / 2, w / 2, h / 2, r);
  ctx.arcTo(w / 2, h / 2, -w / 2, h / 2, r);
  ctx.arcTo(-w / 2, h / 2, -w / 2, -h / 2, r);
  ctx.arcTo(-w / 2, -h / 2, w / 2, -h / 2, r);
  ctx.closePath();
};

const goldStroke = (ctx: Ctx, s: number) => {
  const g = ctx.createLinearGradient(-s * 0.5, -s * 0.5, s * 0.5, s * 0.5);
  g.addColorStop(0, '#fff3d0');
  g.addColorStop(0.28, '#f4c56c');
  g.addColorStop(0.6, '#dc9f38');
  g.addColorStop(0.86, '#ad7018');
  g.addColorStop(1, '#7d4a0b');
  return g;
};

/**
 * Draws the game emblem as line/relief artwork in a 512 unit box centred on 0,0.
 * Each game gets a genuinely different silhouette, not a recolour.
 */
function drawEmblemShape(ctx: Ctx, kind: MedallionKind) {
  const S = 512;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  switch (kind) {
    case 'quiz': {
      ctx.lineWidth = 30;
      roundedRect(ctx, 300, 300, 70);
      ctx.stroke();
      ctx.font = '700 236px Cairo, "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', 0, 8);
      break;
    }
    case 'wheel': {
      const R = 205;
      ctx.lineWidth = 22;
      ctx.beginPath();
      ctx.arc(0, 0, R, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 8; i++) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, R - 10, i * Math.PI / 4 + 0.02, (i + 1) * Math.PI / 4 - 0.02);
        ctx.closePath();
        if (i % 2) { ctx.globalAlpha = 0.5; ctx.fill(); ctx.globalAlpha = 1; }
      }
      ctx.beginPath(); ctx.arc(0, 0, 42, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, -R - 40); ctx.lineTo(36, -R + 24); ctx.lineTo(-36, -R + 24);
      ctx.closePath(); ctx.fill();
      break;
    }
    case 'championship': {
      ctx.lineWidth = 26;
      ctx.beginPath();
      ctx.moveTo(-118, -168); ctx.lineTo(118, -168); ctx.lineTo(110, -34);
      ctx.quadraticCurveTo(94, 78, 0, 94);
      ctx.quadraticCurveTo(-94, 78, -110, -34);
      ctx.closePath(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-118, -138); ctx.quadraticCurveTo(-212, -118, -196, -28);
      ctx.quadraticCurveTo(-184, 24, -116, -8); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(118, -138); ctx.quadraticCurveTo(212, -118, 196, -28);
      ctx.quadraticCurveTo(184, 24, 116, -8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 94); ctx.lineTo(0, 148); ctx.stroke();
      ctx.lineWidth = 36;
      ctx.beginPath(); ctx.moveTo(-94, 176); ctx.lineTo(94, 176); ctx.stroke();
      break;
    }
    case 'plan': {
      const pts: Array<[number, number]> = [[0, -186], [-158, -40], [158, -40], [0, 108]];
      ctx.lineWidth = 18;
      ctx.beginPath();
      pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      ctx.closePath(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -186); ctx.lineTo(0, 108); ctx.stroke();
      pts.forEach((p) => { ctx.beginPath(); ctx.arc(p[0], p[1], 30, 0, Math.PI * 2); ctx.fill(); });
      break;
    }
    case 'escape': {
      ctx.lineWidth = 24;
      ctx.beginPath();
      ctx.moveTo(-146, 188); ctx.lineTo(-146, -40);
      ctx.quadraticCurveTo(-146, -188, 0, -188);
      ctx.quadraticCurveTo(146, -188, 146, -40);
      ctx.lineTo(146, 188);
      ctx.closePath(); ctx.stroke();
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(-92, 188); ctx.lineTo(-92, -30);
      ctx.quadraticCurveTo(-92, -136, 0, -136);
      ctx.quadraticCurveTo(92, -136, 92, -30);
      ctx.lineTo(92, 188); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -12, 30, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-14, 8); ctx.lineTo(-23, 86); ctx.lineTo(23, 86); ctx.lineTo(14, 8);
      ctx.closePath(); ctx.fill();
      break;
    }
    case 'poll': {
      [110, 190, 268, 150].forEach((h, i) => {
        const w = 64, px = -150 + i * 100;
        ctx.save();
        ctx.translate(px + w / 2, 190 - h / 2);
        ctx.globalAlpha = 0.92;
        roundedRect(ctx, w, h, 20);
        ctx.fill();
        ctx.restore();
        ctx.globalAlpha = 1;
      });
      ctx.lineWidth = 16;
      ctx.beginPath(); ctx.moveTo(-184, 190); ctx.lineTo(196, 190); ctx.stroke();
      break;
    }
    case 'order': {
      [0, 1, 2].forEach((i) => {
        ctx.save();
        ctx.translate(0, -122 + i * 122);
        ctx.lineWidth = 20;
        roundedRect(ctx, 300, 88, 26);
        ctx.stroke();
        ctx.font = '700 64px Cairo, "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.globalAlpha = 0.8;
        ctx.fillText(String(i + 1), -104, 4);
        ctx.globalAlpha = 1;
        ctx.restore();
      });
      break;
    }
    case 'box': {
      ctx.lineWidth = 22;
      ctx.save(); ctx.translate(0, 44); roundedRect(ctx, 300, 190, 26); ctx.stroke(); ctx.restore();
      ctx.save(); ctx.translate(0, -116); roundedRect(ctx, 330, 80, 20); ctx.stroke(); ctx.restore();
      ctx.fillRect(-20, -156, 40, 350);
      ctx.beginPath();
      ctx.moveTo(-20, -156); ctx.quadraticCurveTo(-142, -250, -150, -148);
      ctx.quadraticCurveTo(-118, -92, -20, -126); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(20, -156); ctx.quadraticCurveTo(142, -250, 150, -148);
      ctx.quadraticCurveTo(118, -92, 20, -126); ctx.fill();
      break;
    }
    case 'cards': {
      ctx.save();
      ctx.translate(-46, 10); ctx.rotate(-0.16);
      ctx.lineWidth = 22; roundedRect(ctx, 248, 328, 30); ctx.stroke();
      ctx.restore();
      ctx.save();
      ctx.translate(56, -8); ctx.rotate(0.13);
      ctx.lineWidth = 22; ctx.globalAlpha = 0.85;
      roundedRect(ctx, 248, 328, 30); ctx.stroke();
      ctx.globalAlpha = 0.55; ctx.lineWidth = 14;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(-4, -58 + i * 58); ctx.lineTo(158, -58 + i * 58);
        ctx.stroke();
      }
      ctx.restore();
      break;
    }
    case 'scenario': {
      ctx.lineWidth = 28;
      ctx.beginPath();
      ctx.moveTo(0, 198); ctx.lineTo(0, 40);
      ctx.moveTo(0, 40); ctx.quadraticCurveTo(0, -40, -138, -94);
      ctx.moveTo(0, 40); ctx.quadraticCurveTo(0, -40, 138, -94);
      ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 212, 26, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(-138, -108, 34, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(138, -108, 34, 0, Math.PI * 2); ctx.fill();
      break;
    }
  }
}

/** Pre-rendered emblem with a stamped-foil look (gradient, bevel, soft drop). */
export function buildEmblemLayer(kind: MedallionKind, size: number): HTMLCanvasElement {
  const S = Math.max(128, Math.round(size));
  const shape = make(S);
  shape.ctx.translate(S / 2, S / 2);
  shape.ctx.scale(S / 512, S / 512);
  const gradient = goldStroke(shape.ctx, 512);
  shape.ctx.fillStyle = gradient;
  shape.ctx.strokeStyle = gradient;
  drawEmblemShape(shape.ctx, kind);

  const out = make(S);
  const ctx = out.ctx;
  // warm halo so the emblem separates from the burst
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.filter = `blur(${Math.max(3, S * 0.03)}px)`;
  ctx.drawImage(shape.canvas, 0, 0);
  ctx.restore();
  // soft drop
  ctx.globalAlpha = 0.5;
  ctx.filter = `blur(${Math.max(2, S * 0.012)}px)`;
  ctx.drawImage(shape.canvas, S * 0.012, S * 0.02);
  ctx.filter = 'none';
  // bevel: light up-left, dark down-right
  const light = make(S);
  light.ctx.drawImage(shape.canvas, 0, 0);
  light.ctx.globalCompositeOperation = 'source-in';
  light.ctx.fillStyle = '#fff8e4';
  light.ctx.fillRect(0, 0, S, S);
  const dark = make(S);
  dark.ctx.drawImage(shape.canvas, 0, 0);
  dark.ctx.globalCompositeOperation = 'source-in';
  dark.ctx.fillStyle = '#4a2c08';
  dark.ctx.fillRect(0, 0, S, S);

  ctx.globalAlpha = 0.9;
  ctx.filter = `blur(${Math.max(0.6, S * 0.002)}px)`;
  ctx.drawImage(light.canvas, -S * 0.006, -S * 0.006);
  ctx.drawImage(dark.canvas, S * 0.006, S * 0.008);
  ctx.filter = 'none';
  ctx.globalAlpha = 1;
  ctx.drawImage(shape.canvas, 0, 0);
  return out.canvas;
}

/** Pre-rendered ray burst + fine tick ring + faint concentric rings. */
export function buildBurstLayer(kind: MedallionKind, size: number): HTMLCanvasElement {
  const S = Math.max(128, Math.round(size));
  const { canvas, ctx } = make(S);
  const C = S / 2;
  const accent = MEDALLION_ACCENT[kind];

  // concentric hairlines
  ctx.save();
  ctx.translate(C, C);
  [0.86, 0.72, 0.6].forEach((r, i) => {
    ctx.beginPath();
    ctx.arc(0, 0, C * r, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255,214,138,${0.1 - i * 0.02})`;
    ctx.lineWidth = Math.max(1, S * 0.0016);
    ctx.stroke();
  });
  ctx.restore();

  // rays
  const rays = 26;
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * Math.PI * 2;
    const width = (i % 3 === 0 ? 0.055 : 0.024);
    const inner = C * 0.16;
    const outer = C * 0.98;
    ctx.save();
    ctx.translate(C, C);
    ctx.rotate(a);
    const g = ctx.createLinearGradient(inner, 0, outer, 0);
    g.addColorStop(0, 'rgba(255,226,170,0)');
    g.addColorStop(0.35, i % 3 === 0 ? 'rgba(255,222,164,0.46)' : 'rgba(255,214,150,0.24)');
    g.addColorStop(1, 'rgba(255,190,110,0)');
    ctx.beginPath();
    ctx.moveTo(inner, 0);
    ctx.lineTo(outer * Math.cos(-width), outer * Math.sin(-width));
    ctx.lineTo(outer * Math.cos(width), outer * Math.sin(width));
    ctx.closePath();
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();
  }

  // accent wash so each game reads differently
  const wash = ctx.createRadialGradient(C, C, C * 0.05, C, C, C * 0.95);
  wash.addColorStop(0, `${accent}55`);
  wash.addColorStop(0.55, `${accent}24`);
  wash.addColorStop(1, `${accent}00`);
  ctx.fillStyle = wash;
  ctx.beginPath();
  ctx.arc(C, C, C, 0, Math.PI * 2);
  ctx.fill();

  // rim vignette so the emblem and ticks stay crisp against the rays
  const vig = ctx.createRadialGradient(C, C, C * 0.55, C, C, C);
  vig.addColorStop(0, 'rgba(3,8,18,0)');
  vig.addColorStop(1, 'rgba(3,8,18,0.55)');
  ctx.fillStyle = vig;
  ctx.beginPath();
  ctx.arc(C, C, C, 0, Math.PI * 2);
  ctx.fill();

  // tick ring
  const ticks = 72;
  for (let i = 0; i < ticks; i++) {
    const a = (i / ticks) * Math.PI * 2;
    const long = i % 6 === 0;
    const len = long ? C * 0.055 : C * 0.026;
    const r1 = C * 0.9;
    ctx.save();
    ctx.translate(C, C);
    ctx.rotate(a);
    ctx.strokeStyle = long ? 'rgba(255,224,166,0.55)' : 'rgba(255,224,166,0.22)';
    ctx.lineWidth = Math.max(1, S * (long ? 0.004 : 0.0025));
    ctx.beginPath();
    ctx.moveTo(r1, 0);
    ctx.lineTo(r1 + len, 0);
    ctx.stroke();
    ctx.restore();
  }
  return canvas;
}

/** Pre-rendered anamorphic streak (a horizontal light bar through the centre). */
export function buildStreakLayer(size: number): HTMLCanvasElement {
  const S = Math.max(128, Math.round(size));
  const { canvas, ctx } = make(S);
  const h = Math.max(2, S * 0.012);
  const g = ctx.createLinearGradient(0, 0, S, 0);
  g.addColorStop(0, 'rgba(120,200,255,0)');
  g.addColorStop(0.34, 'rgba(160,215,255,0.38)');
  g.addColorStop(0.5, 'rgba(255,255,255,0.92)');
  g.addColorStop(0.66, 'rgba(160,215,255,0.38)');
  g.addColorStop(1, 'rgba(120,200,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, S / 2 - h / 2, S, h);
  // bloom around the bar
  const b = ctx.createLinearGradient(0, S / 2 - h * 6, 0, S / 2 + h * 6);
  b.addColorStop(0, 'rgba(160,215,255,0)');
  b.addColorStop(0.5, 'rgba(200,230,255,0.16)');
  b.addColorStop(1, 'rgba(160,215,255,0)');
  ctx.fillStyle = b;
  ctx.fillRect(0, S / 2 - h * 6, S, h * 12);
  return canvas;
}

/** Pre-rendered diagonal sweep used as the travelling highlight. */
export function buildSweepLayer(size: number): HTMLCanvasElement {
  const S = Math.max(128, Math.round(size));
  const { canvas, ctx } = make(S);
  const g = ctx.createLinearGradient(0, 0, S, S);
  g.addColorStop(0, 'rgba(255,255,255,0)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.35)');
  g.addColorStop(0.5, 'rgba(255,255,255,0.7)');
  g.addColorStop(0.55, 'rgba(255,255,255,0.35)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  ctx.globalCompositeOperation = 'destination-in';
  const rg = ctx.createRadialGradient(S / 2, S / 2, S * 0.1, S / 2, S / 2, S * 0.5);
  rg.addColorStop(0, 'rgba(0,0,0,1)');
  rg.addColorStop(0.86, 'rgba(0,0,0,1)');
  rg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, S, S);
  return canvas;
}
