"use client"

import * as React from "react"

export type ParticleAgentState = "idle" | "listening" | "thinking" | "voice"

export interface ParticleAgentProps {
  state?: ParticleAgentState
  size?: number
  className?: string
}

interface Particle {
  bx: number
  by: number
  x: number
  y: number
  vx: number
  vy: number
  r: number
  alpha: number
  phase: number
  role: "head" | "eye" | "core" | "halo"
}

/**
 * Interactive WebGL/Canvas faceless particle robot mascot in ocean-blue tones.
 * Tracks cursor while idle and shifts waveform motion across listening/thinking/voice states.
 * Drop-in compatible slot for 21st.dev `@movin/particle-agent` once authenticated/pasted.
 */
export const ParticleAgent: React.FC<ParticleAgentProps> = ({
  state = "idle",
  size = 260,
  className = "",
}) => {
  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const pointerRef = React.useRef({ x: 0, y: 0, active: false })
  const stateRef = React.useRef<ParticleAgentState>(state)
  stateRef.current = state

  React.useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = size * dpr
    canvas.height = size * dpr
    ctx.scale(dpr, dpr)

    const cx = size / 2
    const cy = size / 2
    const particles: Particle[] = []

    // Head outline & dense dome particles
    const headR = size * 0.25
    for (let i = 0; i < 320; i++) {
      const angle = Math.random() * Math.PI * 2
      const rad = Math.sqrt(Math.random()) * headR
      // Slightly tapered robot head silhouette
      const px = cx + Math.cos(angle) * rad * 1.08
      const py = cy - size * 0.04 + Math.sin(angle) * rad * 0.92
      const edgeBias = rad / headR
      particles.push({
        bx: px,
        by: py,
        x: px,
        y: py,
        vx: 0,
        vy: 0,
        r: edgeBias > 0.82 ? 1.7 : 1.25,
        alpha: edgeBias > 0.82 ? 0.95 : 0.45 + Math.random() * 0.35,
        phase: Math.random() * Math.PI * 2,
        role: "head",
      })
    }

    // Two expressive glowing optical clusters (eyes)
    const eyeOffsetX = headR * 0.42
    const eyeY = cy - size * 0.05
    for (const dir of [-1, 1]) {
      for (let i = 0; i < 28; i++) {
        const a = Math.random() * Math.PI * 2
        const er = Math.sqrt(Math.random()) * (size * 0.032)
        const px = cx + dir * eyeOffsetX + Math.cos(a) * er
        const py = eyeY + Math.sin(a) * er * 1.25
        particles.push({
          bx: px,
          by: py,
          x: px,
          y: py,
          vx: 0,
          vy: 0,
          r: 1.9,
          alpha: 0.98,
          phase: Math.random() * Math.PI * 2,
          role: "eye",
        })
      }
    }

    // Shoulder / voice resonator arc below head
    for (let i = 0; i < 110; i++) {
      const t = (i / 109) * Math.PI
      const spreadX = headR * 1.35 * Math.cos(t)
      const spreadY = cy + headR * 1.05 + Math.sin(t) * (size * 0.075) + (Math.random() - 0.5) * 6
      particles.push({
        bx: cx + spreadX,
        by: spreadY,
        x: cx + spreadX,
        y: spreadY,
        vx: 0,
        vy: 0,
        r: 1.3,
        alpha: 0.55 + Math.random() * 0.3,
        phase: t * 2,
        role: "core",
      })
    }

    // Ambient orbit particles
    for (let i = 0; i < 45; i++) {
      const a = Math.random() * Math.PI * 2
      const hr = headR * (1.28 + Math.random() * 0.38)
      const px = cx + Math.cos(a) * hr
      const py = cy + Math.sin(a) * hr
      particles.push({
        bx: px,
        by: py,
        x: px,
        y: py,
        vx: 0,
        vy: 0,
        r: 1.1,
        alpha: 0.35 + Math.random() * 0.35,
        phase: a,
        role: "halo",
      })
    }

    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    let raf = 0
    const start = performance.now()

    const render = (now: number) => {
      const t = (now - start) / 1000
      const st = stateRef.current
      ctx.clearRect(0, 0, size, size)

      // Atmospheric ocean glow behind head
      const grad = ctx.createRadialGradient(cx, cy - size * 0.03, 6, cx, cy, headR * 1.75)
      if (st === "voice") {
        grad.addColorStop(0, "rgba(56, 189, 248, 0.35)")
        grad.addColorStop(0.55, "rgba(14, 165, 233, 0.14)")
        grad.addColorStop(1, "rgba(2, 132, 199, 0)")
      } else if (st === "listening") {
        grad.addColorStop(0, "rgba(34, 211, 238, 0.32)")
        grad.addColorStop(0.55, "rgba(6, 182, 212, 0.12)")
        grad.addColorStop(1, "rgba(6, 182, 212, 0)")
      } else {
        grad.addColorStop(0, "rgba(56, 189, 248, 0.24)")
        grad.addColorStop(0.55, "rgba(37, 99, 235, 0.10)")
        grad.addColorStop(1, "rgba(2, 8, 23, 0)")
      }
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, size, size)

      const lookX = st === "idle" && pointerRef.current.active ? (pointerRef.current.x - 0.5) * 18 : 0
      const lookY = st === "idle" && pointerRef.current.active ? (pointerRef.current.y - 0.5) * 14 : 0

      for (const p of particles) {
        let tx = p.bx
        let ty = p.by

        if (!reduced) {
          if (p.role === "eye") {
            tx += lookX * 1.25
            ty += lookY * 1.25
            if (st === "thinking") {
              ty += Math.sin(t * 5 + p.phase) * 2.5
            } else if (st === "voice") {
              tx += Math.sin(t * 7 + p.phase) * 1.5
            }
          } else if (p.role === "head") {
            tx += lookX * 0.65 + Math.sin(t * 1.6 + p.phase) * (st === "voice" ? 3.4 : 1.5)
            ty += lookY * 0.65 + Math.cos(t * 1.4 + p.phase) * (st === "listening" ? 3.2 : 1.6)
          } else if (p.role === "core") {
            const waveAmp = st === "voice" ? 7 : st === "listening" ? 4.5 : 2
            ty += Math.sin(t * (st === "voice" ? 7 : 3) + p.phase * 2.5) * waveAmp
          } else {
            const orbit = t * (st === "thinking" ? 0.9 : 0.3)
            const ox = p.bx - cx
            const oy = p.by - cy
            tx = cx + ox * Math.cos(orbit) - oy * Math.sin(orbit)
            ty = cy + ox * Math.sin(orbit) + oy * Math.cos(orbit)
          }
        }

        p.x += (tx - p.x) * 0.14
        p.y += (ty - p.y) * 0.14

        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        if (p.role === "eye") {
          ctx.fillStyle = st === "thinking" ? `rgba(165, 243, 252, ${p.alpha})` : `rgba(224, 242, 254, ${p.alpha})`
        } else if (p.role === "core") {
          ctx.fillStyle = st === "voice" ? `rgba(34, 211, 238, ${p.alpha})` : `rgba(56, 189, 248, ${p.alpha})`
        } else {
          ctx.fillStyle = `rgba(125, 211, 252, ${p.alpha})`
        }
        ctx.fill()
      }

      if (!reduced) {
        raf = requestAnimationFrame(render)
      }
    }

    raf = requestAnimationFrame(render)
    return () => cancelAnimationFrame(raf)
  }, [size])

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${className}`}
      style={{ width: size, height: size }}
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect()
        pointerRef.current = {
          x: (e.clientX - rect.left) / rect.width,
          y: (e.clientY - rect.top) / rect.height,
          active: true,
        }
      }}
      onPointerLeave={() => {
        pointerRef.current.active = false
      }}
    >
      <canvas
        ref={canvasRef}
        aria-label={`Interactive AI particle agent (${state} state)`}
        style={{ width: size, height: size }}
      />
    </div>
  )
}

export default ParticleAgent
