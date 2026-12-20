import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { chunkLabels, layOff, laidPoint, laidShare, type Chunk, type FoodMesh } from '@/game/service/offSkewer'
import { CROWD_LAP, lapOf, plateLayout, setLaidShare, SERVED_FOOT } from '@/game/service/plateSize'
import { DISH_TITLE_EM, dishTitle, lineEm } from '@/game/service/plateTip'
import { tipIn } from '@/data/tipText'

// (a box as a mesh: its 8 corners, its 12 triangles; x along the stick, y up, z across)
type Box = { c: [number, number, number]; s: [number, number, number] }
const corners = ({ c, s }: Box) => {
  const p: number[] = []
  for (let i = 0; i < 8; i++) p.push(c[0] + (i & 1 ? 0.5 : -0.5) * s[0], c[1] + (i & 2 ? 0.5 : -0.5) * s[1], c[2] + (i & 4 ? 0.5 : -0.5) * s[2])
  return p
}
const FACES = [0, 1, 3, 0, 3, 2, 4, 6, 7, 4, 7, 5, 0, 4, 5, 0, 5, 1, 2, 3, 7, 2, 7, 6, 0, 2, 6, 0, 6, 4, 1, 5, 7, 1, 7, 3]
const meshOf = (boxes: Box[]): FoodMesh => ({ pos: boxes.flatMap(corners), index: boxes.flatMap((_, b) => FACES.map((f) => f + 8 * b)) })
const chunkOf = (b: Box): Chunk => { const p = corners(b); return { pts: p, tris: FACES.flatMap((f) => [p[3 * f], p[3 * f + 1], p[3 * f + 2]]) } }
// (three shishamo head to tail on the stick, as the model has them: each 16.6 long, 13 apart, a little into the next)
const FISH: Box[] = [-0.13, 0, 0.13].map((x) => ({ c: [x, 0, 0], s: [0.166, 0.066, 0.07] }))
// (chicken and leek in turn, each on the stick through its middle: the leek's foot higher than the chicken's)
const NEGIMA: Box[] = [0, 0.069, 0.138, 0.207, 0.276].map((x, i) => (i % 2 ? { c: [x, 0, 0], s: [0.048, 0.05, 0.052] } : { c: [x, 0, 0], s: [0.07, 0.07, 0.072] }))
// (four rounds of eggplant or carrot, each 7 across and 3 thick)
const ROUNDS: Box[] = [0, 0.09, 0.18, 0.27].map((x) => ({ c: [x, 0, 0], s: [0.07, 0.03, 0.07] }))
const ROOM = { along: 1, across: 0.5 }
const middle = (laid: NonNullable<ReturnType<typeof layOff>>, i: number, b: Box) => laidPoint(laid, i, b.c[0], b.c[1], b.c[2])
/** how far a laid point is inside a laid box (negative: outside), in its own frame */
const inside = (laid: NonNullable<ReturnType<typeof layOff>>, i: number, b: Box, q: [number, number, number]) => {
  const m = laid.m, at = 12 * i
  const d = [q[0] - m[at + 3], q[1] - m[at + 7], q[2] - m[at + 11]]
  // (the move's turn is a rotation: its inverse its transpose)
  const local = [0, 1, 2].map((c) => m[at + c] * d[0] + m[at + 4 + c] * d[1] + m[at + 8 + c] * d[2])
  return Math.min(...[0, 1, 2].map((k) => b.s[k] / 2 - Math.abs(local[k] - b.c[k])))
}

feature('從串上取下的料擺在盤上（店主要的，第 1669 項：「那下來還是有一串的感覺，應修正」）', () => {
  scenario('串上的每一塊分得出來，眼睛、鹽粒跟著它所在的那一塊', ({ given, then, and }) => {
    let got: ReturnType<typeof chunkLabels>
    given('三尾柳葉魚頭接尾串在一起，每尾一顆眼睛（另一個網格）', (w) => {
      w.eyes = FISH.map((f) => ({ c: [f.c[0] + 0.07, 0.01, 0.036], s: [0.02, 0.02, 0.004] }))
      got = chunkLabels([meshOf(FISH), meshOf(w.eyes)], [1, 0, 0])
    })
    then('分成三塊，照串上的順序', () => {
      expect(got.n).toBe(3)
      expect([...got.labels[0]].filter((_, i) => i % 8 === 0)).toEqual([0, 1, 2])
    })
    and('每顆眼睛在它那尾魚上', () => { expect([...got.labels[1]].filter((_, i) => i % 8 === 0)).toEqual([0, 1, 2]) })
  })
  scenario('一整條魚、一隻蝦不會被拆開', ({ then, and }) => {
    then('整條魚和牠的鰭是一塊', () => {
      const fin: Box = { c: [0.11, 0, 0], s: [0.05, 0.06, 0.004] }
      expect(chunkLabels([meshOf([{ c: [0, 0, 0], s: [0.18, 0.07, 0.04] }]), meshOf([fin])], [1, 0, 0]).n).toBe(1)
    })
    and('蝦身和伸到前面的細長觸鬚是一塊', () => {
      const feelers: Box[] = [0.03, -0.03].map((z) => ({ c: [-0.35, 0, z], s: [0.36, 0.004, 0.004] }))
      expect(chunkLabels([meshOf([{ c: [0, 0, 0], s: [0.35, 0.12, 0.09] }]), meshOf(feelers)], [1, 0, 0]).n).toBe(1)
    })
  })
  scenario('從串上取下的料擺在盤上不會排成一直線', ({ given, when, then, and }) => {
    given('三尾柳葉魚、一串蔥肉串（雞肉與蔥段交錯）', (w) => { w.fish = FISH.map(chunkOf); w.negima = NEGIMA.map(chunkOf) })
    when('各擺一盤', (w) => { w.fishLaid = layOff(w.fish, 'seat3|Shishamo|0', ROOM); w.negimaLaid = layOff(w.negima, 'seat3|Yakitori|0', ROOM) })
    then('柳葉魚並排著，不再頭接尾：任兩尾中心的連線跟魚身的方向差 45 度以上', (w) => {
      expect(w.fishLaid?.style).toBe('side')
      for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) {
        const a = middle(w.fishLaid, i, FISH[i]), b = middle(w.fishLaid, j, FISH[j])
        // (the way its length lies on the plate: its own x turned)
        const head = Math.atan2(w.fishLaid.m[12 * i + 8], w.fishLaid.m[12 * i])
        const way = Math.atan2(b[2] - a[2], b[0] - a[0])
        const off = Math.abs(Math.atan2(Math.sin(way - head), Math.cos(way - head)))
        expect(Math.min(off, Math.PI - off)).toBeGreaterThan(Math.PI / 4)
      }
    })
    and('每尾魚的方向不完全一樣，頭都朝同一邊', (w) => {
      const yaws = [0, 1, 2].map((i) => Math.atan2(-w.fishLaid.m[12 * i + 8], w.fishLaid.m[12 * i]))
      expect(Math.max(...yaws) - Math.min(...yaws)).toBeGreaterThan(0.02)
      for (const y of yaws) expect(Math.abs(y)).toBeLessThan(0.5)
    })
    and('雞肉與蔥段堆成一小堆：中心不在一條線上，間距不一樣，各轉各的', (w) => {
      expect(w.negimaLaid?.style).toBe('heap')
      const mids = NEGIMA.map((b, i) => middle(w.negimaLaid, i, b))
      const [a, z] = [mids[0], mids[4]], len = Math.hypot(z[0] - a[0], z[2] - a[2]) || 1
      const off = mids.map((p) => Math.abs(((z[0] - a[0]) * (p[2] - a[2]) - (z[2] - a[2]) * (p[0] - a[0])) / len))
      expect(Math.max(...off)).toBeGreaterThan(0.25 * 0.07)
      const near = mids.map((p, i) => Math.min(...mids.filter((_, j) => j !== i).map((q) => Math.hypot(p[0] - q[0], p[2] - q[2]))))
      expect(Math.max(...near) - Math.min(...near)).toBeGreaterThan(0.05 * Math.min(...near))
      const yaws = NEGIMA.map((_, i) => Math.atan2(w.negimaLaid.m[12 * i + 2], w.negimaLaid.m[12 * i]))
      for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) expect(Math.abs(Math.sin(yaws[i] - yaws[j])) + Math.abs(1 - Math.cos(yaws[i] - yaws[j]))).toBeGreaterThan(0.05)
    })
  })
  scenario('每一塊都落在盤面上，不會浮著，也不會陷進另一塊', ({ given, when, then, and }) => {
    given('雞肉與蔥段串在串的中心：蔥段的底比雞肉高 1 公分', (w) => { w.chunks = NEGIMA.map(chunkOf) })
    when('擺上十種不同的盤', (w) => { w.all = Array.from({ length: 10 }, (_, k) => layOff(w.chunks, `guest${k}|Yakitori|0`, ROOM)) })
    then('每一塊最低的地方都在盤面上（差不到半公釐：0.07 的雞肉約 3 公分）', (w) => {
      for (const laid of w.all) {
        expect(laid).not.toBeNull()
        const lows = NEGIMA.map((b, i) => Math.min(...[0, 1, 2, 3, 4, 5, 6, 7].map((k) => laidPoint(laid, i, ...corners(b).slice(3 * k, 3 * k + 3) as [number, number, number])[1])))
        for (const y of lows) expect(Math.abs(y - -0.035)).toBeLessThan(0.0005 / 0.03 * 0.07)
      }
    })
    and('沒有一塊的角陷進另一塊裡（超過 1 公釐）', (w) => {
      for (const laid of w.all) for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
        if (i === j) continue
        for (let k = 0; k < 8; k++) {
          const q = laidPoint(laid, i, ...corners(NEGIMA[i]).slice(3 * k, 3 * k + 3) as [number, number, number])
          expect(inside(laid, j, NEGIMA[j], q)).toBeLessThan(0.001)
        }
      }
    })
  })
  scenario('切片的料有一片斜靠在旁邊那片上，靠得住、不陷進去', ({ given, when, then, and }) => {
    given('四片茄子（7 公分寬、3 公分厚）', (w) => { w.chunks = ROUNDS.map(chunkOf) })
    when('擺上十種不同的盤', (w) => { w.all = Array.from({ length: 10 }, (_, k) => layOff(w.chunks, `guest${k}|Eggplant|0`, ROOM)) })
    then('大部分的盤，最外面的一片斜靠在旁邊那片上（斜 6 度以上）', (w) => {
      const leant = w.all.filter((laid: NonNullable<ReturnType<typeof layOff>>) => ROUNDS.some((_, i) => laid.m[12 * i + 5] < 0.995))
      expect(leant.length).toBeGreaterThan(5)
    })
    and('斜靠的那片，遠的一邊還是在盤面上', (w) => {
      for (const laid of w.all) {
        const lows = ROUNDS.map((b, i) => Math.min(...[0, 1, 2, 3, 4, 5, 6, 7].map((k) => laidPoint(laid, i, ...corners(b).slice(3 * k, 3 * k + 3) as [number, number, number])[1])))
        for (const y of lows) expect(Math.abs(y - -0.015)).toBeLessThan(0.0005 / 0.03 * 0.07)
      }
    })
    and('斜靠的那片沒有陷進被靠的那片（超過 1 公釐）', (w) => {
      for (const laid of w.all) for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
        if (i === j) continue
        for (let k = 0; k < 8; k++) {
          const q = laidPoint(laid, i, ...corners(ROUNDS[i]).slice(3 * k, 3 * k + 3) as [number, number, number])
          expect(inside(laid, j, ROUNDS[j], q)).toBeLessThan(0.001)
        }
      }
    })
  })
  scenario('同一份每次擺得一樣，不同份擺得不一樣，整份都在盤子裡', ({ given, then, and }) => {
    given('三尾柳葉魚', (w) => { w.fish = FISH.map(chunkOf) })
    then('同一份擺兩次一模一樣', (w) => { expect(Array.from(layOff(w.fish, 'a', ROOM)!.m)).toEqual(Array.from(layOff(w.fish, 'a', ROOM)!.m)) })
    and('另一份不一樣', (w) => { expect(Array.from(layOff(w.fish, 'a', ROOM)!.m)).not.toEqual(Array.from(layOff(w.fish, 'b', ROOM)!.m)) })
    and('盤子窄了，就擺得緊一點，還是在盤子裡；窄到放不下就照原樣', (w) => {
      const room = { along: 0.4, across: 0.26 }
      const laid = layOff(w.fish, 'a', room)!
      const pts = FISH.flatMap((b, i) => [0, 1, 2, 3, 4, 5, 6, 7].map((k) => laidPoint(laid, i, ...corners(b).slice(3 * k, 3 * k + 3) as [number, number, number])))
      expect(Math.max(...pts.map((p) => p[2])) - Math.min(...pts.map((p) => p[2]))).toBeLessThanOrEqual(room.across)
      expect(layOff(w.fish, 'a', { along: 0.4, across: 0.1 })).toBeNull()
    })
  })
  scenario('盤上的位置照擺好的大小排', ({ given, when, then, and }) => {
    given('柳葉魚擺好後比串上短一半、寬兩倍多', (w) => { w.share = laidShare(FISH.map(chunkOf), 'Shishamo', ROOM) })
    when('記下來', (w) => { w.before = plateLayout('long', ['Shishamo', 'Yakitori']); setLaidShare('Shishamo', w.share) })
    then('擺好的柳葉魚比串上的短、比串上的寬', (w) => { expect(w.share[0]).toBeLessThan(0.75); expect(w.share[1]).toBeGreaterThan(1.8) })
    and('同一盤的排法照新的大小重新排，彼此壓到的不超過上限', (w) => {
      const spots = plateLayout('long', ['Shishamo', 'Yakitori'])
      const foot = [[SERVED_FOOT.Shishamo[0] * w.share[0], SERVED_FOOT.Shishamo[1] * w.share[1]] as const, SERVED_FOOT.Yakitori]
      expect(lapOf(spots[0], foot[0], spots[1], foot[1])).toBeLessThanOrEqual(CROWD_LAP)
      setLaidShare('Shishamo', null)
      expect(plateLayout('long', ['Shishamo', 'Yakitori'])).toEqual(w.before)
    })
  })
})

feature('指著盛了菜的盤子會說是什麼菜（店主要的，第 1669 項：「我hover過去應該要標示出是甚麼料理」）', () => {
  scenario('一道菜就說那道菜的名字，跟菜單一樣', ({ then, and }) => {
    then('中文', () => { expect(dishTitle([{ full: '鹽烤柳葉魚', short: '柳葉魚' }, { full: '鹽烤柳葉魚', short: '柳葉魚' }], 'zh')).toBe('鹽烤柳葉魚') })
    and('日文', () => { expect(dishTitle([{ full: '塩焼きししゃも', short: 'ししゃも' }], 'ja')).toBe('塩焼きししゃも') })
    and('英文', () => { expect(dishTitle([{ full: 'Salt Grilled Shishamo', short: 'Shishamo' }], 'en')).toBe('Salt Grilled Shishamo') })
    and('盤子上沒有菜了，就照舊說盤子的名字', () => { expect(dishTitle([], 'zh')).toBeNull() })
    and('畫面翻譯時不會改掉菜名', () => { expect(tipIn('塩焼きししゃも', 'ja')).toBe('塩焼きししゃも'); expect(tipIn('Salt Grilled Shishamo', 'en')).toBe('Salt Grilled Shishamo') })
  })
  scenario('兩道以上的菜、名字很長的菜，都擠在一行裡不斷行', ({ then, and }) => {
    then('兩道放得下就都說', () => { expect(dishTitle([{ full: '鹽烤柳葉魚', short: '柳葉魚' }, { full: '鹽烤雞肉串', short: '雞肉串' }], 'zh')).toBe('鹽烤柳葉魚、鹽烤雞肉串') })
    and('三道說第一道和還有幾道', () => {
      expect(dishTitle([{ full: '鹽烤柳葉魚', short: '柳葉魚' }, { full: '鹽烤雞肉串', short: '雞肉串' }, { full: '烤香菇', short: '香菇' }], 'zh')).toBe('鹽烤柳葉魚等 3 道')
      expect(dishTitle([{ full: '塩焼きししゃも', short: 'ししゃも' }, { full: '焼き鳥', short: '焼き鳥' }, { full: '焼き椎茸', short: '椎茸' }], 'ja')).toBe('塩焼きししゃもほか 2 品')
    })
    and('英文的長菜名先拿掉配料，還太長就只說食材', () => {
      expect(dishTitle([{ full: 'Salt & Soy Grilled Saury with Wasabi & Lemon', short: 'Saury' }], 'en')).toBe('Salt & Soy Grilled Saury')
      expect(dishTitle([{ full: 'Salt & Soy & Miso Grilled King Oyster Mushroom with Shichimi', short: 'King Oyster' }], 'en')).toBe('King Oyster')
    })
    and('說出來的每一行都不超過標題的寬度', () => {
      const lists = [[{ full: 'Salt & Soy Grilled Saury with Wasabi & Lemon', short: 'Saury' }, { full: 'Miso Grilled Pork Belly with Yuzu Kosho', short: 'Pork Belly' }],
        [{ full: '鹽醬烤秋刀魚佐檸檬芥末', short: '秋刀魚' }, { full: '味噌烤五花肉串', short: '五花肉串' }, { full: '烤玉米', short: '玉米' }]]
      for (const l of lists) for (const lang of ['zh', 'ja', 'en'] as const) expect(lineEm(dishTitle(l, lang)!)).toBeLessThanOrEqual(DISH_TITLE_EM)
    })
  })
})
