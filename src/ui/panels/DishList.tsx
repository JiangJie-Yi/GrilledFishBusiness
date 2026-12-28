import { priceAsk } from '@/game/kitchen/menuEdit'
import { useState, type ReactNode, useEffect } from 'react'
import type { Lang } from '@/data/i18n'
import { nameIn } from '@/data/i18n'
import type { Dish } from '@/data/menu'
import { findItem, MENU_MAX, partName, recipeKey, SEASON_NAME, suggestPrice, type Entry, type Part } from '@/data/recipes'
import { dishBlurb } from '@/data/dishBlurb'
import { kitchenDish } from '@/data/kitchenDishes'
import { stockNameOf, storageOf } from '@/data/storage'
import { starsOf } from '@/game/kitchen/taste'
import { idealSteps, recipeSteps, timingTips } from '@/game/kitchen/research'
import { byKind, menuKindName, menuKindOf, offMenu, type MenuKind } from '@/game/kitchen/menuMix'
import { GARNISH, SHISO } from '@/game/stock/supplies'
import { Glyph, Stars } from '@/ui/art/GameIcons'
import { DishArt } from '@/ui/art/DishArt'
import { FoodArt } from '@/ui/art/FoodArt'
import { marketCards } from '@/data/marketText'
import { SPECIAL_FISH } from '@/data/specialFish'
import type { DaySpecial } from '@/game/kitchen/daySpecial'
import { FitLine } from '@/ui/kit/FitLine'
import { panelSound, stampSound } from '@/ui/kit/uiSound'
import { donenessWord, fromShown, PriceBox, shown, UnlistButton, type Recipe } from './Notebook'
import { money } from '@/data/currency'

/*
 * The kitchen's dishes, one list (item 1900, the owner's 「菜單與食譜顯然有重疊，看要不要整合一下，然後食物旁可以有些說明，我有附上台式真實菜單給你作參考，字數不用太多，清晰即可」; asked before as
 * item 1166, when the kitchen's 試菜 list went but the menu and the recipe book, a tab each, still listed the same dishes twice): a dish a row, as a delivery
 * menu has it: its picture (ui/art/DishArt, item 1861), its name and a line on it (data/dishBlurb), its price at the right. Pressed, it opens to how it's made:
 * how good it came out at best, what goes in, step by step, what it costs. What's on the menu (`shelf` 'on') has its price to change (typed, then confirmed: item 1917) and its 下架; a dish the
 * kitchen has worked out that isn't (items 1173, 1174, the owner's 「有食譜，但不一定要上架」: 'off', a view of its own beside the menu's) its 上架, at the menu's
 * own price. No dish is in both.
 */

/** where a dish off the fire is made, and in what */
const STATION: Record<string, [string, string, string]> = { stove: ['瓦斯爐', 'コンロ', 'Stove'], fryer: ['油炸台', 'フライヤー', 'Fryer'], board: ['砧板', 'まな板', 'Board'] }
const WARE: Record<string, [string, string, string]> = {
  fry: ['平底鍋', 'フライパン', 'frying pan'], square: ['玉子燒鍋', '玉子焼き器', 'tamagoyaki pan'], pot: ['雪平鍋', '雪平鍋', 'saucepan'],
  basket: ['炸籃', 'フライヤーかご', 'fryer basket'], board: ['砧板', 'まな板', 'board'],
}

type Props = {
  dish: Dish
  lang: Lang
  /** those on the menu, or those the kitchen can make that aren't */
  shelf: 'on' | 'off'
  recipes: Recipe[]
  entries: Entry[]
  /** what a part costs to make (the food and what goes on it), and what it's put on the menu at (item 2021: both by the rice that's in the pot) */
  partCost: (p: Part) => number
  putAt: (p: Part) => number
  onPublish: (e: Entry) => void
  onUnpublish: (key: string) => void
  onReprice: (key: string, price: number) => void
  /** (item 1917) the shop open: prices to look at, nothing to press */
  open: boolean
  /** (item 2032) the day's special, over the menu's own: not one of its forty, its price the fish's, taken down by itself at closing */
  special?: DaySpecial | null
}

const t = (lang: Lang, zh: string, ja: string, en: string) => (lang === 'ja' ? ja : lang === 'en' ? en : zh)
/** (item 1362) what a dish made of the shop's own food (its `madeOf`) takes of each, as the recipe lists it */
const MADE: Record<string, (q: number, lang: Lang) => string> = {
  Potato: (q, lang) => t(lang, `馬鈴薯 ${q} 顆`, `じゃがいも${q}個`, `${q} potato${q > 1 ? 'es' : ''}`),
  ShrimpSkewer: (q, lang) => t(lang, `蝦 ${q} 尾`, `海老${q}尾`, `${q} prawn${q > 1 ? 's' : ''}`),
  'cut:SweetPotato': (_q, lang) => t(lang, '地瓜片（四分之一顆）', 'さつまいも（4分の1本）', 'sweet potato (a quarter)'),
  // (item 2024: the ayu, the sardines and the pork made another way)
  ExtraFish: (q, lang) => t(lang, `香魚 ${q} 尾`, `鮎${q}尾`, `${q} ayu`),
  Iwashi: (q, lang) => t(lang, `沙丁魚 ${q} 尾`, `いわし${q}尾`, `${q} sardine${q > 1 ? 's' : ''}`),
  PorkBelly: (q, lang) => t(lang, `五花肉 ${q} 份`, `豚バラ${q}人前`, `pork belly (${q} portion${q > 1 ? 's' : ''})`),
}
/** (item 1362) and what's done to it at the board first, before its station */
const PREP: Record<string, [string, string, string]> = {
  Fries: ['在砧板削皮、切條', 'まな板で皮をむき、切る', 'Peeled and cut at the board'],
  Tempura: ['在砧板切地瓜片、沾麵衣', 'まな板で切り、衣をつける', 'Sliced and battered at the board'],
  // (item 2024: how the house's own are made ready)
  IseEbi: ['活龍蝦縱剖兩半，殼朝下放烤網', '活けのまま縦に半割り、殻を下に網へ', 'Split lengthwise alive, onto the net shell down'],
  Kinki: ['去鱗、去內臟，整尾上串', 'うろこと内臓を取り、一尾のまま串を打つ', 'Scaled and cleaned, skewered whole'],
  OdoriAyu: ['兩尾彎成游水的樣子串起，鰭和尾抹化粧鹽', '二尾を泳ぐ姿に串打ち、ひれと尾に化粧塩', 'Two skewered as if swimming, fins and tails packed in salt'],
  ToroIwashi: ['背開攤平、抽掉中骨，皮面朝炭火', '背開きにして中骨を抜き、皮目を炭火へ', 'Opened down the back, the bone out, skin side to the coals'],
  EbiMaki: ['蝦包一片紫蘇，外面捲五花肉，兩捲一串', '海老を大葉で包み、豚バラを巻いて二つ刺す', 'Each prawn in a shiso leaf, pork belly round it, two to a stick'],
}
const pick = (lang: Lang, x: [string, string, string]) => x[lang === 'ja' ? 1 : lang === 'en' ? 2 : 0]

export function DishList({ dish, lang, shelf, recipes, entries, partCost, putAt, onPublish, onUnpublish, onReprice, open: shopOpen, special = null }: Props) {
  // (the row open to how it's made: one at a time)
  const [openKey, setOpenKey] = useState('')
  // (item 1917) the price being typed over, one dish's at a time, the menu's only once it's confirmed; and the dish just put to its new one, its box lit a moment
  const [typed, setTyped] = useState<{ key: string; text: string } | null>(null)
  const [justSet, setJustSet] = useState('')
  useEffect(() => {
    if (!justSet) return
    const k = window.setTimeout(() => setJustSet(''), 1400)
    return () => window.clearTimeout(k)
  }, [justSet])
  const roast = dish.roast
  const full = entries.length >= MENU_MAX
  const nameOf = (p: Part) => {
    if (lang === 'ja') return p.ja
    if (lang !== 'en') return p.name
    const item = findItem(dish, p.id)
    return item ? partName(item, item.en ?? p.name, p.id, p.dabs, 'en', roast ? 'grill' : 'plain') : p.name
  }
  /** what goes into it: the food (as it's kept: a dish off the fire its fixings, 雞肉炒飯料…, not its own name again), at the grill its
   * seasonings; off the fire its eggs, oil, nori */
  const needs = (r: Recipe) => {
    const item = findItem(dish, r.part.id), kd = kitchenDish(r.part.id)
    // (item 1362: one made of the shop's own food, what of it goes into one: the fries' potato, the tempura's prawn and sweet potato; item 2024: off the fire too)
    const from = kd?.madeOf ?? (item as { madeOf?: Record<string, number> } | undefined)?.madeOf, leaves = kd ? kd.shiso : GARNISH[r.part.id]?.[SHISO]
    const bits = from ? Object.entries(from).map(([k, q]) => MADE[k]?.(q, lang) ?? stockNameOf(k, lang) ?? k)
      : [stockNameOf(r.part.id, lang) ?? (item ? nameIn(lang, item) : r.part.name)]
    for (const k of r.part.dabs) bits.push(SEASON_NAME[lang][k])
    if (kd?.eggs) bits.push(t(lang, `蛋 ${kd.eggs} 顆`, `卵 ${kd.eggs}個`, `${kd.eggs} egg${kd.eggs > 1 ? 's' : ''}`))
    if (leaves) bits.push(t(lang, `紫蘇 ${leaves} 片`, `大葉${leaves}枚`, `${leaves} shiso leaves`))
    if (kd?.batter) bits.push(t(lang, '天婦羅粉', '天ぷら粉', 'tempura flour'))
    if (kd?.oil) bits.push(t(lang, '炸油', '揚げ油', 'frying oil'))
    if (kd?.nori) bits.push(t(lang, '海苔', '海苔', 'nori'))
    return bits.join(lang === 'en' ? ', ' : '、')
  }
  /** how it's made: at the grill what goes on when and how long over the fire (as the kitchen's 試菜 list writes it); off the fire where,
   * in what, and how long */
  const steps = (r: Recipe): { list: string[]; tips: string[] } => {
    const kd = kitchenDish(r.part.id)
    if (kd) {
      return { list: [...(PREP[kd.id] ? [pick(lang, PREP[kd.id])] : []), t(lang, `在${pick(lang, STATION[kd.station])}用${pick(lang, WARE[kd.ware] ?? WARE.fry)}做，約 ${kd.cookS} 秒`,
        `${pick(lang, STATION[kd.station])}で${pick(lang, WARE[kd.ware] ?? WARE.fry)}を使って約${kd.cookS}秒`,
        `At the ${pick(lang, STATION[kd.station]).toLowerCase()}, in the ${pick(lang, WARE[kd.ware] ?? WARE.fry)}, about ${kd.cookS} s`)], tips: [] }
    }
    if (!roast) return { list: [], tips: [] }
    const s = r.best.steps ?? idealSteps(r.part.dabs)
    const secs = Math.round((roast.times[r.part.id] ?? 30) * (r.best.doneness ?? 1.1))
    return { list: [...(PREP[r.part.id] ? [pick(lang, PREP[r.part.id])] : []), ...recipeSteps(s, secs, donenessWord(r.best.doneness ?? 1.1, lang), lang)], tips: timingTips(s, lang) }
  }
  /** how it's made, under its row: its stars, what goes in, step by step, what it costs and what's left of its price */
  const made = (r: Recipe | undefined, parts: Part[], price: number) => {
    const cost = parts.reduce((n, p) => n + partCost(p), 0), how = r ? steps(r) : null
    return (
      <div className="rcp-more">
        {r && <p className="rcp-needs"><b>{t(lang, '材料', '材料', 'Needs')}</b>{needs(r)}</p>}
        {!!how?.list.length && <ol className="rcp-steps">{how.list.map((x, i) => <li key={i}>{x}</li>)}</ol>}
        {!!how?.tips.length && <p className="rcp-tip">{t(lang, '小提醒：', 'ひとこと：', 'Tip: ')}{how.tips.join(lang === 'en' ? '; ' : '；')}</p>}
        <p className="rcp-figures">
          {r && <span className="rcp-stars"><Stars value={starsOf(r.best.taste)} size="1em" /></span>}
          <span>{t(lang, '成本', '原価', 'Cost')} {money(cost)}</span><span>{t(lang, '毛利', '粗利', 'Margin')} {Math.round((1 - cost / price) * 100)}%</span>
        </p>
      </div>
    )
  }
  const row = (key: string, art: string, name: string, say: string, side: ReactNode, more: () => ReactNode, note?: string | null) => {
    const open = openKey === key
    return (
      <li key={key} className={`rcp-row${open ? ' is-open' : ''}`}>
        <button type="button" className="rcp-main" aria-expanded={open} title={open ? undefined : t(lang, '看作法', '作り方を見る', 'How it’s made')}
          onClick={() => { panelSound(!open); setOpenKey(open ? '' : key) }}>
          <span className="rcp-pic"><DishArt dish={art} /></span>
          <span className="rcp-text">
            <span className="rcp-head"><FitLine className="rcp-name">{name}</FitLine><i className="rcp-turn" aria-hidden="true" /></span>
            <span className="rcp-say">{say}</span>
          </span>
        </button>
        <div className="nb-publish rcp-side">{side}</div>
        {note && <p className="rcp-note">{note}</p>}
        {open && more()}
      </li>
    )
  }
  // (under the four kinds the menu needs some of each of, as the line over the views names them: each kind's name over its first)
  let last: MenuKind | null = null
  const rows: ReactNode[] = []
  const under = (id: string, key: string) => {
    const k = menuKindOf(id)
    if (k !== last) rows.push(<li key={`sec-${k}-${key}`} className="rcp-section"><b>{menuKindName(k, lang)}</b></li>)
    last = k
  }
  if (shelf === 'on') {
    if (special) {
      const f = SPECIAL_FISH[special.id], cards = marketCards(lang)
      rows.push(<li key="sec-special" className="rcp-section is-special"><b>{cards.use.special}</b></li>,
        <li key="special" className="rcp-row is-special">
          <div className="rcp-main">
            <span className="rcp-pic"><FoodArt id={special.id} store={storageOf(special.id)} band /></span>
            <span className="rcp-text">
              <span className="rcp-head"><FitLine className="rcp-name">{f.dish[lang]}</FitLine></span>
              <span className="rcp-say">{f.about[lang]}</span>
            </span>
          </div>
          <div className="nb-publish rcp-side"><b className="rcp-price">{money(special.price)}</b><span className="rcp-left">{special.left ? cards.left(special.left) : cards.out}</span></div>
        </li>)
    }
    for (const e of byKind(entries, (x) => x.parts[0]?.id ?? '')) {
      const p = e.parts[0]
      if (!p) continue
      under(p.id, e.key)
      const set = e.parts.length > 1, r = set ? undefined : recipes.find((x) => x.key === e.key)
      // (what's typed over its price, and what confirming it would do: game/kitchen/menuEdit)
      const text = !shopOpen && typed?.key === e.key && typed.text !== String(shown(e.price)) ? typed.text : null
      const cost = e.parts.reduce((n, q) => n + partCost(q), 0), v = Number(text), ask = text === null ? null : priceAsk(entries, e.key, v > 0 ? fromShown(v) : null, cost)
      const put = () => {
        if (!ask) return
        onReprice(e.key, ask.price)
        stampSound()
        setTyped(null)
        setJustSet(e.key)
      }
      const note = ask?.say === 'cap' ? t(lang, `小菜不能比主菜貴，最多 ${money(ask.price)}`, `小鉢は主菜より高くできません（上限 ${money(ask.price)}）`, `No dearer than the cheapest main: ${money(ask.price)} at most`)
        : ask?.say === 'sides' ? t(lang, `比 ${ask.n} 樣小菜便宜，小菜會一起降價`, `小鉢 ${ask.n} 品も一緒に下がります`, `${ask.n} small plates come down with it`)
        : ask?.say === 'loss' ? t(lang, `低於成本 ${money(cost)}，賣一份虧一份`, `原価 ${money(cost)} を下回ります`, `Under what it costs to make: ${money(cost)}`) : null
      rows.push(row(e.key, recipeKey(p.id, p.dabs), set ? (lang === 'zh' ? e.name : lang === 'ja' ? e.ja : e.parts.map(nameOf).join(' & ')) : nameOf(p), set ? e.parts.map(nameOf).join('＋') : dishBlurb(p, lang),
        shopOpen ? <b className="rcp-price">{money(e.price)}</b> : <>
          <PriceBox price={e.price} text={text} set={justSet === e.key} label={t(lang, '價格', '価格', 'Price')} onType={(x) => setTyped({ key: e.key, text: x })} onEnter={put} />
          {text === null ? <UnlistButton lang={lang} onConfirm={() => onUnpublish(e.key)} /> : (
            <span className="nb-ask">
              <button type="button" className="nb-ok" disabled={!ask} onClick={put}><Glyph id="check" size="12px" />{t(lang, '改價', '決定', 'Set')}</button>
              <button type="button" className="nb-no" aria-label={t(lang, '不改了', 'やめる', 'Keep the old price')} title={t(lang, '不改了', 'やめる', 'Keep the old price')} onClick={() => setTyped(null)}><Glyph id="close" size="12px" /></button>
            </span>
          )}
        </>, () => made(r, e.parts, e.price), note))
    }
  } else {
    for (const r of byKind(offMenu(recipes, entries), (x) => x.part.id)) {
      under(r.part.id, r.key)
      const at = roast ? putAt(r.part) : suggestPrice(r.cost)
      rows.push(row(r.key, recipeKey(r.part.id, r.part.dabs), nameOf(r.part), dishBlurb(r.part, lang),
        <><b className="rcp-price">{money(at)}</b>
          {!shopOpen && <button type="button" className="rcp-put" disabled={full} title={full ? t(lang, `菜單滿了（${MENU_MAX} 樣）`, `メニューがいっぱい（${MENU_MAX} 品）`, `The menu’s full (${MENU_MAX})`) : undefined}
            onClick={() => onPublish({ key: r.key, shop: dish.id, name: r.part.name, ja: r.part.ja, price: at, parts: [r.part] })}>
            <Glyph id="plus" size="12px" />{t(lang, '上架', '掲載', 'List')}</button>}</>, () => made(r, [r.part], at)))
    }
  }
  return <ul className="rcp rcp-list">{rows}</ul>
}
