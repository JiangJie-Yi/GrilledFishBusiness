import { readFileSync } from 'node:fs'
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { WALL_LEDGE, WALL_PIECES, WALL_SIGNS } from '@/shops/grill/decor/wallPhotos'
import { OPENING_WORDS, OUTING_BOARD, OUTING_PX, VISITOR_EDGES, VISITORS, VISITORS_PX, WALL_PICS } from '@/shops/grill/decor/wallPics'
import { pieceName } from '@/data/editText'
import { TIP_TEXT } from '@/data/tipText'

// (item 1880, the owner's 「員工合照以及美食家簽名可以更細緻、自然、真實些」: the photographs and the signed boards in two files, hung a little off true)
/** a lossy webp's size, out of its first frame's head */
const sizeOf = (file: string) => {
  const b = readFileSync(`public/textures/wall/${file}`), i = b.indexOf(Buffer.from([0x9d, 0x01, 0x2a]))
  return [b.readUInt16LE(i + 3) & 0x3fff, b.readUInt16LE(i + 5) & 0x3fff]
}
/** a piece's corners as it hangs (mm along the wall and up), its slant and all */
const corners = (p: (typeof WALL_PIECES)[number]) => {
  const w = p.size?.[0] ?? p.rect[2], h = p.size?.[1] ?? p.rect[3], a = (p.tilt * Math.PI) / 180
  return [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([z, y]) => [-p.back * 1000 + z * Math.cos(a) + y * Math.sin(a), p.up * 1000 + y * Math.cos(a) - z * Math.sin(a)])
}

feature('牆上的合照與簽名板', () => {
  scenario('每一張圖都整張在檔案裡，彼此不疊', ({ given, then, and }) => {
    let W = 0, H = 0
    given('照片與簽名板的那張圖', () => { [W, H] = sizeOf('pieces.webp') })
    then('每一格都在圖裡', () => {
      for (const [name, [x, y, w, h]] of Object.entries(WALL_PICS)) expect(x >= 0 && y >= 0 && x + w <= W && y + h <= H, name).toBe(true)
    })
    and('任兩格都不重疊', () => {
      const all = Object.entries(WALL_PICS)
      for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
        const [, [ax, ay, aw, ah]] = all[i], [, [bx, by, bw, bh]] = all[j]
        expect(ax + aw <= bx || bx + bw <= ax || ay + ah <= by || by + bh <= ay, `${all[i][0]} × ${all[j][0]}`).toBe(true)
      }
    })
    and('後來掛上去的那張圖也一樣：每一格與每種邊的色票都在圖裡，彼此不疊', () => {
      expect(sizeOf('visitors.webp')).toEqual(VISITORS_PX)
      const all = Object.entries({ ...VISITORS, ...VISITOR_EDGES })
      for (const [name, [x, y, w, h]] of all) expect(x >= 0 && y >= 0 && x + w <= VISITORS_PX[0] && y + h <= VISITORS_PX[1], name).toBe(true)
      for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
        const [, [ax, ay, aw, ah]] = all[i], [, [bx, by, bw, bh]] = all[j]
        expect(ax + aw <= bx || bx + bw <= ax || ay + ah <= by || by + bh <= ay, `${all[i][0]} × ${all[j][0]}`).toBe(true)
      }
    })
    and('員工旅遊合照的檔案就是畫布的大小，日文的牌子落在照片裡，大小一樣', () => {
      expect(sizeOf('outing.webp')).toEqual(OUTING_PX)
      const [x, y, w, h] = OUTING_BOARD
      expect([w, h]).toEqual(WALL_PICS.outingJa.slice(2))
      expect(x + w < OUTING_PX[0] && y + h < OUTING_PX[1]).toBe(true)
      expect(OPENING_WORDS.slice(2)).toEqual(WALL_PICS.openingJa.slice(2))
    })
  })
  scenario('圖不拉長也不壓扁', ({ then }) => {
    then('每塊簽名板與相框，檔案裡的長寬比就是掛在牆上的', () => {
      const on = [['shikishi', 0], ['round', 1], ['black', 2], ['polaroid', 3], ['wood', 4], ['gold', 5], ['tanzaku', 6]] as const
      for (const [name, k] of on) expect(WALL_PICS[name][2] / WALL_PICS[name][3], name).toBeCloseTo(WALL_SIGNS.signs[k][2] / WALL_SIGNS.signs[k][3], 2)
      for (const [name, k] of [['celebrity', 0], ['opening', 1]] as const) expect(WALL_PICS[name][2] / WALL_PICS[name][3], name).toBeCloseTo(WALL_SIGNS.photos[k][2] / WALL_SIGNS.photos[k][3], 2)
    })
  })
  scenario('牆上不只簽名板：不同的客人留下不同的東西（第 1925 項）', ({ then, and }) => {
    const hung = WALL_PIECES.filter((p) => !p.wall)
    then('手形、魚拓、雜誌、貼紙、杯墊、漫畫像、大入袋都在牆上', () => {
      for (const id of ['tegata', 'gyotaku', 'page', 'sticker', 'mat', 'cartoon', 'pouch', 'player']) expect(hung.some((p) => p.id === `sign-${id}`), id).toBe(true)
    })
    and('沒有兩件用同一張圖', () => {
      expect(new Set(hung.map((p) => `${p.sheet ?? ''}${p.rect}`)).size).toBe(hung.length)
    })
    and('指著每一件，都說得出它是誰留的，三種語言都有；編輯器裡的名字也是', () => {
      for (const p of hung) {
        expect(p.tip, p.id).toBeTruthy()
        for (const words of p.tip!) expect(TIP_TEXT[words]?.every(Boolean), words).toBe(true)
        expect(/[\u4e00-\u9fff]/.test(pieceName(p.label, 'en')), p.label).toBe(false)
      }
    })
  })
  scenario('掛得正，彼此不碰（第 2036 項：簽名牆要正式、好看）', ({ then, and }) => {
    then('掛在牆上的（不在層架上的）任兩件至少隔 5 公釐，沒有一件歪', () => {
      const hung = WALL_PIECES.filter((p) => !p.lean && !p.wall)
      for (const p of hung) expect(Math.abs(p.tilt), p.id).toBeLessThanOrEqual(0.5)
      for (let i = 0; i < hung.length; i++) for (let j = i + 1; j < hung.length; j++) {
        const A = corners(hung[i]), B = corners(hung[j]), span = (P: number[][], k: number) => [Math.min(...P.map((q) => q[k])), Math.max(...P.map((q) => q[k]))]
        const g = Math.max(...[0, 1].map((k) => { const a = span(A, k), b = span(B, k); return Math.max(b[0] - a[1], a[0] - b[1]) }))
        expect(g, `${hung[i].id} × ${hung[j].id}`).toBeGreaterThan(5)
      }
    })
    and('上排六件頂端在同一條線上，左右間距一樣（差不到 5 公釐）', () => {
      const row = ['tegata', 'player', 'sticker', 'gyotaku', 'page', 'mat'].map((id) => WALL_PIECES.find((p) => p.id === `sign-${id}`)!)
      for (const p of row) expect(p.up + p.rect[3] / 2000, p.id).toBeCloseTo(1.73, 3)
      const gaps = row.slice(1).map((p, i) => row[i].back - row[i].rect[2] / 2000 - (p.back + p.rect[2] / 2000))
      expect(Math.max(...gaps) - Math.min(...gaps)).toBeLessThan(0.005)
    })
    and('也不碰到站在層架上的那幾塊與層架', () => {
      const span = (P: number[][], k: number) => [Math.min(...P.map((q) => q[k])), Math.max(...P.map((q) => q[k]))]
      const stood = WALL_PIECES.filter((p) => p.lean).map((p) => ({ id: p.id, a: [-p.back * 1000 - p.rect[2] / 2, -p.back * 1000 + p.rect[2] / 2], u: [WALL_LEDGE.up * 1000, WALL_LEDGE.up * 1000 + p.rect[3]] }))
      stood.push({ id: WALL_LEDGE.id, a: [-WALL_LEDGE.back1 * 1000, -WALL_LEDGE.back0 * 1000], u: [(WALL_LEDGE.up - WALL_LEDGE.thick) * 1000, (WALL_LEDGE.up + WALL_LEDGE.lipUp) * 1000] })
      for (const p of WALL_PIECES.filter((q) => !q.lean && !q.wall)) for (const s of stood) {
        const P = corners(p), a = span(P, 0), u = span(P, 1)
        expect(Math.max(s.a[0] - a[1], a[0] - s.a[1], s.u[0] - u[1], u[0] - s.u[1]), `${p.id} × ${s.id}`).toBeGreaterThan(5)
      }
    })
  })
})
