import { readFileSync } from 'node:fs'
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { WALL_PIECES, WALL_SIGNS } from '@/shops/grill/decor/wallPhotos'
import { OPENING_WORDS, OUTING_BOARD, OUTING_PX, WALL_PICS } from '@/shops/grill/decor/wallPics'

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
  scenario('掛得一點點歪，但彼此不碰', ({ then }) => {
    then('掛在牆上的（不在層架上的）任兩件至少隔 5 公釐，歪不超過 3 度', () => {
      const hung = WALL_PIECES.filter((p) => !p.lean && !p.wall)
      for (const p of hung) expect(Math.abs(p.tilt), p.id).toBeLessThan(3)
      for (let i = 0; i < hung.length; i++) for (let j = i + 1; j < hung.length; j++) {
        const A = corners(hung[i]), B = corners(hung[j]), span = (P: number[][], k: number) => [Math.min(...P.map((q) => q[k])), Math.max(...P.map((q) => q[k]))]
        const g = Math.max(...[0, 1].map((k) => { const a = span(A, k), b = span(B, k); return Math.max(b[0] - a[1], a[0] - b[1]) }))
        expect(g, `${hung[i].id} × ${hung[j].id}`).toBeGreaterThan(5)
      }
    })
  })
})
