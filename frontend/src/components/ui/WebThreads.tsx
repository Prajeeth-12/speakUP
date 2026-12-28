import React, { useEffect, useRef } from 'react';

export interface WebThreadsProps {
  colors?: [string, string] | string[];
  coreColor?: string;
  threadCount?: number;
  spread?: number;
  lightMode?: boolean;
  speed?: number;
  frequency?: number;
  taper?: number;
  position?: number;
  pinch?: number;
  nodes?: number;
  angle?: number;
  glow?: number;
  falloff?: number;
  thickness?: number;
  brightness?: number;
  opacity?: number;
  depth?: number;
  pulses?: number;
  mirror?: boolean;
  shimmer?: boolean;
  fade?: number;
  grain?: number;
  intro?: boolean;
  mouseInteraction?: boolean;
  mouseStrength?: number;
  pulseOnClick?: boolean;
  paused?: boolean;
  className?: string;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return [0.58, 0.48, 0.99];
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAG = `
precision highp float;
varying vec2 vUv;

uniform vec2 uRes;
uniform float uTime;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform vec3 uCoreColor;
uniform float uThreads;
uniform float uSpread;
uniform float uSpeed;
uniform float uFreq;
uniform float uTaper;
uniform float uPosY;
uniform float uPinch;
uniform float uGlow;
uniform float uThickness;
uniform float uBrightness;
uniform float uOpacity;
uniform float uGrain;
uniform float uMirror;
uniform float uLightMode;
uniform vec2 uMouse;
uniform float uMouseStrength;
uniform float uPulse;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

void main() {
  vec2 uv = vUv;
  float aspect = uRes.x / max(uRes.y, 1.0);
  float t = uTime * uSpeed;

  vec3 bg = uLightMode > 0.5 ? vec3(0.98, 0.97, 1.0) : vec3(0.0);
  vec3 acc = vec3(0.0);

  float env = mix(1.0, sin(uv.x * 3.14159265), uTaper);
  float pinchEnv = 1.0 - uPinch * 0.55 * exp(-pow((uv.x - 0.5) * 3.2, 2.0));

  for (int i = 0; i < 12; i++) {
    float fi = float(i);
    if (fi >= uThreads) break;
    float norm = (fi + 0.5) / max(uThreads, 1.0) - 0.5;

    float phase = fi * 1.15 + t * (1.2 + 0.18 * fi);
    float wave = sin(uv.x * uFreq * 3.14159 + phase) * 0.5
               + sin(uv.x * uFreq * 1.65 - phase * 0.7 + fi) * 0.35;

    float mouseDist = length((uv - uMouse) * vec2(aspect, 1.0));
    float mousePush = exp(-mouseDist * 4.5) * (uMouse.y - uPosY) * uMouseStrength * 0.45;
    float clickWave = sin(uv.x * 16.0 - uTime * 8.0) * uPulse * 0.04;

    float yOffset = norm * uSpread * pinchEnv + wave * (0.045 + uSpread * 0.25) * env + mousePush + clickWave;
    float yCenter = uPosY + yOffset;

    float d = abs(uv.y - yCenter);
    if (uMirror > 0.5) {
      float dMir = abs(uv.y - (uPosY - yOffset));
      d = min(d, dMir);
    }

    float lineWidth = (0.0022 * uThickness) / max(0.35, env);
    float core = exp(-d * d / max(lineWidth * lineWidth, 0.000001));
    float halo = exp(-d / (0.02 + uGlow * 1.8));

    vec3 col = mix(uColorA, uColorB, clamp(uv.x * 0.75 + (norm + 0.5) * 0.45, 0.0, 1.0));
    acc += col * halo * (0.28 + uPulse * 0.35) + mix(col, uCoreColor, 0.72) * core * 0.9;
  }

  acc *= uBrightness;
  float n = (hash(gl_FragCoord.xy + fract(uTime) * 100.0) - 0.5) * uGrain;
  vec3 finalColor = uLightMode > 0.5 ? bg - acc * 0.55 + n : bg + acc + n;

  gl_FragColor = vec4(clamp(finalColor, 0.0, 1.0), uOpacity);
}
`;

const WebThreads: React.FC<WebThreadsProps> = ({
  colors = ['#5227FF', '#FF9FFC'],
  coreColor = '#FFFFFF',
  threadCount = 6,
  spread = 0.18,
  lightMode = false,
  speed = 0.2,
  frequency = 5,
  taper = 1,
  position = 0.5,
  pinch = 0.5,
  glow = 0.02,
  thickness = 1.1,
  brightness = 0.6,
  opacity = 1,
  mirror = true,
  grain = 0.05,
  mouseInteraction = true,
  mouseStrength = 0.5,
  pulseOnClick = true,
  paused = false,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: false });
    if (!gl) return;

    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, VERT);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return;
    const prog = gl.createProgram();
    if (!prog) return;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const u = (name: string) => gl.getUniformLocation(prog, name);
    const colA = hexToRgb(colors[0] || '#5227FF');
    const colB = hexToRgb(colors[1] || '#FF9FFC');
    const core = hexToRgb(coreColor);

    const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
    let pulse = 0;
    let visible = true;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || 1;
      const h = canvas.clientHeight || 1;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.01 }
    );
    io.observe(canvas);

    const onMove = (e: MouseEvent) => {
      if (!mouseInteraction) return;
      const r = canvas.getBoundingClientRect();
      mouse.tx = (e.clientX - r.left) / Math.max(r.width, 1);
      mouse.ty = 1 - (e.clientY - r.top) / Math.max(r.height, 1);
    };
    const onClick = () => {
      if (pulseOnClick) pulse = 1.0;
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    canvas.addEventListener('click', onClick);

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let raf = 0;
    let renderedOnce = false;
    const start = performance.now();
    const render = (now: number) => {
      if (!prefersReduced) {
        raf = requestAnimationFrame(render);
      }
      if ((paused || !visible) && renderedOnce) return;
      renderedOnce = true;

      mouse.x += (mouse.tx - mouse.x) * 0.08;
      mouse.y += (mouse.ty - mouse.y) * 0.08;
      pulse *= 0.93;

      gl.uniform2f(u('uRes'), canvas.width, canvas.height);
      gl.uniform1f(u('uTime'), (now - start) * 0.001);
      gl.uniform3f(u('uColorA'), colA[0], colA[1], colA[2]);
      gl.uniform3f(u('uColorB'), colB[0], colB[1], colB[2]);
      gl.uniform3f(u('uCoreColor'), core[0], core[1], core[2]);
      gl.uniform1f(u('uThreads'), Math.min(12, Math.max(1, threadCount)));
      gl.uniform1f(u('uSpread'), spread);
      gl.uniform1f(u('uSpeed'), speed);
      gl.uniform1f(u('uFreq'), frequency);
      gl.uniform1f(u('uTaper'), taper);
      gl.uniform1f(u('uPosY'), position);
      gl.uniform1f(u('uPinch'), pinch);
      gl.uniform1f(u('uGlow'), glow);
      gl.uniform1f(u('uThickness'), thickness);
      gl.uniform1f(u('uBrightness'), brightness);
      gl.uniform1f(u('uOpacity'), opacity);
      gl.uniform1f(u('uGrain'), grain);
      gl.uniform1f(u('uMirror'), mirror ? 1.0 : 0.0);
      gl.uniform1f(u('uLightMode'), lightMode ? 1.0 : 0.0);
      gl.uniform2f(u('uMouse'), mouse.x, mouse.y);
      gl.uniform1f(u('uMouseStrength'), mouseInteraction ? mouseStrength : 0.0);
      gl.uniform1f(u('uPulse'), pulse);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    raf = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('mousemove', onMove);
      canvas.removeEventListener('click', onClick);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteBuffer(buf);
    };
  }, [
    colors, coreColor, threadCount, spread, lightMode, speed, frequency, taper,
    position, pinch, glow, thickness, brightness, opacity, mirror, grain,
    mouseInteraction, mouseStrength, pulseOnClick, paused,
  ]);

  return (
    <canvas
      ref={canvasRef}
      className={`block w-full h-full ${className}`}
      aria-hidden="true"
    />
  );
};

export default WebThreads;
