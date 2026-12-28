import React, { useEffect, useRef } from 'react';

export interface LightPillarProps {
  topColor?: string;
  bottomColor?: string;
  intensity?: number;
  glowAmount?: number;
  bloom?: number;
  pillarWidth?: number;
  pillarHeight?: number;
  pillarRotation?: number;
  rotationSpeed?: number;
  interactive?: boolean;
  clickPulse?: boolean;
  intro?: boolean;
  quality?: 'low' | 'medium' | 'high';
  mixBlendMode?: React.CSSProperties['mixBlendMode'];
  twist?: number;
  detail?: number;
  flow?: number;
  noiseIntensity?: number;
  fade?: number;
  lightMode?: boolean;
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
uniform vec3 uTopColor;
uniform vec3 uBottomColor;
uniform float uIntensity;
uniform float uPillarWidth;
uniform float uRotation;
uniform float uRotSpeed;
uniform float uTwist;
uniform float uFlow;
uniform float uNoise;
uniform vec2 uMouse;
uniform float uPulse;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

void main() {
  vec2 p = vUv - 0.5;
  p.x *= uRes.x / max(uRes.y, 1.0);

  // Subtle interactive shift
  p -= (uMouse - 0.5) * 0.14;

  float ang = radians(uRotation) + sin(uTime * uRotSpeed) * 0.14;
  mat2 rot = mat2(cos(ang), -sin(ang), sin(ang), cos(ang));
  vec2 rp = rot * p;

  float t = uTime * uFlow;
  float twistOffset = sin(rp.y * 4.5 - t * 0.9) * 0.08 * uTwist
                    + (noise(vec2(rp.y * 3.0 - t * 0.5, rp.x * 2.0)) - 0.5) * 0.12 * uNoise;

  float width = 0.065 * uPillarWidth;
  float dist = abs(rp.x + twistOffset);

  float core = exp(-pow(dist / max(width * 0.35, 0.01), 2.0));
  float halo = exp(-dist / max(width * 1.45, 0.05));
  float ribbon = exp(-pow((dist - width * 0.55) / max(width * 0.28, 0.01), 2.0))
               * (0.5 + 0.5 * sin(rp.y * 8.0 - t * 1.4));

  float verticalFade = smoothstep(-0.85, 0.1, rp.y) * smoothstep(0.95, -0.1, rp.y);
  vec3 grad = mix(uBottomColor, uTopColor, clamp(vUv.y, 0.0, 1.0));

  vec3 col = grad * (halo * 0.65 + ribbon * 0.45) + mix(grad, vec3(1.0), 0.65) * core * 0.85;
  col *= (uIntensity + uPulse * 0.45) * (0.65 + 0.35 * verticalFade);

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

const LightPillar: React.FC<LightPillarProps> = ({
  topColor = '#5227FF',
  bottomColor = '#FF9FFC',
  intensity = 1,
  pillarWidth = 3,
  pillarRotation = 25,
  rotationSpeed = 0.3,
  interactive = true,
  clickPulse = true,
  quality = 'high',
  mixBlendMode = 'screen',
  twist = 0.4,
  flow = 1,
  noiseIntensity = 0.5,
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
    const top = hexToRgb(topColor);
    const bot = hexToRgb(bottomColor);

    const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
    let pulse = 0;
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
      if (!interactive) return;
      const r = canvas.getBoundingClientRect();
      mouse.tx = (e.clientX - r.left) / Math.max(r.width, 1);
      mouse.ty = 1 - (e.clientY - r.top) / Math.max(r.height, 1);
    };
    const onClick = () => {
      if (clickPulse) pulse = 1.0;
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
      if (!visible && renderedOnce) return;
      renderedOnce = true;

      mouse.x += (mouse.tx - mouse.x) * 0.06;
      mouse.y += (mouse.ty - mouse.y) * 0.06;
      pulse *= 0.93;

      gl.uniform2f(u('uRes'), canvas.width, canvas.height);
      gl.uniform1f(u('uTime'), (now - start) * 0.001);
      gl.uniform3f(u('uTopColor'), top[0], top[1], top[2]);
      gl.uniform3f(u('uBottomColor'), bot[0], bot[1], bot[2]);
      gl.uniform1f(u('uIntensity'), intensity);
      gl.uniform1f(u('uPillarWidth'), pillarWidth);
      gl.uniform1f(u('uRotation'), pillarRotation);
      gl.uniform1f(u('uRotSpeed'), rotationSpeed);
      gl.uniform1f(u('uTwist'), twist);
      gl.uniform1f(u('uFlow'), flow);
      gl.uniform1f(u('uNoise'), noiseIntensity);
      gl.uniform2f(u('uMouse'), mouse.x, mouse.y);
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
    topColor, bottomColor, intensity, pillarWidth, pillarRotation,
    rotationSpeed, interactive, clickPulse, quality, twist, flow, noiseIntensity,
  ]);

  return (
    <canvas
      ref={canvasRef}
      style={{ mixBlendMode }}
      className={`block w-full h-full ${className}`}
      aria-hidden="true"
    />
  );
};

export default LightPillar;
