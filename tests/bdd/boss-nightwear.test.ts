import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { BODY_MAP, NIGHTWEAR, bodyRadius, nightwearPixels } from '@/game/staff/bossOutfit'

// (a small picture of his body laid out as blender/boss.py lays it: his white coat above his hem, his navy apron round his front from his
// cord down, his trousers below his hem)
const W = 512, H = 256
const COAT = [245, 240, 230], APRON = [31, 41, 71], PANTS = [51, 64, 102]
function bodyPicture() {
  const src = new Uint8ClampedArray(W * H * 4), partOf = new Uint8Array(W * H)
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const y = (1 - (j + 0.5) / H) * BODY_MAP.top, u = (i + 0.5) / W, a = ((u * 2 * Math.PI + Math.PI) % (2 * Math.PI)) - Math.PI
    const apron = Math.abs(a) < BODY_MAP.apronA && y >= 0.04 && y <= BODY_MAP.belt - 0.004
    const part = apron ? 2 : y < BODY_MAP.hem ? 3 : 1
    const p = j * W + i
    src.set([...(part === 1 ? COAT : part === 2 ? APRON : PANTS), 255], p * 4)
    partOf[p] = part
  }
  return { src, partOf }
}
/** the pixel of him `a` round from his front (toward his left), `y` up him */
const round = (a: number, y: number) => Math.floor((1 - y / BODY_MAP.top) * H) * W + Math.floor(((((a / (2 * Math.PI)) % 1) + 1) % 1) * W)
/** the pixel on his front `x` across him (his left +), `y` up him */
const front = (x: number, y: number) => round(Math.asin(x / bodyRadius(y)), y)
const rgb = (px: ArrayLike<number>, p: number) => [px[p * 4] / 255, px[p * 4 + 1] / 255, px[p * 4 + 2] / 255]
const near = (c: number[], to: readonly number[], tol = 0.07) => c.every((x, i) => Math.abs(x - to[i]) < tol)
const lum = (c: number[]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
function painted(src: Uint8ClampedArray, partOf: Uint8Array) {
  const out = new Uint8ClampedArray(src.length)
  nightwearPixels(src, out, partOf, W, H)
  return out
}

feature('老闆洗完澡換上自己的寢間着（第 1285 項：「睡衣好看點」）', () => {
  scenario('衣領是右前：左襟從他的左肩斜到右腰蓋在上面（割烹着的圖是反過來的，左前是往生者的穿法）', ({ given, when, then, and }) => {
    given('他身上的圖：白上衣、紺前掛、褲子', (w) => Object.assign(w, bodyPicture()))
    when('畫成寢間着', (w) => { w.out = painted(w.src, w.partOf) })
    then('右胸下方（左襟斜下來到的地方）是紺色的衣領', (w) => { expect(near(rgb(w.out, front(-0.09, 0.4)), NIGHTWEAR.navy)).toBe(true) })
    and('左右對調的位置（左胸下方）不是衣領，是布', (w) => {
      const c = rgb(w.out, front(0.09, 0.4))
      expect(near(c, NIGHTWEAR.navy, 0.12)).toBe(false)
      expect(c[0]).toBeGreaterThan(c[2])
    })
    and('脖子下的 V 字露出白色的內衣', (w) => { expect(near(rgb(w.out, front(-0.04, 0.5325)), NIGHTWEAR.under)).toBe(true) })
  })

  scenario('腰間一條紺色的兵兒帶繞一圈，在左前方打結、垂兩條帶尾', ({ given, when, then, and }) => {
    given('他身上的圖', (w) => Object.assign(w, bodyPicture()))
    when('畫成寢間着', (w) => { w.out = painted(w.src, w.partOf) })
    then('背後腰帶的高度也是紺色', (w) => { expect(near(rgb(w.out, round(Math.PI - 0.01, BODY_MAP.belt)), NIGHTWEAR.navy, 0.09)).toBe(true) })
    and('左前方的結是紺色', (w) => { expect(near(rgb(w.out, round(NIGHTWEAR.bowAt, BODY_MAP.belt + 0.002)), NIGHTWEAR.navy, 0.09)).toBe(true) })
    and('結下面垂著帶尾，右邊同樣的高度沒有', (w) => {
      const rB = bodyRadius(BODY_MAP.belt)
      expect(near(rgb(w.out, round(NIGHTWEAR.bowAt + 0.018 / rB, BODY_MAP.belt - 0.0485)), NIGHTWEAR.navy, 0.09)).toBe(true)
      expect(near(rgb(w.out, round(-NIGHTWEAR.bowAt - 0.018 / rB, BODY_MAP.belt - 0.0485)), NIGHTWEAR.navy, 0.12)).toBe(false)
    })
  })

  scenario('布上是格子，衣服的皺褶還在，前掛上的白字不見了', ({ given, when, then, and }) => {
    given('他身上的圖，前掛中間有一塊白字，上衣有一道暗的皺褶', (w) => {
      Object.assign(w, bodyPicture())
      w.letter = front(0, 0.15)
      w.src.set([240, 235, 220, 255], w.letter * 4)
      w.crease = round(1.3, 0.36)
      w.src.set([196, 192, 184, 255], w.crease * 4)
    })
    when('畫成寢間着，也畫一張沒有字、沒有皺褶的', (w) => { w.out = painted(w.src, w.partOf); w.plain = painted(bodyPicture().src, w.partOf) })
    then('同一圈上有亮的格線，也有底色', (w) => {
      const ls = Array.from({ length: W }, (_, i) => lum(rgb(w.out, Math.floor((1 - 0.36 / BODY_MAP.top) * H) * W + i)))
      expect(Math.max(...ls)).toBeGreaterThan(Math.min(...ls) * 1.6)
    })
    and('皺褶的地方比沒有皺褶的暗', (w) => { expect(lum(rgb(w.out, w.crease))).toBeLessThan(lum(rgb(w.plain, w.crease)) * 0.9) })
    and('白字的地方跟旁邊的布差不多亮（不是白的）', (w) => {
      expect(lum(rgb(w.out, w.letter))).toBeLessThan(lum(rgb(w.plain, w.letter)) * 1.06 + 0.01)
    })
  })
})
