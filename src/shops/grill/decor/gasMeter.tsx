import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { inkModel } from '@/scene/render/inkHull'
import { StaticBatch } from '@/scene/render/StaticBatch'
import { replaces } from '@/scene/kit/hot'
import { dialOf, gasText, todayOf } from '@/game/money/utilities'
import { METER_LIVE } from '@/shops/grill/bar'
import { ON_LANG } from '@/shops/grill/dining/ambient'
import { GAS } from '@/shops/grill/kitchen/gasState'
import { moneyFine } from '@/data/currency'
import { BARS, lcdLayout } from './gasLcd'
import { liveOver, livePicture, pageLang, SANS, SOFT, useModel } from './meters'

/**
 * (item 1970, the owner's 「並增加天然氣錶」) The gas meter, on the front wall beside the electricity meter (decor/meters: read and clicked as the other two are): blender/gasmeter.py's, a town-gas meter
 * as Japan's shops have (マイコンメーター): an ivory steel case bolted round its middle, its count on a liquid crystal, a red lamp that blinks as gas goes through it (the faster the more), the pipe up out
 * of the ground through the meter's cock (its yellow lever along the pipe, open; across it, shut: turned as the shop opens and shuts, kitchen/gasState) and on into the wall. No maker's name on it.
 */
const URL = import.meta.env.BASE_URL + 'models/gasMeter.glb'
useGLTF.preload(URL)

// ---- its picture (blender/gasmeter.py: the case's front in its upper FACE rows, the cock's notice at its foot on the right; the count's its own, LCD)
const PW = 512, PH = 768, FACE = 608
const TAG = { x: 352, y: 616, w: 160, h: 152 }
const FACE_PIC = livePicture(PW, PH)
type Words = { name: string; kind: string; back: string; cut: string; seal: string; valve: string; keep: string }
const WORDS: Record<string, Words> = {
  zh: { name: '天然氣錶', kind: '天然氣 13A', back: '復歸', cut: '遮斷', seal: '檢定合格', valve: '瓦斯總開關', keep: '緊急時請關閉' },
  ja: { name: 'ガスメーター', kind: '都市ガス 13A', back: '復帰', cut: '遮断', seal: '検定済', valve: 'メーターガス栓', keep: '非常時は閉める' },
  en: { name: 'GAS METER', kind: 'TOWN GAS 13A', back: 'RESET', cut: 'CUT', seal: 'TESTED', valve: 'METER COCK', keep: 'Shut in emergency' },
}
function drawFace() {
  const { g, tex } = FACE_PIC, w = WORDS[pageLang()] ?? WORDS.zh, INK = '#3a3a36'
  const PAINT = '#d3cfbf'
  g.fillStyle = PAINT; g.fillRect(0, 0, PW, PH)
  // (the pressed steel: a little lighter over each half's middle, darker under the flange between them and at the foot; rain's faint runs down it)
  const half = (y0: number, y1: number) => {
    const s = g.createLinearGradient(0, y0, 0, y1)
    s.addColorStop(0, 'rgba(90, 84, 66, 0.2)'); s.addColorStop(0.16, 'rgba(255, 253, 240, 0.12)'); s.addColorStop(0.7, 'rgba(255, 253, 240, 0)'); s.addColorStop(1, 'rgba(90, 84, 66, 0.22)')
    g.fillStyle = s; g.fillRect(0, y0, PW, y1 - y0)
  }
  half(0, 226); half(240, FACE)
  let seed = 1970
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646 }
  for (let i = 0; i < 26; i++) {
    const x = 30 + rnd() * (PW - 60), y = 246 + rnd() * 60, l = 60 + rnd() * 220
    g.fillStyle = `rgba(96, 86, 62, ${0.03 + rnd() * 0.05})`; g.fillRect(x, y, 1 + rnd() * 3, l)
  }
  // (what's printed by its button and its lamp, under the window)
  g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'
  g.font = `bold 19px ${SANS}`
  g.fillText(w.back, 84, 156, 70); g.fillText(w.cut, 427, 134, 78)
  // (its plate: a thin line round it, its name, what gas it's for and how much of it, a serial number; the seal's round stamp)
  const P = { x: 76, y: 300, w: 360, h: 190 }
  g.fillStyle = '#eceade'; g.fillRect(P.x, P.y, P.w, P.h)
  g.strokeStyle = '#6d6a60'; g.lineWidth = 3; g.strokeRect(P.x + 7, P.y + 7, P.w - 14, P.h - 14)
  g.fillStyle = INK; g.font = `900 42px ${SANS}`; g.fillText(w.name, PW / 2, P.y + 46, P.w - 50)
  g.fillRect(P.x + 26, P.y + 76, P.w - 52, 2)
  g.textAlign = 'left'; g.font = `bold 23px ${SANS}`
  g.fillText(w.kind, P.x + 28, P.y + 104, 200)
  g.fillText('Qmax 10 m³/h', P.x + 28, P.y + 134, 200)
  g.fillText('No. 197-04130', P.x + 28, P.y + 164, 200)
  g.save(); g.translate(P.x + P.w - 66, P.y + 132); g.rotate(-0.14)
  g.strokeStyle = '#b4402e'; g.fillStyle = '#b4402e'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 40, 0, Math.PI * 2); g.stroke()
  g.textAlign = 'center'; g.font = `900 20px ${SANS}`; g.fillText(w.seal, 0, -8, 66); g.font = 'bold 18px Arial, sans-serif'; g.fillText('2026', 0, 15)
  g.restore()
  // (the cock's notice: white, a red head)
  const T = TAG
  g.fillStyle = '#f2efe4'; g.fillRect(T.x, T.y, T.w, T.h)
  g.fillStyle = '#b4301f'; g.fillRect(T.x, T.y, T.w, 62)
  g.textAlign = 'center'; g.fillStyle = '#fbf6ea'; g.font = `900 29px ${SANS}`; g.fillText(w.valve, T.x + T.w / 2, T.y + 33, T.w - 14)
  g.fillStyle = INK; g.font = `bold 21px ${SANS}`; g.fillText(w.keep, T.x + T.w / 2, T.y + 88, T.w - 14)
  // (which way's open: along the pipe; across it, shut)
  for (const [x, along] of [[T.x + 50, true], [T.x + 110, false]] as const) {
    g.fillStyle = '#7c7a70'; g.fillRect(x - 4, T.y + 106, 8, 40)
    g.fillStyle = along ? '#2f7a46' : '#b4301f'; if (along) g.fillRect(x - 6, T.y + 106, 12, 24); else g.fillRect(x - 5, T.y + 120, 26, 11)
  }
  tex.needsUpdate = true
}

// ---- its count, on a liquid crystal of its own (the model's quad has it at the picture's foot on the left: its corner of the picture brought to the whole of this one)
const LW = 340, LH = 100
const LCD = livePicture(LW, LH)
LCD.tex.repeat.set(PW / LW, PH / LH)
LCD.tex.offset.set(0, -FACE / LH - 8 / LH)
const LAID = lcdLayout(16, 78, { w: 27, h: 54, t: 7 }, { w: 20, h: 40, t: 5.5 }, 8)
/** (its bars as the canvas takes them, made as they're first drawn) */
let bars: Path2D[][] | null = null
function drawCount(text: string) {
  const { g, tex } = LCD
  bars ??= LAID.cells.map((c) => c.paths.map((p) => new Path2D(p)))
  g.fillStyle = '#aeb79c'; g.fillRect(0, 0, LW, LH)
  g.fillStyle = 'rgba(40, 48, 34, 0.12)'; g.fillRect(0, 0, LW, 7); g.fillRect(0, 0, 5, LH)
  // (the bars not dark, just seen; then those that are)
  const figures = text.replace('.', '')
  bars.forEach((cell, i) => cell.forEach((bar, b) => { g.fillStyle = BARS[+figures[i]] & (1 << b) ? '#20261b' : 'rgba(40, 48, 34, 0.07)'; g.fill(bar) }))
  g.fillStyle = '#20261b'; g.fillRect(LAID.point.x, LAID.point.y, LAID.point.s, LAID.point.s)
  g.font = 'bold 22px Arial, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText('m³', LAID.unit, 78)
  tex.needsUpdate = true
}
const FACE_MAT = new THREE.MeshToonMaterial({ map: FACE_PIC.tex })
FACE_MAT.name = 'GasFacePic'
const LCD_MAT = new THREE.MeshToonMaterial({ map: LCD.tex })
LCD_MAT.name = 'GasCountPic'
const LAMP_OFF = new THREE.Color('#5c1712'), LAMP_ON = new THREE.Color('#ff4a30')
const LAMP_MAT = new THREE.MeshBasicMaterial({ color: LAMP_OFF.clone() })
LAMP_MAT.name = 'GasLamp'
const OWN = { GasFacePic: FACE_MAT, GasLamp: LAMP_MAT }
if (typeof document !== 'undefined') {
  drawFace()
  drawCount(gasText(dialOf(METER_LIVE.meter).gas))
  ON_LANG.add(drawFace)
  replaces(import.meta.hot, () => { ON_LANG.delete(drawFace) })
}

const SAYS = liveOver('gas', () => {
  const m = METER_LIVE.meter, t = todayOf(m)
  return { title: '天然氣錶', hint: `今天用瓦斯 ${(t.gasM3 ?? 0).toFixed(2)} 度・瓦斯費 ${moneyFine(t.gas ?? 0)}｜${GAS.main ? `現在每小時 ${GAS.flow.toFixed(2)} 度` : '總開關關著'}｜點一下看瓦斯明細` }
})
const HANDS = { onPointerOver: (e: Parameters<typeof SAYS.onPointerOver>[0]) => SAYS.onPointerOver(e), onPointerOut: SAYS.onPointerOut, onClick: SAYS.onClick }

/** the gas meter on the front wall (its back on the wall at z 0, its case's middle at the origin) */
export function GasMeter() {
  const { model, apart } = useModel(URL, 'GasMeter', OWN, /^Gas(Bolt|Nail|Clip|Glass|Tag$|LampRim|Band|Collar)/, ['GasLever', 'GasLamp'])
  const [lever, lamp] = apart
  // (its count's own picture on its glass; its case's line drawn too, its picture being one of the game's own (useModel leaves those bare))
  useMemo(() => {
    const glass = model.getObjectByName('GasGlass') as THREE.Mesh | undefined, body = model.getObjectByName('GasCase')
    if (glass?.isMesh) glass.material = LCD_MAT
    if (body) inkModel(body, () => false, { width: 0.0015, weld: true })
    return null
  }, [model])
  const now = useRef({ m3: -1, text: '', drawn: 0, turn: -1, v: 0, beat: 0 })
  useFrame((_, dt) => {
    const s = now.current, want = dialOf(METER_LIVE.meter).gas
    s.m3 = s.m3 < 0 || Math.abs(want - s.m3) > 0.2 ? want : s.m3 + (want - s.m3) * Math.min(1, dt * 1.5)
    GAS.shown = s.m3
    s.drawn += dt
    const text = gasText(s.m3)
    if (text !== s.text && s.drawn > 0.25) { s.text = text; s.drawn = 0; drawCount(text) }
    // (its lamp: a blink as the gas goes by, two and a half seconds apart at a trickle, three a second with everything on; none going, dark)
    s.beat += GAS.flow > 0 ? dt / Math.min(2.5, Math.max(0.34, 0.2 / GAS.flow)) : 0
    GAS.lamp = GAS.flow > 0 && s.beat % 1 < 0.24
    LAMP_MAT.color.copy(GAS.lamp ? LAMP_ON : LAMP_OFF)
    // (its cock's lever swung over and stopped at its end: along the pipe open, across it shut)
    const to = GAS.main ? 0 : 1
    if (s.turn < 0) s.turn = to
    if (s.turn !== to || s.v) {
      const h = Math.min(dt, 0.05)
      s.v += ((to - s.turn) * 90 - s.v * 13) * h
      s.turn += s.v * h
      if (s.turn < 0 || s.turn > 1) { s.turn = Math.min(1, Math.max(0, s.turn)); s.v *= -0.22 }
      if (Math.abs(to - s.turn) < 0.002 && Math.abs(s.v) < 0.03) { s.turn = to; s.v = 0 }
    }
    lever.rotation.z = -s.turn * (Math.PI / 2)
  })
  return (
    <group name="look-gasmeter" userData={SOFT} {...HANDS}>
      <StaticBatch plain><primitive object={model} /></StaticBatch>
      <primitive object={lever} />
      <primitive object={lamp} />
    </group>
  )
}
