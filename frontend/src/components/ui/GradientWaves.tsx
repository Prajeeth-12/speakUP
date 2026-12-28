import React, { useEffect, useRef } from 'react';

export interface GradientWavesProps {
  horizonColor?: string;
  waveColor?: string;
  crestColor?: string;
  speed?: number;
  amplitude?: number;
  relief?: number;
  lightAngle?: number;
  mouseInteraction?: boolean;
  swellOnClick?: boolean;
  lightMode?: boolean;
  waveScale?: number;
  waveRatio?: number;
  swell?: number;
  turbulence?: number;
  tilt?: number;
  zoom?: number;
  height?: number;
  fogDepth?: number;
  sheen?: number;
  brightness?: number;
  opacity?: number;
  grain?: number;
  quality?: 'low' | 'medium' | 'high';
  intro?: boolean;
  parallaxStrength?: number;
  mouseStrength?: number;
  paused?: boolean;
  className?: string;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return [0.32, 0.15, 1.0];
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
uniform vec3 uHorizon;
uniform vec3 uWave;
uniform vec3 uCrest;
uniform float uSpeed;
uniform float uAmp;
uniform float uWaveScale;
uniform float uBrightness;
uniform float uOpacity;
uniform float uGrain;
uniform float uLightMode;
uniform vec2 uMouse;
uniform float uMouseStrength;
uniform float uSwell;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = p * 2.05 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = vUv;
  float t = uTime * uSpeed;

  // Perspective wave plane
  float depth = max(0.08, 1.15 - uv.y * 0.95);
  vec2 p = vec2((uv.x - 0.5) / depth, 1.0 / depth);
  p *= (1.4 * uWaveScale);
  p += vec2((uMouse.x - 0.5) * uMouseStrength * 0.8, -t * 1.4);

  float h1 = fbm(p + vec2(t * 0.3, 0.0));
  float h2 = fbm(p * 1.6 - vec2(t * 0.45, t * 0.25));
  float h = (h1 * 0.65 + h2 * 0.35) * (0.45 + uAmp * 0.16 + uSwell * 0.3);

  float ridge = smoothstep(0.45, 0.92, h);
  float horizonGlow = exp(-pow((uv.y - 0.72) * 3.0, 2.0));

  vec3 baseDark = uLightMode > 0.5 ? vec3(0.96, 0.95, 1.0) : vec3(0.03, 0.02, 0.08);
  vec3 col = mix(baseDark, uHorizon, horizonGlow * 0.85 + uv.y * 0.35);
  col = mix(col, uWave, smoothstep(0.2, 0.75, h) * (1.0 - uv.y * 0.35));
  col = mix(col, uCrest, ridge * 0.55 * (1.0 - uv.y * 0.4));

  // Subtle contour wave lines
  float contour = smoothstep(0.92, 0.99, sin(h * 22.0 + uv.y * 12.0));
  col += uCrest * contour * 0.16 * (1.0 - uv.y);

  col *= uBrightness;
  float n = (hash(gl_FragCoord.xy + fract(uTime) * 100.0) - 0.5) * uGrain * 0.45;
  gl_FragColor = vec4(clamp(col + n, 0.0, 1.0), uOpacity);
}
`;

const GradientWaves: React.FC<GradientWavesProps> = ({
  horizonColor = '#5227FF',
  waveColor = '#FF9FFC',
  crestColor = '#FFFFFF',
  speed = 0.4,
  amplitude = 2.5,
  mouseInteraction = true,
  swellOnClick = true,
  lightMode = false,
  waveScale = 0.6,
  brightness = 1,
  opacity = 1,
  grain = 0.2,
  quality = 'medium',
  mouseStrength = 0.6,
  paused = false,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl', { alpha: true, antialias: true });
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
    const hCol = hexToRgb(horizonColor);
    const wCol = hexToRgb(waveColor);
    const cCol = hexToRgb(crestColor);

    const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
    let swellPulse = 0;
    let visible = true;

    const dprCap = quality === 'high' ? 2 : quality === 'low' ? 1 : 1.5;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
      canvas.width = Math.floor((canvas.clientWidth || 1) * dpr);
      canvas.height = Math.floor((canvas.clientHeight || 1) * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const io = new IntersectionObserver((e) => {
      visible = e[0]?.isIntersecting ?? true;
    }, { threshold: 0.01 });
    io.observe(canvas);

    const onMove = (e: MouseEvent) => {
      if (!mouseInteraction) return;
      const r = canvas.getBoundingClientRect();
      mouse.tx = (e.clientX - r.left) / Math.max(r.width, 1);
      mouse.ty = 1 - (e.clientY - r.top) / Math.max(r.height, 1);
    };
    const onClick = () => {
      if (swellOnClick) swellPulse = 1.0;
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    canvas.addEventListener('click', onClick);

    let raf = 0;
    const start = performance.now();
    const render = (now: number) => {
      raf = requestAnimationFrame(render);
      if (paused || !visible) return;

      mouse.x += (mouse.tx - mouse.x) * 0.06;
      mouse.y += (mouse.ty - mouse.y) * 0.06;
      swellPulse *= 0.94;

      gl.uniform2f(u('uRes'), canvas.width, canvas.height);
      gl.uniform1f(u('uTime'), (now - start) * 0.001);
      gl.uniform3f(u('uHorizon'), hCol[0], hCol[1], hCol[2]);
      gl.uniform3f(u('uWave'), wCol[0], wCol[1], wCol[2]);
      gl.uniform3f(u('uCrest'), cCol[0], cCol[1], cCol[2]);
      gl.uniform1f(u('uSpeed'), speed);
      gl.uniform1f(u('uAmp'), amplitude);
      gl.uniform1f(u('uWaveScale'), waveScale);
      gl.uniform1f(u('uBrightness'), brightness);
      gl.uniform1f(u('uOpacity'), opacity);
      gl.uniform1f(u('uGrain'), grain);
      gl.uniform1f(u('uLightMode'), lightMode ? 1.0 : 0.0);
      gl.uniform2f(u('uMouse'), mouse.x, mouse.y);
      gl.uniform1f(u('uMouseStrength'), mouseInteraction ? mouseStrength : 0.0);
      gl.uniform1f(u('uSwell'), swellPulse);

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
    horizonColor, waveColor, crestColor, speed, amplitude, mouseInteraction,
    swellOnClick, lightMode, waveScale, brightness, opacity, grain, quality,
    mouseStrength, paused,
  ]);

  return (
    <canvas
      ref={canvasRef}
      className={`block w-full h-full ${className}`}
      aria-hidden="true"
    />
  );
};

export default GradientWaves;
