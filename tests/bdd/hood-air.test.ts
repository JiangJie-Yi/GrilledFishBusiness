import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { AIR_AT, airSettles, airWord, readAir, sitInSmoke, smokeOf, smokeSatIn, smokySaysAt, stepAir, writeAir, type AirIn } from '@/game/world/air'
import { BENDS, buzzHz, COLLAR, hoodBend, hoodStirs, LURCH_S, rattle, RATTLE_EVERY, rattleKnock, shakePhases, spinLook, spinStep, SPIN_DOWN_S, SPIN_UP_S, SWING_S, type HoodNow } from '@/game/kitchen/hood'
import { rateShop, remarkOf, satisfaction, smokeCost, SMOKE_COST, type Visit } from '@/game/guests/reputation'
import { faceOf, satisfiedNow } from '@/game/guests/guestFace'
import { drawOf, LOADS, type Conditions } from '@/game/money/utilities'
import { tipIn } from '@/data/tipText'
import { LINES } from '@/data/lines'

// (item 1655, the owner's, 2026-12-13: 「點抽油煙管會打開並吸燻烤的煙，打開時會一直抖動，室內空氣乾淨，空氣清晰，評價也比較不會受影響，開窗或是
// 開門也會讓空氣品質更好。」)
const shut: AirIn = { pale: 0, black: 0, hood: 0, door: 0, window: 0 }
const busy: AirIn = { ...shut, pale: 1 }
/** the air after `minutes` of the game's clock, a minute at a time */
const run = (s: number, i: AirIn, minutes: number) => { for (let k = 0; k < minutes; k++) s = stepAir(s, 1, i); return s }

feature('抽油煙機與店裡的空氣（第 1655 項）', () => {
  scenario('沒在烤東西、門窗都關著：空氣一直是乾淨的', ({ given, when, then }) => {
    given('乾淨的空氣', (w) => { w.s = 0 })
    when('過了一整晚', (w) => { w.s = run(w.s, shut, 720) })
    then('還是清新', (w) => { expect(w.s).toBe(0); expect(airWord(w.s)).toBe('fresh') })
  })
  scenario('忙的時候抽油煙機沒開、門窗關著：煙越積越多，半小時就很嗆', ({ given, when, then, and }) => {
    given('乾淨的空氣、火上一直有魚在烤', (w) => { w.s = 0 })
    when('過了十分鐘', (w) => { w.s10 = run(w.s, busy, 10) })
    then('已經有煙味', (w) => { expect(w.s10).toBeGreaterThan(AIR_AT.hint) })
    and('過了半小時，很嗆', (w) => { w.s30 = run(w.s10, busy, 20); expect(airWord(w.s30)).toBe('thick') })
    and('再怎麼積也不會超過最嗆', (w) => { expect(run(w.s30, { ...busy, black: 1 }, 600)).toBeLessThanOrEqual(1) })
  })
  scenario('打開抽油煙機：一樣忙，幾分鐘內就清新，之後一直清新', ({ given, when, then, and }) => {
    given('很嗆的空氣、火上一直有魚在烤', (w) => { w.s = run(0, busy, 40); expect(airWord(w.s)).toBe('thick') })
    when('打開抽油煙機，過了五分鐘', (w) => { w.on = { ...busy, hood: 1 }; w.s5 = run(w.s, w.on, 5) })
    then('只剩一點煙味', (w) => { expect(w.s5).toBeLessThan(AIR_AT.smoky) })
    and('十分鐘後清新', (w) => { expect(airWord(run(w.s5, w.on, 5))).toBe('fresh') })
    and('一直開著就一直清新', (w) => { expect(airWord(airSettles(w.on))).toBe('fresh') })
  })
  scenario('開門或開窗也會讓空氣變好，兩個都開更好，但比不上抽油煙機', ({ given, then, and }) => {
    given('火上一直有魚在烤', (w) => { w.at = (o: Partial<AirIn>) => airSettles({ ...busy, ...o }) })
    then('開窗比關著好', (w) => { expect(w.at({ window: 1 })).toBeLessThan(w.at({})) })
    and('開門也比關著好', (w) => { expect(w.at({ door: 1 })).toBeLessThan(w.at({})) })
    and('門和窗都開（有對流），比只開一個好', (w) => { expect(w.at({ door: 1, window: 1 })).toBeLessThan(Math.min(w.at({ door: 1 }), w.at({ window: 1 }))) })
    and('門窗都開還是比不上抽油煙機', (w) => { expect(w.at({ hood: 1 })).toBeLessThan(w.at({ door: 1, window: 1 })) })
    and('門窗都開，煙只到「有點煙」到「煙很重」之間，不會嗆', (w) => { expect(w.at({ door: 1, window: 1 })).toBeLessThan(AIR_AT.thick) })
  })
  scenario('越肥的魚煙越多，燒焦的黑煙最嗆', ({ then, and }) => {
    then('秋刀魚、鯖魚、豬五花比香魚、竹筴魚多', () => {
      for (const fat of ['Saury', 'Mackerel', 'PorkBelly']) for (const lean of ['ExtraFish', 'Aji']) expect(smokeOf(fat)).toBeGreaterThan(smokeOf(lean))
    })
    and('蔬菜、飯糰比魚少，包鋁箔的馬鈴薯幾乎沒有', () => {
      expect(smokeOf('Shishito')).toBeLessThan(smokeOf('Aji'))
      expect(smokeOf('Onigiri')).toBeLessThan(smokeOf('Aji'))
      expect(smokeOf('Potato')).toBeLessThanOrEqual(0.1)
    })
    and('沒列出的就當一般的魚', () => { expect(smokeOf('NoSuchFish')).toBe(1) })
    and('同樣十分鐘，烤焦的黑煙比一般的煙更嗆', () => { expect(run(0, { ...shut, black: 1 }, 10)).toBeGreaterThan(run(0, busy, 10)) })
  })
  scenario('不烤了，煙會自己慢慢散；開著抽油煙機散得快', ({ given, then, and }) => {
    given('很嗆的空氣、火上沒東西了', (w) => { w.s = 0.7 })
    then('關著門窗，一小時後只剩一點煙味', (w) => {
      const s = run(w.s, shut, 60)
      expect(s).toBeLessThan(AIR_AT.smoky)
      expect(s).toBeGreaterThan(0.1)
    })
    and('開著抽油煙機，十分鐘就清新', (w) => { expect(airWord(run(w.s, { ...shut, hood: 1 }, 10))).toBe('fresh') })
  })
  scenario('一格一格算或一次算一大段，結果一樣（×2 速度也一樣）', ({ given, then }) => {
    given('忙的時候、開著窗', (w) => { w.i = { ...busy, window: 1 } })
    then('一分鐘一次算 30 次，等於一次算 30 分鐘', (w) => { expect(run(0.1, w.i, 30)).toBeCloseTo(stepAir(0.1, 30, w.i), 9) })
  })
  scenario('抽油煙機的開關存在瀏覽器裡，重新整理還是開著', ({ then, and }) => {
    then('開著存起來，讀回來是開著', () => { expect(readAir(writeAir({ hood: true }))).toEqual({ hood: true }) })
    and('沒存過或讀不懂，當作關著', () => {
      expect(readAir(null)).toEqual({ hood: false })
      expect(readAir('{oops')).toEqual({ hood: false })
      expect(readAir('{"hood":"yes"}')).toEqual({ hood: false })
    })
  })
})

/** the hood run from the moment it's switched (`on`), its spin from `spin`, for `s` seconds at `fps`: every frame, how far each place down it
 * is off its place (mm), and how it's doing */
const HZ = 120
function watch(on: boolean, s: number, spin = on ? 0 : 1) {
  const n: HoodNow = { buzz: 0, sway: 0, spin, kick: 0, cut: !on, run: 0, rest: 99 }, out = new Float32Array((BENDS + 1) * 2)
  const got: { t: number; spin: number; off: number[]; now: HoodNow }[] = []
  for (let k = 1; k <= s * HZ; k++) {
    const was = n.spin
    n.kick += 1 / HZ
    n.spin = spinStep(was, on, 1 / HZ, n.kick)
    n.run = n.spin >= 1 ? n.run + 1 / HZ : 0
    n.rest = n.spin > 0 || on ? 99 : was > 0 ? 0 : n.rest + 1 / HZ
    shakePhases(n, n.spin, 1 / HZ)
    hoodBend(out, n)
    got.push({ t: k / HZ, spin: n.spin, off: Array.from({ length: BENDS + 1 }, (_, q) => out[q * 2] * 1000), now: { ...n } })
  }
  return got
}
type Seen = ReturnType<typeof watch>
/** the widest a place's off between two moments (mm) */
const widest = (f: Seen, at: number, a: number, b: number) => Math.max(0, ...f.filter((x) => x.t > a && x.t <= b).map((x) => Math.abs(x.off[at])))
const MOUTH = BENDS, BELLY = Math.round(BENDS * 0.45), JOINT = 2

feature('抽油煙機開機、運轉、關機的抖動（第 1655、1881 項）', () => {
  scenario('按下去先頓一下，馬達才慢慢轉起來；關掉慢慢停', ({ given, then, and }) => {
    given('停著的抽油煙機', (w) => { w.on = watch(true, 4) })
    then('頓的那一下還沒在轉', (w) => { expect(w.on.find((x: Seen[0]) => x.t > LURCH_S - 0.02).spin).toBe(0) })
    and(`再過 ${SPIN_UP_S} 秒全速`, (w) => {
      expect(w.on.find((x: Seen[0]) => x.t > LURCH_S + SPIN_UP_S - 0.1).spin).toBeLessThan(1)
      expect(w.on.find((x: Seen[0]) => x.t > LURCH_S + SPIN_UP_S + 0.05).spin).toBe(1)
    })
    and(`關掉 ${SPIN_DOWN_S} 秒，停了`, () => { expect(spinStep(1, false, SPIN_DOWN_S - 0.01)).toBeGreaterThan(0); expect(spinStep(1, false, SPIN_DOWN_S)).toBe(0) })
    and('馬達從低頻起來：剛起步一秒不到 8 下，全速 20～30 下', () => {
      expect(buzzHz(0.1)).toBeLessThan(8); expect(buzzHz(1)).toBeGreaterThanOrEqual(20); expect(buzzHz(1)).toBeLessThanOrEqual(30)
      expect(spinLook(0.2)).toBeLessThan(0.2); expect(spinLook(0.8)).toBeGreaterThan(0.8)
    })
  })
  scenario('從天花板的接頭開始抖，往下傳到罩子', ({ given, then }) => {
    given('剛按下開關', (w) => { w.on = watch(true, 2) })
    then('接頭先動，罩口晚一點才動（頓的那一下不算）', (w) => {
      const from = (at: number, mm: number) => w.on.find((x: Seen[0]) => x.t > LURCH_S + 0.05 && Math.abs(x.off[at]) > mm)?.t
      // (each against a tenth of its own widest: the joint hardly moves at all)
      const j = from(JOINT, widest(w.on, JOINT, 0, 2) * 0.1), b = from(BELLY, widest(w.on, BELLY, 0, 2) * 0.1)
      expect(j).toBeLessThan(b)
      expect(b).toBeLessThan(LURCH_S + 1)
    })
  })
  scenario('幅度先大後小，穩定後只剩細微的震動', ({ given, then, and }) => {
    given('開機後六秒', (w) => { w.on = watch(true, 6) })
    then('起轉途中罩口最大 8～20 公釐', (w) => { w.big = widest(w.on, MOUTH, 0.5, 2.4); expect(w.big).toBeGreaterThan(8); expect(w.big).toBeLessThan(20) })
    and('穩定後 2～6 公釐，不到起轉時的一半', (w) => {
      const calm = widest(w.on, MOUTH, 3.2, 5)
      expect(calm).toBeGreaterThan(2); expect(calm).toBeLessThan(6); expect(calm).toBeLessThan(w.big / 2)
    })
    and('罩子是硬的：接箍以下是一條直線', (w) => {
      const f = w.on[200].off as number[], a = Math.ceil(COLLAR * BENDS) + 1
      expect(f[a + 1] - f[a]).toBeCloseTo(f[BENDS] - f[BENDS - 1], 4)
    })
  })
  scenario('轉著的時候偶爾共振一下、叩一聲', ({ then, and }) => {
    then('一分鐘裡叩四到六聲，每次抖不到一秒多', () => {
      let n = 0, t = 0
      for (let k = 0; k < 60 * HZ; k++) { if (rattleKnock(k / HZ, (k + 1) / HZ)) n++; if (rattle(k / HZ) > 0.05) t++ }
      expect(n).toBeGreaterThanOrEqual(4); expect(n).toBeLessThanOrEqual(6); expect(t / HZ).toBeLessThan(n * 1.1)
    })
    and('剛到全速時不會馬上叩', () => { expect(rattleKnock(0, 2.5)).toBe(false); expect(RATTLE_EVERY).toBeGreaterThan(8) })
  })
  scenario('關機：慢慢停，最後晃兩下就不動了', ({ given, then, and }) => {
    given('全速轉著時關掉', (w) => { w.off = watch(false, SPIN_DOWN_S + SWING_S + 0.5) })
    then('停下後來回晃兩下，第二下比第一下小', (w) => {
      const after = w.off.filter((x: Seen[0]) => x.t > SPIN_DOWN_S + 0.02).map((x: Seen[0]) => x.off[MOUTH]) as number[]
      const ups: number[] = []
      for (let k = 1; k < after.length - 1; k++) if (after[k] > after[k - 1] && after[k] >= after[k + 1] && after[k] > 0.4) ups.push(after[k])
      expect(ups.length).toBe(2); expect(ups[0]).toBeGreaterThan(5); expect(ups[1]).toBeLessThan(ups[0] / 2)
    })
    and('之後完全不動，也不再算', (w) => { const e = w.off.at(-1); expect(hoodStirs(e.now)).toBe(false); expect(e.off.every((x: number) => x === 0)).toBe(true) })
  })
})

feature('客人坐在煙裡會扣一點評價，空氣乾淨不扣（第 1655 項）', () => {
  const visit = (smoke?: number, gripes: Visit['gripes'] = []): Visit => ({ id: 1, taste: 82, waited: 30, walkedOut: false, gripes, smoke })
  scenario('空氣乾淨、只有一點煙味，都不扣', ({ then, and }) => {
    then('完全乾淨不扣', () => { expect(satisfaction(visit(0))).toBe(satisfaction(visit())) })
    and('一點煙味（燒烤店本來就有）也不扣', () => { expect(satisfaction(visit(AIR_AT.hint))).toBe(satisfaction(visit())) })
  })
  scenario('越嗆扣越多，但有上限，比廁所髒或沒開燈輕', ({ then, and }) => {
    then('煙很重比有點煙扣得多', () => { expect(satisfaction(visit(0.8))).toBeLessThan(satisfaction(visit(0.4))) })
    and(`最嗆也只扣 ${SMOKE_COST} 分`, () => {
      expect(satisfaction(visit(1))).toBe(satisfaction(visit()) - SMOKE_COST)
      expect(smokeCost(5)).toBe(SMOKE_COST)
    })
    and('最多和廁所髒差不多，比關燈輕', () => { expect(SMOKE_COST).toBeLessThan(18) })
    and('店家星等少一點（最嗆的一整晚，最多少 0.3 顆星）', () => {
      const clean = rateShop([visit(0)]).stars!, thick = rateShop([visit(1)]).stars!
      expect(thick).toBeLessThan(clean)
      expect(clean - thick).toBeLessThanOrEqual(0.3)
    })
  })
  scenario('煙很重時客人的評論說「有點嗆」', ({ then, and }) => {
    then('坐在很嗆的店裡，又沒別的不滿，評論說煙', () => { expect(remarkOf(visit(0.8, ['smoke']))).toBe('smoke') })
    and('還有比煙更糟的事（蟑螂），說那件', () => { expect(remarkOf(visit(0.8, ['smoke', 'pest']))).toBe('pest') })
    and('煙比沒衛生紙更讓人不舒服時，說煙', () => { expect(remarkOf(visit(1, ['smoke', 'tissue']))).toBe('smoke') })
  })
  scenario('算的是客人坐著的這段時間的平均，走了就不再記', ({ given, when, then, and }) => {
    given('一位剛坐下的客人', (w) => { w.id = 9001 })
    when('前半段空氣乾淨，後半段很嗆', (w) => {
      for (let k = 0; k < 10; k++) sitInSmoke(w.id, 0)
      for (let k = 0; k < 10; k++) sitInSmoke(w.id, 0.8)
    })
    then('他記得的是一半：0.4', (w) => { expect(smokeSatIn(w.id)).toBeCloseTo(0.4, 9) })
    and('結帳後就不再記他', (w) => { smokeSatIn(w.id, true); expect(smokeSatIn(w.id)).toBe(0) })
  })
  scenario('煙一重，客人不會全部同時抱怨，每個人忍到的程度不同', ({ then, and }) => {
    then('每個人在「煙很重」到「很嗆」之間開口', () => {
      for (let id = 1; id < 200; id++) { expect(smokySaysAt(id)).toBeGreaterThanOrEqual(0.4); expect(smokySaysAt(id)).toBeLessThan(0.65) }
    })
    and('相鄰的客人開口的程度不一樣', () => { expect(Math.abs(smokySaysAt(1) - smokySaysAt(2))).toBeGreaterThan(0.05) })
    and('空氣只是有點煙味時，沒有人抱怨', () => { for (let id = 1; id < 200; id++) expect(smokySaysAt(id)).toBeGreaterThan(AIR_AT.smoky) })
  })
  scenario('客人頭上的表情也算進煙', ({ given, then }) => {
    given('吃得還不錯的客人', (w) => { w.m = { walkedOut: false, taste: 70, waited: 20, fuming: 0, nextWait: 0 } })
    then('坐在很嗆的店裡，表情從笑臉變平', (w) => {
      expect(faceOf(w.m)).toBe('smile')
      expect(faceOf({ ...w.m, smoke: 1 })).toBe('flat')
      expect(satisfiedNow({ ...w.m, smoke: 1 })).toBeCloseTo(satisfaction({ id: 1, taste: 70, waited: 20, walkedOut: false, gripes: [], smoke: 1 }), 6)
    })
  })
})

feature('抽油煙機開著才算電費（第 1655 項）', () => {
  const shutShop: Conditions = { open: false, lights: false, fire: false, music: false, freezerSet: -20, freezerOpen: false, fridgeOpen: false }
  const hood = LOADS.find((l) => l.id === 'hood')!
  scenario('排煙機照自己的開關耗電，不是生火就算', ({ then, and }) => {
    then('開著才耗電', () => { expect(drawOf(hood, { ...shutShop, hood: true })).toBe(hood.watts) })
    and('生著火但沒開，不耗電', () => { expect(drawOf(hood, { ...shutShop, fire: true, open: true })).toBe(0) })
    and('一小時約 0.42 度', () => { expect(hood.watts).toBe(420) })
  })
})

feature('滑鼠指著抽油煙機時的標籤，與客人說的話（第 1655 項）', () => {
  scenario('標籤說它在不在轉、空氣怎麼樣、點一下會怎樣，三種語言', ({ then, and }) => {
    then('英文', () => {
      expect(tipIn('抽油煙機', 'en')).toBe('Extractor hood')
      expect(tipIn('運轉中・空氣清新｜點一下關閉（開著會計電費）', 'en')).toBe('Running · Air clean｜Click to switch off (metered while on)')
      expect(tipIn('停著・很嗆｜點一下開啟（把燒烤的煙抽走）', 'en')).toBe('Off · Thick with smoke｜Click to switch on (draws the smoke out)')
    })
    and('日文', () => {
      expect(tipIn('停著・煙很重｜點一下開啟（把燒烤的煙抽走）', 'ja')).toBe('止まっている・煙たい｜クリックで回す（焼き物の煙を吸い出す）')
      expect(tipIn('運轉中・有點煙味｜點一下關閉（開著會計電費）', 'ja')).toBe('運転中・少し煙のにおい｜クリックで止める（回す間は電気代）')
    })
  })
  scenario('嗆的時候客人說的話，三種語言都有，不同客人說法不同', ({ then }) => {
    then('每種語言都有幾種說法', () => {
      for (const lang of ['zh', 'ja', 'en'] as const) {
        const said = new Set(Array.from({ length: 12 }, (_, id) => LINES[lang].smoky(id)))
        expect(said.size).toBeGreaterThan(1)
        for (const line of said) expect(line.length).toBeGreaterThan(3)
      }
    })
  })
  scenario('「抽油煙機沒開嗎？」只在它真的停著的時候才問（第 1836 項）', ({ then, and }) => {
    const all = (lang: 'zh' | 'ja' | 'en', hood: boolean) => new Set(Array.from({ length: 24 }, (_, id) => LINES[lang].smoky(id, hood)))
    const asks = { zh: /抽油煙機/, ja: /換気扇/, en: /extractor/i }
    then('停著：有人會問', () => { for (const lang of ['zh', 'ja', 'en'] as const) expect([...all(lang, false)].some((l) => asks[lang].test(l))).toBe(true) })
    and('剛打開、煙還沒散完：說別的，不會問它開了沒', () => {
      for (const lang of ['zh', 'ja', 'en'] as const) { expect([...all(lang, true)].some((l) => asks[lang].test(l))).toBe(false); expect(all(lang, true).size).toBe(3) }
    })
  })
})
