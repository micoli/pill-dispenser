import { useRef, useEffect, useState, useMemo, useCallback } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useMutation } from '@tanstack/react-query'
import { useData } from '../context/DataContext'
import { pressButton } from '../api/esphome'

const DEFAULT_HEX = '#2a5a7a'

function parseHex(color: string): [number, number, number] {
  const h = color.replace('#', '')
  if (h.length < 6) return [42, 90, 122]
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ]
}

export default function WheelView() {
  const { silos, medications } = useData()
  const { t } = useTranslation()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [wheelAngle, setWheelAngle] = useState(0)

  const rotateMutation = useMutation({
    mutationFn: pressButton,
    onError: () => { /* offline: display already updated locally */ },
  })

  const { siloColors, siloLabels } = useMemo(() => {
    const colors = Array(8).fill(DEFAULT_HEX) as string[]
    const labels = Array(8).fill('') as string[]
    silos.forEach(s => {
      if (s.medication_id) {
        const med = medications.find(m => m.id === s.medication_id)
        if (med) {
          colors[s.id] = med.color ?? DEFAULT_HEX
          labels[s.id] = med.name
        }
      }
    })
    return { siloColors: colors, siloLabels: labels }
  }, [silos, medications])

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const W = canvas.width
    const H = canvas.height
    const cx = W / 2
    const cy = H / 2 + 8
    const rx = W * 0.37
    const ry = H * 0.30
    const PI = Math.PI

    ctx.fillStyle = '#203040'
    ctx.fillRect(0, 0, W, H)

    // Ellipse rim (72 segments)
    let px = cx + rx, py = cy
    for (let deg = 5; deg <= 360; deg += 5) {
      const a = (deg * PI) / 180
      const nx = cx + Math.cos(a) * rx
      const ny = cy + Math.sin(a) * ry
      const d = (Math.sin(a) + 1) / 2
      const br = 50 + d * 90
      ctx.strokeStyle = `rgb(${Math.round(br / 5)},${Math.round(br / 2)},${Math.round(br)})`
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(px, py)
      ctx.lineTo(nx, ny)
      ctx.stroke()
      px = nx
      py = ny
    }

    // 8 slots — pass 0 = back (sin < 0), pass 1 = front (sin >= 0)
    const base = (wheelAngle * PI) / 180
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < 8; i++) {
        const a = base + (i * PI) / 4
        const sa = Math.sin(a)
        const ca = Math.cos(a)
        const isFront = sa >= 0
        if (isFront !== (pass === 1)) continue

        const sx = cx + ca * rx
        const sy = cy + sa * ry
        const depth = (sa + 1) / 2
        const sw = Math.round(18 + depth * 32)
        const sh = Math.round(12 + depth * 18)
        const active = Math.abs(sa - 1) < 0.18

        const x = sx - sw / 2
        const y = sy - sh / 2
        const r = Math.min(4, sw / 2, sh / 2)

        ctx.beginPath()
        if (typeof ctx.roundRect === 'function') {
          ctx.roundRect(x, y, sw, sh, r)
        } else {
          ctx.rect(x, y, sw, sh)
        }

        if (active) {
          ctx.fillStyle = '#00C89E'
          ctx.fill()
          ctx.strokeStyle = '#FFFF00'
          ctx.lineWidth = 2
          ctx.stroke()
        } else {
          const [cr, cg, cb] = parseHex(siloColors[i])
          const f = 0.3 + depth * 0.7
          ctx.fillStyle = `rgb(${Math.round(cr * f)},${Math.round(cg * f)},${Math.round(cb * f)})`
          ctx.fill()
        }

        // Silo number inside slot
        const fontSize = Math.round(7 + depth * 5)
        ctx.fillStyle = '#ffffff'
        ctx.font = `bold ${fontSize}px sans-serif`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(String(i + 1), sx, sy)

        // Medication name above slot
        if (depth > 0.35 && siloLabels[i]) {
          const labelAlpha = Math.min(1, 0.4 + depth * 0.8)
          ctx.fillStyle = `rgba(255,255,255,${labelAlpha})`
          const labelSize = Math.round(8 + depth * 5)
          ctx.font = `${labelSize}px sans-serif`
          ctx.textAlign = 'center'
          ctx.textBaseline = 'bottom'
          const label = siloLabels[i].length > 12 ? siloLabels[i].slice(0, 11) + '…' : siloLabels[i]
          ctx.fillText(label, sx, sy - sh / 2 - 3)
        }
      }
    }

    // Central hub
    ctx.fillStyle = '#447C8B'
    ctx.beginPath()
    ctx.ellipse(cx, cy, 9, 5, 0, 0, 2 * PI)
    ctx.fill()
  }, [wheelAngle, siloColors, siloLabels])

  useEffect(() => {
    draw()
  }, [draw])

  const rotate = (dir: 'left' | 'right') => {
    if (rotateMutation.isPending) return
    const btnId = dir === 'right' ? 'rotate_cw' : 'rotate_ccw'
    rotateMutation.mutate(btnId)
    setWheelAngle(a =>
      dir === 'right' ? (a - 15 + 360) % 360 : (a + 15) % 360
    )
  }

  const activeSilo = useMemo(() => {
    let best = 0
    let bestSin = -Infinity
    const base = (wheelAngle * Math.PI) / 180
    for (let i = 0; i < 8; i++) {
      const sa = Math.sin(base + (i * Math.PI) / 4)
      if (sa > bestSin) { bestSin = sa; best = i }
    }
    return best
  }, [wheelAngle])

  const activeMedName = useMemo(() => {
    const silo = silos.find(s => s.id === activeSilo)
    if (!silo?.medication_id) return null
    return medications.find(m => m.id === silo.medication_id)?.name ?? null
  }, [activeSilo, silos, medications])

  const activeColor = siloColors[activeSilo]

  return (
    <div className="bg-slate-800 border border-slate-700 rounded-xl overflow-hidden">
      <canvas ref={canvasRef} width={400} height={200} className="w-full" />

      {/* Active silo info */}
      <div className="flex items-center justify-center gap-2 px-4 py-2 border-t border-slate-700">
        <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: activeColor }} />
        <span className="text-sm text-slate-300">
          {t('wheel_active_silo')} {activeSilo + 1}
          {activeMedName && (
            <> — <span className="font-medium text-slate-100">{activeMedName}</span></>
          )}
        </span>
      </div>

      {/* Rotation controls */}
      <div className="flex justify-center gap-6 px-4 py-4 border-t border-slate-700">
        <button
          onClick={() => rotate('left')}
          disabled={rotateMutation.isPending}
          className="flex items-center px-8 py-3 bg-slate-700 hover:bg-slate-600 disabled:opacity-40 rounded-lg text-slate-200 transition-colors"
        >
          <ChevronLeft size={22} />
        </button>
        <button
          onClick={() => rotate('right')}
          disabled={rotateMutation.isPending}
          className="flex items-center px-8 py-3 bg-slate-700 hover:bg-slate-600 disabled:opacity-40 rounded-lg text-slate-200 transition-colors"
        >
          <ChevronRight size={22} />
        </button>
      </div>
    </div>
  )
}
