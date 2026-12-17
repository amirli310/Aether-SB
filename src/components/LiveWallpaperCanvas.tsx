import { useEffect, useRef } from 'react';
import { AccentTheme, LiveWallpaperId, StandbyStyleId } from '../types/standby';
import { LIVE_WALLPAPERS } from '../utils/standbyPresets';

interface LiveWallpaperCanvasProps {
  wallpaperId: LiveWallpaperId;
  styleId: StandbyStyleId;
  accent: AccentTheme;
  speed: number;
  blurPx: number;
  dimLevel: number;
  nightRedShift: boolean;
  audioEnergyRef: React.MutableRefObject<number>;
  customVideoUrl?: string;
}

interface Star {
  x: number;
  y: number;
  z: number;
  size: number;
  twinkleOffset: number;
}

interface RainDrop {
  x: number;
  y: number;
  len: number;
  speed: number;
  alpha: number;
}

interface BokehOrb {
  x: number;
  y: number;
  r: number;
  hue: string;
  vx: number;
  vy: number;
  alpha: number;
}

interface ParticleNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
}

export function LiveWallpaperCanvas({
  wallpaperId,
  styleId,
  accent,
  speed,
  blurPx,
  dimLevel,
  nightRedShift,
  audioEnergyRef,
  customVideoUrl,
}: LiveWallpaperCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0.5,
    y: 0.5,
    active: false,
  });

  const wallpaperMeta = LIVE_WALLPAPERS.find((w) => w.id === wallpaperId) ?? LIVE_WALLPAPERS[0];
  const isGallery = wallpaperMeta.category === 'Cinematic Motion' && Boolean(wallpaperMeta.imagePath);
  const isCustomVideo = wallpaperId === 'custom-video' && Boolean(customVideoUrl);
  const isNightstandOled = styleId === 'nightstand-oled';

  const propsRef = useRef({
    wallpaperId,
    accent,
    speed,
    audioEnergyRef,
    isNightstandOled,
    nightRedShift,
  });

  propsRef.current = {
    wallpaperId,
    accent,
    speed,
    audioEnergyRef,
    isNightstandOled,
    nightRedShift,
  };

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      pointerRef.current = {
        x: e.clientX / Math.max(1, window.innerWidth),
        y: e.clientY / Math.max(1, window.innerHeight),
        active: true,
      };
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, []);

  useEffect(() => {
    if (isGallery || isCustomVideo) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const renderScale = 0.65;

    const resize = () => {
      width = Math.max(320, Math.floor(window.innerWidth * renderScale));
      height = Math.max(240, Math.floor(window.innerHeight * renderScale));
      canvas.width = width;
      canvas.height = height;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const stars: Star[] = Array.from({ length: 130 }, (_, i) => ({
      x: ((i * 73) % 1000) / 1000,
      y: ((i * 197) % 1000) / 1000,
      z: 0.25 + ((i * 37) % 100) / 120,
      size: 0.7 + ((i * 19) % 10) / 6,
      twinkleOffset: i * 0.7,
    }));

    const raindrops: RainDrop[] = Array.from({ length: 75 }, (_, i) => ({
      x: ((i * 131) % 1000) / 1000,
      y: ((i * 257) % 1000) / 1000,
      len: 14 + ((i * 17) % 26),
      speed: 0.35 + ((i * 29) % 40) / 100,
      alpha: 0.08 + ((i * 13) % 20) / 100,
    }));

    const bokehOrbs: BokehOrb[] = Array.from({ length: 14 }, (_, i) => ({
      x: ((i * 173) % 1000) / 1000,
      y: ((i * 311) % 1000) / 1000,
      r: 28 + ((i * 41) % 55),
      hue: i % 3 === 0 ? '#f59e0b' : i % 3 === 1 ? '#60a5fa' : '#fbbf24',
      vx: (((i % 5) - 2) * 0.00004) || 0.00002,
      vy: (((i % 3) - 1) * 0.00003) || 0.00002,
      alpha: 0.05 + ((i * 7) % 12) / 100,
    }));

    const particles: ParticleNode[] = Array.from({ length: 42 }, (_, i) => ({
      x: ((i * 157 + 23) % 1000) / 1000,
      y: ((i * 263 + 51) % 1000) / 1000,
      vx: ((((i * 11) % 7) - 3) * 0.00018) || 0.00012,
      vy: ((((i * 13) % 7) - 3) * 0.00016) || -0.00011,
      r: 1.4 + ((i * 7) % 4) * 0.45,
    }));

    let rafId = 0;
    let timerId = 0;
    let disposed = false;
    let simTime = 0;
    let lastTs = performance.now();
    const minFrameMs = 38;

    const drawFrame = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.08, Math.max(0.016, (now - lastTs) / 1000));
      lastTs = now;
      const {
        wallpaperId: wp,
        accent: acc,
        speed: spd,
        audioEnergyRef: energyRef,
        isNightstandOled: oled,
        nightRedShift: redShift,
      } = propsRef.current;

      const energy = energyRef.current || 0;
      simTime += dt * (prefersReducedMotion ? 0 : spd);

      if (oled && !redShift) {
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, width, height);
        const pulse = 0.06 + energy * 0.06 + Math.sin(simTime * 0.4) * 0.015;
        const grad = ctx.createRadialGradient(
          width * 0.5,
          height * 0.5,
          20,
          width * 0.5,
          height * 0.5,
          Math.max(width, height) * 0.55
        );
        grad.addColorStop(0, `rgba(185, 28, 28, ${pulse})`);
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      } else if (wp === 'aurora-silk') {
        const bg = ctx.createLinearGradient(0, 0, 0, height);
        bg.addColorStop(0, '#02060d');
        bg.addColorStop(0.55, '#04121b');
        bg.addColorStop(1, '#070b14');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, width, height);

        const ribbons = [
          { yBase: 0.38, amp: 38, freq: 0.0036, colorPeak: 'rgba(16, 185, 129, 0.28)', colorMid: 'rgba(14, 165, 233, 0.10)', phase: 0 },
          { yBase: 0.50, amp: 46, freq: 0.0028, colorPeak: 'rgba(56, 189, 248, 0.24)', colorMid: 'rgba(99, 102, 241, 0.08)', phase: 2.1 },
          { yBase: 0.64, amp: 32, freq: 0.0042, colorPeak: 'rgba(52, 211, 153, 0.20)', colorMid: 'rgba(6, 182, 212, 0.06)', phase: 4.3 },
        ];

        for (const r of ribbons) {
          const baseY = height * r.yBase;
          const ampBoost = r.amp * (1 + energy * 0.55);
          const ribbonHeight = height * 0.34;

          ctx.beginPath();
          const pts: [number, number][] = [];
          for (let x = 0; x <= width + 12; x += 12) {
            const wave =
              Math.sin(x * r.freq + simTime * 0.45 + r.phase) * ampBoost +
              Math.cos(x * r.freq * 0.55 - simTime * 0.3 + r.phase) * (ampBoost * 0.45);
            pts.push([x, baseY + wave]);
          }

          ctx.moveTo(pts[0][0], pts[0][1] - ribbonHeight * 0.4);
          for (let i = 1; i < pts.length; i++) {
            ctx.lineTo(pts[i][0], pts[i][1] - ribbonHeight * 0.4);
          }
          for (let i = pts.length - 1; i >= 0; i--) {
            ctx.lineTo(pts[i][0], pts[i][1] + ribbonHeight * 0.7);
          }
          ctx.closePath();

          const grad = ctx.createLinearGradient(0, baseY - ribbonHeight * 0.45, 0, baseY + ribbonHeight * 0.75);
          grad.addColorStop(0, 'rgba(2, 6, 13, 0)');
          grad.addColorStop(0.38, r.colorPeak);
          grad.addColorStop(0.72, r.colorMid);
          grad.addColorStop(1, 'rgba(2, 6, 13, 0)');
          ctx.fillStyle = grad;
          ctx.fill();
        }
      } else if (wp === 'celestial-stars') {
        const bg = ctx.createRadialGradient(width * 0.35, height * 0.3, 40, width * 0.5, height * 0.5, Math.max(width, height) * 0.85);
        bg.addColorStop(0, '#0d1026');
        bg.addColorStop(0.5, '#060714');
        bg.addColorStop(1, '#020308');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, width, height);

        const nx = width * (0.5 + Math.sin(simTime * 0.09) * 0.14);
        const ny = height * (0.45 + Math.cos(simTime * 0.07) * 0.1);
        const neb = ctx.createRadialGradient(nx, ny, 10, nx, ny, Math.max(width, height) * 0.42);
        neb.addColorStop(0, `rgba(99, 102, 241, ${0.18 + energy * 0.12})`);
        neb.addColorStop(0.5, 'rgba(56, 189, 248, 0.07)');
        neb.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = neb;
        ctx.fillRect(0, 0, width, height);

        for (const s of stars) {
          const px = ((s.x + simTime * 0.008 * s.z) % 1) * width;
          const py = ((s.y + simTime * 0.002 * s.z) % 1) * height;
          const twinkle = 0.4 + 0.6 * Math.sin(simTime * (1.2 + s.z) + s.twinkleOffset);
          ctx.fillStyle = `rgba(241, 245, 249, ${(0.25 + twinkle * 0.65) * Math.min(1, s.z + 0.25)})`;
          ctx.beginPath();
          ctx.arc(px, py, s.size * (1 + energy * 0.2), 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (wp === 'liquid-mesh') {
        ctx.fillStyle = '#09090e';
        ctx.fillRect(0, 0, width, height);

        const blobs = [
          { cx: 0.28, cy: 0.35, rx: 0.14, ry: 0.12, f: 0.25, r: 0.48, color: 'rgba(245, 158, 11, 0.34)' },
          { cx: 0.72, cy: 0.38, rx: 0.16, ry: 0.14, f: 0.19, r: 0.52, color: 'rgba(225, 29, 72, 0.28)' },
          { cx: 0.52, cy: 0.7, rx: 0.18, ry: 0.12, f: 0.22, r: 0.55, color: 'rgba(79, 70, 229, 0.30)' },
          { cx: 0.35, cy: 0.65, rx: 0.12, ry: 0.15, f: 0.31, r: 0.42, color: 'rgba(14, 165, 233, 0.22)' },
        ];

        for (let i = 0; i < blobs.length; i++) {
          const b = blobs[i];
          const x = width * (b.cx + Math.sin(simTime * b.f + i * 1.7) * b.rx);
          const y = height * (b.cy + Math.cos(simTime * b.f * 0.8 + i * 2.3) * b.ry);
          const rad = Math.max(width, height) * b.r * (1 + energy * 0.12);
          const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
          g.addColorStop(0, b.color);
          g.addColorStop(1, 'rgba(9, 9, 14, 0)');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, width, height);
        }
      } else if (wp === 'midnight-rain') {
        const bg = ctx.createLinearGradient(0, 0, 0, height);
        bg.addColorStop(0, '#050811');
        bg.addColorStop(0.6, '#0b1220');
        bg.addColorStop(1, '#090d16');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, width, height);

        for (const orb of bokehOrbs) {
          orb.x = (orb.x + orb.vx * spd + 1) % 1;
          orb.y = (orb.y + orb.vy * spd + 1) % 1;
          const x = orb.x * width;
          const y = orb.y * height;
          const g = ctx.createRadialGradient(x, y, 0, x, y, orb.r * (1 + energy * 0.18));
          g.addColorStop(0, orb.hue);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.save();
          ctx.globalAlpha = orb.alpha;
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(x, y, orb.r * 1.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        ctx.lineWidth = 1;
        for (const drop of raindrops) {
          if (!prefersReducedMotion) {
            drop.y = (drop.y + drop.speed * dt * spd * 1.6) % 1.05;
            drop.x = (drop.x - drop.speed * dt * spd * 0.12 + 1) % 1;
          }
          const x = drop.x * width;
          const y = drop.y * height;
          ctx.strokeStyle = `rgba(186, 230, 253, ${drop.alpha})`;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x - drop.len * 0.15, y + drop.len);
          ctx.stroke();
        }
      } else if (wp === 'topographic-waves') {
        ctx.fillStyle = '#07090d';
        ctx.fillRect(0, 0, width, height);

        const lines = 18;
        ctx.lineWidth = 1.2;
        for (let i = 0; i < lines; i++) {
          const ratio = i / (lines - 1);
          const baseY = height * (0.14 + ratio * 0.76);
          const alpha = 0.08 + Math.sin(ratio * Math.PI) * 0.22;
          ctx.strokeStyle = i % 5 === 0 ? acc.primary : `rgba(203, 213, 225, ${alpha})`;
          ctx.beginPath();
          for (let x = 0; x <= width; x += 22) {
            const yOffset =
              Math.sin(x * 0.004 + simTime * 0.55 + i * 0.45) * (20 + energy * 24) +
              Math.cos(x * 0.002 - simTime * 0.32 + i * 0.25) * 14;
            const py = baseY + yOffset;
            if (x === 0) ctx.moveTo(x, py);
            else ctx.lineTo(x, py);
          }
          ctx.stroke();
        }
      } else if (wp === 'spectrum-horizon') {
        const bg = ctx.createLinearGradient(0, 0, 0, height);
        bg.addColorStop(0, '#040509');
        bg.addColorStop(0.52, '#0a0e1a');
        bg.addColorStop(1, '#040406');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, width, height);

        const horizonY = height * 0.56;
        const glow = ctx.createRadialGradient(
          width * 0.5,
          horizonY,
          10,
          width * 0.5,
          horizonY,
          width * 0.45
        );
        glow.addColorStop(0, acc.glow);
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, width, height);

        const barCount = 48;
        const spacing = width / barCount;
        for (let i = 0; i < barCount; i++) {
          const norm = i / barCount;
          const centerWeight = Math.sin(norm * Math.PI);
          const wave =
            (Math.sin(simTime * 1.9 + i * 0.38) * 0.5 + 0.5) *
            (28 + energy * 140) *
            (0.35 + centerWeight * 0.65);
          const x = i * spacing + spacing * 0.25;
          const w = Math.max(2, spacing * 0.42);

          ctx.fillStyle = `rgba(248, 250, 252, ${0.14 + centerWeight * 0.24})`;
          ctx.fillRect(x, horizonY - wave, w, wave);
          ctx.fillStyle = `rgba(248, 250, 252, ${0.05 + centerWeight * 0.08})`;
          ctx.fillRect(x, horizonY + 2, w, wave * 0.45);
        }
      } else if (wp === 'synth-grid') {
        const horizonY = height * 0.46;
        const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
        sky.addColorStop(0, '#05040d');
        sky.addColorStop(0.65, '#120c24');
        sky.addColorStop(1, '#24132a');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, width, horizonY);

        // Warm sunset disc behind horizon
        const sunGrad = ctx.createRadialGradient(
          width * 0.5,
          horizonY - 24,
          6,
          width * 0.5,
          horizonY - 24,
          height * 0.22 * (1 + energy * 0.14)
        );
        sunGrad.addColorStop(0, 'rgba(251, 191, 36, 0.45)');
        sunGrad.addColorStop(0.55, 'rgba(244, 63, 94, 0.20)');
        sunGrad.addColorStop(1, 'rgba(18, 12, 36, 0)');
        ctx.fillStyle = sunGrad;
        ctx.fillRect(0, 0, width, horizonY);

        // Ground plane
        ctx.fillStyle = '#05050b';
        ctx.fillRect(0, horizonY, width, height - horizonY);

        // Perspective radiating lines
        ctx.strokeStyle = acc.glow;
        ctx.lineWidth = 1;
        const vanishX = width * 0.5;
        for (let i = -12; i <= 12; i++) {
          ctx.beginPath();
          ctx.moveTo(vanishX + i * (width * 0.02), horizonY);
          ctx.lineTo(vanishX + i * (width * 0.14), height);
          ctx.stroke();
        }

        // Moving horizontal depth lines
        const scroll = (simTime * 0.35) % 1;
        for (let i = 0; i < 14; i++) {
          const t = (i + scroll) / 14;
          const y = horizonY + Math.pow(t, 2.2) * (height - horizonY);
          ctx.strokeStyle = `rgba(248, 250, 252, ${0.06 + t * 0.22})`;
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
          ctx.stroke();
        }
      } else if (wp === 'particle-field' || wp === 'custom-video') {
        const bg = ctx.createLinearGradient(0, 0, width, height);
        bg.addColorStop(0, '#04070e');
        bg.addColorStop(1, '#090e1a');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, width, height);

        const maxDist = Math.min(width, height) * 0.22;
        const ptr = pointerRef.current;

        for (const p of particles) {
          if (!prefersReducedMotion) {
            p.x = (p.x + p.vx * spd + 1) % 1;
            p.y = (p.y + p.vy * spd + 1) % 1;
          }
          const px = p.x * width;
          const py = p.y * height;

          ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
          ctx.beginPath();
          ctx.arc(px, py, p.r * (1 + energy * 0.4), 0, Math.PI * 2);
          ctx.fill();

          if (ptr.active) {
            const dx = ptr.x * width - px;
            const dy = ptr.y * height - py;
            const dist = Math.hypot(dx, dy);
            if (dist < maxDist * 1.25) {
              ctx.strokeStyle = acc.primary;
              ctx.globalAlpha = (1 - dist / (maxDist * 1.25)) * 0.45;
              ctx.beginPath();
              ctx.moveTo(px, py);
              ctx.lineTo(ptr.x * width, ptr.y * height);
              ctx.stroke();
              ctx.globalAlpha = 1;
            }
          }
        }

        ctx.lineWidth = 0.8;
        for (let i = 0; i < particles.length; i++) {
          for (let j = i + 1; j < particles.length; j++) {
            const ax = particles[i].x * width;
            const ay = particles[i].y * height;
            const bx = particles[j].x * width;
            const by = particles[j].y * height;
            const d = Math.hypot(ax - bx, ay - by);
            if (d < maxDist) {
              ctx.strokeStyle = `rgba(148, 163, 184, ${(1 - d / maxDist) * 0.28})`;
              ctx.beginPath();
              ctx.moveTo(ax, ay);
              ctx.lineTo(bx, by);
              ctx.stroke();
            }
          }
        }
      }

      if (!prefersReducedMotion && !disposed) {
        timerId = window.setTimeout(() => {
          if (!disposed) {
            rafId = window.requestAnimationFrame(drawFrame);
          }
        }, minFrameMs);
      }
    };

    rafId = window.requestAnimationFrame(drawFrame);

    return () => {
      disposed = true;
      window.removeEventListener('resize', resize);
      if (timerId) window.clearTimeout(timerId);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [isGallery, isCustomVideo]);

  const effectiveRedShift = nightRedShift || isNightstandOled;

  return (
    <div
      className="fixed inset-0 overflow-hidden pointer-events-none select-none"
      data-testid="live-wallpaper-canvas"
      data-wallpaper-id={wallpaperId}
      data-night-redshift={effectiveRedShift ? 'true' : 'false'}
    >
      {isCustomVideo && customVideoUrl ? (
        <div
          className="absolute inset-0 w-full h-full"
          style={{
            filter: blurPx > 0 ? `blur(${blurPx}px)` : undefined,
            transform: blurPx > 0 ? 'scale(1.06)' : undefined,
          }}
        >
          <video
            src={customVideoUrl}
            autoPlay
            loop
            muted
            playsInline
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-black/35" />
        </div>
      ) : isGallery && wallpaperMeta.imagePath ? (
        <div
          className="absolute inset-0 w-full h-full"
          style={{
            filter: blurPx > 0 ? `blur(${blurPx}px)` : undefined,
            transform: blurPx > 0 ? 'scale(1.06)' : undefined,
          }}
        >
          <img
            src={wallpaperMeta.imagePath}
            alt={wallpaperMeta.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover animate-ken-burns"
            style={{
              animationDuration: `${Math.max(12, Math.round(38 / Math.max(0.25, speed)))}s`,
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-black/45" />
        </div>
      ) : (
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full block"
          style={{
            filter: blurPx > 0 ? `blur(${blurPx}px)` : undefined,
            transform: blurPx > 0 ? 'scale(1.06)' : undefined,
          }}
        />
      )}

      {/* Dimming scrim for legibility & bedside comfort */}
      <div
        className="absolute inset-0 transition-opacity duration-300"
        style={{
          backgroundColor: '#000000',
          opacity: isNightstandOled ? Math.max(0.45, dimLevel) : dimLevel,
        }}
      />

      {/* Night Red-Shift Filter */}
      {effectiveRedShift && (
        <div
          className="absolute inset-0 transition-opacity duration-500"
          style={{
            background:
              'radial-gradient(circle at 50% 45%, rgba(153, 27, 27, 0.28), rgba(0, 0, 0, 0.72))',
            mixBlendMode: 'multiply',
          }}
        />
      )}
    </div>
  );
}
