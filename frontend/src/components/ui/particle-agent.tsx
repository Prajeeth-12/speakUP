"use client"

import * as React from "react"

export type ParticleAgentState =
  | "idle"
  | "listening"
  | "thinking"
  | "voice"
  | "research"
  | "review"
  | "analyse"
  | "reading"
  | "speaking"
  | "streaming"
  | "error"
  | "asleep"

export interface ParticleAgentProps {
  state?: ParticleAgentState
  width?: number
  height?: number
  className?: string
}

interface BustParticle {
  bx: number
  by: number
  nx: number
  ny: number
  x: number
  y: number
  size: number
  alpha: number
  phase: number
  rimWeight: number
}

/**
 * High-density stippled monochrome/ice-blue human-bust particle silhouette
 * matching the 21st.dev @movin/particle-agent visual style:
 * rim-lit head + neck + sloping shoulders with smooth cursor tracking and state motion.
 */
export const ParticleAgent: React.FC<ParticleAgentProps> = ({
  state = "idle",
  width = 520,
  height = 360,
  className = "",
}) => {
  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const pointerRef = React.useRef({ x: 0.5, y: 0.5, active: false })
  const stateRef = React.useRef<ParticleAgentState>(state)
  stateRef.current = state

  React.useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = width * dpr
    canvas.height = height * dpr
    ctx.scale(dpr, dpr)

    const cx = width * 0.5
    const baseScale = Math.min(width / 520, height / 360)

    // Smooth signed silhouette evaluator for human head + neck + sloping shoulders
    // Normalized coordinates centered around cx, y=0..1 from top of frame to bottom
    const bustHalfWidth = (ny: number): number => {
      // Head region: y in [0.16, 0.50]
      if (ny < 0.16) return 0
      if (ny <= 0.44) {
        // Cranium & cheeks (tapered egg/oval)
        const t = (ny - 0.30) / 0.14 // -1 at top (0.16) -> +1 at jaw curve (0.44)
        const oval = Math.sqrt(Math.max(0, 1 - t * t))
        const taper = ny > 0.31 ? 1 - (ny - 0.31) * 1.15 : 1
        return 56 * oval * Math.max(0.62, taper) * baseScale
      }
      if (ny <= 0.54) {
        // Chin taper into neck [0.44 .. 0.54]
        const t = (ny - 0.44) / 0.10
        const chinW = 34 * (1 - t * 0.36)
        return Math.max(21, chinW) * baseScale
      }
      if (ny <= 0.62) {
        // Neck column transitioning softly to trapezius [0.54 .. 0.62]
        const t = (ny - 0.54) / 0.08
        return (21 + t * t * 24) * baseScale
      }
      if (ny <= 0.96) {
        // Smooth curved shoulders broadening out [0.62 .. 0.96]
        const t = (ny - 0.62) / 0.34
        const ease = 1 - Math.pow(1 - Math.min(1, t), 2.15)
        return (45 + ease * 138) * baseScale
      }
      return 0
    }

    const particles: BustParticle[] = []
    const totalParticles = 5400
    let attempts = 0

    while (particles.length < totalParticles && attempts < 45000) {
      attempts++
      const ny = 0.16 + Math.random() * 0.78
      const halfW = bustHalfWidth(ny)
      if (halfW <= 1) continue

      // Bias heavily toward the silhouette rim for bright edge lighting + sparse interior stipple
      const edgeU = Math.random()
      const side = Math.random() < 0.5 ? -1 : 1
      let radialNorm: number
      if (edgeU < 0.68) {
        // Dense outer rim band (0.78..1.02)
        radialNorm = 0.78 + Math.pow(Math.random(), 0.45) * 0.23
      } else {
        // Subtle interior shading
        radialNorm = Math.random() * 0.85
      }

      // Top cranium crown gets extra rim highlight
      const isCrown = ny < 0.23
      if (isCrown && radialNorm < 0.5 && Math.random() < 0.6) {
        radialNorm = 0.7 + Math.random() * 0.3
      }

      const px = cx + side * halfW * radialNorm + (Math.random() - 0.5) * 2.2
      const py = ny * height + (Math.random() - 0.5) * 2.0

      // Fade smoothly toward bottom chest edge (Image 3 fades cleanly into dark at ny > 0.74)
      const bottomFade = ny > 0.72 ? Math.max(0, 1 - (ny - 0.72) / 0.22) : 1
      if (bottomFade <= 0.02) continue

      // Slight left-to-right chiaroscuro depth (bright rim + inner soft falloff)
      const rimWeight = Math.min(1, Math.max(0, (radialNorm - 0.45) / 0.55))
      const crownBoost = isCrown ? 0.32 : 0
      const baseAlpha = (0.12 + Math.pow(rimWeight, 1.8) * 0.85 + crownBoost) * bottomFade

      particles.push({
        bx: px,
        by: py,
        nx: side * radialNorm,
        ny,
        x: px,
        y: py,
        size: rimWeight > 0.82 ? 1.15 : 0.85,
        alpha: Math.min(0.98, baseAlpha),
        phase: Math.random() * Math.PI * 2,
        rimWeight,
      })
    }

    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    let raf = 0
    const start = performance.now()

    const render = (now: number) => {
      const t = (now - start) / 1000
      const st = stateRef.current
      ctx.clearRect(0, 0, width, height)

      const lookX = st === "idle" && pointerRef.current.active ? (pointerRef.current.x - 0.5) * 16 : 0
      const lookY = st === "idle" && pointerRef.current.active ? (pointerRef.current.y - 0.5) * 10 : 0

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i]
        // Head follows cursor more than shoulders
        const headFollow = Math.max(0, 1 - Math.max(0, p.ny - 0.48) * 2.8)
        let tx = p.bx + lookX * headFollow
        let ty = p.by + lookY * headFollow

        if (!reduced) {
          if (st === "asleep") {
            ty += 8 * headFollow + Math.sin(t * 0.8 + p.phase) * 0.6
          } else if (st === "voice" || st === "speaking" || st === "streaming") {
            const amp = st === "voice" ? 3.2 : 2.4
            tx += p.nx * Math.sin(t * 7.5 + p.ny * 12 + p.phase) * amp
            ty += Math.cos(t * 6.0 + p.phase) * (amp * 0.55)
          } else if (st === "listening") {
            const pulse = Math.sin(t * 3.4 - p.ny * 6) * 2.0
            tx += p.nx * pulse
            ty += Math.sin(t * 2.0 + p.phase) * 0.9
          } else if (st === "thinking" || st === "analyse" || st === "research") {
            tx += Math.sin(t * 2.8 + p.ny * 9 + p.phase) * 1.8
            ty += Math.cos(t * 2.4 + p.phase) * 1.2
          } else if (st === "error") {
            tx += Math.sin(t * 18 + p.phase) * 2.6 * p.rimWeight
          } else {
            // Subtle idle organic shimmer
            tx += Math.sin(t * 0.9 + p.phase) * 0.55
            ty += Math.cos(t * 0.75 + p.phase) * 0.45
          }
        }

        p.x += (tx - p.x) * 0.16
        p.y += (ty - p.y) * 0.16

        let color: string
        if (st === "error") {
          color = `rgba(251, 113, 133, ${p.alpha})`
        } else if (st === "voice" || st === "speaking" || st === "listening") {
          color = `rgba(186, 230, 253, ${p.alpha})`
        } else if (st === "asleep") {
          color = `rgba(148, 163, 184, ${p.alpha * 0.55})`
        } else {
          color = `rgba(241, 245, 249, ${p.alpha})`
        }

        ctx.fillStyle = color
        ctx.fillRect(p.x, p.y, p.size, p.size)
      }

      if (!reduced) {
        raf = requestAnimationFrame(render)
      }
    }

    raf = requestAnimationFrame(render)
    return () => cancelAnimationFrame(raf)
  }, [width, height])

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${className}`}
      style={{ width: "100%", maxWidth: width, aspectRatio: `${width} / ${height}` }}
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
        className="w-full h-full block"
      />
    </div>
  )
}

export default ParticleAgent
