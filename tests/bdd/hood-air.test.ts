import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { AIR_AT, airSettles, airWord, readAir, sitInSmoke, smokeOf, smokeSatIn, smokySaysAt, stepAir, writeAir, type AirIn } from '@/game/world/air'
import { buzzHz, shakeOf, shakePhases, spinLook, spinStep, SPIN_DOWN_S, SPIN_UP_S } from '@/game/kitchen/hood'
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

feature('抽油煙機打開時一直抖動（第 1655 項）', () => {
  scenario('點一下打開：約 0.6 秒轉到全速；關掉：約 1 秒停下', ({ given, then, and }) => {
    given('停著的抽油煙機', (w) => { w.spin = 0 })
    then('打開 0.3 秒，轉到一半左右', (w) => { const s = spinStep(w.spin, true, 0.3); expect(s).toBeGreaterThan(0.3); expect(s).toBeLessThan(0.7) })
    and(`打開 ${SPIN_UP_S} 秒，全速`, (w) => { w.spin = spinStep(w.spin, true, SPIN_UP_S); expect(w.spin).toBe(1) })
    and(`關掉 ${SPIN_DOWN_S} 秒，停了`, (w) => { expect(spinStep(w.spin, false, SPIN_DOWN_S - 0.01)).toBeGreaterThan(0); expect(spinStep(w.spin, false, SPIN_DOWN_S)).toBe(0) })
    and('慢慢起步、慢慢停（看起來的轉速是緩動的）', () => { expect(spinLook(0.2)).toBeLessThan(0.2); expect(spinLook(0.8)).toBeGreaterThan(0.8) })
  })
  scenario('全速時抖得很快、只有幾公釐；停著不動', ({ given, when, then, and }) => {
    given('掛在天花板下 1.13 公尺的抽油煙罩', (w) => { w.arm = 1.13 })
    when('全速轉 3 秒，每 1/240 秒看一次罩口偏了多少', (w) => {
      const ph = { buzz: 0, sway: 0 }, o = { x: 0, z: 0 }, xs: number[] = []
      for (let k = 0; k < 720; k++) { shakePhases(ph, 1, 1 / 240); shakeOf(o, ph, 1, -1); xs.push(o.x) }
      w.xs = xs
      w.max = Math.max(...xs.map(Math.abs)) * w.arm
    })
    then('最多幾公釐（3～8 公釐：研製視角裡抖一兩個像素，看得出來）', (w) => { expect(w.max).toBeLessThan(0.008); expect(w.max).toBeGreaterThan(0.003) })
    and('嗡嗡的抖動一秒 20～30 下', () => { expect(buzzHz(1)).toBeGreaterThanOrEqual(20); expect(buzzHz(1)).toBeLessThanOrEqual(30) })
    and('剛起步時抖得比較慢', () => { expect(buzzHz(0.1)).toBeLessThan(buzzHz(1) / 2) })
    and('停著、也早就不再晃，完全不動', () => {
      const o = shakeOf({ x: 1, z: 1 }, { buzz: 1.2, sway: 0.4 }, 0, 5)
      expect(Math.abs(o.x) + Math.abs(o.z)).toBe(0)
    })
  })
  scenario('一打開馬達一頓，晃一下就停；關掉時也頓一下但比較小', ({ given, then, and }) => {
    given('剛按下開關', (w) => { w.at = (t: number, cut = false) => Math.abs(shakeOf({ x: 0, z: 0 }, { buzz: 0, sway: 0 }, 0, t, cut).x) })
    then('那一頓約 6 公釐（不到 9），很快就沒了', (w) => {
      const peak = Math.max(...Array.from({ length: 40 }, (_, k) => w.at(k / 400))) * 1.13
      expect(peak).toBeGreaterThan(0.005); expect(peak).toBeLessThan(0.009)
      expect(w.at(1.2)).toBeLessThan(1e-5)
    })
    and('關掉時的那一頓比較小', (w) => {
      const on = Math.max(...Array.from({ length: 40 }, (_, k) => w.at(k / 400))), off = Math.max(...Array.from({ length: 40 }, (_, k) => w.at(k / 400, true)))
      expect(off).toBeLessThan(on)
    })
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
