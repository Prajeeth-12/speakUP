import React, { useEffect, useRef } from 'react';

/**
 * Direct TypeScript/React port of Gladia's hero background canvas (/js/hero-canvas.js)
 * + exact default purple eclipse ambiance (aR=140, aG=40, aB=255) over #ffffff.
 */
const GladiaHeroCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bgCanvas = document.createElement('canvas');
    const bgCtx = bgCanvas.getContext('2d');
    if (!bgCtx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isMobile = window.matchMedia('(max-width: 768px)').matches;
    const dpr = isMobile ? 1 : Math.min(window.devicePixelRatio || 1, 2);

    const INK = 0;
    const EDGE = 255;
    const inkA = (a: number | string) => `rgba(${INK}, ${INK}, ${INK}, ${a})`;
    const coreA = (a: number | string) => `rgba(${INK}, ${INK}, ${INK}, ${a})`;
    const edgeA = (a: number | string) => `rgba(${EDGE}, ${EDGE}, ${EDGE}, ${a})`;

    let W = 0;
    let H = 0;
    let rafId = 0;
    let drawComplete = reduced;
    let lastFrameTs = 0;
    const LINE_SEGS = isMobile ? 16 : 24;
    const RING_SEGS = isMobile ? 16 : 24;
    const TANGENT_SEGS = isMobile ? 24 : 32;

    let lastBgR = -99;
    let lastBgG = -99;
    let lastBgB = -99;

    const sr = (s: number) => {
      const x = Math.sin(s * 127.1 + 311.7) * 43758.5453;
      return x - Math.floor(x);
    };

    const TAU = Math.PI * 2;
    const RING_RADII = [0.14, 0.22, 0.6];
    const DOTS = [
      { ring: 0, angle: 0.15, size: 3, shape: 'circle' },
      { ring: 1, angle: 0.1, size: 4, shape: 'circle' },
      { ring: 1, angle: 0.6, size: 3, shape: 'square' },
      { ring: 2, angle: 0.4, size: 4, shape: 'solar', orbitR: 10 },
      { ring: 2, angle: 0.75, size: 3, shape: 'circle' },
      { ring: 0, angle: 0.55, size: 3, shape: 'solar', orbitR: 8 },
    ];
    const LINE_DOTS = [
      { line: 0, t: 0.35, size: 3, shape: 'solar', orbitR: 9 },
      { line: 1, t: 0.5, size: 3, shape: 'circle' },
    ];
    const LABELS = [
      '48.8566°N', '2.3522°E', '37.7749°N', '122.4194°W',
      '51.5074°N', '0.1278°W', '35.6762°N', '139.6503°E',
      'node_17', 'node_42', 'node_03', 'audio.in',
      'stream.ok', 'lat:48.85', 'lng:2.35', 'EU-west-1',
      'freq:44.1k', 'ch:stereo', 'bit:24', 'sr:16000',
      'ping:12ms', 'up:99.9%', 'lang:fr', 'lang:en',
      'spk:02', 'seg:147', 'wrd:2841', 'conf:0.97',
    ];
    const LINES = [{ angle: -8 }, { angle: 12 }];

    const DRAW_DUR = 2.4;
    const ROT_STEPS = 2;
    const STEP_INTERVAL = 1.25;
    const STEP_ANGLE = Math.PI / 8;
    const ROT_SETTLE = STEP_INTERVAL * 0.4;
    const INTRO_END = DRAW_DUR + ROT_STEPS * STEP_INTERVAL + ROT_SETTLE;
    let drawStart = reduced ? Date.now() / 1000 - INTRO_END : Date.now() / 1000;

    // Exact Gladia default hero ambiance (#8C28FF = 140, 40, 255)
    const amb = {
      hR: 140, hG: 40, hB: 255,
      tR: 140, tG: 40, tB: 255,
      dotSpeed: 1, tDotSpeed: 1,
      angleOff: Math.PI / 4, tAngleOff: Math.PI / 4,
      dotAccum: 0,
      lastT: Date.now() / 1000,
    };

    const stars: { x: number; y: number; rad: number; oBase: number; ts: number; tp: number }[] = [];
    const STAR_COUNT = isMobile ? 120 : 250;
    for (let i = 0; i < STAR_COUNT; i++) {
      stars.push({
        x: sr(i),
        y: sr(i + 3000),
        rad: 0.3 + sr(i + 6000) * 0.8,
        oBase: 0.04 + sr(i + 9000) * 0.15,
        ts: 1 + sr(i + 12000) * 2,
        tp: sr(i + 15000) * TAU,
      });
    }

    function resize() {
      const p = canvas!.parentElement;
      if (!p) return;
      W = p.offsetWidth;
      H = p.offsetHeight;
      if (!W || !H) return;
      canvas!.width = W * dpr;
      canvas!.height = H * dpr;
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      bgCanvas.width = W * dpr;
      bgCanvas.height = H * dpr;
      bgCtx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      lastBgR = -99;
    }

    function render(ts = performance.now()) {
      rafId = 0;
      if (!W || !H) return;

      const t = drawComplete ? drawStart + INTRO_END : Date.now() / 1000;
      const drawRaw = Math.min(1, (t - drawStart) / DRAW_DUR);
      const drawP = drawRaw * drawRaw * drawRaw * (drawRaw * (drawRaw * 6 - 15) + 10);

      if (!drawComplete && lastFrameTs && ts - lastFrameTs < 16) {
        rafId = requestAnimationFrame(render);
        return;
      }
      lastFrameTs = ts;
      ctx!.clearRect(0, 0, W, H);
      ctx!.font = '9px ui-sans-serif, -apple-system, BlinkMacSystemFont, sans-serif';
      ctx!.textAlign = 'center';
      ctx!.textBaseline = 'middle';

      if (!drawComplete) {
        amb.hR += (amb.tR - amb.hR) * 0.18;
        amb.hG += (amb.tG - amb.hG) * 0.18;
        amb.hB += (amb.tB - amb.hB) * 0.18;
        amb.dotSpeed += (amb.tDotSpeed - amb.dotSpeed) * 0.06;
        amb.angleOff += (amb.tAngleOff - amb.angleOff) * 0.05;
        const dt = t - amb.lastT;
        amb.lastT = t;
        if (drawRaw >= 1) amb.dotAccum += dt * amb.dotSpeed;
      }

      const aR = Math.round(amb.hR);
      const aG = Math.round(amb.hG);
      const aB = Math.round(amb.hB);
      const dotT = amb.dotAccum;
      const aOff = amb.angleOff;

      const rotElapsed = Math.max(0, t - drawStart - DRAW_DUR);
      const stepCount = Math.min(ROT_STEPS, Math.floor(rotElapsed / STEP_INTERVAL));
      const stepP = Math.min(1, (rotElapsed - stepCount * STEP_INTERVAL) / STEP_INTERVAL);
      const stepEased = stepP >= 1 ? 1 : 1 - Math.pow(2, -10 * stepP);
      const steppedRotation =
        stepCount * STEP_ANGLE + (stepCount < ROT_STEPS ? stepEased * STEP_ANGLE : 0);
      const lineAoff = aOff - Math.PI / 4 + steppedRotation;

      const cx = W / 2;
      const cy = H * 0.95;
      const maxR = Math.min(W, H) * 1.25;
      const eclCy = H + maxR * 0.9;
      const eclR = maxR * 1.6;

      const bgDirty = Math.abs(aR - lastBgR) > 2 || Math.abs(aG - lastBgG) > 2 || Math.abs(aB - lastBgB) > 2;
      if (bgDirty) {
        lastBgR = aR;
        lastBgG = aG;
        lastBgB = aB;
        bgCtx!.clearRect(0, 0, W, H);

        const grd = bgCtx!.createRadialGradient(cx, cy, maxR * 0.05, cx, cy, maxR * 1.1);
        grd.addColorStop(0, `rgba(${aR},${aG},${aB}, 0.35)`);
        grd.addColorStop(0.3, `rgba(${aR},${aG},${aB}, 0.2)`);
        grd.addColorStop(0.6, `rgba(${aR},${aG},${aB}, 0.08)`);
        grd.addColorStop(1, edgeA(0));
        bgCtx!.fillStyle = grd;
        bgCtx!.fillRect(0, 0, W, H);

        bgCtx!.save();
        bgCtx!.filter = 'blur(40px)';
        const purpGrd = bgCtx!.createRadialGradient(cx, eclCy, eclR * 0.15, cx, eclCy, eclR);
        purpGrd.addColorStop(0, `rgba(${aR},${aG},${aB}, 0.7)`);
        purpGrd.addColorStop(0.6, `rgba(${aR},${aG},${aB}, 0.7)`);
        purpGrd.addColorStop(0.72, `rgba(${aR},${aG},${aB}, 0.5)`);
        purpGrd.addColorStop(0.82, `rgba(${aR},${aG},${aB}, 0.25)`);
        purpGrd.addColorStop(0.9, `rgba(${aR},${aG},${aB}, 0.07)`);
        purpGrd.addColorStop(0.96, `rgba(${aR},${aG},${aB}, 0.01)`);
        purpGrd.addColorStop(1, `rgba(${aR},${aG},${aB}, 0)`);
        bgCtx!.fillStyle = purpGrd;
        bgCtx!.beginPath();
        bgCtx!.arc(cx, eclCy, eclR, 0, TAU);
        bgCtx!.fill();
        bgCtx!.restore();

        const colorLayers = [
          { size: 0.65, r: Math.round(aR * 0.5), g: Math.round(aG * 0.5), b: Math.round(aB * 0.71), a: 0.55 },
          { size: 0.52, r: Math.round(aR * 0.39), g: Math.round(aG * 0.25), b: Math.round(aB * 0.63), a: 0.7 },
          { size: 0.4, r: Math.round(aR * 0.29), g: Math.round(aG * 0.12), b: Math.round(aB * 0.55), a: 0.85 },
        ];
        bgCtx!.save();
        bgCtx!.filter = 'blur(100px)';
        for (const cl of colorLayers) {
          bgCtx!.fillStyle = `rgba(${cl.r},${cl.g},${cl.b},${cl.a})`;
          bgCtx!.beginPath();
          bgCtx!.arc(cx, eclCy, eclR * cl.size, 0, TAU);
          bgCtx!.fill();
        }
        bgCtx!.restore();

        const coreGrd = bgCtx!.createRadialGradient(cx, eclCy, eclR * 0.15, cx, eclCy, eclR * 0.7);
        coreGrd.addColorStop(0, coreA(1));
        coreGrd.addColorStop(0.8, coreA(1));
        coreGrd.addColorStop(1, coreA(0));
        bgCtx!.fillStyle = coreGrd;
        bgCtx!.beginPath();
        bgCtx!.arc(cx, eclCy, eclR * 0.7, 0, TAU);
        bgCtx!.fill();

        bgCtx!.save();
        bgCtx!.filter = 'blur(40px)';
        const eclGrd = bgCtx!.createRadialGradient(cx, eclCy, eclR * 0.15, cx, eclCy, eclR);
        const purpR = Math.round(aR * 0.38);
        const purpG = Math.round(aG * 0.28);
        const purpB = Math.round(aB * 0.6);
        eclGrd.addColorStop(0, coreA(1));
        eclGrd.addColorStop(0.6, coreA(1));
        eclGrd.addColorStop(0.72, `rgba(${purpR},${purpG},${purpB}, 0.7)`);
        eclGrd.addColorStop(0.82, `rgba(${aR},${aG},${aB}, 0.32)`);
        eclGrd.addColorStop(0.9, `rgba(${aR},${aG},${aB}, 0.12)`);
        eclGrd.addColorStop(0.96, `rgba(${aR},${aG},${aB}, 0.03)`);
        eclGrd.addColorStop(1, `rgba(${aR},${aG},${aB}, 0)`);
        bgCtx!.fillStyle = eclGrd;
        bgCtx!.beginPath();
        bgCtx!.arc(cx, eclCy, eclR, 0, TAU);
        bgCtx!.fill();
        bgCtx!.restore();

        bgCtx!.save();
        bgCtx!.filter = 'blur(70px)';
        const whiteHaloGrd = bgCtx!.createRadialGradient(cx, eclCy, eclR * 0.68, cx, eclCy, eclR * 1.08);
        whiteHaloGrd.addColorStop(0, edgeA(0));
        whiteHaloGrd.addColorStop(0.35, edgeA(0.55));
        whiteHaloGrd.addColorStop(0.65, edgeA(0.3));
        whiteHaloGrd.addColorStop(1, edgeA(0));
        bgCtx!.fillStyle = whiteHaloGrd;
        bgCtx!.beginPath();
        bgCtx!.arc(cx, eclCy, eclR * 1.08, 0, TAU);
        bgCtx!.fill();
        bgCtx!.restore();
      }

      ctx!.drawImage(bgCanvas, 0, 0, W, H);

      for (const s of stars) {
        const sx = s.x * W;
        const sy = H * 0.35 + s.y * H * 0.6;
        const dist = Math.hypot(sx - cx, sy - cy);
        if (dist > maxR * 1.1) continue;
        const tw = 0.5 + 0.5 * Math.sin(t * s.ts + s.tp);
        const alpha = s.oBase * (0.4 + 0.6 * tw) * (1 - Math.min(1, dist / (maxR * 1.1)));
        if (alpha < 0.01) continue;
        ctx!.fillStyle = `rgba(${Math.round(aR + 40)},${Math.round(aG + 80)},${Math.min(255, Math.round(aB + 20))},${alpha.toFixed(3)})`;
        ctx!.beginPath();
        ctx!.arc(sx, sy, s.rad, 0, TAU);
        ctx!.fill();
      }

      const darkAt = (px: number, py: number) => {
        const d = Math.hypot(px - cx, py - eclCy);
        return 1 - Math.min(1, Math.max(0, (d - eclR * 0.5) / (eclR * 0.25)));
      };

      const RING_ALPHAS = [0.35, 0.25, 0.15];
      for (let i = 0; i < LINES.length; i++) {
        const la = (LINES[i].angle * Math.PI) / 180 + lineAoff;
        const lx1 = cx + Math.cos(la) * maxR * 1.15;
        const ly1 = cy + Math.sin(la) * maxR * 1.15;
        const lx2 = cx + Math.cos(la + Math.PI) * maxR * 0.12;
        const ly2 = cy + Math.sin(la + Math.PI) * maxR * 0.12;
        ctx!.lineWidth = 1.5;
        for (let j = 0; j < LINE_SEGS; j++) {
          const t1 = j / LINE_SEGS;
          const t2 = (j + 1) / LINE_SEGS;
          const mx = lx1 + (lx2 - lx1) * (t1 + t2) * 0.5;
          const my = ly1 + (ly2 - ly1) * (t1 + t2) * 0.5;
          const al = 0.25 * (1 - darkAt(mx, my));
          if (al < 0.01) continue;
          ctx!.strokeStyle = inkA(al.toFixed(3));
          ctx!.beginPath();
          ctx!.moveTo(lx1 + (lx2 - lx1) * t1, ly1 + (ly2 - ly1) * t1);
          ctx!.lineTo(lx1 + (lx2 - lx1) * t2, ly1 + (ly2 - ly1) * t2);
          ctx!.stroke();
        }
      }

      for (let i = 0; i < LINE_DOTS.length; i++) {
        const ld = LINE_DOTS[i];
        const la = (LINES[ld.line].angle * Math.PI) / 180 + lineAoff;
        const lx1 = cx + Math.cos(la) * maxR * 1.15;
        const ly1 = cy + Math.sin(la) * maxR * 1.15;
        const lx2 = cx + Math.cos(la + Math.PI) * maxR * 0.12;
        const ly2 = cy + Math.sin(la + Math.PI) * maxR * 0.12;
        const speed = 0.015 * (1 + ld.line * 0.5);
        const prog = drawRaw < 1 ? ld.t : (t * speed + ld.t) % 1;
        const px = lx1 + (lx2 - lx1) * prog;
        const py = ly1 + (ly2 - ly1) * prog;
        const dotA = 1 - darkAt(px, py);
        if (dotA < 0.02) continue;
        ctx!.fillStyle = inkA(dotA.toFixed(3));
        if (ld.shape === 'solar') {
          ctx!.beginPath();
          ctx!.arc(px, py, ld.size, 0, TAU);
          ctx!.fill();
          const oR = ld.orbitR || 10;
          ctx!.strokeStyle = inkA((dotA * 0.4).toFixed(3));
          ctx!.lineWidth = 0.8;
          ctx!.beginPath();
          ctx!.arc(px, py, oR, 0, TAU);
          ctx!.stroke();
          const satAngle = rotElapsed * 1.5 + i * 4.1;
          ctx!.fillStyle = inkA((dotA * 0.7).toFixed(3));
          ctx!.beginPath();
          ctx!.arc(px + Math.cos(satAngle) * oR, py + Math.sin(satAngle) * oR, 1.5, 0, TAU);
          ctx!.fill();
        } else {
          ctx!.beginPath();
          ctx!.arc(px, py, ld.size, 0, TAU);
          ctx!.fill();
        }
        const lblIdx = Math.floor(rotElapsed * 0.8 + i * 5.1 + ld.line * 7) % LABELS.length;
        ctx!.fillStyle = inkA((dotA * 0.55).toFixed(3));
        ctx!.fillText(LABELS[lblIdx], px, py - (ld.shape === 'solar' ? (ld.orbitR || 10) + 8 : 13));
      }

      for (let i = 0; i < RING_RADII.length; i++) {
        const r = maxR * RING_RADII[i];
        const baseA = RING_ALPHAS[i] || 0.15;
        ctx!.lineWidth = i < 2 ? 2.5 : 2;
        const thirdSpan = TAU / 3;
        const segAngle = thirdSpan / RING_SEGS;
        const coveredAngle = thirdSpan * drawP;
        const origins = [0, thirdSpan, thirdSpan * 2];
        for (let oi = 0; oi < 3; oi++) {
          const oStart = origins[oi];
          for (let j = 0; j < RING_SEGS; j++) {
            const jAngle = j * segAngle;
            if (jAngle >= coveredAngle) break;
            const a1 = oStart + jAngle;
            const a2 = oStart + Math.min(jAngle + segAngle, coveredAngle);
            const am = (a1 + a2) * 0.5;
            const al = baseA * (1 - darkAt(cx + Math.cos(am) * r, cy + Math.sin(am) * r));
            if (al < 0.01) continue;
            ctx!.strokeStyle = inkA(al.toFixed(3));
            ctx!.beginPath();
            ctx!.arc(cx, cy, r, a1, a2);
            ctx!.stroke();
          }
        }
      }

      // Rotating tangent viewport lines
      (() => {
        const sqR = maxR * RING_RADII[2];
        const baseAngle = aOff * 2 + steppedRotation;
        const corners: [number, number][] = [];
        for (let ci = 0; ci < 4; ci++) {
          const ca = baseAngle + (ci * Math.PI) / 2;
          corners.push([cx + Math.cos(ca) * sqR * 1.414, cy + Math.sin(ca) * sqR * 1.414]);
        }
        const halfP = drawP * 0.5;
        const strokeSegment = (ex1: number, ey1: number, ex2: number, ey2: number, t1: number, t2: number) => {
          if (t2 <= t1) return;
          const mx = ex1 + (ex2 - ex1) * (t1 + t2) * 0.5;
          const my = ey1 + (ey2 - ey1) * (t1 + t2) * 0.5;
          const al = 0.15 * (1 - darkAt(mx, my));
          if (al < 0.01) return;
          ctx!.strokeStyle = inkA(al.toFixed(3));
          ctx!.beginPath();
          ctx!.moveTo(ex1 + (ex2 - ex1) * t1, ey1 + (ey2 - ey1) * t1);
          ctx!.lineTo(ex1 + (ex2 - ex1) * t2, ey1 + (ey2 - ey1) * t2);
          ctx!.stroke();
        };
        const drawHalf = (ex1: number, ey1: number, ex2: number, ey2: number, start: number, end: number) => {
          if (end <= start) return;
          const segStep = 1 / TANGENT_SEGS;
          for (let j = 0; j < TANGENT_SEGS; j++) {
            const t1 = j * segStep;
            const t2 = (j + 1) * segStep;
            if (t2 <= start) continue;
            if (t1 >= end) break;
            strokeSegment(ex1, ey1, ex2, ey2, Math.max(t1, start), Math.min(t2, end));
          }
        };
        const clipLineToViewport = (x1: number, y1: number, x2: number, y2: number) => {
          const margin = 40;
          const dx = x2 - x1;
          const dy = y2 - y1;
          let tMin = -Infinity;
          let tMax = Infinity;
          if (Math.abs(dx) > 1e-6) {
            const t1x = (-margin - x1) / dx;
            const t2x = (W + margin - x1) / dx;
            tMin = Math.max(tMin, Math.min(t1x, t2x));
            tMax = Math.min(tMax, Math.max(t1x, t2x));
          } else if (x1 < -margin || x1 > W + margin) return null;
          if (Math.abs(dy) > 1e-6) {
            const t1y = (-margin - y1) / dy;
            const t2y = (H + margin - y1) / dy;
            tMin = Math.max(tMin, Math.min(t1y, t2y));
            tMax = Math.min(tMax, Math.max(t1y, t2y));
          } else if (y1 < -margin || y1 > H + margin) return null;
          return tMin < tMax ? { tMin, tMax } : null;
        };

        for (let side = 0; side < 4; side++) {
          const [x1, y1] = corners[side];
          const [x2, y2] = corners[(side + 1) % 4];
          const sdx = x2 - x1;
          const sdy = y2 - y1;
          const clip = clipLineToViewport(x1, y1, x2, y2);
          const ex1 = clip ? x1 + clip.tMin * sdx : x1 - sdx * 0.4;
          const ey1 = clip ? y1 + clip.tMin * sdy : y1 - sdy * 0.4;
          const ex2 = clip ? x1 + clip.tMax * sdx : x2 + sdx * 0.4;
          const ey2 = clip ? y1 + clip.tMax * sdy : y2 + sdy * 0.4;
          ctx!.lineWidth = 2;
          drawHalf(ex1, ey1, ex2, ey2, 0, halfP);
          drawHalf(ex1, ey1, ex2, ey2, 1 - halfP, 1);
        }
      })();

      for (let i = 0; i < DOTS.length; i++) {
        const d = DOTS[i];
        const r = maxR * RING_RADII[d.ring];
        const a = d.angle * TAU + dotT * 0.015 * (1 + d.ring * 0.5) + aOff;
        const dx = cx + Math.cos(a) * r;
        const dy = cy + Math.sin(a) * r;
        const dotA = 1 - darkAt(dx, dy);
        if (dotA < 0.02) continue;
        ctx!.fillStyle = inkA(dotA.toFixed(3));
        if (d.shape === 'solar') {
          ctx!.beginPath();
          ctx!.arc(dx, dy, d.size, 0, TAU);
          ctx!.fill();
          const oR = d.orbitR || 10;
          ctx!.strokeStyle = inkA((dotA * 0.4).toFixed(3));
          ctx!.lineWidth = 0.8;
          ctx!.beginPath();
          ctx!.arc(dx, dy, oR, 0, TAU);
          ctx!.stroke();
          const satAngle = rotElapsed * 1.5 + i * 2.5;
          ctx!.fillStyle = inkA((dotA * 0.7).toFixed(3));
          ctx!.beginPath();
          ctx!.arc(dx + Math.cos(satAngle) * oR, dy + Math.sin(satAngle) * oR, 1.5, 0, TAU);
          ctx!.fill();
        } else if (d.shape === 'square') {
          const s = d.size;
          ctx!.fillRect(dx - s, dy - s, s * 2, s * 2);
        } else {
          ctx!.beginPath();
          ctx!.arc(dx, dy, d.size, 0, TAU);
          ctx!.fill();
        }
        const lblIdx = Math.floor(rotElapsed * 0.8 + i * 3.3) % LABELS.length;
        ctx!.fillStyle = inkA((dotA * 0.55).toFixed(3));
        ctx!.fillText(LABELS[lblIdx], dx, dy - (d.shape === 'solar' ? (d.orbitR || 10) + 8 : 13));
      }

      if (!reduced && t - drawStart >= INTRO_END) drawComplete = true;
      if (!drawComplete && !reduced) rafId = requestAnimationFrame(render);
    }

    let resizeRaf = 0;
    const scheduleResize = () => {
      if (resizeRaf) return;
      resizeRaf = requestAnimationFrame(() => {
        resizeRaf = 0;
        resize();
        if (W && H) render(performance.now());
      });
    };

    const obs = canvas.parentElement ? new ResizeObserver(scheduleResize) : null;
    if (obs && canvas.parentElement) obs.observe(canvas.parentElement);
    window.addEventListener('resize', scheduleResize);
    scheduleResize();
    if (!drawComplete && !reduced) rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      cancelAnimationFrame(resizeRaf);
      window.removeEventListener('resize', scheduleResize);
      obs?.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      id="heroCanvas"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full z-[1]"
    />
  );
};

export default GladiaHeroCanvas;
