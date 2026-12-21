import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { BufferAttribute, BufferGeometry } from 'three'
import { expect } from 'vitest'
import { BIN_MOST, freshPaperCups, pullCup, type PaperCups } from '@/game/service/paperCups'
import { CUP_LITRES, bottleEmpty, cupsLeft, drawCup, freshJug, litresShown, type Jug } from '@/game/service/waterJug'
import {
  BENCH_SIP_S, BRING_MPS, COLD_NIGHT, HOT_NIGHT, SERVE_BACK, SERVE_BEST, SERVE_S, SERVE_TAPS, SIP_IN, SIP_OUT, benchSip, bestTap, bringPace, eveningTemp, rockAt, serveAt, serveBeat,
  serveFull, serveNo, serveTo, servedSince, sloshAt, tossOwn,
} from '@/game/service/waterServe'
import { clearInkShape } from '@/scene/render/inkHull'
import { OWNER_SIP, SERVE_THANKS, SERVE_WHY } from '@/data/waterLines'
import { tipIn } from '@/data/tipText'
import { feature, scenario } from './bdd'

// (item 1807, the owner's 「桶裝水的型過於平整，然後我要能夠互動觸發。」)
const ok = { under: false, swapping: false, cups: freshPaperCups(), jug: freshJug(), owed: 0 }
/** a named mesh's points' lowest and highest, out of the model's own file */
function heights(name: string) {
  const b = readFileSync(join(__dirname, '../../public/models/waterDispenser.glb')), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8')) as {
    nodes: { name: string; mesh?: number }[]; meshes: { primitives: { attributes: { POSITION: number } }[] }[]; accessors: { min: number[]; max: number[]; count: number }[] }
  const a = j.accessors[j.meshes[j.nodes.find((n) => n.name === name)!.mesh!].primitives[0].attributes.POSITION]
  return { lo: a.min[1], hi: a.max[1], r: a.max[0], n: a.count }
}
/** a named mesh's own shape, out of the model's own file: its points and its faces */
function shapeOf(name: string) {
  const b = readFileSync(join(__dirname, '../../public/models/waterDispenser.glb')), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n).toString('utf8')) as {
    nodes: { name: string; mesh?: number }[]; meshes: { primitives: { attributes: { POSITION: number }; indices: number }[] }[]
    accessors: { bufferView: number; byteOffset?: number; componentType: number; count: number }[]; bufferViews: { byteOffset?: number }[] }
  const p = j.meshes[j.nodes.find((q) => q.name === name)!.mesh!].primitives[0], at = (k: number) => 28 + n + (j.bufferViews[j.accessors[k].bufferView].byteOffset ?? 0) + (j.accessors[k].byteOffset ?? 0)
  const P = p.attributes.POSITION, I = p.indices, wide = j.accessors[I].componentType === 5125
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(Float32Array.from({ length: j.accessors[P].count * 3 }, (_, i) => b.readFloatLE(at(P) + i * 4)), 3))
  g.setIndex(Array.from({ length: j.accessors[I].count }, (_, i) => (wide ? b.readUInt32LE(at(I) + i * 4) : b.readUInt16LE(at(I) + i * 2))))
  return g
}

feature('飲水機：老闆自己動手裝水', () => {
  scenario('點一下出水口：抽一個紙杯、裝滿一杯、水桶少一杯', ({ given, when, then, and }) => {
    given('滿的水桶、杯管裡一條紙杯', (w) => { w.cups = freshPaperCups(); w.jug = freshJug() })
    when('點一下冷水', (w) => {
      w.no = serveNo({ ...ok, cups: w.cups as PaperCups, jug: w.jug as Jug })
      w.after = pullCup(w.cups as PaperCups)
      w.drawn = drawCup(w.jug as Jug)
    })
    then('裝得到', (w) => { expect(w.no).toBeNull() })
    and('杯管少一個', (w) => { expect((w.after as PaperCups).tube).toBe(freshPaperCups().tube - 1) })
    and(`水桶少 ${CUP_LITRES} 公升，提示卡寫 19.8`, (w) => { expect(litresShown((w.drawn as { jug: Jug }).jug)).toBe('19.8') })
  })

  scenario('杯子一路做完：抽杯、接水、送過去、喝掉、丟進回收桶', ({ when, then, and }) => {
    when('從頭看到尾', (w) => { w.seen = Array.from({ length: 60 }, (_, i) => serveBeat(i * 0.1).beat).filter((b, i, a) => b !== a[i - 1]) })
    then('順序是抽、接、送、喝、丟', (w) => { expect(w.seen).toEqual(['pull', 'pour', 'bring', 'drink', 'toss', 'done']) })
    and('接水時水位一路升到滿，送的路上是滿的', () => {
      const at = serveAt('pour')
      for (let i = 1; i < 10; i++) expect(serveFull(at + (SERVE_S.pour * i) / 10)).toBeGreaterThanOrEqual(serveFull(at + (SERVE_S.pour * (i - 1)) / 10))
      expect(serveFull(serveAt('bring') + 0.1)).toBe(1)
    })
    and('喝的時候一口一口降下去，丟的時候是空的', () => {
      const at = serveAt('drink'), n = Array.from({ length: 17 }, (_, i) => serveFull(at + i * 0.0999))
      for (let i = 1; i < n.length; i++) expect(n[i]).toBeLessThanOrEqual(n[i - 1] + 1e-9)
      expect(n[0]).toBeCloseTo(1, 5)
      expect(n[16]).toBeLessThan(0.01)
      expect(serveFull(serveAt('toss') + 0.1)).toBe(0)
    })
    and('整件事六秒內做完', () => { expect(serveAt('done')).toBeLessThan(6) })
    and('端得越遠飛得越久：近的照原本的節奏，6 公尺外一秒多才到', () => {
      expect(bringPace(1)).toBe(1)
      expect(SERVE_S.bring / bringPace(6)).toBeCloseTo(6 / BRING_MPS, 5)
      expect(SERVE_S.bring / bringPace(6)).toBeGreaterThan(1.2)
    })
  })

  scenario('長凳上有人在等：端給等最久、醒著、還沒喝過的那一位', ({ given, then, and }) => {
    given('三位在長凳上等，先來的是 7 號', (w) => { w.ids = [7, 3, 9] })
    then('給 7 號', (w) => { expect(serveTo(w.ids as number[], new Set(), () => true)).toBe(7) })
    and('7 號喝過了，給 3 號', (w) => { expect(serveTo(w.ids as number[], new Set([7]), () => true)).toBe(3) })
    and('7 號睡著了，不吵他，給 3 號', (w) => { expect(serveTo(w.ids as number[], new Set(), (id) => id !== 7)).toBe(3) })
    and('每個人都喝過了，或沒人在等，就老闆自己喝', (w) => {
      expect(serveTo(w.ids as number[], new Set([3, 7, 9]), () => true)).toBeNull()
      expect(serveTo([], new Set(), () => true)).toBeNull()
    })
  })

  scenario('喝了水的客人願意多等一會，水溫合天氣的更願意', ({ given, then, and }) => {
    given('在長凳上等了 60 秒、最多等 90 秒的客人', (w) => { w.since = 100; w.now = 160 })
    then(`一杯水還他 ${SERVE_BACK * 90} 秒`, (w) => { expect(servedSince(w.since as number, w.now as number, 90, false)).toBeCloseTo(100 + SERVE_BACK * 90) })
    and(`合天氣的還 ${SERVE_BEST * 90} 秒`, (w) => { expect(servedSince(w.since as number, w.now as number, 90, true)).toBeCloseTo(100 + SERVE_BEST * 90) })
    and('才剛坐下的，最多當作現在才坐下', () => { expect(servedSince(158, 160, 90, true)).toBe(160) })
    and('冷的晚上熱水最好，熱的晚上冰水最好，不冷不熱喝溫的', () => {
      expect(bestTap(COLD_NIGHT)).toBe('hot'); expect(bestTap(HOT_NIGHT)).toBe('cold'); expect(bestTap(22)).toBe('warm')
    })
    and('一月的台北晚上（高溫 19、低溫 14）是熱水，七月（34、26）是冰水', () => {
      expect(bestTap(eveningTemp({ hi: 19, lo: 14 }))).toBe('hot'); expect(bestTap(eveningTemp({ hi: 34, lo: 26 }))).toBe('cold')
    })
  })

  scenario('客人在長凳上接過杯子喝：杯子在他手上的時間，跟喝的時間一樣長', ({ then, and }) => {
    then('杯子到的那一刻手剛好伸到，喝完放開時剛好要丟', () => {
      expect(benchSip(serveAt('drink'))).toBeCloseTo(SIP_IN, 5)
      expect(benchSip(serveAt('toss'))).toBeCloseTo(SIP_OUT, 5)
    })
    and('手在杯子到之前就伸出去，之後收回來', () => {
      expect(benchSip(serveAt('drink') - SIP_IN * BENCH_SIP_S - 0.01)).toBe(-1)
      expect(benchSip(serveAt('drink') - 0.1)).toBeGreaterThan(0)
      expect(benchSip(serveAt('toss') + (1 - SIP_OUT) * BENCH_SIP_S + 0.01)).toBe(-1)
    })
  })

  scenario('裝不了水的時候說得出原因，三種語言都有', ({ then, and }) => {
    then('這個出水口正在出水', () => { expect(serveNo({ ...ok, under: true })).toBe('busy') })
    and('倉儲正在換桶', () => { expect(serveNo({ ...ok, swapping: true })).toBe('swap') })
    and('紙杯沒了', () => { expect(serveNo({ ...ok, cups: { tube: 0, bin: 0 } })).toBe('cups') })
    and('水桶跟機內都沒水了', () => { expect(serveNo({ ...ok, jug: { bottle: 0, tank: 0 } })).toBe('dry') })
    and('水桶空了、機內還有水，照樣裝得到', () => { expect(serveNo({ ...ok, jug: { bottle: 0, tank: CUP_LITRES } })).toBeNull() })
    and('三個出水口同時按，水只夠兩杯，第三杯就說沒水了', () => {
      const jug: Jug = { bottle: 0, tank: CUP_LITRES * 2 }
      expect(cupsLeft(jug)).toBe(2)
      expect(serveNo({ ...ok, jug, owed: 1 })).toBeNull()
      expect(serveNo({ ...ok, jug, owed: 2 })).toBe('dry')
    })
    and('每一句原因都有日文、英文', () => {
      for (const t of [...Object.values(SERVE_WHY).flat(), '桶裝水', '熱水', '溫水', '冷水', '點一下：搖一搖，咕嚕咕嚕', '點一下：裝一杯，端給長凳上等最久的客人',
        '點一下：裝一杯，老闆自己喝', '點出水口裝水，點水桶會咕嚕冒泡', '今晚 15 度，最想喝熱的', '今晚 22 度，最想喝溫的', '今晚 28 度，最想喝冰的']) {
        expect(tipIn(t, 'zh')).toBe(t)
        for (const lang of ['ja', 'en'] as const) { expect(tipIn(t, lang), `${lang} ${t}`).not.toBe(t); expect(tipIn(t, lang)).not.toMatch(lang === 'en' ? /[぀-ヿ一-鿿]/ : /^$/) }
      }
    })
    and('客人的道謝、老闆自己喝的那句，三個出水口都有自己的話', () => {
      for (const tap of SERVE_TAPS) for (const lang of ['zh', 'ja', 'en'] as const) {
        expect(SERVE_THANKS.best[tap][lang].length).toBeGreaterThan(0)
        expect(OWNER_SIP[tap][lang].length).toBeGreaterThan(0)
      }
    })
  })

  scenario('喝完的杯子丟進回收桶，桶滿了就順手先把袋子收走', ({ then, and }) => {
    then('桶裡多一個', () => { expect(tossOwn({ tube: 5, bin: 3 })).toEqual({ tube: 5, bin: 4 }) })
    and('滿的桶先清空，再丟進去', () => { expect(tossOwn({ tube: 5, bin: BIN_MOST })).toEqual({ tube: 5, bin: 1 }) })
  })

  scenario('點水桶：晃一下、水跟著晃，慢慢停下來，水不會少', ({ then, and }) => {
    then('一開始晃得動，兩秒半後停住', () => {
      expect(Math.max(...Array.from({ length: 40 }, (_, i) => Math.abs(rockAt(i * 0.02))))).toBeGreaterThan(0.02)
      expect(rockAt(2)).toBe(0)
      expect(sloshAt(3)).toBe(0)
    })
    and('水晃得比桶身久', () => { expect(Math.max(...Array.from({ length: 30 }, (_, i) => Math.abs(sloshAt(1.2 + i * 0.02))))).toBeGreaterThan(Math.max(...Array.from({ length: 30 }, (_, i) => Math.abs(rockAt(1.2 + i * 0.02))))) })
    and('沒水的桶還是照舊：點一下換桶', () => { expect(bottleEmpty({ bottle: 0, tank: 1 })).toBe(true) })
  })

  scenario('水桶滿的時候也看得到水面：上面留一段空氣，水不穿出瓶身', ({ given, then, and }) => {
    given('遊戲裡的模型', (w) => { w.shell = heights('JugShell'); w.water = heights('JugWater') })
    then('水面比瓶底低至少 4 公分（瓶子倒著放，瓶底在上面）', (w) => { expect((w.water as { lo: number }).lo - (w.shell as { lo: number }).lo).toBeGreaterThan(0.04) })
    and('水比瓶身細', (w) => { expect((w.water as { r: number }).r).toBeLessThan((w.shell as { r: number }).r - 0.002) })
  })

  // (item 1810, the owner's 「只要是可以互動的物件，均有邊線。」)
  scenario('點得動的水桶有店裡同一種描線，整圈都有，桶身照樣看得穿', ({ given, then, and }) => {
    given('遊戲裡的水桶，和繞著它畫的線', (w) => { w.line = clearInkShape(shapeOf('JugShell')) })
    then('桶身整個是封閉的，線不會從哪個開口透出來', (w) => {
      const g = w.line as BufferGeometry, idx = g.index!, half = idx.count / 2, edges = new Map<string, number>()
      for (let k = half; k < idx.count; k += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) {
        const p = [idx.getX(k + a), idx.getX(k + b)].sort((x, y) => x - y).join()
        edges.set(p, (edges.get(p) ?? 0) + 1)
      }
      expect([...edges.values()].every((n) => n === 2)).toBe(true)
    })
    and('桶身自己那一半不推開（只擋住後面的線，不上色），線那一半往外推', (w) => {
      const m = (w.line as BufferGeometry).attributes.normal, half = m.count / 2, len = (i: number) => Math.hypot(m.getX(i), m.getY(i), m.getZ(i))
      expect(Array.from({ length: half }, (_, i) => len(i)).every((d) => d === 0)).toBe(true)
      expect(Array.from({ length: half }, (_, i) => len(half + i)).every((d) => Math.abs(d - 1) < 1e-4)).toBe(true)
    })
  })
})
