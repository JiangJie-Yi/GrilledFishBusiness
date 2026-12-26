import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { comesIn, exitSignLit, indoorShare, LIGHTS_DEFAULT, lampGlow, lanternsLit, lightOn, patienceIn, readLights, roomDim, roomMood, keyLightFrom, shadowDepth, shadowSoft, keyUnderRain, studioLight, yardLight, switchLights, unlitShade, writeLights } from '@/game/world/roomLights'

feature('牆上的電燈開關', () => {
  scenario('一開店燈是開著的', ({ given, then }) => {
    given('什麼都還沒按過', (w) => { w.s = readLights(null) })
    then('燈開著', (w) => { expect(w.s.on).toBe(true); expect(LIGHTS_DEFAULT.on).toBe(true) })
  })

  scenario('按一下開關燈就關，再按一下又開', ({ given, when, then, and }) => {
    given('燈開著', (w) => { w.s = { ...LIGHTS_DEFAULT, on: true } })
    when('按一下開關', (w) => { w.s = switchLights(w.s) })
    then('燈關了', (w) => { expect(w.s.on).toBe(false) })
    and('再按一下又開', (w) => { expect(switchLights(w.s).on).toBe(true) })
  })

  scenario('玄關的電燈開關只關店裡的燈：逃生出口燈是緊急照明，一直亮', ({ given, when, then, and }) => {
    given('所有的燈都開著', (w) => { w.s = readLights(null) })
    when('按玄關的店內電燈開關', (w) => { w.s = switchLights(w.s, 'room') })
    then('店裡的燈關了', (w) => { expect(lightOn(w.s, 'room')).toBe(false) })
    and('門口的燈籠、男廁、女廁的燈都還開著', (w) => { for (const c of ['door', 'wcM', 'wcF'] as const) expect(lightOn(w.s, c)).toBe(true) })
    and('逃生出口燈還亮著', (w) => { expect(exitSignLit(w.s)).toBe(true) })
  })

  scenario('玄關的另一個開關只熄門口的燈籠', ({ given, when, then, and }) => {
    given('所有的燈都開著', (w) => { w.s = readLights(null) })
    when('按門口燈籠的開關', (w) => { w.s = switchLights(w.s, 'door') })
    then('燈籠熄了', (w) => { expect(lightOn(w.s, 'door')).toBe(false) })
    and('店裡的燈還開著', (w) => { expect(lightOn(w.s, 'room')).toBe(true) })
    and('再按一下燈籠又亮', (w) => { expect(lightOn(switchLights(w.s, 'door'), 'door')).toBe(true) })
  })

  scenario('男廁、女廁門旁各一個開關，各開各的燈', ({ given, when, then, and }) => {
    given('所有的燈都開著', (w) => { w.s = readLights(null) })
    when('按男廁門旁的開關', (w) => { w.s = switchLights(w.s, 'wcM') })
    then('男廁的燈關了，女廁的還開著', (w) => { expect(lightOn(w.s, 'wcM')).toBe(false); expect(lightOn(w.s, 'wcF')).toBe(true) })
    when('再按女廁門旁的開關', (w) => { w.s = switchLights(w.s, 'wcF') })
    then('兩間都關了', (w) => { expect(lightOn(w.s, 'wcM')).toBe(false); expect(lightOn(w.s, 'wcF')).toBe(false) })
    and('店裡的燈不受影響', (w) => { expect(lightOn(w.s, 'room')).toBe(true) })
  })

  scenario('四個開關全關，逃生出口燈還是亮的', ({ given, when, then }) => {
    given('所有的燈都開著', (w) => { w.s = readLights(null) })
    when('四個開關都按一下', (w) => { for (const c of ['room', 'door', 'wcM', 'wcF'] as const) w.s = switchLights(w.s, c) })
    then('逃生出口燈亮著', (w) => { expect(exitSignLit(w.s)).toBe(true) })
  })

  scenario('只記得店內電燈的舊存檔：其他的燈當作開著', ({ given, then, and }) => {
    given('瀏覽器裡存的是以前的格式（店內關燈）', (w) => { w.s = readLights('{"on":false}') })
    then('店內的燈是關的', (w) => { expect(lightOn(w.s, 'room')).toBe(false) })
    and('門口的燈籠與兩間廁所的燈是開的', (w) => { for (const c of ['door', 'wcM', 'wcF'] as const) expect(lightOn(w.s, c)).toBe(true) })
  })

  scenario('四個開關存起來再讀回來都一樣', ({ given, then }) => {
    given('燈籠與女廁的燈關著', (w) => { w.s = switchLights(switchLights(readLights(null), 'door'), 'wcF') })
    then('讀回來一樣', (w) => { expect(readLights(writeLights(w.s))).toEqual(w.s) })
  })

  scenario('儲藏室的鎢絲燈泡用拉線開關，只管它自己（第 729 項）', ({ given, when, then, and }) => {
    given('所有的燈都開著', (w) => { w.s = readLights(null) })
    then('儲藏室的燈一開始是亮的', (w) => { expect(lightOn(w.s, 'store')).toBe(true) })
    when('拉一下儲藏室的拉線', (w) => { w.s = switchLights(w.s, 'store') })
    then('儲藏室的燈關了', (w) => { expect(lightOn(w.s, 'store')).toBe(false) })
    and('店裡、門口燈籠、兩間廁所的燈都還開著', (w) => { for (const c of ['room', 'door', 'wcM', 'wcF'] as const) expect(lightOn(w.s, c)).toBe(true) })
    and('按玄關的店內電燈開關動不到它', (w) => { expect(lightOn(switchLights(w.s, 'room'), 'store')).toBe(false) })
    and('再拉一下又亮', (w) => { expect(lightOn(switchLights(w.s, 'store'), 'store')).toBe(true) })
  })

  scenario('以前的存檔沒有儲藏室的燈：當作亮著，其他照存的', ({ given, then, and }) => {
    given('四個開關的舊存檔（店內關著、女廁關著）', (w) => { w.s = readLights('{"on":false,"door":true,"wc":{"m":true,"f":false}}') })
    then('儲藏室的燈亮著', (w) => { expect(lightOn(w.s, 'store')).toBe(true) })
    and('店內與女廁的燈照存的關著', (w) => { expect(lightOn(w.s, 'room')).toBe(false); expect(lightOn(w.s, 'wcF')).toBe(false) })
    and('拉線關掉以後存起來再讀回來還是關的', (w) => { expect(lightOn(readLights(writeLights(switchLights(w.s, 'store'))), 'store')).toBe(false) })
  })

  scenario('行燈有自己的開關，跟店內電燈各管各的（第 1231 項）', ({ given, when, then, and }) => {
    given('所有的燈都開著', (w) => { w.s = readLights(null) })
    then('行燈一開始是亮的', (w) => { expect(lightOn(w.s, 'andon')).toBe(true) })
    when('按玄關的店內電燈開關', (w) => { w.s = switchLights(w.s, 'room') })
    then('店內的燈關了，行燈還亮著', (w) => { expect(lightOn(w.s, 'room')).toBe(false); expect(lightOn(w.s, 'andon')).toBe(true) })
    when('點一下行燈', (w) => { w.s = switchLights(w.s, 'andon') })
    then('行燈熄了', (w) => { expect(lightOn(w.s, 'andon')).toBe(false) })
    and('再開店內電燈，行燈還是熄的', (w) => { const s = switchLights(w.s, 'room'); expect(lightOn(s, 'room')).toBe(true); expect(lightOn(s, 'andon')).toBe(false) })
    and('存起來再讀回來一樣', (w) => { expect(readLights(writeLights(w.s))).toEqual(w.s) })
  })

  scenario('以前的存檔沒有行燈：當作亮著，其他照存的', ({ given, then, and }) => {
    given('第 1231 項以前的存檔（店內關著、儲藏室關著）', (w) => { w.s = readLights('{"on":false,"door":true,"wc":{"m":true,"f":true},"store":false}') })
    then('行燈亮著', (w) => { expect(lightOn(w.s, 'andon')).toBe(true) })
    and('店內與儲藏室照存的關著', (w) => { expect(lightOn(w.s, 'room')).toBe(false); expect(lightOn(w.s, 'store')).toBe(false) })
  })

  scenario('關燈時吊燈不發光，開燈就亮', ({ given, then, and }) => {
    given('開燈與關燈', () => {})
    then('關燈時不發光', () => { expect(lampGlow(false)).toBe(0) })
    and('開燈時照它本來的亮度', () => { expect(lampGlow(true)).toBe(1) })
  })

  scenario('關燈時店裡變暗，晚上關燈比白天關燈暗得多', ({ given, then, and }) => {
    given('四種情形', (w) => { w.dayOn = roomDim(true, false); w.dayOff = roomDim(false, false); w.nightOn = roomDim(true, true); w.nightOff = roomDim(false, true) })
    then('開燈時照原本的亮度', (w) => { expect(w.dayOn).toBe(1); expect(w.nightOn).toBe(1) })
    and('關燈就變暗', (w) => { expect(w.dayOff).toBeLessThan(1); expect(w.nightOff).toBeLessThan(1) })
    and('白天還有窗外的天光，晚上關燈暗得多', (w) => { expect(w.nightOff).toBeLessThan(w.dayOff) })
  })

  scenario('開關的狀態記在瀏覽器裡，下次打開還是一樣', ({ given, when, then, and }) => {
    given('燈關著', (w) => { w.s = { on: false } })
    when('存起來再讀回來', (w) => { w.back = readLights(writeLights(w.s)) })
    then('還是關著', (w) => { expect(w.back.on).toBe(false) })
    and('存的東西壞掉時就當作開著', () => { expect(readLights('{oops').on).toBe(true); expect(readLights('{"on":"yes"}').on).toBe(true) })
  })

  scenario('晚上關燈，店裡一片黑：客人不進來，在座的抱怨後很快就走', ({ given, then, and }) => {
    given('晚上、燈關著', (w) => { w.m = roomMood(false, true) })
    then('店裡是黑的', (w) => { expect(w.m).toBe('dark') })
    and('沒有新客人進來（看起來像打烊了）', (w) => { expect(comesIn(w.m)).toBe(false) })
    and('在座的客人耐心少很多', (w) => { expect(patienceIn(w.m)).toBeLessThan(0.5) })
  })

  scenario('白天關燈只是暗一點：客人照樣進來，耐心少一點', ({ given, then, and }) => {
    given('白天、燈關著', (w) => { w.m = roomMood(false, false) })
    then('店裡有點暗', (w) => { expect(w.m).toBe('dim') })
    and('客人照樣進來', (w) => { expect(comesIn(w.m)).toBe(true) })
    and('耐心少一點，但沒有晚上那麼少', (w) => { expect(patienceIn(w.m)).toBeLessThan(1); expect(patienceIn(w.m)).toBeGreaterThan(patienceIn('dark')) })
  })

  scenario('開著燈一切照舊', ({ given, then, and }) => {
    given('燈開著，白天或晚上', (w) => { w.day = roomMood(true, false); w.night = roomMood(true, true) })
    then('店裡是亮的', (w) => { expect(w.day).toBe('lit'); expect(w.night).toBe('lit') })
    and('客人進來、耐心照常', (w) => { expect(comesIn(w.day)).toBe(true); expect(patienceIn(w.night)).toBe(1) })
  })

  scenario('金屬反射的亮度跟著店裡的光：晚上關燈幾乎不反光', ({ given, then, and }) => {
    given('四種情形', (w) => { w.k = [studioLight(true, false), studioLight(true, true), studioLight(false, false), studioLight(false, true)] })
    then('白天開燈照原本的反光', (w) => { expect(w.k[0]).toBe(1) })
    and('晚上比白天暗，關燈更暗', (w) => { expect(w.k[1]).toBeLessThan(1); expect(w.k[2]).toBeLessThan(1); expect(w.k[3]).toBeLessThan(w.k[1]); expect(w.k[3]).toBeLessThan(w.k[2]) })
    and('晚上關燈只剩一點點', (w) => { expect(w.k[3]).toBeLessThan(0.2) })
    // (item 1944: the food waste's iron bin out front, by the shop's lamps, shone in the night street)
    and('擺在門外的鐵器映的是天光：白天照原本的，晚上暗下來，跟店裡的燈開不開無關', () => {
      expect(yardLight(false)).toBe(1)
      expect(yardLight(true)).toBeLessThan(0.5 * studioLight(true, true))
    })
  })

  // (item 378, the owner's 「白天的陰影感要明確」: the day's shadows were faint and wide-blurred, straight under what cast them; item 706, the
  // owner's 「門口有陰影我可以接受，但是內能否白天不要有硬陰影」: made deep and clear-edged, inside they read hard; item 1338: the sun's and the
  // moon's shadows fall out of doors only (scene/render/indoorSun, item 721), so the shop's switch has nothing to do with them)
  scenario('白天的影子看得出來，但不要硬邊：柔和、不全黑；店內的開關不改變日光、月光的影子', ({ given, then, and }) => {
    given('白天與晚上', (w) => { w.d = [shadowDepth(false), shadowDepth(true)] })
    then('白天的影子看得出來（比以前的平光 0.5 深），但不是七成以上的深黑', (w) => { expect(w.d[0]).toBeGreaterThan(0.5); expect(w.d[0]).toBeLessThan(0.7) })
    and('晚上的月影淡淡的，比白天淺', (w) => { expect(w.d[1]).toBeLessThan(w.d[0]); expect(w.d[1]).toBeGreaterThan(0) })
    and('白天影子的邊緣糊開得寬（十格以上），沒有一刀切的硬邊；晚上只糊一點', () => { expect(shadowSoft(false)).toBeGreaterThanOrEqual(10); expect(shadowSoft(true)).toBeLessThan(shadowSoft(false)) })
  })

  // (item 1338, the owner's 「店內光源不夠精準」, two shots of the shop by night, the lamps on and off: the shop's switch put the moon out over the
  // street and the eaves as well, and the room's light was all one share whatever it was)
  scenario('店內的開關只管店內的光：晚上關燈，店內的月光補光跟著暗；白天從窗照進來的陽光不受開關影響', ({ then, and }) => {
    then('開著燈：店內的光都在，白天晚上都是', () => { expect(indoorShare(true, true)).toEqual({ sun: 1, sky: 1, win: 1 }); expect(indoorShare(true, false)).toEqual({ sun: 1, sky: 1, win: 1 }) })
    and('晚上關燈：店內的月光補光與天光一起暗到跟房間一樣，窗邊、門口也一樣暗（不會因為靠窗又亮回來）', () => {
      const s = indoorShare(false, true)
      expect(s.sun).toBe(roomDim(false, true)); expect(s.sky).toBe(roomDim(false, true)); expect(s.sun).toBeLessThan(0.5); expect(s.win).toBe(s.sun)
    })
    and('白天關燈：陽光照舊，窗邊照進來的日光也照舊，只有離窗遠的天光補光少一點，店裡不會暗下來', () => {
      const s = indoorShare(false, false)
      expect(s.sun).toBe(1); expect(s.win).toBe(1); expect(s.sky).toBe(roomDim(false, false)); expect(s.sky).toBeLessThan(1); expect(s.sky).toBeGreaterThan(0.5)
    })
  })

  scenario('白天的太陽從圓窗那一側高高地斜照進來，影子投到旁邊的地板上', ({ given, then, and }) => {
    given('圓窗朝外的方向', (w) => { w.window = [0.6, -0.8] as [number, number] })
    then('白天的光從窗那一側來，高高的（五、六十度），不是正上方', (w) => {
      const [x, y, z] = keyLightFrom('day', w.window)
      expect(Math.hypot(x, y, z)).toBeCloseTo(1, 5)
      expect(y).toBeGreaterThan(0.7)
      expect(y).toBeLessThan(0.9)
      expect(x * w.window[0] + z * w.window[1]).toBeGreaterThan(0.4)
    })
    and('找不到窗時，從正上方', () => { expect(keyLightFrom('day', null)).toEqual([0, 1, 0]) })
    and('晚上的月光從圓窗外的高處斜斜照進來', (w) => {
      const [x, y, z] = keyLightFrom('night', w.window)
      expect(Math.hypot(x, y, z)).toBeCloseTo(1, 5)
      expect(y).toBeGreaterThan(0.8)
      expect(x * w.window[0] + z * w.window[1]).toBeGreaterThan(0.1)
    })
  })

  scenario('黃昏的夕陽從圓窗外低低地斜照進來，比月光低', ({ given, then, and }) => {
    given('圓窗朝外的方向', (w) => { w.window = [0.6, -0.8] as [number, number] })
    then('從窗的那一側照進來', (w) => {
      const [x, y, z] = keyLightFrom('dusk', w.window)
      expect(Math.hypot(x, y, z)).toBeCloseTo(1, 5)
      expect(x * w.window[0] + z * w.window[1]).toBeGreaterThan(0.6)
    })
    and('比月光低，但不是貼地的（店裡還照得到）', (w) => {
      const y = keyLightFrom('dusk', w.window)[1]
      expect(y).toBeLessThan(keyLightFrom('night', w.window)[1] - 0.2)
      expect(y).toBeGreaterThan(0.35)
    })
  })

  scenario('清晨的光從圓窗的另一邊斜斜照進來', ({ given, then, and }) => {
    given('圓窗朝外的方向', (w) => { w.window = [0.6, -0.8] as [number, number] })
    then('從窗的對面來', (w) => {
      const [x, y, z] = keyLightFrom('dawn', w.window)
      expect(Math.hypot(x, y, z)).toBeCloseTo(1, 5)
      expect(x * w.window[0] + z * w.window[1]).toBeLessThan(-0.4)
    })
    and('比正午低、比夕陽高一點', (w) => {
      const y = keyLightFrom('dawn', w.window)[1]
      expect(y).toBeLessThan(0.9)
      expect(y).toBeGreaterThan(keyLightFrom('dusk', w.window)[1])
    })
    and('找不到窗時，清晨與黃昏也是從正上方', () => {
      expect(keyLightFrom('dawn', null)).toEqual([0, 1, 0])
      expect(keyLightFrom('dusk', null)).toEqual([0, 1, 0])
    })
  })

  scenario('門口燈籠開店時點亮，開始收店（最後點餐）就熄滅，還沒開店時不亮', ({ then, and }) => {
    then('營業中亮著', () => { expect(lanternsLit(true, false)).toBe(true) })
    and('按了閉店、開始收店（最後點餐）就熄掉', () => { expect(lanternsLit(true, true)).toBe(false) })
    and('打烊之後、還沒開店時不亮', () => { expect(lanternsLit(false, false)).toBe(false) })
  })

  scenario('關了的燈是灰白的紙與玻璃，不再是點亮時的黃', ({ given, then, and }) => {
    given('白天與晚上熄了燈的燈罩', (w) => { w.day = rgbOf(unlitShade(false)); w.night = rgbOf(unlitShade(true)) })
    then('紅綠藍幾乎一樣：灰白，不偏黃', (w) => {
      for (const c of [w.day, w.night]) { expect(Math.max(...c) - Math.min(...c)).toBeLessThan(0.05); expect(c[0] - c[2]).toBeLessThan(0.03) }
    })
    and('白天看得出是白紙，晚上暗下來，但還看得到', (w) => { expect(w.day[0]).toBeGreaterThan(0.7); expect(w.night[0]).toBeLessThan(w.day[0]); expect(w.night[0]).toBeGreaterThan(0.15) })
  })
})

feature('下雨時影子變淡變柔（第 834 項）', () => {
  scenario('雨越大，太陽的影子越淡、邊越柔，光也弱一點；雨停回到原樣', ({ then, and }) => {
    then('白天：沒下雨跟原本一樣', () => { expect(shadowDepth(false, 0)).toBe(shadowDepth(false)); expect(shadowSoft(false, 0)).toBe(shadowSoft(false)) })
    and('大雨時影子淡到一半以下、邊更柔', () => { expect(shadowDepth(false, 1)).toBeLessThan(shadowDepth(false) * 0.5); expect(shadowSoft(false, 1)).toBeGreaterThan(shadowSoft(false)) })
    and('雨越大越淡（一路變，不跳）', () => { expect(shadowDepth(false, 0.5)).toBeLessThan(shadowDepth(false, 0.2)); expect(shadowDepth(false, 0.5)).toBeGreaterThan(shadowDepth(false, 0.9)) })
    and('太陽光雨中弱一點，但不會全暗', () => { expect(keyUnderRain(0)).toBe(1); expect(keyUnderRain(1)).toBeGreaterThan(0.5); expect(keyUnderRain(1)).toBeLessThan(1) })
  })
})
/** a colour's red, green and blue, 0 to 1 */
const rgbOf = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
