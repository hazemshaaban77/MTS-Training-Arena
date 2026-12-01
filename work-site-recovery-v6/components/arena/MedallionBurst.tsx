'use client';
/**
 * MedallionBurst: the artwork inside the gold circle on the activity intro splash.
 *
 * Direction C - broadcast light package. One parameterised rig for all ten games:
 * a rotating ray burst, a fine tick ring, the game emblem in stamped gold, a hot
 * anamorphic streak and a travelling sweep, with a little drifting dust.
 *
 * Performance: every heavy layer is pre-rendered once into an offscreen canvas at
 * mount and on resize; the animation loop only composites a handful of drawImage
 * calls plus ~36 particle dots. No WebGL, no shadow maps, no post-processing, one
 * clock. prefers-reduced-motion renders a single still frame and stops the loop.
 * Decorative only: it holds no answers, scores or session state.
 */
import { useEffect, useRef } from 'react';
import {
  MEDALLION_ACCENT,
  buildBurstLayer,
  buildEmblemLayer,
  buildStreakLayer,
  buildSweepLayer,
  normalizeKind
} from '../../lib/arena-medallion';

type Props = { kind?: string; ar?: boolean };

type Layers = {
  burst: HTMLCanvasElement;
  emblem: HTMLCanvasElement;
  streak: HTMLCanvasElement;
  sweep: HTMLCanvasElement;
  size: number;
};

type Mote = { angle: number; radius: number; speed: number; phase: number };

const TAU = Math.PI * 2;

export default function MedallionBurst({ kind = 'quiz' }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const key = normalizeKind(kind);
    const accent = MEDALLION_ACCENT[key];
    const reduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let layers: Layers | null = null;
    let raf = 0;
    let disposed = false;
    let visible = true;
    let cssSize = 0;
    let start = 0;

    const motes: Mote[] = Array.from({ length: 36 }, () => ({
      angle: Math.random() * TAU,
      radius: 0.18 + Math.random() * 0.72,
      speed: 0.02 + Math.random() * 0.06,
      phase: Math.random()
    }));

    const build = (css: number) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const px = Math.max(96, Math.round(css * dpr));
      canvas.width = px;
      canvas.height = px;
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      const layerSize = Math.min(1024, px);
      layers = {
        burst: buildBurstLayer(key, layerSize),
        emblem: buildEmblemLayer(key, Math.round(layerSize * 0.62)),
        streak: buildStreakLayer(layerSize),
        sweep: buildSweepLayer(layerSize),
        size: px
      };
      cssSize = css;
    };

    const draw = (t: number) => {
      if (!layers) return;
      const S = layers.size;
      const C = S / 2;
      ctx.clearRect(0, 0, S, S);

      // rotating ray burst + tick ring
      const spin = t * 0.055;
      ctx.save();
      ctx.translate(C, C);
      ctx.rotate(spin);
      ctx.globalAlpha = 0.9 + 0.1 * Math.sin(t * 1.1);
      ctx.drawImage(layers.burst, -C, -C, S, S);
      ctx.restore();
      ctx.globalAlpha = 1;

      // emblem, breathing very slightly
      const breathe = 1 + 0.008 * Math.sin(t * 1.6);
      const es = layers.emblem.width * breathe;
      ctx.drawImage(layers.emblem, C - es / 2, C - es / 2, es, es);

      // anamorphic streak through the centre
      ctx.globalAlpha = 0.55 + 0.3 * Math.sin(t * 1.9 + 1);
      ctx.drawImage(layers.streak, 0, 0, S, S);
      ctx.globalAlpha = 1;

      // travelling sweep, once per 5.5s
      const cycle = 5.5;
      const phase = (t % cycle) / cycle;
      const sweepX = -S * 0.7 + S * 1.4 * phase;
      ctx.save();
      ctx.globalAlpha = 0.5 * Math.sin(Math.PI * phase);
      ctx.drawImage(layers.sweep, sweepX, sweepX * 0.6, S, S);
      ctx.restore();
      ctx.globalAlpha = 1;

      // drifting dust
      ctx.fillStyle = accent;
      for (const m of motes) {
        const a = m.angle + t * m.speed;
        const r = m.radius * C * (0.95 + 0.05 * Math.sin(t * 0.7 + m.phase * TAU));
        const x = C + Math.cos(a) * r;
        const y = C + Math.sin(a) * r;
        const alpha = 0.18 + 0.32 * (0.5 + 0.5 * Math.sin(t * 0.9 + m.phase * TAU));
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(x, y, Math.max(1, S * 0.0022), 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const loop = (now: number) => {
      if (disposed) return;
      if (!start) start = now;
      const t = (now - start) / 1000;
      draw(t);
      raf = window.requestAnimationFrame(loop);
    };

    const stop = () => {
      if (raf) window.cancelAnimationFrame(raf);
      raf = 0;
    };

    const play = () => {
      if (reduced) {
        draw(0);
        return;
      }
      if (!raf && visible && !document.hidden) raf = window.requestAnimationFrame(loop);
    };

    const measure = () => {
      const css = Math.round(host.getBoundingClientRect().width || 0);
      if (css < 40) return;
      if (layers && Math.abs(css - cssSize) < 2) return;
      build(css);
      draw(0);
      play();
    };

    // fonts feed the two emblem glyphs; draw once they are ready
    const onFonts = () => { measure(); };
    if (document.fonts?.ready) document.fonts.ready.then(onFonts).catch(() => {});

    const ro = new ResizeObserver(() => measure());
    ro.observe(host);
    measure();

    const onVisibility = () => {
      if (document.hidden) stop();
      else play();
    };
    document.addEventListener('visibilitychange', onVisibility);

    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver === 'function') {
      io = new IntersectionObserver((entries) => {
        visible = entries.some((e) => e.isIntersecting);
        if (visible) play();
        else stop();
      }, { threshold: 0.05 });
      io.observe(host);
    }

    return () => {
      disposed = true;
      stop();
      ro.disconnect();
      io?.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [kind]);

  return (
    <div ref={hostRef} className="medallion-burst" aria-hidden="true" data-medallion={normalizeKind(kind)} style={{ width: '100%', height: '100%', display: 'block' }}>
      <canvas ref={canvasRef} />
    </div>
  );
}
