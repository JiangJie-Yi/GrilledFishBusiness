import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { CALM_FROM } from '@/game/guests/calm'
import { CROSS_FUME, CRY_AT, faceAt, faceOf, FLAT_AT, FLAT_FUME, LOVE_AT, nextWaitShare, RAGE_FUME, satisfiedNow, SMILE_AT, type Face, type FaceIn } from '@/game/guests/guestFace'
import { satisfaction, starsOf, WAIT_GRIPE_AT, type Gripe } from '@/game/guests/reputation'
import { EAT_MINUTES, NEXT_WAIT } from '@/game/guests/stay'

/** one customer's visit as it stands: sat, nothing eaten, nothing the matter, unless told otherwise */
const visit = (o: Partial<FaceIn> = {}): FaceIn => ({ walkedOut: false, taste: null, waited: 0, fuming: 0, nextWait: 0, ...o })
/** fed a good dish (80, the kitchen's own) after a short wait, as most are */
const fed = (o: Partial<FaceIn> = {}) => visit({ taste: 80, waited: 60, ...o })
const gripes = (...g: Gripe[]) => new Set<Gripe>(g)

feature('客人頭上的臉：開心是笑臉、有點不開心是平的臉、等得不耐煩是皺眉的臉、吃得失望是含淚的臉（第 1560、1901 項：「客人不開心時，也會有生氣的臉，如果有點不開心臉是平的。」「除非很嚴重才有大怒或是大哭」）', () => {
  scenario('菜好吃、沒等多久、沒有不愉快：笑臉；吃到 80 分的菜是最開心的臉', ({ given, then, and }) => {
    const w = { good: null as Face | null, fine: null as Face | null }
    given('一位吃到 80 分、一位吃到 70 分的客人，都只等了一分鐘', () => { w.good = faceOf(fed()); w.fine = faceOf(fed({ taste: 70 })) })
    then('80 分的是最開心的臉（冒愛心與星星）', () => { expect(w.good).toBe('love') })
    and('70 分的是笑臉', () => { expect(w.fine).toBe('smile') })
  })

  scenario('剛坐下、還沒吃、也沒什麼事：頭上沒有臉（還沒有開心的理由）', ({ given, then }) => {
    const w = { f: 'x' as Face | null | 'x' }
    given('坐下等了一下，耐心才用掉三成', () => { w.f = faceOf(visit({ fuming: 0.3, waited: 40 })) })
    then('沒有臉', () => { expect(w.f).toBeNull() })
  })

  scenario('供酒加持中（第 2027 項）：等菜的客人也是笑臉；真的等煩了，還是看得出來', ({ given, then, and }) => {
    given('神棚的金光還亮著，菜還沒來', (w) => { w.m = visit({ taste: null, waited: 30, fuming: 0.1, blessed: true, glad: true }) })
    then('笑著等', (w) => { expect(faceOf(w.m)).toBe('smile') })
    and('等過三分之一是平的臉，過七成皺眉', (w) => {
      expect(faceOf({ ...w.m, fuming: FLAT_FUME })).toBe('flat')
      expect(faceOf({ ...w.m, fuming: CROSS_FUME })).toBe('cross')
    })
    and('金光退了，頭上就沒有臉了（跟平常一樣）', (w) => { expect(faceOf({ ...w.m, glad: false })).toBeNull() })
  })

  scenario('等第一道菜：耐心過三分之一是平的臉（可以安撫他的時候），過七成皺眉，過九成才大怒', ({ given, then, and }) => {
    const w = { at: [] as (Face | null)[] }
    given('同一位客人等到耐心用掉 30%、36%、69%、70%、89%、90%', () => { w.at = [0.3, 0.36, 0.69, 0.7, 0.89, 0.9].map((f) => faceOf(visit({ fuming: f }))) })
    then('還沒過三分之一沒有臉，過了是平的臉，七成起皺眉，九成起大怒', () => { expect(w.at).toEqual([null, 'flat', 'flat', 'cross', 'cross', 'rage']) })
    and('變成平的臉的時候，就是老闆可以去安撫他的時候', () => { expect(FLAT_FUME).toBe(CALM_FROM) })
    and('等過頭的只有九成到走人這一小段', () => { expect([CROSS_FUME, RAGE_FUME]).toEqual([0.7, 0.9]) })
  })

  scenario('菜來了臉就換回來：等到生氣的客人吃到好吃的，變回笑臉（等得久，評價扣一點）', ({ given, when, then }) => {
    const w = { before: null as Face | null, after: null as Face | null }
    given('等到耐心過七成還沒上菜', () => { w.before = faceOf(visit({ fuming: 0.75, waited: 140 })) })
    when('第一道菜來了（80 分），等了 140', () => { w.after = faceOf(fed({ waited: 140 })) })
    then('從皺眉變成笑臉（不是最開心的：等太久扣了分）', () => {
      expect(w.before).toBe('cross')
      expect(w.after).toBe('smile')
    })
  })

  scenario('菜跟菜之間空太久、面前沒東西：先是平的臉，再久是皺眉的臉（不會大怒：他只會結帳走人）；下一道來了就好了', ({ given, then, and }) => {
    const w = { at: [] as (Face | null)[], served: null as Face | null }
    given('吃完上一道之後面前沒東西，下一道的等待用掉 30%、40%、80%、100%', () => {
      w.at = [0.3, 0.4, 0.8, 1].map((k) => faceOf(fed({ nextWait: nextWaitShare(0, EAT_MINUTES + k * NEXT_WAIT) })))
      w.served = faceOf(fed({ nextWait: 0 }))
    })
    then('30% 還是開心的臉，40% 平的臉，80% 起皺眉', () => { expect(w.at).toEqual(['love', 'flat', 'cross', 'cross']) })
    and('還在吃上一道的時候不算等', () => { expect(nextWaitShare(0, EAT_MINUTES - 1)).toBe(0) })
    and('下一道來了就回到笑臉', () => { expect(w.served).toBe('love') })
  })

  scenario('不愉快的事一件一件扣：燈關了、看到老鼠是平的臉，吃壞肚子是含淚的臉；沒衛生紙一件還笑得出來，小事加起來就笑不出來', ({ given, then, and }) => {
    const w = { f: {} as Record<string, Face | null> }
    given('同樣吃到 80 分、只等了一分鐘的客人，各遇到不同的事', () => {
      w.f = {
        dark: faceOf(fed({ gripes: gripes('dark') })),
        pest: faceOf(fed({ gripes: gripes('pest') })),
        sick: faceOf(fed({ sick: true })),
        tissue: faceOf(fed({ gripes: gripes('tissue') })),
        little: faceOf(fed({ gripes: gripes('tissue', 'warm', 'receipt') })),
        toilet: faceOf(fed({ taste: 70, toilet: true })),
      }
    })
    then('燈關了、看到老鼠：平的臉', () => { expect([w.f.dark, w.f.pest]).toEqual(['flat', 'flat']) })
    and('吃壞肚子：含淚的臉', () => { expect(w.f.sick).toBe('sad') })
    and('只是沒衛生紙：還是笑臉', () => { expect(w.f.tissue).toBe('smile') })
    and('沒衛生紙、飲料不冰、沒給收據加起來：平的臉', () => { expect(w.f.little).toBe('flat') })
    and('廁所髒（吃的也跟著不好吃了）：平的臉', () => { expect(w.f.toilet).toBe('flat') })
  })

  scenario('還沒吃就遇到不愉快的事：平的臉；看到老鼠皺眉（還沒吃，不會難過得哭）', ({ given, then, and }) => {
    const w = { warm: null as Face | null, pest: null as Face | null }
    given('剛坐下沒多久，一位拿到不冰的飲料，一位看到老鼠', () => {
      w.warm = faceOf(visit({ fuming: 0.1, gripes: gripes('warm') }))
      w.pest = faceOf(visit({ fuming: 0.1, gripes: gripes('pest') }))
    })
    then('飲料不冰：平的臉', () => { expect(w.warm).toBe('flat') })
    and('看到老鼠：皺眉的臉', () => { expect(w.pest).toBe('cross') })
  })

  scenario('生氣走掉的客人：大怒的臉', ({ given, then }) => {
    const w = { f: null as Face | null }
    given('等不下去走掉了，什麼都沒吃', () => { w.f = faceOf(visit({ walkedOut: true, fuming: 1, waited: 160 })) })
    then('大怒的臉', () => { expect(w.f).toBe('rage') })
  })

  scenario('頭上的臉就是他走時會給的評價（同一個分數），以前只看菜好不好吃', ({ given, then, and }) => {
    type Case = { taste: number; waited: number; gripes: Gripe[]; sick?: boolean; toilet?: boolean }
    const w = { cases: [] as Case[] }
    given('幾次吃過東西的來店：等得短、等得久（超過一定時間另算一次「等太久」）、各種不愉快的事', () => {
      w.cases = [
        { taste: 80, waited: 60, gripes: [] },
        { taste: 70, waited: WAIT_GRIPE_AT + 20, gripes: ['tissue'] },
        { taste: 55, waited: 100, gripes: ['dark', 'warm'] },
        { taste: 85, waited: 30, gripes: ['pest'], sick: true },
        { taste: 62, waited: 150, gripes: ['receipt'], toilet: true },
      ]
    })
    then('臉的分數跟他走時評價用的滿意度一樣', () => {
      for (const c of w.cases) {
        const all = new Set<Gripe>(c.gripes)
        if (c.sick) all.add('sick')
        if (c.toilet) all.add('toilet')
        if (c.waited > WAIT_GRIPE_AT) all.add('wait')
        const now = satisfiedNow(visit({ taste: c.taste, waited: c.waited, gripes: gripes(...c.gripes), sick: c.sick, toilet: c.toilet }))
        expect(now).toBeCloseTo(satisfaction({ id: 1, taste: c.taste, waited: c.waited, walkedOut: false, gripes: [...all] }), 6)
      }
    })
    and('供酒加持中吃過的客人也一樣（第 2027 項）：臉的分數就是他的評價，比沒供酒時開心', () => {
      for (const c of w.cases) {
        const at = { taste: c.taste, waited: c.waited, gripes: gripes(...c.gripes), sick: c.sick, toilet: c.toilet }
        const all = [...c.gripes, ...(c.sick ? ['sick'] : []), ...(c.toilet ? ['toilet'] : []), ...(c.waited > WAIT_GRIPE_AT ? ['wait'] : [])] as Gripe[]
        const glad = satisfiedNow(visit({ ...at, blessed: true }))
        expect(glad).toBeCloseTo(satisfaction({ id: 1, taste: c.taste, waited: c.waited, walkedOut: false, gripes: all, blessed: true }), 6)
        expect(glad).toBeGreaterThanOrEqual(satisfiedNow(visit(at)))
      }
    })
    and('笑臉是 3.6 顆星以上，含淚的臉是給不到 3 顆星，大哭是給不到 2 顆星', () => {
      expect(starsOf(SMILE_AT)).toBeCloseTo(3.6, 6)
      expect(starsOf(FLAT_AT)).toBeCloseTo(3, 6)
      expect(starsOf(CRY_AT)).toBeCloseTo(2, 6)
    })
    and('每一個分數都有一張臉，越高越開心', () => {
      const order: Face[] = ['cry', 'sad', 'flat', 'smile', 'love']
      let last = -1
      for (let s = 0; s <= 100; s++) {
        const k = order.indexOf(faceAt(s))
        expect(k).toBeGreaterThanOrEqual(last)
        last = k
      }
      expect([faceAt(CRY_AT - 0.01), faceAt(CRY_AT), faceAt(FLAT_AT - 0.01), faceAt(FLAT_AT), faceAt(SMILE_AT), faceAt(LOVE_AT)]).toEqual(['cry', 'sad', 'sad', 'flat', 'smile', 'love'])
    })
  })
})
