import { afterAll, beforeAll, expect, vi } from 'vitest'
import * as THREE from 'three'
import { feature, scenario } from './bdd'

// (item 2028: the kitchen's half of a dish tried out (roasting/trialKitchen), looked at every 0.3 s as Roasting does, whoever's to do something about it never coming: it goes on or is let go of all the
// same, none of them left stood there for ever. The owner's model isn't made here, only what he's told by)
vi.mock('@/shops/grill/staff/Boss', () => ({ BOSS_TASTE: { at: null, arrived: false, since: 0, brought: false, chewing: false, mouth: { s: 9, feel: 'tender', heard: 0 }, lift: 0, verdict: null } }))
vi.mock('@/shops/grill/sounds/chewSound', () => ({ tasteHeard: () => {} }))
const K = await import('@/shops/grill/roasting/trialKitchen')
const { TRIAL, trialAsk, trialAt } = await import('@/shops/grill/kitchen/trial')
const { CHEF_TRIP } = await import('@/shops/grill/roasting/crew')
const { FETCHER, OWNER_OUT, SEEN } = await import('@/shops/grill/bar')
const { ON_DUTY } = await import('@/game/world/shopState')
const { BOSS_TASTE } = await import('@/shops/grill/staff/Boss')

const LOOK = 0.3
type Go = { steps: string[]; s: number }
/** looked at till it's all over, or `most` seconds of it: what the talk's line says on the way */
function goes(each: (t: number) => void = () => {}, most = 400, open: (t: number) => boolean = () => false, tied: (t: number) => boolean = () => false): Go {
  const steps: string[] = []
  let t = 0
  for (; t < most && (TRIAL.now || TRIAL.line.length); t += LOOK) {
    vi.advanceTimersByTime(LOOK * 1000)
    SEEN.ms = CHEF_TRIP.seenAt = performance.now()
    // (as his own walk has it, each frame: busy on a trip of his, or `tied` to something else at his place)
    FETCHER.busy = CHEF_TRIP.phase !== 'idle' || tied(t)
    each(t)
    K.trialTick(LOOK, open(t))
    const x = TRIAL.now ?? TRIAL.line[0], s = x ? `${x.step}${x.hold ? ' ' + x.hold : ''}` : 'over'
    if (steps.at(-1) !== s) steps.push(s)
  }
  return { steps, s: t }
}
const fresh = (cookIn = true) => {
  Object.assign(TRIAL, { line: [], now: null, over: [], take: () => true, begun: 0, soonAt: -1e9, seenAt: -1e9, key: null, taken: false })
  Object.assign(BOSS_TASTE, { at: null, arrived: false, brought: false, verdict: null })
  CHEF_TRIP.phase = 'idle'
  FETCHER.id = 'cook'
  if (cookIn) ON_DUTY.in.set('cook', 900); else ON_DUTY.in.delete('cook')
}
const ask = (id: string, how: 'fire' | 'station') => trialAsk({ id, dabs: ['salt'], how, score: 80 })
/** his trip for it as CrewWalk has him on it, 3 s to each part */
const trip = () => { const way = ['toStore', 'taking', 'toBoard', 'prepping', 'idle'] as const; let k = 0, at = 0; return (t: number) => { if (TRIAL.now && t - at > 3 && k < 4) { CHEF_TRIP.phase = way[++k]; CHEF_TRIP.t = 9; at = t } } }

feature('二廚試做時任何一步卡住都有退路（第 2028 項）', () => {
  beforeAll(() => { vi.useFakeTimers({ toFake: ['performance', 'Date'] }) })
  afterAll(() => { vi.useRealTimers() })

  scenario('他不在店裡', ({ given, then, when, and }) => {
    given('二廚還沒上班，請他做薯條', () => { fresh(false); ask('Fries', 'station') })
    then('對話裡寫上班就做，不會自己做好', () => { expect(goes(undefined, 60).steps).toEqual(['wait in']); expect(TRIAL.over).toHaveLength(0) })
    when('他上班了', () => { ON_DUTY.in.set('cook', 900) })
    and('就做', () => { goes(); expect(TRIAL.over.map((x) => x.end)).toEqual(['made']) })
  })
  scenario('不上火的那幾道', ({ given, then, and }) => {
    given('薯條，沒有人能去炸鍋', () => { fresh(); ask('Fries', 'station') })
    then('一分鐘內照鐘一步一步做完，分數才出來', (w: { go?: Go }) => { w.go = goes(); expect(w.go.steps).toEqual(['fetch', 'wait', 'fetch', 'cut', 'cook', 'plate', 'serve', 'taste', 'over']); expect(w.go.s).toBeLessThan(60) })
    and('三廚一直忙別的：最多等他一分鐘，再照鐘做完', () => { fresh(); ask('Fries', 'station'); expect(goes(() => K.stationSoon()).s).toBeLessThan(100); expect(TRIAL.over.map((x) => x.end)).toEqual(['made']) })
    and('三廚做到一半被叫走：幾秒內收尾', () => {
      fresh(); ask('Fries', 'station')
      const go = goes((t) => { if (t > 1 && t < 9) { if (K.forStation()) K.stationTaken(); K.tryAtStation(TRIAL.now?.n ?? 0, 'cookStation', t, 24) } })
      expect(go.s).toBeLessThan(15); expect(TRIAL.over.map((x) => x.end)).toEqual(['made'])
    })
  })
  scenario('上火的那幾道', ({ given, then, when, and }) => {
    given('銀鱈，拿出來時庫存剛好沒了', () => { fresh(); ask('Gindara', 'fire') })
    then('說沒有料了，不會空手烤', () => { const go = trip(); goes((t) => { go(t); K.takeForTrial(() => false) }); expect(TRIAL.over.map((x) => x.end)).toEqual(['short']) })
    and('料拿了，砧板上卻沒有：收尾，不會一直等', () => { fresh(); ask('Gindara', 'fire'); const go = trip(); expect(goes((t) => { go(t); K.takeForTrial(() => true) }).s).toBeLessThan(30); expect(TRIAL.over).toHaveLength(1) })
    and('他還在擺作業台：不會說去拿料，擺好才去', () => {
      fresh(); ask('Gindara', 'fire')
      expect(goes(undefined, 20, undefined, () => true).steps).toEqual(['wait']); expect(goes(undefined, 1).steps).toEqual(['fetch'])
    })
    when('串好了，爐子有人用', () => {
      fresh(); ask('Gindara', 'fire')
      const go = trip()
      goes((t) => { go(t); K.takeForTrial(() => true); K.trialsPiece('p1', 'Gindara'); if (TRIAL.now?.step === 'fire') trialAt('fire', 'hearth') }, 600)
    })
    then('他等著，對話裡寫等你用完爐子，不會自己說好吃', () => { expect(TRIAL.now?.step).toBe('fire'); expect(TRIAL.now?.hold).toBe('hearth'); expect(TRIAL.over).toHaveLength(0) })
    and('爐子空了卻一直沒人來烤：兩分半內收尾', () => { trialAt('fire'); expect(goes().s).toBeLessThan(150); expect(TRIAL.over).toHaveLength(1) })
  })
  scenario('老闆不在火邊（出門採買、在門口搬貨）', ({ given, then, when, and }) => {
    given('老闆出門了，請二廚做玉子燒', () => { fresh(); Object.assign(OWNER_OUT, { on: true, by: 'market' }); ask('Tamagoyaki', 'station') })
    then('沒有人能嚐，先不做，對話裡寫等你回來', () => { expect(goes(undefined, 200).steps).toEqual(['wait owner']); expect(TRIAL.over).toHaveLength(0) })
    when('他回來了', () => { Object.assign(OWNER_OUT, { on: false, by: null }) })
    and('就做', () => { goes(); expect(TRIAL.over.map((x) => x.end)).toEqual(['made']) })
    and('要上火的先備料、串好，在砧板上等他，多久都不會自己說好吃', () => {
      fresh(); Object.assign(OWNER_OUT, { on: true, by: 'boxes' }); ask('Gindara', 'fire')
      const go = trip(), at = (t: number) => { go(t); K.takeForTrial(() => true); K.trialsPiece('p1', 'Gindara'); if (TRIAL.now?.step === 'fire') K.trialToFire(false) }
      expect(goes(at, 600).steps).toEqual(['fetch', 'cut', 'fire', 'fire owner']); expect(TRIAL.over).toHaveLength(0)
      Object.assign(OWNER_OUT, { on: false, by: null }); goes(at, 1); expect(TRIAL.now?.hold).toBeNull()
    })
  })
  scenario('料還沒拿到手就開店了', ({ given, then }) => {
    given('他正走去冷凍櫃拿銀鱈', () => { fresh(); ask('Gindara', 'fire'); goes(undefined, 2); expect(TRIAL.now?.step).toBe('fetch') })
    then('不會說沒有料了：排回第一個，收店後再做', () => {
      const go = goes(undefined, 3, () => true)
      expect(go.steps).toEqual(['wait shut']); expect(TRIAL.over).toHaveLength(0); expect(TRIAL.line).toHaveLength(1)
      CHEF_TRIP.phase = 'idle'; goes(undefined, 1); expect(TRIAL.now?.step).toBe('fetch')
    })
  })
  scenario('做到一半開店了', ({ given, then }) => {
    given('請他試三道', () => { fresh(); for (const id of ['Fries', 'Tamagoyaki', 'EggDropSoup']) ask(id, 'station') })
    then('手上那道收尾，剩下兩道收店後真的做', () => {
      const go = goes(undefined, 400, (t) => t > 20 && t < 60)
      expect(go.steps).toContain('wait shut'); expect(TRIAL.over.map((x) => x.end)).toEqual(['made', 'made', 'made'])
    })
  })
  scenario('端到老闆面前', ({ given, then, and }) => {
    given('端過去了', () => { fresh(); ask('Fries', 'station'); goes(undefined, 0.5); K.stationTaken() })
    then('老闆轉過來吃幾口，照那一分說好不好吃', () => {
      K.ownerTastes(0, new THREE.Vector3(1, 0, 1)); BOSS_TASTE.arrived = true
      let t = 0; while (!K.ownerTastes(0.1) && t < 60) t += 0.1
      expect(t).toBeLessThan(7); expect(BOSS_TASTE.verdict).toBe(80); expect(BOSS_TASTE.at).toBeNull(); expect(TRIAL.over.map((x) => x.end)).toEqual(['made'])
    })
    and('老闆走不開：等六秒就收，不會一直端著', () => {
      fresh(); ask('Fries', 'station'); goes(undefined, 0.5); K.stationTaken()
      K.ownerTastes(0, new THREE.Vector3(1, 0, 1))
      let t = 0; while (!K.ownerTastes(0.1) && t < 60) t += 0.1
      expect(t).toBeLessThan(7); expect(BOSS_TASTE.at).toBeNull(); expect(TRIAL.over).toHaveLength(1)
    })
  })
})
