import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { type Bottom, type Dais, type Stance, OWNER_BOTTOM, STAFF_BOTTOM, daisNeed, daisNeedLeant, daisOut, daisPosed, daisStand, upright, wayLevel } from '@/game/world/daisEdge'

// (item 1457: the owner through the bar's two gates, up onto the kitchen's dais and down off it: how high he stood was the floor's right under his middle,
// and his round bottom and his skirt's hem went into the dais's edge for a tenth to three tenths of a second, 2 to 4.7 cm; walked by the keys, 8 cm; his
// stand-in out to the stone lantern, 7 cm (tests/e2e/_hands1452.mjs outside git))
/** the dais in his own frame's units (a unit's 1.68 m): 0.16 m over the customers' floor, its boards 8 mm over that; its edge on x = 0, the dais beyond it */
const TOP = 0.1
const DAIS: Dais = { pts: [[0, -5], [5, -5], [5, 5], [0, 5]], top: TOP }
/** its boards over its block (guestbar/floors' KitchenDais: a plane 0.004 of the bar's units over it, out to its edge), his units */
const RIM = (0.004 * 2) / 1.68
/** in the bar's units (2 m): the staff's (and his stand-in's: as big as he is, 0.84 of them) */
const TOP_BAR = 0.084
const DAIS_BAR: Dais = { pts: [[0, -5], [5, -5], [5, 5], [0, 5]], top: TOP_BAR }
const STAND_IN = 0.84
const RIM_BAR = 0.004
/** the lowest of him past each line so far out, as modelled, every way round alike (tests/e2e/_shape1457.mjs outside git) */
const MEASURED: [number, number][] = [[0.08, 0.0099], [0.1, 0.0172], [0.12, 0.0245], [0.14, 0.0317], [0.16, 0.0417], [0.18, 0.0597], [0.2, 0.0778], [0.21, 0.0868], [0.22, 0.1146], [0.23, 0.1420]]
/** the staff's bottoms as modelled (tests/e2e/_rings1431.mjs outside git; tests/bdd/door-ground has them too) */
const STAFF_RINGS: [number, number][] = [[0.0659, 0.0082], [0.1276, 0.0305], [0.1729, 0.0716], [0.2099, 0.1737], [0.2157, 0.2453]]
/** the lowest of the staff past each line so far out, as modelled: servers, cooks and the stock keeper alike (tests/e2e/_shapeStaff1457.mjs outside git) */
const STAFF_MEASURED: [number, number][] = [[0.07, 0.0097], [0.08, 0.0133], [0.09, 0.017], [0.1, 0.0206], [0.11, 0.0242], [0.12, 0.0279], [0.13, 0.0328], [0.14, 0.0419],
  [0.15, 0.0509], [0.16, 0.0598], [0.17, 0.0689], [0.18, 0.0913], [0.19, 0.1193], [0.2, 0.1471], [0.21, 0.1798]]
/** and one in a yukata, lower in front past 0.17; their rings so (as low all round as in front) */
const YUKATA_MEASURED: [number, number][] = [[0.17, 0.0698], [0.18, 0.0864], [0.19, 0.107], [0.2, 0.1277], [0.21, 0.1976]]
const YUKATA_RINGS: [number, number][] = [[0.0659, 0.0082], [0.1276, 0.0305], ...YUKATA_MEASURED]
/** his gait's poses (game/staff/bossGait: leant in at a walk and a run, rocked from side to side, squashed as he lands) and the staff's walk */
const WALK = 0.09, RUN = 0.26, ROCK_WALK = 0.09, ROCK_RUN = 0.13, SQUASH = 0.04, STAFF_WALK = 0.08

/** a stance facing the way `face` (radians from +x, the way into the dais), leant and rocked so, squashed by `sq` */
const at = (x: number, face: number, lean = 0, rock = 0, sq = 0, size = 1): Stance => ({ x, z: 0, yaw: Math.atan2(Math.cos(face), Math.sin(face)), lean, rock, wide: 1 + sq, tall: 1 - sq, size })
/** a point of their own frame turned as three turns them (Ry(yaw) Rx(lean) Rz(rock), scaled first) and put where they stand */
function posed(s: Stance, px: number, py: number, pz: number): [number, number, number] {
  let x = px * s.wide * s.size, y = py * s.tall * s.size, z = pz * s.wide * s.size
  ;[x, y] = [x * Math.cos(s.rock) - y * Math.sin(s.rock), x * Math.sin(s.rock) + y * Math.cos(s.rock)]
  ;[y, z] = [y * Math.cos(s.lean) - z * Math.sin(s.lean), y * Math.sin(s.lean) + z * Math.cos(s.lean)]
  ;[x, z] = [x * Math.cos(s.yaw) + z * Math.sin(s.yaw), -x * Math.sin(s.yaw) + z * Math.cos(s.yaw)]
  return [x + s.x, y, z + s.z]
}
/**
 * The lowest of a lathe of rings (flat inside the first, straight between them) past x = `edge` (0: over the dais; -Infinity: all of it), looked for the
 * long way: every way round it `steps` apart (a tenth of a degree), along each straight piece from its middle outward, the lowest there of what's past
 * the line at either end of the piece or where it crosses the line
 */
function lowestByHand(rings: readonly (readonly [number, number])[], s: Stance, edge = 0, steps = 3600) {
  const pts: [number, number][] = [[0, rings[0][1]], ...rings.map((r) => [r[0], r[1]] as [number, number])]
  let low = Infinity
  for (let k = 0; k < steps; k++) {
    const f = (k / steps) * Math.PI * 2, c = Math.cos(f), sn = Math.sin(f)
    for (let i = 1; i < pts.length; i++) {
      const a = posed(s, pts[i - 1][0] * c, pts[i - 1][1], pts[i - 1][0] * sn), b = posed(s, pts[i][0] * c, pts[i][1], pts[i][0] * sn)
      if (a[0] >= edge) low = Math.min(low, a[1])
      if (b[0] >= edge) low = Math.min(low, b[1])
      if ((a[0] < edge) !== (b[0] < edge)) { const t = (a[0] - edge) / (a[0] - b[0]); low = Math.min(low, a[1] + t * (b[1] - a[1])) }
    }
  }
  return low
}
/** a bottom's own rings, its run on up past the last as far as it reaches */
const ringsOf = (b: Bottom) => { const l = b.rings[b.rings.length - 1]; return [...b.rings, [b.reach, l[1] + b.lift * (b.reach - l[0])] as const] }
/** every pose of them going through a gate: facing into the dais, out of it, along its edge, at a slant; upright, leant and rocked either way, squashed */
function poses(lean: number, rock: number, sq: number) {
  const out: [number, number, number, number][] = []
  for (const face of [0, Math.PI, Math.PI / 2, -Math.PI / 2, Math.PI / 4, (-3 * Math.PI) / 4]) for (const [l, r, q] of [[0, 0, 0], [lean, 0, 0], [lean, rock, sq], [lean, -rock, sq], [lean, rock, 0]]) out.push([face, l, r, q])
  return out
}

feature('老闆、老闆的替身與店員從閘門上下廚房高台，圓底與衣襬都不切進高台的邊（第 1457 項）', () => {
  scenario('老闆的圓底就是模型上的樣子', ({ then, and }) => {
    then('直立時，每條線以外他最低的那一點，跟模型量到的一樣高（0.08 到 0.21 之間，差不到 0.0002）', () => {
      for (const [g, y] of MEASURED.filter(([g]) => g <= 0.21)) expect(TOP - daisNeed(OWNER_BOTTOM, at(-g, 0), DAIS), `${g}`).toBeCloseTo(y, 4)
    })
    and('再往外的部分（模型往上翹得更陡）只會算得比模型低，不會高', () => {
      for (const [g, y] of MEASURED.filter(([g]) => g > 0.21)) expect(TOP - daisNeed(OWNER_BOTTOM, at(-g, 0), DAIS), `${g}`).toBeLessThanOrEqual(y)
    })
  })

  scenario('站上高台就是台面的高度，離邊緣夠遠就在地上，中間跟著圓底的形狀慢慢升降', ({ then, and }) => {
    then('中間在台上（離邊緣多遠都一樣），站的高度就是台面', () => {
      for (let g = 0; g <= 0.6; g += 0.01) expect(daisStand(OWNER_BOTTOM, g, 0, 1, DAIS), `${g}`).toBeCloseTo(TOP, 9)
    })
    and('中間在台外 0.08 以內（他平平的底還碰得到台面），還是站在台面的高度', () => {
      for (let g = 0; g <= 0.08; g += 0.005) expect(daisStand(OWNER_BOTTOM, -g, 0, 1, DAIS), `${g}`).toBeCloseTo(TOP, 9)
    })
    and('離邊緣 0.22 以上（1.68 公尺的單位：37 公分），圓底碰不到台面，站在地上', () => {
      for (let g = 0.222; g <= 0.6; g += 0.01) expect(daisStand(OWNER_BOTTOM, -g, 0, 1, DAIS), `${g}`).toBeLessThanOrEqual(0)
    })
    and('一路上高度沒有一下子跳上去或掉下來：走路每一格（每秒 60 格）變不到 0.025（4.2 公分，圓底外緣最陡的那一段），整個台階分在 8 格以上（以前鍵盤走一格就上下整個台階 16.8 公分）', () => {
      const y = (x: number) => Math.max(0, daisStand(OWNER_BOTTOM, x, 0, 1, DAIS))
      let most = 0, frames = 0
      for (let x = -0.4; x < 0.2; x += 0.9 / 60) { const d = Math.abs(y(x + 0.9 / 60) - y(x)); most = Math.max(most, d); if (d > 1e-6) frames++ }
      expect(most).toBeLessThan(0.025)
      expect(frames).toBeGreaterThanOrEqual(8)
    })
  })

  scenario('前傾、左右搖、落地壓扁的每一個姿勢，算出來的高度剛好讓圓底最低的一點碰到台面', ({ then, and }) => {
    then('走路的姿勢，朝著高台、背著高台、側身、斜著，從台外 0.35 到台上 0.15：跟一點一點找出來的一樣（差不到 0.0001）', () => {
      for (const [face, l, r, q] of poses(WALK, ROCK_WALK, SQUASH)) for (let x = -0.35; x <= 0.15; x += 0.025) {
        const s = at(x, face, l, r, q), by = TOP - lowestByHand(ringsOf(OWNER_BOTTOM), s), need = daisNeed(OWNER_BOTTOM, s, DAIS)
        if (by < -1) expect(need, `${x} ${face} ${l} ${r}`).toBeLessThan(-1)
        else expect(need, `${x.toFixed(3)} ${face.toFixed(2)} ${l} ${r}`).toBeCloseTo(by, 4)
      }
    }, 30000)
    and('跑步的姿勢也一樣', () => {
      for (const [face, l, r, q] of poses(RUN, ROCK_RUN, SQUASH)) for (let x = -0.35; x <= 0.15; x += 0.025) {
        const s = at(x, face, l, r, q), by = TOP - lowestByHand(ringsOf(OWNER_BOTTOM), s), need = daisNeed(OWNER_BOTTOM, s, DAIS)
        if (by < -1) expect(need, `${x} ${face} ${l} ${r}`).toBeLessThan(-1)
        else expect(need, `${x.toFixed(3)} ${face.toFixed(2)} ${l} ${r}`).toBeCloseTo(by, 4)
      }
    }, 30000)
  })

  scenario('前傾朝高台走，前面比較低，要抬得比直立時高；背對高台走開，往前傾後面翹起來，不用多抬', ({ then, and }) => {
    then('跑步前傾朝著台邊，中間離邊 0.15 時，要比直立多抬 0.035 以上（6 公分）', () => {
      const s = at(-0.15, 0, RUN), up = daisNeed(OWNER_BOTTOM, at(-0.15, 0), DAIS)
      expect(daisNeed(OWNER_BOTTOM, s, DAIS) - up).toBeGreaterThan(0.035)
    })
    and('背對台邊前傾走開，不比直立高', () => {
      for (let x = -0.3; x <= 0; x += 0.01) expect(daisNeed(OWNER_BOTTOM, at(x, Math.PI, RUN), DAIS)).toBeLessThanOrEqual(daisNeed(OWNER_BOTTOM, at(x, Math.PI), DAIS) + 1e-12)
    })
  })

  scenario('他從台上走下來，圓底也不切進台上那層木板（比台面高一點、鋪到邊上）；站在台上的高度不變', ({ then, and }) => {
    then('中間在台上，算不算木板都一樣高', () => {
      for (const [face, l, r, q] of poses(WALK, ROCK_WALK, SQUASH)) for (let x = 0; x <= 0.3; x += 0.01) {
        const s = at(x, face, l, r, q)
        expect(daisNeed(OWNER_BOTTOM, s, DAIS, RIM), `${x.toFixed(2)} ${face.toFixed(2)} ${l} ${r}`).toBe(daisNeed(OWNER_BOTTOM, s, DAIS))
      }
    })
    and('中間離台邊比他平平的底還遠，伸到台上的那部分圓底都在木板以上', () => {
      for (const [face, l, r, q] of poses(WALK, ROCK_WALK, SQUASH)) for (let x = -0.3; x <= -OWNER_BOTTOM.rings[0][0]; x += 0.02) {
        const s = at(x, face, l, r, q), low = lowestByHand(ringsOf(OWNER_BOTTOM), s)
        if (low < 1) expect(daisNeed(OWNER_BOTTOM, s, DAIS, RIM) + low, `${x.toFixed(2)} ${face.toFixed(2)} ${l} ${r}`).toBeGreaterThanOrEqual(TOP + RIM - 1e-4)
      }
    }, 30000)
    and('從台邊走出去，木板的厚度是慢慢加上去的，沒有一下子跳：中間在台邊還沒加，離邊一個平底寬才加滿，中間照比例', () => {
      const flat = OWNER_BOTTOM.rings[0][0]
      for (const face of [0, Math.PI]) for (let x = 0.05; x >= -0.25; x -= 0.001) {
        const s = at(x, face, WALK), more = daisNeed(OWNER_BOTTOM, s, DAIS, RIM) - daisNeed(OWNER_BOTTOM, s, DAIS)
        expect(more, `${x.toFixed(3)} ${face.toFixed(2)}`).toBeCloseTo(RIM * Math.min(1, Math.max(0, -x / flat)), 12)
      }
    })
  })

  scenario('店員的圓底就是模型量到的樣子（穿浴衣的前面低一點也算進去）', ({ then, and }) => {
    then('直立時，每條線以外他們最低的那一點，到 0.17 都跟模型量到的一樣高（差不到 0.0002）', () => {
      for (const [g, y] of STAFF_MEASURED.filter(([g]) => g <= 0.17)) expect(Math.abs(TOP_BAR - daisNeed(STAFF_BOTTOM, at(-g, 0), DAIS_BAR) - y), `${g}`).toBeLessThan(0.0002)
    })
    and('再往外，不比模型上任何一個店員高（穿浴衣的也是）', () => {
      for (const [g, y] of [...STAFF_MEASURED, ...YUKATA_MEASURED].filter(([g]) => g > 0.17)) expect(TOP_BAR - daisNeed(STAFF_BOTTOM, at(-g, 0), DAIS_BAR), `${g}`).toBeLessThanOrEqual(y + 0.0002)
    })
  })

  scenario('店員與老闆的替身從台邊上下，模型上的每一點都在台面以上；前傾時本來就切進地板的那一點，切進台裡不比那更深', ({ then, and }) => {
    then('店員走路前傾、趕時間、又累又趕，左右搖，朝著高台、背著、側身、斜著，從台外 0.3 到台上 0.1（穿浴衣的也是）', () => {
      for (const rings of [STAFF_RINGS, YUKATA_RINGS]) for (const lean of [0, STAFF_WALK, 0.28]) for (const rock of [0, 0.07]) for (const face of [0, Math.PI, Math.PI / 2, Math.PI / 4]) {
        for (let x = -0.3; x <= 0.1; x += 0.025) {
          const s = at(x, face, lean, rock), y = Math.max(daisStand(STAFF_BOTTOM, x, 0, 1, DAIS_BAR), daisNeedLeant(STAFF_BOTTOM, s, DAIS_BAR, RIM_BAR)), low = lowestByHand(rings, s)
          if (low < 1) expect(y + low, `${x.toFixed(3)} ${face.toFixed(2)} ${lean} ${rock}`).toBeGreaterThanOrEqual(TOP_BAR + Math.min(0, lowestByHand(rings, s, -Infinity, 720)) - 1e-4)
        }
      }
    }, 60000)
    and('老闆的替身（跟他一樣大：吧台單位 0.84）也一樣', () => {
      for (const [face, l, r, q] of poses(WALK, ROCK_WALK, SQUASH)) for (let x = -0.3; x <= 0.1; x += 0.02) {
        const s = at(x, face, l, r, q, STAND_IN), rings = ringsOf(OWNER_BOTTOM), low = lowestByHand(rings, s)
        const y = Math.max(daisStand(OWNER_BOTTOM, x, 0, STAND_IN, DAIS_BAR), daisNeedLeant(OWNER_BOTTOM, s, DAIS_BAR, RIM_BAR))
        if (low < 1) expect(y + low, `${x.toFixed(2)} ${face.toFixed(2)}`).toBeGreaterThanOrEqual(TOP_BAR + Math.min(0, lowestByHand(rings, s, -Infinity, 720)) - 1e-4)
      }
    }, 60000)
  })

  scenario('上一格到這一格，姿勢還在變（前傾在最少到最多之間、左右搖在上一格的前後）：中間的每一個姿勢，圓底也不切進台邊', ({ then, and }) => {
    then('店員與老闆的替身，朝著高台、背著、側身、斜著，從台外 0.3 到台上 0.1：算出來的高度不比中間任何一個姿勢要的低（差不到半公釐）', () => {
      let worst = 0, where = ''
      for (const [b, size] of [[STAFF_BOTTOM, 1], [OWNER_BOTTOM, STAND_IN]] as const) for (const face of [0, Math.PI, Math.PI / 2, Math.PI / 4, (-3 * Math.PI) / 4]) {
        for (const [least, most, rock, by] of [[0, STAFF_WALK, 0, 0.07], [0.07, 0.11, 0.05, 0.02], [0.2, 0.28, -0.04, 0.03]]) for (let x = -0.3; x <= 0.1; x += 0.02) {
          const s = at(x, face, 0, 0, 0, size), y = daisPosed(b, x, 0, s.yaw, size, DAIS_BAR, RIM_BAR, least, most, rock, by)
          for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6; j++) {
            const need = daisNeedLeant(b, at(x, face, least + ((most - least) * i) / 6, rock - by + (2 * by * j) / 6, 0, size), DAIS_BAR, RIM_BAR)
            if (need - y > worst) { worst = need - y; where = `${size} ${face.toFixed(2)} ${least} ${x.toFixed(2)} ${i} ${j}` }
          }
        }
      }
      // (half a millimetre, the bar's units being 2 m)
      expect(worst, where).toBeLessThan(0.00025)
    })
    and('站直不動（前傾、左右搖都沒有）就是直立的高度；在台上就是台面', () => {
      for (const [b, size] of [[STAFF_BOTTOM, 1], [OWNER_BOTTOM, STAND_IN]] as const) for (let x = -0.3; x <= 0.5; x += 0.01) {
        const y = daisPosed(b, x, 0, 0.3, size, DAIS_BAR, RIM_BAR, 0, 0, 0, 0)
        expect(y, `${size} ${x.toFixed(2)}`).toBeCloseTo(daisStand(b, x, 0, size, DAIS_BAR), 9)
        if (x >= 0) expect(y, `${size} ${x.toFixed(2)}`).toBeCloseTo(TOP_BAR, 9)
      }
    })
  })

  scenario('老闆的替身從台上自己的位子（木板上）出去點石燈籠：走下台以後跟店裡的人一樣站在地板那一層，不因為路是從木板開始就一路多墊一層木板的厚度', ({ given, when, then, and }) => {
    given('他的路：台上的木板，一直走到閘門外的地板（台邊在 x = 0）', (w) => {
      w.boards = TOP_BAR + RIM_BAR
      w.way = [{ x: 0.6, y: w.boards, z: 0 }, { x: -0.7, y: 0, z: 0 }]
      w.len = Math.hypot(1.3, w.boards)
    })
    when('地板那一層照台的形狀算高度：台面加上他還在木板上的那一份，台外就是地板；出去背對著台，回來朝著台', (w) => {
      const d: Dais = { pts: DAIS_BAR.pts, top: TOP_BAR }
      w.y = (k: number, back = false) => {
        const t = k / w.len, x = 0.6 - 1.3 * t, lv = wayLevel(w.way, k, 0, TOP_BAR, w.boards)
        d.top = TOP_BAR + lv
        const y = Math.max(0, daisPosed(OWNER_BOTTOM, x, 0, back ? Math.PI / 2 : -Math.PI / 2, STAND_IN, d, Math.max(0, w.boards - d.top), WALK - 0.02, WALK + 0.02, 0, 0.02))
        return [x, y]
      }
    })
    then('離台邊比他的圓底遠，就剛好在地板上', (w) => {
      for (let k = 0; k <= w.len; k += 0.005) { const [x, y] = w.y(k); if (-x > OWNER_BOTTOM.reach * STAND_IN) expect(y, x.toFixed(3)).toBe(0) }
    })
    and('在台上離邊夠遠，就是台面加上他還在木板上的那一份（剛出發時就是木板上）', (w) => {
      expect(w.y(0)[1]).toBeCloseTo(w.boards, 9)
      for (let k = 0; k <= w.len; k += 0.005) {
        const [x, y] = w.y(k)
        if (x > OWNER_BOTTOM.reach * STAND_IN) { expect(y, x.toFixed(3)).toBeGreaterThanOrEqual(TOP_BAR); expect(y, x.toFixed(3)).toBeLessThanOrEqual(w.boards + 1e-12) }
      }
    })
    and('照他走的快慢（guestbar/walking 的 SPEED，吧台單位每秒 1.32，每秒 60 格），下台、上台都分在 6 格以上，沒有一格變超過台階的 35%（以前路上的高度直直斜下來，圓底切進台邊 5.6 公分）', (w) => {
      const step = 1.32 / 60
      for (const back of [false, true]) {
        let most = 0, frames = 0, was = w.y(back ? w.len : 0, back)[1]
        for (let k = step; k <= w.len; k += step) {
          const y = w.y(back ? w.len - k : k, back)[1], c = Math.abs(y - was)
          most = Math.max(most, c); if (c > 1e-3) frames++
          was = y
        }
        expect(most, `${back}`).toBeLessThan(0.35 * w.boards)
        expect(frames, `${back}`).toBeGreaterThanOrEqual(6)
      }
    })
  })

  scenario('店員從台上自己的位子（木板上）走下台：台外跟店裡的人一樣站在地板那一層，不因為路是從木板開始就一路多墊一層木板的厚度；上下台照圓底的形狀分在好幾格', ({ given, when, then, and }) => {
    given('店員的路：台上的木板，一直走到閘門外的地板（台邊在 x = 0）', (w) => {
      w.boards = TOP_BAR + RIM_BAR
      w.way = [{ x: 0.6, y: w.boards, z: 0 }, { x: -0.7, y: 0, z: 0 }]
      w.len = Math.hypot(1.3, w.boards)
    })
    when('地板那一層照台的形狀算高度：台面加上還在木板上的那一份，台外就是地板；走路的前傾、左右搖（guestbar/doorStand）都算進去', (w) => {
      const d: Dais = { pts: DAIS_BAR.pts, top: TOP_BAR }
      w.y = (k: number, back = false) => {
        const x = 0.6 - 1.3 * (k / w.len), lv = wayLevel(w.way, k, 0, TOP_BAR, w.boards)
        d.top = TOP_BAR + lv
        return [x, Math.max(0, daisPosed(STAFF_BOTTOM, x, 0, back ? Math.PI / 2 : -Math.PI / 2, 1, d, Math.max(0, w.boards - d.top), 0, STAFF_WALK, 0, 0.07))]
      }
    })
    then('離台邊比圓底遠，就剛好在地板上；在台上離邊夠遠，就是台面加上還在木板上的那一份（剛出發時就是木板上）', (w) => {
      expect(w.y(0)[1]).toBeCloseTo(w.boards, 9)
      for (let k = 0; k <= w.len; k += 0.005) {
        const [x, y] = w.y(k)
        if (-x > STAFF_BOTTOM.reach) expect(y, x.toFixed(3)).toBe(0)
        if (x > STAFF_BOTTOM.reach) { expect(y, x.toFixed(3)).toBeGreaterThanOrEqual(TOP_BAR); expect(y, x.toFixed(3)).toBeLessThanOrEqual(w.boards + 1e-12) }
      }
    })
    and('平常走（吧台單位每秒 1.32）下台、上台都分在 6 格以上，外場端菜快步（每秒 2.1）也分在 4 格以上，沒有一格變超過台階的四成（以前人的中間一過台邊，一格就上去或下來 16 公分）', (w) => {
      for (const [pace, least] of [[1.32, 6], [2.1, 4]] as const) for (const back of [false, true]) {
        const step = pace / 60
        let most = 0, frames = 0, was = w.y(back ? w.len : 0, back)[1]
        for (let k = step; k <= w.len; k += step) {
          const y = w.y(back ? w.len - k : k, back)[1], c = Math.abs(y - was)
          most = Math.max(most, c); if (c > 1e-3) frames++
          was = y
        }
        expect(most, `${pace} ${back}`).toBeLessThan(0.4 * w.boards)
        expect(frames, `${pace} ${back}`).toBeGreaterThanOrEqual(least)
      }
    })
  })
  scenario('老闆視角用鍵盤走：台上台下都踩在木板上（店裡的地板也鋪了一層，跟台上的一樣比底下高 8 毫米）；走近台邊照圓底慢慢升上去，不等中間過了台邊才一格上去', ({ given, then, and }) => {
    given('照圓底與台邊算出的高度，台上台下一起加上木板的厚度', (w) => {
      w.y = (x: number) => Math.max(0, daisStand(OWNER_BOTTOM, x, 0, 1, DAIS)) + RIM
    })
    then('離台邊比他的圓底遠，就剛好在店裡地板的木板上', (w) => {
      for (let x = -0.8; x < -OWNER_BOTTOM.reach; x += 0.01) expect(w.y(x), x.toFixed(2)).toBeCloseTo(RIM, 12)
    })
    and('中間在台上，就在台上的木板上；走近台邊一路慢慢升上去，不往下掉，中間還在台外就已經升了一大半', (w) => {
      for (let x = 0; x < 0.8; x += 0.01) expect(w.y(x), x.toFixed(2)).toBeCloseTo(TOP + RIM, 9)
      let was = 0
      for (let x = -0.4; x < 0.1; x += 0.002) { const y = w.y(x); expect(y, x.toFixed(3)).toBeGreaterThanOrEqual(was - 1e-12); was = y }
      expect(w.y(-0.01) - RIM).toBeGreaterThan(TOP / 2)
    })
  })
  scenario('店員在台上走，前傾、左右搖都站在台面的高度，不會因為前傾被抬高（以前在台上也是台面的高度）', ({ then }) => {
    then('中間在台上，離邊緣多遠都一樣，朝哪裡都一樣', () => {
      for (const lean of [0, STAFF_WALK, 0.15, 0.28]) for (const rock of [0, 0.07, -0.07]) for (const face of [0, Math.PI, Math.PI / 2, Math.PI / 4]) for (let x = 0; x <= 0.5; x += 0.01) {
        const y = Math.max(daisStand(STAFF_BOTTOM, x, 0, 1, DAIS_BAR), daisNeedLeant(STAFF_BOTTOM, at(x, face, lean, rock), DAIS_BAR, RIM_BAR))
        expect(y, `${x.toFixed(2)} ${face.toFixed(2)} ${lean} ${rock}`).toBeCloseTo(TOP_BAR, 9)
      }
    })
  })

  scenario('分得出人在台上還是台外、離邊多遠；走的路是不是在店裡地板那一層', ({ then, and }) => {
    then('台外，離最遠的那條邊線多遠就是多少；台上是負的，離最近的邊多遠；角落順序反過來也一樣', () => {
      const d: Dais = { pts: [[0, 0], [0.6, 0], [0.6, 0.6], [0, 0.6]], top: TOP }, r: Dais = { pts: [...d.pts].reverse(), top: TOP }
      for (const q of [d, r]) {
        expect(daisOut(q, -0.1, 0.3)).toBeCloseTo(0.1, 9)
        expect(daisOut(q, -0.1, -0.2)).toBeCloseTo(0.2, 9)
        expect(daisOut(q, 0.3, 0.3)).toBeCloseTo(-0.3, 9)
        expect(daisOut(q, 0.1, 0.4)).toBeCloseTo(-0.1, 9)
      }
    })
    and('路上前後兩點都在店裡的地板、台面或台上的木板那一層，就算得出比台面高多少（木板那段慢慢加上去）；有一點不在（玄關、樓梯）就不算', () => {
      const floor = 1, top = 1.16, boards = 1.168
      const way = [{ x: 0, y: floor, z: 0 }, { x: 1, y: floor, z: 0 }, { x: 2, y: top, z: 0 }, { x: 3, y: boards, z: 0 }, { x: 4, y: 0.9, z: 0 }]
      const len = [1, Math.hypot(1, top - floor), Math.hypot(1, boards - top)]
      expect(wayLevel(way, 0.5, floor, top, boards)).toBe(0)
      expect(wayLevel(way, len[0] + len[1] / 2, floor, top, boards)).toBe(0)
      expect(wayLevel(way, len[0] + len[1] + len[2] / 2, floor, top, boards)).toBeCloseTo((boards - top) / 2, 9)
      expect(wayLevel(way, len[0] + len[1] + len[2] * 0.999, floor, top, boards)).toBeCloseTo((boards - top) * 0.999, 9)
      expect(wayLevel(way, len[0] + len[1] + len[2] + 0.5, floor, top, boards)).toBe(-1)
    })
  })

  scenario('在高台的角外面斜著走近，也一點都不進台裡', ({ given, then }) => {
    given('一個 0.6 見方的台', (w) => { w.d = { pts: [[0, 0], [0.6, 0], [0.6, 0.6], [0, 0.6]], top: TOP } as Dais })
    then('從角的外面各個方向走近，算出來的高度不比一點一點量出來的低', (w) => {
      const rings = ringsOf(OWNER_BOTTOM)
      for (let k = 0; k < 8; k++) for (let r = 0.05; r <= 0.3; r += 0.05) {
        const f = Math.PI + (k / 8) * (Math.PI / 2) - Math.PI / 4 + 0.1, s: Stance = { ...upright(Math.cos(f) * r, Math.sin(f) * r, 1), yaw: k, lean: RUN, rock: ROCK_RUN }
        // (all of his bottom on a net: what of it's over the square, the lowest)
        let low = Infinity
        for (let i = 0; i < 720; i++) for (let j = 1; j < 60; j++) {
          const rr = (j / 60) * OWNER_BOTTOM.reach, a = rings.findIndex((q) => q[0] >= rr), lo = rings[Math.max(0, a - 1)], hi = rings[Math.max(0, a)]
          const yy = rr <= rings[0][0] ? rings[0][1] : lo[1] + ((hi[1] - lo[1]) * (rr - lo[0])) / (hi[0] - lo[0] || 1)
          const p = posed(s, rr * Math.cos((i / 720) * 2 * Math.PI), yy, rr * Math.sin((i / 720) * 2 * Math.PI))
          if (p[0] > 0 && p[0] < 0.6 && p[2] > 0 && p[2] < 0.6) low = Math.min(low, p[1])
        }
        if (low < 1) expect(daisNeed(OWNER_BOTTOM, s, w.d) + low, `${k} ${r}`).toBeGreaterThanOrEqual(TOP - 1e-9)
      }
    })
  }, 30000)
})
