import { memo, useEffect, useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { inkModel } from '@/scene/render/inkHull'
import { StaticBatch } from '@/scene/render/StaticBatch'
import { getClock } from '@/ui/kit/clockStore'
import { nameOver } from '@/shops/grill/bar'
import { FAN } from '@/game/world/wallFan'
import { forecastOf } from '@/game/world/doorTv'
import { businessDay } from '@/game/world/weather'
import { clockFace, outDegrees, roomDamp, roomDegrees } from '@/game/world/roomGauge'

/**
 * The wall's digital clock (item 1909, the owner's, 2026-12-24: 「然後在旁邊加入電子鐘，呈現時間與溫溼度，時間與現實生活重疊即可。」;
 * blender/digiclock.py): a walnut frame round a black glass face, its figures lit: the hour and the date where the player is (their own
 * computer's; the cat clock beside it keeps the shop's), how warm and how damp the shop is (game/world/roomGauge: its weather, and how full
 * and how hot the room is). The face one picture, painted again only as something on it changes: at the minute, and the two readings looked
 * at every ten seconds, as such a clock's own feeler does. Lit of itself (its emissive map), so it reads the same with the lamps out.
 */
const URL = import.meta.env.BASE_URL + 'models/digiClock.glb'
useGLTF.preload(URL)

/** the picture, the glass's shape (0.43 by 0.156) */
const W = 512, H = 186
const AMBER = '#ffb04a', GREEN = '#7be0a8', BLUE = '#74c8ff', DATE = '#e9dcc4'
/** each figure's lit bars: a the top, then clockwise, g the middle */
const BARS: Record<string, string> = { 0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g' }

/** one figure of seven bars in a box at (x, y), `t` thick: its lit bars, the rest just to be made out in the glass */
function figure(g: CanvasRenderingContext2D, ch: string, x: number, y: number, w: number, h: number, t: number, color: string) {
  const m = h / 2, e = t * 0.12
  const across = (cy: number) => [[e + t / 2, cy], [t + e, cy - t / 2], [w - t - e, cy - t / 2], [w - e - t / 2, cy], [w - t - e, cy + t / 2], [t + e, cy + t / 2]]
  const down = (cx: number, y0: number, y1: number) => [[cx, y0 + e], [cx + t / 2, y0 + t / 2 + e], [cx + t / 2, y1 - t / 2 - e], [cx, y1 - e], [cx - t / 2, y1 - t / 2 - e], [cx - t / 2, y0 + t / 2 + e]]
  const bars: Record<string, number[][]> = {
    a: across(t / 2), g: across(m), d: across(h - t / 2),
    b: down(w - t / 2, t / 2, m), c: down(w - t / 2, m, h - t / 2), f: down(t / 2, t / 2, m), e: down(t / 2, m, h - t / 2),
  }
  for (const k of 'abcdefg') {
    const on = BARS[ch]?.includes(k)
    g.fillStyle = on ? color : 'rgba(255,255,255,0.035)'
    g.beginPath()
    bars[k].forEach(([px, py], i) => (i ? g.lineTo(x + px, y + py) : g.moveTo(x + px, y + py)))
    g.closePath(); g.fill()
  }
}
/** figures in a row, a full stop between two of them where asked; where the row ends */
function row(g: CanvasRenderingContext2D, text: string, x: number, y: number, w: number, h: number, t: number, gap: number, color: string) {
  for (const ch of text) {
    if (ch === '.') { g.fillStyle = color; g.fillRect(x - gap * 0.62, y + h - t, t, t); x += gap * 0.55; continue }
    figure(g, ch, x, y, w, h, t, color); x += w + gap
  }
  return x - gap
}

const WEEK: Record<string, string[]> = {
  zh: ['週日', '週一', '週二', '週三', '週四', '週五', '週六'], ja: ['日', '月', '火', '水', '木', '金', '土'], en: ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'],
}
const SANS = '"Noto Sans TC", "Microsoft JhengHei", "Yu Gothic", sans-serif'

type Shown = { hour: string; minute: string; date: string; week: string; warm: number; damp: number }
function paint(g: CanvasRenderingContext2D, s: Shown) {
  g.setTransform(1, 0, 0, 1, 0, 0)
  const glass = g.createLinearGradient(0, 0, 0, H)
  glass.addColorStop(0, '#15171b'); glass.addColorStop(1, '#0a0b0e')
  g.fillStyle = glass; g.fillRect(0, 0, W, H)
  // (a window's light slanting over the glass)
  g.fillStyle = 'rgba(255,255,255,0.028)'
  g.beginPath(); g.moveTo(40, 0); g.lineTo(170, 0); g.lineTo(96, H); g.lineTo(-34, H); g.closePath(); g.fill()
  // (the hour: leaning a little, as such figures do; its colon between)
  g.save(); g.transform(1, 0, -0.07, 1, 8, 0)
  const x = row(g, s.hour, 20, 22, 60, 108, 14, 13, AMBER)
  g.fillStyle = AMBER
  for (const y of [57, 91]) { g.beginPath(); g.arc(x + 17, y, 7.5, 0, Math.PI * 2); g.fill() }
  row(g, s.minute, x + 34, 22, 60, 108, 14, 13, AMBER)
  g.restore()
  g.textBaseline = 'middle'; g.fillStyle = DATE; g.font = `700 27px ${SANS}`
  g.textAlign = 'left'; g.fillText(s.date, 26, 158)
  g.textAlign = 'right'; g.fillText(s.week, 304, 158)
  // (a hairline between the hour and the room's own)
  g.fillStyle = 'rgba(255,255,255,0.1)'; g.fillRect(334, 24, 1.5, H - 48)
  // (how warm: a thermometer by it)
  g.strokeStyle = GREEN; g.fillStyle = GREEN; g.lineWidth = 3; g.lineCap = 'round'
  g.beginPath(); g.arc(360, 32, 5, Math.PI, 0); g.lineTo(365, 58); g.arc(360, 66, 9.5, -1.02, Math.PI + 1.02); g.closePath(); g.stroke()
  g.beginPath(); g.arc(360, 66, 5, 0, Math.PI * 2); g.fill(); g.fillRect(358.300, 44, 3.4, 20)
  let end = row(g, s.warm.toFixed(1), 383, 26, 24, 50, 6.5, 7, GREEN)
  g.fillStyle = GREEN; g.font = `700 21px ${SANS}`; g.textAlign = 'left'; g.fillText('°C', end + 7, 37)
  // (how damp: a drop by it)
  g.fillStyle = BLUE
  g.beginPath(); g.moveTo(360, 108); g.bezierCurveTo(364, 120, 371, 127, 371, 136); g.arc(360, 136, 11, 0, Math.PI); g.bezierCurveTo(349, 127, 356, 120, 360, 108); g.fill()
  end = row(g, String(s.damp).padStart(2, '0'), 383, 104, 24, 50, 6.5, 7, BLUE)
  g.fillStyle = BLUE; g.fillText('%', end + 7, 115)
}

const SAYS = nameOver('【電子鐘】現在的時間', '時間跟你的電腦一樣；綠色是店裡的溫度，藍色是濕度')

export const DigiClock = memo(function DigiClock() {
  const gltf = useGLTF(URL) as unknown as { scene: THREE.Group }
  const { root, face, mats } = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = W; canvas.height = H
    const face = new THREE.CanvasTexture(canvas)
    face.colorSpace = THREE.SRGBColorSpace; face.flipY = false; face.anisotropy = 4
    const root = (gltf.scene.getObjectByName('DigiClock') ?? gltf.scene).clone(true)
    root.position.set(0, 0, 0)
    const mats: THREE.Material[] = []
    root.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      const src = m.material as THREE.MeshStandardMaterial, lit = src.name === 'DigiClockFace'
      const t = new THREE.MeshToonMaterial(lit ? { color: '#000000', emissive: '#ffffff', emissiveMap: face } : { color: src.color.clone() })
      t.name = src.name
      mats.push(t)
      m.material = t
      m.receiveShadow = !lit
    })
    inkModel(root, (m) => (m.material as THREE.Material).name === 'DigiClockFace', { width: 0.0014, weld: true })
    return { root, face, mats }
  }, [gltf])
  useEffect(() => () => { face.dispose(); for (const m of mats) m.dispose() }, [face, mats])
  useEffect(() => {
    const g = (face.image as HTMLCanvasElement).getContext('2d')!
    let shown = '', beat = 0, warm = 24, damp = 55
    const look = () => {
      if (beat++ % 10 === 0) {
        const { day, minute } = getClock(), f = forecastOf(businessDay(day, minute))
        warm = roomDegrees(outDegrees(f, minute), FAN.warm); damp = roomDamp(f.sky, FAN.warm)
      }
      const now = clockFace(new Date()), lang = document.documentElement.lang
      const week = WEEK[lang.startsWith('ja') ? 'ja' : lang.startsWith('en') ? 'en' : 'zh'][now.weekday]
      const key = [now.hour, now.minute, now.date, week, warm, damp].join('|')
      if (key === shown) return
      shown = key
      paint(g, { ...now, week, warm, damp })
      face.needsUpdate = true
    }
    look()
    const id = window.setInterval(look, 1000)
    return () => window.clearInterval(id)
  }, [face])
  return (
    <group>
      <StaticBatch plain><primitive object={root} /></StaticBatch>
      <mesh visible={false} position={[0, 0, 0.02]} {...SAYS}><boxGeometry args={[0.47, 0.196, 0.05]} /></mesh>
    </group>
  )
})
