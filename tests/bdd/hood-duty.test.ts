import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import {
  CORD_BACK_S, cordBack, cordSwing, HOOD_EMBERS, HOOD_FIRST_LAST, HOOD_FIRST_MOST, HOOD_OFF_LAST, HOOD_ON_AFTER, hoodByHand, hoodHolds, hoodJob, newHoodDuty, newPullPose, PULL, PULL_CLICK, PULL_D,
  PULL_LET, PULL_S, pullActs, pullPose, type HoodDuty, type HoodJob, type HoodNow,
} from '@/game/kitchen/hoodDuty'
import { actAt, stillActing } from '@/game/staff/acting'
import { CREW_MOTIONS } from '@/game/staff/crewMotions'
import { readAir, writeAir } from '@/game/world/air'
import { drawOf, LOADS } from '@/game/money/utilities'
import { OPEN_AT, CLOSE_AT } from '@/game/world/hours'
import { HOOD_ON_LINES } from '@/data/hoodLines'
import { tipIn } from '@/data/tipText'

// (item 1836, the owner's, 2026-12-22: 「烤魚專案再加一項比較小的 task：每當營業的時候，老闆會自己去開抽油煙機。」)
const FRAME = 1 / 60
/** the shop, its hood and its owner, run a frame at a time: he does what he's to as soon as he's free (his pull taking PULL_CLICK s to its
 * click), and what he did is written down (`did`: what, how long after the shop last opened or shut) */
type Shop = { d: HoodDuty; n: HoodNow; did: { job: HoodJob; t: number }[]; pulling: { job: HoodJob; t: number } | null }
const shopOf = (n: Partial<HoodNow> = {}): Shop => ({
  d: newHoodDuty(), n: { open: false, closing: false, hood: false, lit: false, used: false, free: true, minute: 16 * 60, out: false, pulling: false, ...n }, did: [], pulling: null })
function run(s: Shop, seconds: number) {
  for (let k = 0; k < Math.round(seconds / FRAME); k++) {
    s.n.minute += FRAME
    s.n.pulling = !!s.pulling
    const job = hoodJob(s.d, s.n, FRAME)
    if (job === 'late') { s.did.push({ job, t: s.d.t }); s.n.hood = false; s.pulling = null; continue }
    if (!s.pulling) { if (job && s.n.free) s.pulling = { job, t: 0 } } else {
      s.pulling.t += FRAME
      if (!job || !s.n.free) s.pulling = null
      else if (s.pulling.t >= PULL_CLICK) { s.did.push({ job, t: s.d.t }); s.n.hood = job === 'on'; s.pulling = null }
    }
  }
  return s
}
const jobs = (s: Shop) => s.did.map((x) => x.job)

feature('每當營業，老闆自己去開抽油煙機（第 1836 項）', () => {
  scenario('開店時抽油煙機停著：老闆跟大家打完招呼，就去把它打開', ({ given, when, then, and }) => {
    given('還沒開店、抽油煙機停著', (w) => { w.s = run(shopOf(), 3); expect(jobs(w.s)).toEqual([]) })
    when('開店了', (w) => { w.s.n.open = true })
    then('前四秒他先跟大家打招呼，還沒去', (w) => { run(w.s, 4); expect(w.s.n.hood).toBe(false); expect(w.s.pulling).toBe(null) })
    and('七秒內就打開了，只開這一次', (w) => { run(w.s, 3); expect(w.s.n.hood).toBe(true); run(w.s, 600); expect(jobs(w.s)).toEqual(['on']) })
  })
  scenario('一天一天過下去：每個營業日他都會開一次、收店後關一次', ({ given, when, then }) => {
    given('一間要開三天的店', (w) => { w.s = shopOf() })
    when('連續三天，開店、營業、收店，火在收店後半分鐘熄掉', (w) => {
      for (let day = 0; day < 3; day++) {
        w.s.n.open = true; w.s.n.lit = true
        run(w.s, 200)
        w.s.n.closing = true
        run(w.s, 10)
        w.s.n.open = false; w.s.n.closing = false; w.s.n.free = false
        run(w.s, 30)
        w.s.n.lit = false; w.s.n.free = true
        run(w.s, 60)
      }
    })
    then('開、關、開、關、開、關', (w) => { expect(jobs(w.s)).toEqual(['on', 'off', 'on', 'off', 'on', 'off']); expect(w.s.n.hood).toBe(false) })
  })
  scenario('已經開著就不用再開；玩家先開了，他也不會去拉', ({ given, when, then, and }) => {
    given('抽油煙機本來就開著的店', (w) => { w.s = run(shopOf({ hood: true }), 1) })
    when('開店', (w) => { w.s.n.open = true; run(w.s, 60) })
    then('他不用去', (w) => { expect(jobs(w.s)).toEqual([]) })
    and('另一間店剛開門兩秒，玩家自己點開：他也不去', (w) => {
      const s = run(shopOf(), 1)
      s.n.open = true
      run(s, 2)
      s.n.hood = true; hoodByHand(s.d)
      run(s, 60)
      expect(jobs(s)).toEqual([])
      w.s2 = s
    })
    and('他的手正要伸過去時玩家先開了：手收回來，不會再拉一次', () => {
      const s = run(shopOf(), 1)
      s.n.open = true
      run(s, HOOD_ON_AFTER + 0.3)
      expect(s.pulling).not.toBe(null)
      s.n.hood = true; hoodByHand(s.d)
      run(s, 5)
      expect(jobs(s)).toEqual([])
      expect(s.pulling).toBe(null)
    })
  })
  scenario('營業中玩家自己關掉：老闆不會又把它打開，到下一次開店才再開', ({ given, when, then, and }) => {
    given('老闆剛開好抽油煙機', (w) => { w.s = run(shopOf(), 1); w.s.n.open = true; run(w.s, 10); expect(w.s.n.hood).toBe(true) })
    when('玩家把它關掉', (w) => { w.s.n.hood = false; hoodByHand(w.s.d) })
    then('這一晚他都不再去動', (w) => { run(w.s, 900); expect(jobs(w.s)).toEqual(['on']) })
    and('收店後也沒有要關的', (w) => { w.s.n.open = false; run(w.s, 200); expect(jobs(w.s)).toEqual(['on']) })
    and('隔天開店，他又去開', (w) => { w.s.n.open = true; run(w.s, 10); expect(jobs(w.s)).toEqual(['on', 'on']) })
  })
  scenario('他不在位子上（睡覺、被拎走、出去忙）：回到位子才去開', ({ given, when, then, and }) => {
    given('開店時他還沒回到爐前', (w) => { w.s = run(shopOf({ free: false }), 1); w.s.n.open = true; run(w.s, 40); expect(jobs(w.s)).toEqual([]) })
    when('他回到爐前', (w) => { w.s.n.free = true; run(w.s, 3) })
    then('馬上就去開', (w) => { expect(jobs(w.s)).toEqual(['on']) })
    and('客人都走了、店員在收拾時才空下來，就不去開了', () => {
      const s = run(shopOf({ free: false }), 1)
      s.n.open = true
      run(s, 40)
      s.n.closing = true; s.n.free = true
      run(s, 40)
      expect(jobs(s)).toEqual([])
    })
  })
})

feature('抽油煙機開了，第一份才上火（第 1836 項）', () => {
  /** opened, how long till the kitchen may put the first food on the fire (s; -1: not within `most`) */
  const firstOn = (s: Shop, most: number) => {
    for (let t = 0; t < most; t += 0.1) { run(s, 0.1); if (!s.d.wait) return t }
    return -1
  }
  scenario('平常開店：他拉完繩子，廚房就可以上火，比第一位客人點菜早', ({ given, when, then, and }) => {
    given('還沒開店', (w) => { w.s = run(shopOf(), 1); expect(w.s.d.wait).toBe(false) })
    when('開店了', (w) => { w.s.n.open = true; run(w.s, 0.1) })
    then('抽油煙機還沒開，先不上火', (w) => { expect(w.s.d.wait).toBe(true) })
    and('不到九秒就可以上了，那時抽油煙機已經在轉', (w) => { const t = firstOn(w.s, 20); expect(t).toBeGreaterThan(4); expect(t).toBeLessThan(9); expect(w.s.n.hood).toBe(true) })
    and('整晚都不再擋', (w) => { for (let k = 0; k < 60; k++) { run(w.s, 5); expect(w.s.d.wait).toBe(false) } })
  })
  scenario('開店時他還在外面點石燈籠（或在洗米、還沒起床）：爐前沒有人，廚房等他回來開了才上火', ({ given, when, then, and }) => {
    given('閉店時他不在爐前，事情做到一半開店了', (w) => { w.s = run(shopOf({ out: true, free: false }), 3); w.s.n.open = true })
    when('過了四十五秒他還沒回來', (w) => { run(w.s, 45) })
    then('東西還在砧板上等', (w) => { expect(w.s.d.wait).toBe(true); expect(w.s.n.hood).toBe(false) })
    and('他一回到爐前就去開，三秒內可以上火', (w) => { w.s.n.out = false; w.s.n.free = true; const t = firstOn(w.s, 10); expect(t).toBeGreaterThan(0.5); expect(t).toBeLessThan(3); expect(w.s.n.hood).toBe(true) })
  })
  scenario(`他一直沒回到爐前：開店後最多等 ${HOOD_FIRST_LAST} 秒，不會整晚都沒東西上火`, ({ given, then, and }) => {
    given('開店時他在外面，之後都沒有回來', (w) => { w.s = run(shopOf({ out: true, free: false }), 1); w.s.n.open = true })
    then('時間到以前先等他', (w) => { run(w.s, HOOD_FIRST_LAST - 1); expect(w.s.d.wait).toBe(true) })
    and('時間到了廚房照樣開工', (w) => { run(w.s, 2); expect(w.s.d.wait).toBe(false); expect(w.s.n.hood).toBe(false) })
  })
  scenario(`等不到他（被玩家拎在手上…）：最多等 ${HOOD_FIRST_MOST} 秒，廚房照樣開工`, ({ given, then, and }) => {
    given('開店時他被拎在手上', (w) => { w.s = run(shopOf({ free: false }), 1); w.s.n.open = true })
    then('等到時間到就不等了', (w) => { run(w.s, HOOD_FIRST_MOST - 1); expect(w.s.d.wait).toBe(true); run(w.s, 2); expect(w.s.d.wait).toBe(false); expect(w.s.n.hood).toBe(false) })
    and('他回到爐前還是會去開', (w) => { w.s.n.free = true; run(w.s, 3); expect(jobs(w.s)).toEqual(['on']) })
  })
  scenario('玩家自己動過開關、本來就開著、或店在收了：都不用等', ({ then, and, but }) => {
    then('開店前就開著', () => { const s = run(shopOf({ hood: true }), 1); s.n.open = true; run(s, 0.1); expect(s.d.wait).toBe(false) })
    and('開店兩秒玩家自己打開', () => { const s = run(shopOf(), 1); s.n.open = true; run(s, 2); s.n.hood = true; hoodByHand(s.d); run(s, 0.1); expect(s.d.wait).toBe(false) })
    and('營業中玩家把它關掉：照常上火（煙會散在店裡）', () => { const s = run(shopOf(), 1); s.n.open = true; run(s, 60); s.n.hood = false; hoodByHand(s.d); run(s, 0.1); expect(s.d.wait).toBe(false) })
    and('最後的客人走了、店員在收拾', () => { const s = run(shopOf({ free: false }), 1); s.n.open = true; run(s, 5); s.n.closing = true; run(s, 0.1); expect(s.d.wait).toBe(false) })
    but('隔天開店，又從頭等起', () => { const s = run(shopOf({ free: false }), 1); s.n.open = true; run(s, 60); s.n.open = false; run(s, 60); s.n.open = true; run(s, 1); expect(s.d.wait).toBe(true) })
  })
})

feature('收店後火熄了，老闆把抽油煙機關掉（第 1836 項）', () => {
  const evening = (o: Partial<HoodNow> = {}) => {
    const s = run(shopOf(), 1)
    s.n.open = true; s.n.lit = true
    run(s, 60)
    s.n.open = false
    s.did.length = 0
    Object.assign(s.n, o)
    return s
  }
  scenario('火還亮著先不關，熄了才關；一直沒熄，他站一會兒也會關', ({ given, then, and }) => {
    given('剛收店，火還亮著，他先去收銀台收錢', (w) => { w.s = evening({ free: false }); run(w.s, 30); expect(jobs(w.s)).toEqual([]) })
    then('火熄了、他回到爐前，就關掉', (w) => { w.s.n.lit = false; w.s.n.free = true; run(w.s, 3); expect(jobs(w.s)).toEqual(['off']) })
    and(`火一直沒熄：他在爐前站 ${HOOD_EMBERS} 秒也去關`, () => {
      const s = evening()
      run(s, HOOD_EMBERS - 0.5)
      expect(jobs(s)).toEqual([])
      run(s, 3)
      expect(jobs(s)).toEqual(['off'])
    })
  })
  scenario('火上還有東西，或玩家正在爐前：先不關，也不拖住他', ({ given, then, and }) => {
    given('收店後玩家還在爐上試做', (w) => { w.s = evening({ used: true }); run(w.s, 300) })
    then('抽油煙機一直開著', (w) => { expect(w.s.n.hood).toBe(true); expect(jobs(w.s)).toEqual([]) })
    and('他要去睡覺就去，不用等', (w) => { expect(hoodHolds(w.s.d, w.s.n)).toBe(false) })
    and('玩家收手、火也熄了，他有空就關（人已經上樓了，就自己停）', (w) => {
      w.s.n.used = false; w.s.n.lit = false; w.s.n.free = false
      run(w.s, 1)
      expect(jobs(w.s)).toEqual(['late'])
      expect(w.s.n.hood).toBe(false)
    })
  })
  scenario('收店後玩家自己動過開關：就聽玩家的', ({ given, when, then, and }) => {
    given('剛收店，抽油煙機還在轉', (w) => { w.s = evening(); run(w.s, 1) })
    when('玩家關掉、又再打開（要自己試做）', (w) => { w.s.n.hood = false; hoodByHand(w.s.d); run(w.s, 1); w.s.n.hood = true; hoodByHand(w.s.d) })
    then('老闆整晚都不去關', (w) => { w.s.n.lit = false; run(w.s, 1000); expect(jobs(w.s)).toEqual([]); expect(w.s.n.hood).toBe(true) })
    and('也不會拖住他', (w) => { expect(hoodHolds(w.s.d, w.s.n)).toBe(false) })
  })
  scenario('關掉以前先不去睡、不上樓；關掉就能走，最久也只等一下', ({ given, then, and }) => {
    given('剛收店，抽油煙機還在轉', (w) => { w.s = evening({ free: false }); run(w.s, 1) })
    then('先等他關', (w) => { expect(hoodHolds(w.s.d, w.s.n)).toBe(true) })
    and('關好就能走', (w) => { w.s.n.free = true; w.s.n.lit = false; run(w.s, 3); expect(jobs(w.s)).toEqual(['off']); expect(hoodHolds(w.s.d, w.s.n)).toBe(false) })
    and(`一直沒空：${HOOD_OFF_LAST} 秒後它自己停，他也不用再等`, () => {
      const s = evening({ free: false })
      run(s, HOOD_OFF_LAST - 1)
      s.n.lit = false
      expect(hoodHolds(s.d, s.n)).toBe(true)
      run(s, 2)
      expect(jobs(s)).toEqual(['late'])
      expect(hoodHolds(s.d, s.n)).toBe(false)
    })
  })
  scenario('收店後馬上按「前往下一個營業日」：隔天開店前它已經停了，他照樣去開', ({ given, when, then }) => {
    given('剛收店，抽油煙機還在轉', (w) => { w.s = evening({ free: false }); run(w.s, 2) })
    when('時間跳到隔天，接著開店', (w) => { w.s.n.minute += 11 * 60; w.s.n.lit = false; run(w.s, 0.1); w.s.n.free = true; w.s.n.open = true; run(w.s, 10) })
    then('先停了，再由他打開', (w) => { expect(jobs(w.s)).toEqual(['late', 'on']) })
  })
})

feature('重新整理時的抽油煙機（第 1836 項）', () => {
  scenario('營業中開著的，重新整理後店是關的，它也停著；等開店老闆再開', ({ then, and }) => {
    then('營業中存的，讀回來知道是營業中開的', () => { expect(readAir(writeAir({ hood: true, shop: true }))).toEqual({ hood: true, shop: true }) })
    and('閉店時玩家自己開的，讀回來就是開著（和以前一樣）', () => { expect(readAir(writeAir({ hood: true, shop: false }))).toEqual({ hood: true }) })
    and('關著的，不管在什麼時候關的，讀回來就是關著', () => { expect(readAir(writeAir({ hood: false, shop: true }))).toEqual({ hood: false }) })
    and('以前存的（沒有記是不是營業中）照舊讀得到', () => { expect(readAir('{"hood":true}')).toEqual({ hood: true }) })
  })
})

feature('抽油煙機的電費：老闆開著才算（第 1836 項）', () => {
  scenario('他開店時打開、收店後關掉：一晚開著的時間，跟以前「火點著就算」一樣，電費總額不變', ({ given, when, then, and }) => {
    const s = shopOf(), hood = LOADS.find((l) => l.id === 'hood')!
    const night = (((CLOSE_AT - OPEN_AT) % 1440) + 1440) % 1440
    /** a stretch of the night (its minutes, the game's: a second of the scene's clock each), the power drawn over it by the switch, and as it was, by the fire */
    let bySwitch = 0, byFire = 0
    const pass = (minutes: number) => {
      for (let m = 0; m < minutes; m++) {
        run(s, 1)
        const c = { open: s.n.open, lights: true, fire: s.n.lit, music: false, freezerSet: -20, freezerOpen: false, fridgeOpen: false, hood: s.n.hood }
        bySwitch += (drawOf(hood, c) / 1000) / 60
        if (s.n.lit) byFire += (hood.watts / 1000) / 60
      }
    }
    given('照營業時間開一整晚', () => { s.n.lit = true; s.n.open = true; pass(night) })
    when('打烊，火半分鐘後熄，他把它關掉，之後一直到隔天下午', () => { s.n.open = false; pass(30); s.n.lit = false; pass(600) })
    then('一晚約 4 度，跟「火點著就算」差不到 5%', () => { expect(bySwitch).toBeGreaterThan(4); expect(bySwitch).toBeLessThan(4.7); expect(Math.abs(bySwitch / byFire - 1)).toBeLessThan(0.05) })
    and('關掉以後就不再算', () => { const was = bySwitch; pass(60); expect(bySwitch).toBe(was) })
  })
})

/** how much taller than he stands he is `t` s into his pull (item 2026: the staff's table's own motion, no more numbers of its own here) */
const tallAt = (t: number) => { const a = pullActs(t); return a ? -actAt(CREW_MOTIONS[a.id], a.t, stillActing()).squash * (a.amp ?? 1) : 0 }
feature('老闆拉繩的動作（第 1836 項）', () => {
  scenario('手伸上去握住，往下拉到底才切換，放手後看它轉起來，前後約兩秒', ({ given, then, and }) => {
    given('他的動作一格一格看', (w) => { w.at = (t: number) => ({ ...pullPose(t, newPullPose()) }) })
    then('一開始手在身側，沒握著繩子', (w) => { const p = w.at(0); expect(p.up).toBe(0); expect(p.drawn).toBe(0); expect(p.held).toBe(false) })
    and('伸到頂才握住，握住以後才往下拉', (w) => {
      for (let t = 0; t < PULL_S; t += 0.01) { const p = w.at(t); if (p.held || p.drawn > 0) expect(t).toBeGreaterThan(PULL.reach * 0.98); if (p.drawn > 0 && t < PULL_LET) expect(p.held).toBe(true) }
    })
    and('拉到底的那一刻切換', (w) => { expect(w.at(PULL_CLICK).drawn).toBeCloseTo(1, 6); expect(w.at(PULL_CLICK - 0.05).drawn).toBeLessThan(1) })
    and('放手以後手回到身側', (w) => { expect(w.at(PULL_LET + 0.001).held).toBe(false); expect(w.at(PULL_S).up).toBeCloseTo(0, 6); expect(w.at(PULL_S).done).toBe(true) })
    and('全程 1.6～2.4 秒', () => { expect(PULL_S).toBeGreaterThan(1.6); expect(PULL_S).toBeLessThan(2.4) })
  })
  scenario('動作是連著的：每一格都沒有跳', ({ given, then }) => {
    given('每 1/60 秒一格', (w) => { w.fr = Array.from({ length: Math.ceil(PULL_S * 60) + 2 }, (_, k) => ({ ...pullPose(k / 60, newPullPose()) })) })
    then('手、拉的長度、踮腳、轉身、抬頭，一格最多動一成多', (w) => {
      for (let k = 1; k < w.fr.length; k++) for (const key of ['up', 'drawn', 'turn', 'look'] as const) expect(Math.abs(w.fr[k][key] - w.fr[k - 1][key]), `${key} 第 ${k} 格`).toBeLessThan(0.17)
      for (let k = 1; k < w.fr.length; k++) expect(Math.abs(tallAt(k / 60) - tallAt((k - 1) / 60))).toBeLessThan(0.02)
    })
  })
  scenario('有預備、有踮腳、有往下沉：先微微一蹲，伸手時踮高，拉下時往下沉，最後站回原來的高度', ({ given, then, and }) => {
    given('每一刻他比平常高多少（動作表的「高處拿放」）', (w) => { w.tall = tallAt })
    then('先蹲一點', (w) => { expect(Math.min(...Array.from({ length: 20 }, (_, k) => w.tall((k / 20) * PULL.reach * 0.35)))).toBeLessThan(-0.01) })
    and('伸到頂時比平常高', (w) => { expect(w.tall(PULL.reach + PULL.grip * 0.5)).toBeGreaterThan(0.02) })
    and('拉到底時比平常低', (w) => { expect(w.tall(PULL_CLICK)).toBeLessThan(-0.01) })
    and('最後回到平常', (w) => { expect(w.tall(PULL_S)).toBeCloseTo(0, 6) })
  })
  scenario('繩子放開後彈回去，過一點再停，墜子晃幾下就停', ({ then, and }) => {
    then('一放手還在拉下的位置', () => { expect(cordBack(0)).toBeCloseTo(1, 6) })
    and('彈過頭一點點（往上）', () => { const least = Math.min(...Array.from({ length: 60 }, (_, k) => cordBack((k / 60) * CORD_BACK_S))); expect(least).toBeLessThan(-0.02); expect(least).toBeGreaterThan(-0.2) })
    and('彈完就停在原來的長度', () => { expect(cordBack(CORD_BACK_S)).toBeCloseTo(0, 6); expect(cordBack(5)).toBe(0) })
    and('墜子最多晃幾度，五秒內停', () => {
      const most = Math.max(...Array.from({ length: 300 }, (_, k) => Math.abs(cordSwing(k / 60))))
      expect(most).toBeGreaterThan(0.01); expect(most).toBeLessThan(0.09)
      expect(Math.abs(cordSwing(5))).toBeLessThan(0.0015)
    })
    and('往下拉的長度是一隻手的動作（7～14 公分）', () => { expect(PULL_D).toBeGreaterThanOrEqual(0.07); expect(PULL_D).toBeLessThanOrEqual(0.14) })
  })
})

feature('拉繩的標籤與老闆說的話，三種語言（第 1836 項）', () => {
  scenario('標籤的名稱三種語言都有', ({ then }) => {
    then('日文、英文', () => { expect(tipIn('抽油煙機的拉繩', 'ja')).toBe('換気扇の引きひも'); expect(tipIn('抽油煙機的拉繩', 'en')).toBe('Extractor hood cord') })
  })
  scenario('開好抽油煙機後說一句，三種語言一樣多句、不會太長', ({ then }) => {
    then('每種語言三句以上，一句話說得完', () => {
      expect(HOOD_ON_LINES.zh.length).toBeGreaterThanOrEqual(3)
      for (const lang of ['zh', 'ja', 'en'] as const) {
        expect(HOOD_ON_LINES[lang].length).toBe(HOOD_ON_LINES.zh.length)
        expect(new Set(HOOD_ON_LINES[lang]).size).toBe(HOOD_ON_LINES[lang].length)
        for (const line of HOOD_ON_LINES[lang]) { expect(line.length).toBeGreaterThan(5); expect(line.length).toBeLessThanOrEqual(lang === 'en' ? 62 : 30) }
      }
    })
  })
})
