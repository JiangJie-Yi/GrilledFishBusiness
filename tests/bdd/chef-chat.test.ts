import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { dishName, understand } from '@/game/kitchen/chefChat'
import { freshIdeas, trialIdeas, type Idea } from '@/game/kitchen/research'
import { CHEF_TALK } from '@/data/chefTalk'
import { DISHES } from '@/data/menu'
import { MENU_MAX, recipeKey, signature, type Entry, type Seasoning } from '@/data/recipes'
import { setCurrency, type Currency } from '@/data/currency'
import { yen } from '@/data/osaka'
import { deedOf, NEW_MEMO, nextWay, priceSaid, stepped, whyOf, worstSeller, type About, type Deed, type Memo, type ShopNow } from '@/game/kitchen/chefTurn'
import { hanNumber, partOf, type Heard, type Intent } from '@/game/kitchen/chefChat'
import { menuMix } from '@/game/kitchen/menuMix'
import { KITCHEN_DISHES } from '@/data/kitchenDishes'

const shop = DISHES.find((d) => d.id === 'grilledfish')!
/** what a dish is called, whichever order its seasonings come in */
const called = (x: { id: string; dabs: Seasoning[] }) => dishName(shop, x.id, signature(x.dabs), 'zh')

feature('跟二廚說話（中、日、英都聽得懂）', () => {
  scenario('快捷鈕的三種語言意思一樣', ({ then, and }) => {
    then('一鍵生成菜單：排 10 道', () => {
      expect(understand('一鍵生成菜單 10 道', shop)).toEqual({ kind: 'menu', n: 10 })
      expect(understand('Make a 10-dish menu', shop)).toEqual({ kind: 'menu', n: 10 })
    })
    and('隨便試 3 道', () => {
      expect(understand('隨便試 3 道', shop)).toEqual({ kind: 'batch', n: 3 })
      expect(understand('Try 3 at random', shop)).toEqual({ kind: 'batch', n: 3 })
    })
    and('庫存還夠嗎', () => {
      expect(understand('庫存還夠嗎？', shop)).toEqual({ kind: 'stock' })
      expect(understand('Enough stock?', shop)).toEqual({ kind: 'stock' })
    })
    and('有什麼推薦', () => {
      expect(understand('有什麼推薦？', shop).kind).toBe('advise')
      expect(understand('Any recommendations?', shop).kind).toBe('advise')
    })
  })
  scenario('英文點一道菜', ({ then }) => {
    then('make salt-grilled corn：玉米、加鹽', () => {
      const i = understand('make salt-grilled corn', shop)
      expect(i).toEqual({ kind: 'make', id: 'GrilledCorn', dabs: ['salt'] })
    })
  })
  // (item 1155, the owner's 「這有點BUG，而且他都聽不懂」: 「我菜單要滿」 and 「都可」 were neither taken)
  scenario('說要把菜單排滿：排到菜單放得下的為止', ({ then, and }) => {
    then('「我菜單要滿」「菜單補滿」「幫我排滿」都是排到上限', () => {
      for (const said of ['我菜單要滿', '菜單補滿', '幫我排滿', 'メニューを埋めて', 'fill the menu']) {
        expect(understand(said, shop), said).toEqual({ kind: 'menu', n: MENU_MAX })
      }
    })
    and('說了幾道就排幾道，最多到上限（以前最多 20）', () => {
      expect(understand('一鍵生成菜單 20 道', shop)).toEqual({ kind: 'menu', n: 20 })
      expect(understand('一鍵生成菜單 30 道', shop)).toEqual({ kind: 'menu', n: 30 })
    })
  })
  scenario('他問「魚、肉還是蔬菜？」，回「都可」：他自己挑一道', ({ then, but }) => {
    then('都可、都行、隨你、沒差都交給他挑一道', () => {
      for (const said of ['都可', '都行', '都可以', '隨你', '沒差', 'なんでもいい', 'anything is fine']) {
        expect(understand(said, shop), said).toEqual({ kind: 'batch', n: 1 })
      }
    })
    but('「都好吃」是在誇他，不是叫他做', () => {
      expect(understand('都好吃', shop)).toEqual({ kind: 'chat', topic: 'praise' })
    })
  })
  // (item 2028, the owner's 「這個有BUG，假設是我手動key字，他不會有反應。」: 味噌烤銀鱈 was on the menu, and he went on recommending it, made it, and nothing came of it)
  scenario('問他還有什麼推薦的：不推薦已經在菜單上或試過的菜', ({ given, when, then, and }) => {
    given('菜單上有味噌烤銀鱈（味噌加醬油兩種調味）', (w) => {
      w.known = new Set([called({ id: 'Gindara', dabs: ['miso', 'soy'] })])
      expect([...(w.known as Set<string>)]).toEqual(['味噌烤銀鱈'])
    })
    when('他想還能推薦什麼', (w) => { w.ideas = freshIdeas(trialIdeas(shop), w.known as Set<string>, called) })
    then('沒有味噌烤銀鱈，不管兩種調味先放哪一種、加的是鹽還是醬油', (w) => {
      expect((w.ideas as Idea[]).map((x) => dishName(shop, x.id, x.dabs, 'zh'))).not.toContain('味噌烤銀鱈')
    })
    and('同一個名字只出現一次，其他沒做過的都還在', (w) => {
      const names = (w.ideas as Idea[]).map(called)
      expect(new Set(names).size).toBe(names.length)
      expect(names.length).toBe(new Set(trialIdeas(shop).map(called)).size - 1)
    })
  })
  scenario('做好以後說的話是真的：還沒上架的問要不要上架，已經在菜單上的就說有了', ({ then, and, but }) => {
    then('菜單上沒有的：問要不要上架', () => {
      expect(CHEF_TALK.zh.made('味噌烤銀鱈', 90, false)).toContain('要上架嗎？')
      expect(CHEF_TALK.ja.made('銀だら', 90, false)).toContain('載せますか？')
      expect(CHEF_TALK.en.made('black cod', 90, false)).toContain('Put it on the menu?')
    })
    and('菜單上有的：說菜單上已經有了（三種語言）', () => {
      expect(CHEF_TALK.zh.made('味噌烤銀鱈', 90, false, true)).toContain('菜單上已經有了')
      expect(CHEF_TALK.zh.made('味噌烤銀鱈', 90, false, true)).not.toContain('要上架嗎')
      expect(CHEF_TALK.ja.made('銀だら', 90, false, true)).not.toContain('載せますか')
      expect(CHEF_TALK.en.made('black cod', 90, false, true)).not.toContain('Put it on')
    })
    but('不好吃的不問上架，問要不要再調一下', () => {
      expect(CHEF_TALK.zh.made('煉乳烤竹筴魚', 30, false)).toContain('要再調一下嗎？')
      expect(CHEF_TALK.zh.made('煉乳烤竹筴魚', 30, false)).not.toContain('要上架嗎')
    })
  })

  // (item 2028, second part: what the owner's likely to type, none of it understood before)
  scenario('平常會打的話，三種語言都聽得懂', ({ then, and }) => {
    const menu: Heard['menu'] = [{ key: 'Gindara|soy+miso', id: 'Gindara', dabs: ['soy', 'miso'], names: ['味噌烤銀鱈', '醤油・味噌焼き銀鱈', 'Soy & miso grilled black cod'] }]
    const kinds = (said: string[], want: (i: Intent) => void) => { for (const x of said) { const i = understand(x, shop, { menu }); try { want(i) } catch (e) { throw new Error(`「${x}」 -> ${JSON.stringify(i)}: ${(e as Error).message.slice(0, 200)}`, { cause: e }) } } }
    const is = (kind: Intent['kind'], more: object = {}) => (i: Intent) => expect(i).toMatchObject({ kind, ...more })
    then('要：嗯好、可以啊、要、對、行、就這個、這道可以', () => {
      kinds(['嗯好', '可以啊', '要', '對', '行', '就這個', '就這道', '這道可以', '好', '好啊', 'うん', 'はい', 'それで', 'お願いします', 'ok', 'Yes', 'Sure', 'this one', 'go ahead'], is('yes'))
    })
    and('換一個：換一個、別的、再來一個；沒有其他的嗎，是在問', () => {
      kinds(['換一個', '換一道', '別的', '再來一個', '下一道', '別の料理', '次の', 'another one', 'something else', 'Another dish'], is('another', { ask: false }))
      kinds(['沒有其他的嗎', '還有別的嗎？', '還有嗎', 'ほかにありますか？', 'anything else?'], is('another', { ask: true }))
    })
    and('上架：上架、幫我上架、放到菜單上', () => {
      kinds(['上架', '幫我上架', '放到菜單上', '可以上菜單', 'メニューに載せて', '載せて', 'put it on the menu', 'add it to the menu'], is('putOn', { what: null }))
      kinds(['味噌烤銀鱈上架', '上架味噌烤銀鱈'], is('putOn', { what: { key: 'Gindara|soy+miso' } }))
      kinds(['鹽烤玉米上架', '幫我把鹽烤玉米上架', '塩焼きとうもろこしを載せて', 'put salt grilled corn on the menu'], is('putOn', { what: { id: 'GrilledCorn', dabs: ['salt'] } }))
    })
    and('下架', () => {
      kinds(['下架味噌烤銀鱈', '味噌烤銀鱈下架', '把味噌烤銀鱈拿掉', '味噌烤銀鱈不要賣了', 'take soy & miso grilled black cod off the menu', '醤油・味噌焼き銀鱈を外して'], is('takeOff', { what: { key: 'Gindara|soy+miso' } }))
      kinds(['下架', '拿掉', '外して', 'take it off'], is('takeOff', { what: null }))
    })
    and('多少錢、改價', () => {
      kinds(['味噌烤銀鱈多少錢', '味噌烤銀鱈賣多少？', '醤油・味噌焼き銀鱈はいくら？', 'how much is soy & miso grilled black cod?'], is('howMuch', { what: { key: 'Gindara|soy+miso' } }))
      kinds(['多少錢', 'いくら？', 'how much?'], is('howMuch', { what: null }))
      kinds(['改成 1,200', '改成１２００', '1200', '賣 1200', '定價 1,200', '1200円にして', '改成一千二', 'make it 1200', 'set the price to 1,200'], is('price', { what: null, to: { n: 1200 } }))
      kinds(['味噌烤銀鱈改成 1,200', '味噌烤銀鱈賣1200'], is('price', { what: { key: 'Gindara|soy+miso' }, to: { n: 1200 } }))
      kinds(['貴一點', '漲價', '再貴一點', 'もう少し高くして', 'a bit more expensive', 'raise the price'], is('price', { what: null, to: null, step: 1 }))
      kinds(['便宜一點', '降價', '安くして', 'cheaper please'], is('price', { what: null, to: null, step: -1 }))
    })
    and('金額可以指定貨幣，沒說就照玩家選的', () => {
      expect(understand('改成 1200 日圓', shop)).toMatchObject({ kind: 'price', to: { n: 1200, cur: 'JPY' } })
      expect(understand('改成台幣 250', shop)).toMatchObject({ kind: 'price', to: { n: 250, cur: 'NTD' } })
      expect(understand('改成 250 元', shop)).toMatchObject({ kind: 'price', to: { n: 250, cur: null } })
      expect(understand('set it to US$8.50', shop)).toMatchObject({ kind: 'price', to: { n: 8.5, cur: 'USD' } })
    })
    and('新菜：有甚麼新菜、幫我想新菜是問他；開發新菜是請他做', () => {
      kinds(['有甚麼新菜', '有什麼新菜？', '幫我想新菜', '新メニューを考えて', 'any new dishes?'], is('fresh', { ask: true }))
      kinds(['甚麼好吃', '什麼好吃？', '哪個好吃'], is('advise'))
      kinds(['開發新菜', '做個新菜', '新メニューを作って', 'make a new dish'], is('fresh', { n: 1 }))
    })
    and('哪道賣得好、賣得差', () => {
      kinds(['最近賣最好的是哪道', '哪道賣最好', '最暢銷的是什麼', '一番売れてるのは？', 'what sells best?'], is('sales', { end: 'best' }))
      kinds(['哪道賣最差', '最難賣的是哪道', '売れてないのは？', 'which one sells worst?'], is('sales', { end: 'worst' }))
    })
    and('再調一下、換個口味、換成醬油的', () => {
      kinds(['再調一下', '換個口味', '換一種調味', '味を変えて', 'Season it another way'], is('retune', { dabs: null }))
      kinds(['換成醬油的', '加點醬油', '醤油で', 'try it with soy'], is('retune', { dabs: ['soy'] }))
    })
    and('復原', () => { kinds(['復原', '還原', '元に戻して', 'undo'], is('undo')) })
    and('他附的按鈕，照著唸他自己都聽得懂', () => {
      for (const lang of ['zh', 'ja', 'en'] as const) for (const i of trialIdeas(shop)) {
        const x = { id: i.id, dabs: signature(i.dabs) }, said = CHEF_TALK[lang].chipMake(dishName(shop, x.id, x.dabs, lang)), got = understand(said, shop)
        expect(got.kind === 'make' && dishName(shop, got.id, signature(got.dabs ?? []), lang), said).toBe(dishName(shop, x.id, x.dabs, lang))
      }
      for (const lang of ['zh', 'ja', 'en'] as const) { expect(understand(CHEF_TALK[lang].sayRetune, shop).kind).toBe('retune'); expect(understand(CHEF_TALK[lang].sayAnother, shop)).toEqual({ kind: 'another', ask: false }) }
    })
  })
  scenario('以前聽得懂的還是一樣', ({ then }) => {
    then('讚美、難吃、天氣、菜單、庫存、隨便三道都沒被搶走', () => {
      expect(understand('這個好吃', shop)).toEqual({ kind: 'chat', topic: 'praise' })
      expect(understand('不好吃', shop)).toEqual({ kind: 'chat', topic: 'complain' })
      expect(understand('還有甚麼推薦的?', shop)).toEqual({ kind: 'advise' })
      for (const said of ['排整份菜單', '幫我排菜單', '排個菜單']) expect(understand(said, shop), said).toEqual({ kind: 'menu', n: MENU_MAX })
      expect(understand('排 20 道菜單', shop)).toEqual({ kind: 'menu', n: 20 })
      expect(understand('I want to try 3 dishes', shop)).toEqual({ kind: 'batch', n: 3 })
      expect(understand('還有多少材料', shop)).toEqual({ kind: 'stock' })
      expect(understand('不用了', shop)).toEqual({ kind: 'no' })
      expect(understand('先不要上架', shop)).toEqual({ kind: 'no' })
      expect(understand('嗯', shop)).toEqual({ kind: 'chat', topic: 'confused' })
      expect(understand('嗯', shop, { asked: true })).toEqual({ kind: 'yes' })
      expect(understand('想吃魚', shop).kind).toBe('byKind')
      expect(understand('辛苦了', shop)).toEqual({ kind: 'thanks' })
    })
  })
  scenario('國字的金額', ({ then }) => {
    then('一千二是 1,200、八百五是 850、兩百五十是 250、一千零五是 1,005', () => {
      expect([hanNumber('一千二'), hanNumber('八百五'), hanNumber('兩百五十'), hanNumber('一千零五'), hanNumber('三千')]).toEqual([1200, 850, 250, 1005, 3000])
    })
  })
})

const nameOf = (x: { id: string; dabs: Seasoning[] }) => dishName(shop, x.id, signature(x.dabs), 'zh')
const entry = (id: string, dabs: Seasoning[] = [], price = 200): Entry => { const p = partOf(shop, id, signature(dabs)); return { key: recipeKey(id, p.dabs), shop: shop.id, name: p.name, ja: p.ja, price, parts: [p] } }
const COD = { id: 'Gindara', dabs: ['soy', 'miso'] as Seasoning[] }, CORN = { id: 'GrilledCorn', dabs: ['salt'] as Seasoning[] }
const now = (over: Partial<ShopNow> = {}): ShopNow => ({ dish: shop, open: false, menu: [entry('Saury', ['salt'])], max: MENU_MAX, nameOf, tried: new Set([nameOf(COD)]), sold: {}, ...over })
const on = (about: About | null, over: Partial<Memo> = {}): Memo => ({ ...NEW_MEMO, about, ...over })
const says = (text: string, memo: Memo, s: ShopNow) => deedOf(understand(text, shop, { asked: !!memo.ask || !!memo.about, menu: s.menu.map((e) => ({ key: e.key, id: e.parts[0].id, dabs: e.parts[0].dabs, names: [e.name, e.ja] })) }), memo, s)

feature('二廚記得剛剛在說哪一道', () => {
  scenario('剛做好味噌烤銀鱈', ({ given, then, and }) => {
    given('他剛端出味噌烤銀鱈，還沒上架', (w) => { w.memo = on({ ...COD, as: 'made', price: 270 }) })
    then('「好」「上架」「這道可以」都是把它放上菜單', (w) => {
      for (const x of ['好', '上架', '幫我上架', '這道可以', '就這個', 'put it on the menu', '載せて']) expect(says(x, w.memo as Memo, now()).deed, x).toMatchObject({ do: 'putOn', dish: { id: 'Gindara' }, price: 270 })
    })
    and('「換一個」是再做另一道，不會又是它', (w) => {
      const r = says('換一個', w.memo as Memo, now())
      expect(r.deed).toEqual({ do: 'batch', n: 1 })
      expect(r.memo.passed).toEqual(['味噌烤銀鱈'])
    })
    and('「貴一點」「改成 1,200」是改它要賣的價錢', (w) => {
      expect(says('貴一點', w.memo as Memo, now()).deed).toMatchObject({ do: 'askPrice', step: 1 })
      expect(says('改成 1,200', w.memo as Memo, now()).deed).toMatchObject({ do: 'askPrice', to: { n: 1200 } })
    })
    and('「再調一下」是同一種魚換一種調味', (w) => { expect(says('再調一下', w.memo as Memo, now()).deed).toMatchObject({ do: 'retune', dish: { id: 'Gindara' }, dabs: null }) })
  })
  scenario('他剛提議鹽烤玉米，還沒做', ({ given, then, and }) => {
    given('他問「要做嗎？」', (w) => { w.memo = on({ ...CORN, as: 'offer' }) })
    then('「好」就去做', (w) => { expect(says('好', w.memo as Memo, now()).deed).toEqual({ do: 'make', id: 'GrilledCorn', dabs: ['salt'] }) })
    and('「換一個」「沒有其他的嗎」他想別的，不再提這一道', (w) => {
      for (const x of ['換一個', '沒有其他的嗎']) { const r = says(x, w.memo as Memo, now()); expect(r.deed).toEqual({ do: 'offer' }); expect(r.memo.passed).toEqual(['鹽烤玉米']) }
    })
    and('「上架」：還沒做過的先做一份，做好再問', (w) => { expect(says('上架', w.memo as Memo, now()).deed).toMatchObject({ do: 'make', id: 'GrilledCorn', put: true }) })
  })
  scenario('什麼都還沒說就說「上架」', ({ then }) => {
    then('他問是哪一道，不會亂放', () => { expect(says('上架', NEW_MEMO, now()).deed).toMatchObject({ do: 'which', of: 'putOn' }) })
  })
})

feature('打字就能上架、下架、改價', () => {
  scenario('說得出名字就辦', ({ given, then, and, but }) => {
    given('菜單上有味噌烤銀鱈和鹽烤秋刀魚', (w) => { w.shop = now({ menu: [entry('Gindara', COD.dabs, 270), entry('Saury', ['salt'], 165)] }) })
    then('「下架味噌烤銀鱈」就把它拿掉', (w) => { expect(says('下架味噌烤銀鱈', NEW_MEMO, w.shop as ShopNow).deed).toEqual({ do: 'takeOff', key: 'Gindara|soy+miso' }) })
    and('「味噌烤銀鱈多少錢」只回答價錢，不會再做一次', (w) => { expect(says('味噌烤銀鱈多少錢', NEW_MEMO, w.shop as ShopNow).deed).toMatchObject({ do: 'howMuch', key: 'Gindara|soy+miso' }) })
    and('接著說「改成 1,200」改的是同一道', (w) => { expect(says('改成 1,200', on({ ...COD, as: 'menu' }), w.shop as ShopNow).deed).toMatchObject({ do: 'price', key: 'Gindara|soy+miso', to: { n: 1200 } }) })
    and('只說「銀鱈下架」也找得到它', (w) => { expect(says('銀鱈下架', NEW_MEMO, w.shop as ShopNow).deed).toEqual({ do: 'takeOff', key: 'Gindara|soy+miso' }) })
    but('已經在菜單上的再說「上架」：說已經有了，不會多一道', (w) => { expect(says('味噌烤銀鱈上架', NEW_MEMO, w.shop as ShopNow).deed).toEqual({ do: 'already', key: 'Gindara|soy+miso' }) })
    and('菜單上沒有的說「下架」：說沒有這道', (w) => { expect(says('鹽烤玉米下架', NEW_MEMO, w.shop as ShopNow).deed).toMatchObject({ do: 'notOn' }) })
  })
  scenario('兩道都是銀鱈，只說「銀鱈下架」', ({ then }) => {
    then('他問是哪一道', () => {
      const s = now({ menu: [entry('Gindara', ['salt']), entry('Gindara', COD.dabs)] })
      expect(says('銀鱈下架', NEW_MEMO, s).deed).toEqual({ do: 'which', of: 'takeOff', keys: ['Gindara|salt', 'Gindara|soy+miso'] })
    })
  })
  scenario('菜單滿 40 道：說出賣最差的那道，問要不要換掉', ({ given, when, then, and }) => {
    given('菜單滿了，烤青椒只賣一份，其他都賣很多', (w) => {
      const menu = [...trialIdeas(shop)].map((i) => entry(i.id, i.dabs)).filter((e, i, all) => all.findIndex((o) => o.name === e.name) === i && e.key !== recipeKey('Gindara', COD.dabs) && e.name !== '味噌烤銀鱈')
      const some = [...menu.filter((e) => KITCHEN_DISHES.some((k) => k.id === e.parts[0].id)), ...menu.filter((e) => !KITCHEN_DISHES.some((k) => k.id === e.parts[0].id))].slice(0, MENU_MAX - 1), piman = menu.find((e) => e.parts[0].id === 'Piman' && !some.includes(e))!
      const full = [...some, piman]
      expect(full.length).toBe(MENU_MAX)
      w.worst = piman.key
      w.shop = now({ menu: full, sold: Object.fromEntries(full.map((e) => [e.key, e === piman ? 1 : 9])) })
    })
    when('說「上架」剛做好的味噌烤銀鱈', (w) => { w.r = says('上架', on({ ...COD, as: 'made' }), w.shop as ShopNow) })
    then('他問要不要換掉烤青椒', (w) => { expect((w.r as { deed: Deed }).deed).toMatchObject({ do: 'askSwap', out: w.worst, dish: { id: 'Gindara' } }) })
    and('說「好」就換：烤青椒下架、銀鱈上架', (w) => {
      const memo = on({ ...COD, as: 'made' }, { ask: { kind: 'swap', out: w.worst as string, dish: COD } })
      for (const x of ['好', '嗯', '換掉']) expect(says(x, memo, w.shop as ShopNow).deed, x).toMatchObject({ do: 'swap', out: w.worst, dish: { id: 'Gindara' } })
    })
  })
  scenario('換掉的那道不能害店開不起來', ({ then }) => {
    then('蔬菜剛好夠五樣時，不拿蔬菜去換魚', () => {
      const five = (ids: string[]) => ids.map((id) => entry(id)), veg = five(['Piman', 'Okra', 'Negi', 'Onion', 'Carrot'])
      const menu = [...veg, ...five(['Saury', 'Mackerel', 'Aji', 'Iwashi', 'Salmon', 'Hokke']), ...five(['Yakitori', 'PorkBelly', 'Squid', 'Scallop', 'Sausage', 'ShrimpSkewer']), ...five(['Tamagoyaki', 'Omurice', 'HandRoll', 'Fries', 'Tempura', 'Edamame'])]
      expect(menuMix(menu, 20).ok).toBe(true)
      const sold = Object.fromEntries(menu.map((e) => [e.key, veg.includes(e) ? 0 : 5]))
      const out = worstSeller(now({ menu, sold }), { id: 'Gindara' })!
      expect(veg).not.toContain(out)
      expect(menuMix([...menu.filter((e) => e !== out), entry('Gindara')], 20).ok).toBe(true)
    })
  })
})

// (the owner's 「營業期間，上架與下架及改價位是不允的」, item 1917)
feature('營業中一律不動菜單與價錢，收店後再提醒', () => {
  scenario('客人還在，跟二廚說上架、下架、改價、試做', ({ given, then, and, but }) => {
    given('店開著，剛做好的味噌烤銀鱈還沒上架，菜單上有鹽烤秋刀魚', (w) => { w.shop = now({ open: true }); w.memo = on({ ...COD, as: 'made' }) })
    then('「上架」留到收店後', (w) => { expect(says('上架', w.memo as Memo, w.shop as ShopNow).deed).toMatchObject({ do: 'later', deed: { do: 'putOn', dish: { id: 'Gindara' } } }) })
    and('「下架鹽烤秋刀魚」「鹽烤秋刀魚改成 800」也是', (w) => {
      expect(says('下架鹽烤秋刀魚', w.memo as Memo, w.shop as ShopNow).deed).toEqual({ do: 'later', deed: { do: 'takeOff', key: 'Saury|salt' } })
      expect(says('鹽烤秋刀魚改成 800', w.memo as Memo, w.shop as ShopNow).deed).toMatchObject({ do: 'later', deed: { do: 'price', key: 'Saury|salt' } })
    })
    and('試做也是：他正在出客人的菜', (w) => { expect(says('你決定', w.memo as Memo, w.shop as ShopNow).deed).toEqual({ do: 'later', deed: { do: 'batch', n: 1 } }) })
    but('問價錢、問推薦照樣回答', (w) => {
      expect(says('鹽烤秋刀魚多少錢', w.memo as Memo, w.shop as ShopNow).deed.do).toBe('howMuch')
      expect(says('有什麼推薦？', NEW_MEMO, w.shop as ShopNow).deed).toMatchObject({ do: 'answer', intent: { kind: 'advise' } })
    })
    and('他說的是「收店後我再提醒你」', () => { expect(CHEF_TALK.zh.laterMenu('味噌烤銀鱈')).toContain('收店後我再提醒你') })
  })
})

feature('價錢照玩家選的貨幣說、照那個貨幣聽', () => {
  scenario('改價', ({ then, and }) => {
    const inCur = (c: Currency, f: () => void) => { setCurrency(c); try { f() } finally { setCurrency('NTD') } }
    then('選日圓時說「改成 1,200」就是 ¥1,200；選台幣就是 NT$1,200', () => {
      inCur('JPY', () => expect(priceSaid(yen(1280), { n: 1200, cur: null }, 0)).toBe(yen(1200)))
      inCur('NTD', () => expect(priceSaid(yen(1280), { n: 1200, cur: null }, 0)).toBe(1200))
      inCur('NTD', () => expect(priceSaid(yen(1280), { n: 1200, cur: 'JPY' }, 0)).toBe(yen(1200)))
    })
    and('「貴一點」「便宜一點」是整數的一階，至少差一階', () => {
      inCur('JPY', () => { expect(priceSaid(yen(1280), null, 1)).toBe(yen(1400)); expect(priceSaid(yen(1280), null, -1)).toBe(yen(1150)); expect(priceSaid(yen(180), null, 1)).toBe(yen(200)) })
    })
    and('卡片上的加減是整數：¥1,280 按加是 ¥1,300、按減是 ¥1,250；最低一階', () => {
      inCur('JPY', () => { expect(stepped(yen(1280), 1)).toBe(yen(1300)); expect(stepped(yen(1280), -1)).toBe(yen(1250)); expect(stepped(yen(50), -1)).toBe(yen(50)) })
      inCur('NTD', () => { expect(stepped(yen(1280), 1)).toBe(270); expect(stepped(270, 1)).toBe(280); expect(stepped(270, -1)).toBe(260) })
      inCur('USD', () => { expect(stepped(33 * 8.1, 1)).toBeCloseTo(33 * 8.25, 2) })
    })
  })
})

feature('分數旁邊的一句為什麼', () => {
  scenario('照真的調味規則說', ({ then, and }) => {
    then('味噌醬油烤銀鱈：味噌很搭、有點鹹', () => { expect(whyOf(shop, COD, 91)).toEqual({ say: 'suits', k: 'miso', salty: true }) })
    and('煉乳竹筴魚不搭；什麼都不加的玉米有點淡；三種調味太多', () => {
      expect(whyOf(shop, { id: 'Aji', dabs: ['milk'] }, 46)).toMatchObject({ say: 'clash', k: 'milk' })
      expect(whyOf(shop, { id: 'GrilledCorn', dabs: [] }, 62)).toMatchObject({ say: 'bare', k: 'soy' })
      expect(whyOf(shop, { id: 'Yakitori', dabs: ['salt', 'shichimi', 'yuzu'] }, 70).say).toBe('crowded')
    })
    and('炸的說炸得好不好，不說調味', () => { expect(whyOf(shop, { id: 'Tempura', dabs: [] }, 76)).toEqual({ say: 'crisp', salty: false }) })
  })
  scenario('再調一下：同一種食材，最好的那種還沒試過的', ({ then, and }) => {
    then('銀鱈試過味噌醬油，下一個是別的調味，名字不同', () => {
      const way = nextWay(now(), COD)!
      expect(nameOf({ id: 'Gindara', dabs: way })).not.toBe('味噌烤銀鱈')
    })
    and('都試過了就說沒有了', () => {
      const all = new Set(trialIdeas(shop).filter((i) => i.id === 'Gindara').map(nameOf))
      expect(nextWay(now({ tried: all }), COD)).toBe(null)
    })
  })
})
