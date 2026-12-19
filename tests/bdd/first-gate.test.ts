import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import * as firstGate from '@/game/staff/firstGate'
import { BOSS_TURN, BOSS_TURN_ID, DOOR_SQUEEZE, FIRST_GATE, alongWay, doorIn, firstGateIn, headingThrough, keptOn, keptTo, openFor, suckStep, turnPace, turnedAlong } from '@/game/staff/firstGate'
import { GATE_TURN, gateGo, gateTurn } from '@/game/staff/gateTurn'
import { GATE_LEAF, leafAxis, leafPoint } from '@/game/staff/gateSwing'
import { BAR_GATES, GRILL_SCALE } from '@/shops/grill/bar'

// (item 1493) The owner through the bar's first gate (the till counter's end) and on along the till counter: the owner's 「如果過窄人物就會縮腹彼此讓道」.
// The world's metres from the doorway's middle (`out` toward the floor's side, `off` along the bar toward the till counter), as tests/e2e/_door1493.mjs
// and _leaf1493.mjs (outside git, 12-11) measured them; a frame a sixtieth of a second.
const FRAME = 1 / 60
// (item 1678, the owner's 「門應該夠走，先算一下，如果不夠再把整個廚房區域往旁邊移」: the kitchen slid 0.4 away from the till, the doorway 0.4
// wider, its middle 0.2 further from the bar's side; measured again, tests/e2e/_door1678.mjs outside git, 12-19)
/** at his head's height: the bar's bamboo lip's end (on the bar's side of the middle line), the till counter's marble top's edge (the other) */
const LIP = -0.562, MARBLE = 0.594
/** at his belly's: the bar's top's end, the warmer inside (the bar's side), the till counter's body */
const BAR_TOP_END = -0.562, WARMER = -0.703, TILL_BODY = 0.734
/** his head at its widest and his belly, either side of his middle, as he stands */
const HEAD = 0.5, BELLY = 0.45
/** the first gate's leaf: its hinge (on the bar's side of the middle line), half its thickness, how far its tip reaches from the hinge */
const HINGE = -0.679, LEAF_HALF = 0.075, LEAF = 0.88
/** where the hinge was till item 1678 (the leaves as they hung before 1609 were measured there) */
const OLD_HINGE = -0.479
/** how far in from the middle line its hinge is (on the kitchen's side); his legs' front before his feet (12-13: the leaf a person pushed open
 * from the floor's side met them 0.42 before his feet) */
const HINGE_IN = 0.199, LEGS_AHEAD = 0.45
/** the leaf's face toward the middle line at its tip, swung open `a` (rad) along the bar's end, as it hung till item 1609 (0.15 thick, turned
 * about the middle of its edge; measured: 1.4 → -0.255, 1.5 → -0.342) */
const oldLeafFace = (a: number) => OLD_HINGE + LEAF * Math.cos(a) + LEAF_HALF * Math.sin(a)
/** (item 1609) the leaf as it hangs now (game/staff/gateSwing's GATE_LEAF: thinner, turned about the barrel on the face it swings toward, its
 * edge GATE_LEAF.edge off the hinge's line, its tip 0.015 short of its length), the bar's units: its edge and tip, and how far it's turned
 * about (that barrel's line and how far the leaf's furthest corner is from it) */
const LEAF_EDGE = GATE_LEAF.edge, LEAF_TIP = BAR_GATES[0].leaf - 0.015
/** the nearest it comes to the middle line, swung open `a` (rad), its hinges' leaves and their screws' heads by its edge too */
function leafFace(a: number) {
  const { thick, plate } = GATE_LEAF
  let most = -Infinity
  for (let u = LEAF_EDGE; u < LEAF_TIP + 0.005; u += 0.005) for (const v of [-thick / 2, thick / 2]) most = Math.max(most, leafPoint(Math.min(u, LEAF_TIP), v, a, 1)[0])
  for (let u = 0.008; u < 0.0405; u += 0.004) for (const v of [-thick / 2 - plate, thick / 2 + plate]) most = Math.max(most, leafPoint(u, v, a, 1)[0])
  return HINGE + most * GRILL_SCALE
}
/** room to spare not to touch (m) */
const SPARE = 0.015
/** his round head (12-13's _trips1476, walked in from the floor): its middle 0.08 before his feet, 1.15 front to back, swaying as much as
 * 0.12 either way as he waddles (held by as much as he's drawn in); the marble top's end on the floor's side, how far out */
const HEAD_AHEAD = 0.08, HEAD_ROUND = 0.575, SWAY = 0.12, MARBLE_END = 0.6
/** walked in from the floor, his feet `out` of the doorway's middle, drawn in `k`: how far his head reaches over the marble's edge (+ into it) */
function headOverMarble(out: number, k: number) {
  const d = Math.max(0, out - HEAD_AHEAD - MARBLE_END)
  if (d >= HEAD_ROUND) return -Infinity
  const half = HEAD * Math.sqrt(1 - (d / HEAD_ROUND) ** 2)
  return FIRST_GATE.aim + half + SWAY * Math.max(0, 1 - k) - MARBLE
}
/** the ways he took through it before (tests/e2e/_trips1476.mjs outside git, 12-11): to the shrine down its middle, to light the stone lantern
 * 6 cm toward the lip, to the cat 14 to 19 cm toward the till counter (item 1321's); as `off` along `out` */
const WAYS: Record<string, (out: number) => number> = {
  shrine: () => 0,
  lantern: () => -0.055,
  cat: (out) => (out < -1 ? 0.04 : out < 0.4 ? 0.136 + (out + 1) * 0.039 : 0.19 - Math.max(0, out - 1) * 0.1),
}

feature('老闆過櫃檯尾的閘門（第 1678 項起門夠寬，不用縮身子）', () => {
  scenario('走進櫃檯尾那段才縮，走過了就回原樣', ({ given, then, and }) => {
    given('櫃檯尾閘門的門口與收銀櫃旁那段走道', () => {})
    then('在門口中間、沿收銀櫃往廚房裡、往外場那頭（到門外 1.4，頭碰到收銀台之前），都整個縮著', () => {
      for (const out of [0, -0.3, -1.0, -1.35, 0.5, 0.9, 1.25, 1.4]) expect(firstGateIn(out, 0)).toBe(1)
    })
    and('離得遠（外場的走道、廚房深處）或只是在外場從門口前經過，一點都不縮', () => {
      for (const [out, off] of [[1.75, 0], [2.14, 0], [-1.7, 0], [-4, 0], [0.9, 0.7], [0.9, -0.8], [1.4, 0.65]]) expect(firstGateIn(out, off)).toBe(0)
    })
  })

  scenario('慢慢縮、慢慢放，不會一下子變形', ({ when, then }) => {
    when('從外場走進來、一路走到廚房裡（每 1 公分看一次）', (w) => {
      w.ks = [] as number[]
      for (let out = 2.0; out >= -2; out -= 0.01) w.ks.push(firstGateIn(out, 0))
    })
    then('每走 1 公分，縮的程度變不到 6%', (w) => {
      const ks = w.ks as number[]
      for (let i = 1; i < ks.length; i++) expect(Math.abs(ks[i] - ks[i - 1])).toBeLessThan(0.06)
    })
  })

  scenario('走在那條線上時，頭和肚子兩邊都不碰，不用縮', ({ given, when, then, and }) => {
    given('老闆走在穿過門口的那條線上', (w) => { w.at = FIRST_GATE.aim })
    when('照原本的身材（第 1691 項起不縮放人物）', (w) => { w.head = HEAD; w.belly = BELLY })
    then('頭不碰竹格擋板的末端，也不碰收銀櫃的大理石邊', (w) => {
      expect(w.at - w.head - LIP).toBeGreaterThan(SPARE)
      expect(MARBLE - (w.at + w.head)).toBeGreaterThan(SPARE)
    })
    and('肚子不碰吧台面的末端、保溫座、收銀櫃身', (w) => {
      for (const side of [BAR_TOP_END, WARMER]) expect(w.at - w.belly - side).toBeGreaterThan(SPARE)
      expect(TILL_BODY - (w.at + w.belly)).toBeGreaterThan(SPARE)
    })
    and('第 1678 項門加寬以後，照原本的身材走也不碰（以前頭兩邊都會擦進去 14 公分）', () => {
      expect(Object.keys(firstGate)).not.toContain('drawnIn')
      expect(FIRST_GATE).not.toHaveProperty('wide')
      expect(FIRST_GATE.aim - HEAD - LIP).toBeGreaterThan(SPARE)
      expect(MARBLE - (FIRST_GATE.aim + HEAD)).toBeGreaterThan(SPARE)
      expect(-0.5).toBeLessThan(-0.36)
    })
  })

  scenario('照原本排的路走，過門那段都被帶到那條線上', ({ given, when, then, and }) => {
    given('先前三趟走過這個門的路（去拜拜、點石燈籠、去餵貓）', () => {})
    when('每 1 公分看一次他實際站的位置', (w) => {
      w.on = {} as Record<string, [number, number][]>
      for (const [name, way] of Object.entries(WAYS)) {
        const pts: [number, number][] = []
        for (let out = 1.8; out >= -2; out -= 0.01) { const off = way(out); pts.push([out, keptOn(off, firstGateIn(out, off))]) }
        w.on[name] = pts
      }
    })
    then('整個縮著的那段，三趟都在那條線上', (w) => {
      for (const pts of Object.values(w.on as Record<string, [number, number][]>))
        for (const [out, off] of pts) if (firstGateIn(out, 0) >= 1) expect(Math.abs(off - FIRST_GATE.aim)).toBeLessThan(1e-9)
    })
    and('進出那條線時是慢慢偏過去，不是橫著跳（每走 1 公分，橫移不到 1 公分）', (w) => {
      for (const pts of Object.values(w.on as Record<string, [number, number][]>))
        for (let i = 1; i < pts.length; i++) expect(Math.abs(pts[i][1] - pts[i - 1][1])).toBeLessThan(0.01)
    })
  })

  scenario('門板開大一點，縮著的肚子不碰門板', ({ given, then, and }) => {
    given('門板往外場或往廚房開，貼著吧台末端', () => {})
    then('平常開到 1.4 弧度時（第 1609 項以前的門板、第 1678 項以前的門口），門板的尾端會碰到縮著的肚子', () => {
      expect(oldLeafFace(1.4)).toBeGreaterThan(FIRST_GATE.aim - BELLY * 0.68)
    })
    and('櫃檯尾這個門開到 90 度（第 1609 項以前開到 1.5 弧度），門板連鉸鏈片都留得出空', () => {
      const a = openFor(1.4, true)
      expect(a).toBe(FIRST_GATE.open)
      expect(FIRST_GATE.aim - BELLY - leafFace(a)).toBeGreaterThan(SPARE)
    })
    and('留得比以前開到 1.5 弧度時多（第 1609 項：門板變薄、繞開門那一面的邊轉）', () => {
      expect(leafFace(FIRST_GATE.open)).toBeLessThan(oldLeafFace(1.5))
    })
    and('其他的門照舊開 1.4 弧度', () => { expect(openFor(1.4, false)).toBe(1.4) })
  })

  scenario('用鍵盤走時，穿過門口才被帶回那條線、轉成順著走道', ({ given, when, then, and }) => {
    given('他偏離那條線 0.2 公尺、身體斜 0.3 弧度', (w) => { w.off = 0.2; w.yaw = 0.3 })
    when('整個縮著、往門裡走 0.6 公尺（每步 1 公分）', (w) => {
      for (let i = 0; i < 60; i++) {
        const k = headingThrough(w.yaw, 0)
        w.off = keptTo(w.off, k, 0.01); w.yaw = turnedAlong(w.yaw, 0, k, 0.01)
      }
    })
    then('回到那條線 1 公分以內，也轉正了', (w) => {
      expect(Math.abs(w.off - FIRST_GATE.aim)).toBeLessThan(0.01)
      expect(Math.abs(w.yaw)).toBeLessThan(0.01)
    })
    and('背對著走道（倒著走出去）也轉向比較近的那一頭，不會整個轉過來', () => {
      expect(alongWay(Math.PI - 0.3, 0)).toBeCloseTo(0.3, 9)
      let yaw = Math.PI - 0.3
      for (let i = 0; i < 60; i++) yaw = turnedAlong(yaw, 0, 1, 0.01)
      expect(Math.abs(yaw - Math.PI)).toBeLessThan(0.01)
    })
    and('站著不動就不被拉，橫著走過門口前也不被拉', () => {
      expect(keptTo(0.2, 1, 0)).toBe(0.2)
      expect(turnedAlong(0.5, 0, 1, 0)).toBe(0.5)
      expect(headingThrough(Math.PI / 2, 0)).toBe(0)
      expect(headingThrough(0.2, 0)).toBe(1)
    })
  })

  scenario('從外場走進來，圓圓的頭碰到收銀台大理石面那一端之前就已經縮好', ({ given, when, then }) => {
    given('他從走道那邊、門口中線上往門裡走（鍵盤每秒 1.8 公尺、自己走 1.35、外場替身慢一點，最快算到 2.2）', (w) => {
      w.paces = [0.5, 1.35, 1.8, 2.2]; w.worst = -Infinity
    })
    when('每秒 60 格與畫面卡到每秒 10 格，一路縮身由彈簧跟著', (w) => {
      for (const v of w.paces) for (const fps of [60, 10]) {
        const s = { at: 0, vel: 0 }
        for (let out = 2.6; out > 0.3; out -= v / fps) {
          suckStep(s, firstGateIn(out, FIRST_GATE.aim), 1 / fps)
          w.worst = Math.max(w.worst, headOverMarble(out - v / fps, s.at))
        }
      }
    })
    then('頭（連走路晃的）離大理石面邊緣都還有 1 公分', (w) => {
      expect(w.worst).toBeLessThan(-0.01)
    })
  })

  scenario('別人正在過這道門時，老闆在門板掃不到的地方等；他先到，員工等他', ({ given, when, then, and }) => {
    given('門板被別人往他這邊推開時掃得到的地方：他的肚子靠鉸鏈那一側，往廚房裡最遠', (w) => {
      // (item 1609: turned toward him about the barrel on its kitchen's face, its furthest corner `r` from that barrel's line)
      const [ax, az] = leafAxis(-1, 1), r = Math.hypot(LEAF_TIP - ax, GATE_LEAF.thick + GATE_LEAF.plate)
      const across = (FIRST_GATE.aim - BELLY - HINGE) / GRILL_SCALE - ax
      w.reach = HINGE_IN + (az + Math.sqrt(r * r - across * across)) * GRILL_SCALE
    })
    then('他等的地方（離門口中線）扣掉腳前的腿，比門板掃到的還遠', (w) => {
      expect(FIRST_GATE.hold - LEGS_AHEAD - w.reach).toBeGreaterThan(SPARE)
      expect(FIRST_GATE.wait).toBeGreaterThanOrEqual(FIRST_GATE.hold + FIRST_GATE.slow)
    })
    when('服務生從外場先進門（離中線 1.2），老闆從廚房走到離中線 2.4 才問', (w) => {
      w.t = gateTurn()
      w.server = gateGo(w.t, 'server-0', 1.2, -1, 0, FRAME)
      w.boss = gateGo(w.t, BOSS_TURN_ID, 2.4, 1, 0, FRAME, BOSS_TURN)
    })
    then('服務生先過，老闆停下來等：一路放慢，離中線 2.0 停住', (w) => {
      expect(w.server).toBe(true)
      expect(w.boss).toBe(false)
      expect(turnPace(2.45)).toBe(1)
      expect(turnPace(2.2)).toBeCloseTo(0.5, 9)
      expect(turnPace(FIRST_GATE.hold)).toBe(0)
    })
    and('服務生過了門口、走遠（過中線 1.85）就換他', (w) => {
      expect(gateGo(w.t, 'server-0', -1.9, -1, 0.5, FRAME)).toBe(true)
      expect(gateGo(w.t, BOSS_TURN_ID, FIRST_GATE.hold, 1, 0.5, FRAME, BOSS_TURN)).toBe(true)
    })
    and('反過來，老闆先到（離中線 1.9 就占了），從外場來的服務生在離中線 1.5 等他', () => {
      const t = gateTurn()
      expect(gateGo(t, BOSS_TURN_ID, 1.9, 1, 0, FRAME, BOSS_TURN)).toBe(true)
      expect(gateGo(t, 'server-0', GATE_TURN.wait, -1, 0, FRAME)).toBe(false)
    })
  })

  scenario('縮和放都由彈簧帶：跟得上走路，放開時彈一下再回原樣', ({ given, when, then, and }) => {
    given('他原本沒縮', (w) => { w.s = { at: 0, vel: 0 } })
    when('走進那段（要整個縮）0.4 秒', (w) => { for (let i = 0; i < 24; i++) suckStep(w.s, 1, FRAME) })
    then('已縮到九成以上', (w) => { expect(w.s.at).toBeGreaterThan(0.9) })
    and('走出那段（要放開）時，先比原樣寬一點點，一秒內回到原樣', (w) => {
      for (let i = 0; i < 60; i++) suckStep(w.s, 1, FRAME)
      let least = Infinity
      for (let i = 0; i < 60; i++) { suckStep(w.s, 0, FRAME); least = Math.min(least, w.s.at) }
      expect(least).toBeLessThan(0)
      expect(least).toBeGreaterThan(-0.25)
      expect(Math.abs(w.s.at)).toBeLessThan(0.03)
    })
  })
})

// (item 1646) and through the way in's sliding door, out to a cat at it or to light the stone lantern and in again: the world's metres from its leaves'
// line (`out` toward the street, his feet) and from the line through its open way's middle (`off`), as tests/e2e/_trips1476.mjs (outside git, 12-13)
// found him there
/** half its open way; where he first touched something on his way through it going out (the shoe cupboard's end, slanting over from the aisle) and
 * coming in (the edge of its leaves slid open, his head first), his feet */
const DOOR_HALF = 0.56, DOOR_FIRST_OUT = -0.67, DOOR_FIRST_IN = 0.61
/** where he stands out past it, to the cat and to the stone lantern; and on the aisle beside it, back in the shop (its line 0.42 off the door's) */
const CAT_AT = [2.28, 1.84], LANTERN_AT = [1.61, 1.73], AISLE_OFF = 0.42

feature('老闆穩住身子過玄關的拉門（第 1646 項；第 1691 項起不縮放人物）', () => {
  scenario('門前門後那一段整個穩住，離門遠就照常走', ({ then, and }) => {
    then('從第一個碰到東西的地方，到最後一個，整個穩住（從走道斜過來門中間那段也是）', () => {
      for (const out of [-DOOR_SQUEEZE.in, DOOR_FIRST_OUT, -0.3, 0, 0.3, DOOR_FIRST_IN, DOOR_SQUEEZE.out]) expect(doorIn(out, 0)).toBe(1)
      for (const off of [-0.3, 0.3, DOOR_SQUEEZE.side]) expect(doorIn(DOOR_FIRST_OUT, off)).toBe(1)
    })
    and('在門外顧貓、點石燈籠的地方，和店裡走道深處，一點都不穩住（照常搖擺）', () => {
      for (const [out, off] of [CAT_AT, LANTERN_AT, [-1.6, AISLE_OFF], [-3, AISLE_OFF], [-3, 0], [3, 0]]) expect(doorIn(out, off)).toBe(0)
    })
  })

  scenario('慢慢穩住、慢慢放開，不會一下子變', ({ then }) => {
    then('沿門的中線、沿走道，每走 1 公分穩住的程度變不到 6%', () => {
      for (const off of [0, AISLE_OFF]) for (let out = -2.5; out < 2.5; out += 0.01) expect(Math.abs(doorIn(out + 0.01, off) - doorIn(out, off))).toBeLessThan(0.06)
    })
  })

  scenario('走過去的時候頭不碰門板：彈簧來得及', ({ when, then }) => {
    when('照平常、開店趕回去、用方向鍵的速度，每秒 60 格和每秒 10 格，出門再進門', (w) => {
      w.runs = [] as { pace: number; dt: number; dir: number; at: { out: number; k: number }[] }[]
      for (const pace of [1.5, 2, 2.4]) for (const dt of [1 / 60, 0.1]) for (const dir of [1, -1]) {
        const s = { at: 0, vel: 0 }, at: { out: number; k: number }[] = []
        for (let out = -3 * dir; dir * out <= 3; out += dir * pace * dt) { suckStep(s, doorIn(out, 0), dt); at.push({ out, k: s.at }) }
        ;(w.runs as unknown[]).push({ pace, dt, dir, at })
      }
    })
    then('從第一個碰到東西的地方到最後一個都穩住了九成五以上，頭（左右各 0.5、晃 0.12）離門框至少 1.5 公分', (w) => {
      for (const r of w.runs as { pace: number; dt: number; dir: number; at: { out: number; k: number }[] }[]) for (const f of r.at) {
        if (f.out < DOOR_FIRST_OUT || f.out > DOOR_FIRST_IN) continue
        const say = `每秒 ${r.pace} 公尺、${r.dir > 0 ? '出門' : '進門'}、腳在 ${f.out.toFixed(2)}`
        expect(f.k, say).toBeGreaterThan(0.95)
        expect(DOOR_HALF - HEAD - SWAY * Math.max(0, 1 - f.k), say).toBeGreaterThan(SPARE)
      }
    })
  })
})
