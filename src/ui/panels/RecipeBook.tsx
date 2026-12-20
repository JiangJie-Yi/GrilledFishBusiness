import type { ReactNode } from 'react'
import type { Lang } from '@/data/i18n'
import { nameIn } from '@/data/i18n'
import type { Dish } from '@/data/menu'
import { findItem, MENU_MAX, partName, SEASON_NAME, suggestPrice, type Entry, type Part } from '@/data/recipes'
import { kitchenDish, sectionName, sectionOf, type Section } from '@/data/kitchenDishes'
import { stockNameOf, storageOf } from '@/data/storage'
import { starsOf } from '@/game/kitchen/taste'
import { idealSteps, recipeSteps, timingTips } from '@/game/kitchen/research'
import { menuPrice } from '@/game/money/economy'
import type { Notes } from '@/game/types'
import { Glyph, Stars } from '@/ui/art/GameIcons'
import { FoodArt } from '@/ui/art/FoodArt'
import { FitLine } from '@/ui/kit/FitLine'
import { donenessWord, MenuProgress, recipesOf, UnlistButton, type Recipe } from './Notebook'
import { money } from '@/data/currency'

/*
 * The office's recipe book (item 1156, the owner's 「這邊增加一個食譜，然後食譜圖用該SVG的正面照」: a tab beside 廚房): every dish the kitchen
 * has worked out, as a recipe card: its food's own picture whole (the pantry's drawing of it, its round tile, not cropped to a band), its
 * name, how good it came out at best, what goes into it, how it's made step by step, in the menu's sections (recipesOf). And whether it's
 * on the menu (item 1166, the owner's 「食譜跟廚房也不少重疊，看要不要整合一下」: the kitchen's 試菜 list was these dishes again, with 上架
 * the cards lacked; it's gone, its part here): one button, 上架 or 下架, the menu's way to opening over them all (MenuProgress, the
 * kitchen's own). A recipe isn't a dish on the menu (items 1173, 1174, the owner's 「有食譜，但不一定要上架」「info不跟菜單同步」): no
 * price, margin, cost or tries on the card (the menu's, kept on the kitchen's menu); put on, it goes at the menu's own price, changed there.
 */

/** a dish off the fire pictured by what's most of it (there's no drawing of the dish itself): the egg's, the chips' potato, the tempura's
 * prawn, the hand roll's nori */
const ART_OF: Record<string, string> = { Tamagoyaki: 'Egg', Omurice: 'Egg', EggDropSoup: 'Egg', Fries: 'Potato', Tempura: 'ShrimpSkewer', HandRoll: 'Nori' }
/** where a dish off the fire is made, and in what */
const STATION: Record<string, [string, string, string]> = { stove: ['瓦斯爐', 'コンロ', 'Stove'], fryer: ['油炸台', 'フライヤー', 'Fryer'], board: ['砧板', 'まな板', 'Board'] }
const WARE: Record<string, [string, string, string]> = {
  fry: ['平底鍋', 'フライパン', 'frying pan'], square: ['玉子燒鍋', '玉子焼き器', 'tamagoyaki pan'], pot: ['雪平鍋', '雪平鍋', 'saucepan'],
  basket: ['炸籃', 'フライヤーかご', 'fryer basket'], board: ['砧板', 'まな板', 'board'],
}

type Props = {
  dish: Dish
  lang: Lang
  notes: Notes
  entries: Entry[]
  /** what a part costs to make (the food and what goes on it) */
  partCost: (p: Part) => number
  /** (item 1166) on the menu at a price, its price changed, off it: the kitchen's own (App's menuBy; its price changed on the kitchen's menu,
   * items 1173, 1174, not here) */
  onPublish: (e: Entry) => void
  onUnpublish: (key: string) => void
  onReprice: (key: string, price: number) => void
}

const t = (lang: Lang, zh: string, ja: string, en: string) => (lang === 'ja' ? ja : lang === 'en' ? en : zh)
/** (item 1362) what a dish made of the shop's own food (its `madeOf`) takes of each, as the recipe lists it */
const MADE: Record<string, (q: number, lang: Lang) => string> = {
  Potato: (q, lang) => t(lang, `馬鈴薯 ${q} 顆`, `じゃがいも${q}個`, `${q} potato${q > 1 ? 'es' : ''}`),
  ShrimpSkewer: (q, lang) => t(lang, `蝦 ${q} 尾`, `海老${q}尾`, `${q} prawn${q > 1 ? 's' : ''}`),
  'cut:SweetPotato': (_q, lang) => t(lang, '地瓜片（四分之一顆）', 'さつまいも（4分の1本）', 'sweet potato (a quarter)'),
}
/** (item 1362) and what's done to it at the board first, before its station */
const PREP: Record<string, [string, string, string]> = {
  Fries: ['在砧板削皮、切條', 'まな板で皮をむき、切る', 'Peeled and cut at the board'],
  Tempura: ['在砧板切地瓜片、沾麵衣', 'まな板で切り、衣をつける', 'Sliced and battered at the board'],
}
const pick = (lang: Lang, x: [string, string, string]) => x[lang === 'ja' ? 1 : lang === 'en' ? 2 : 0]

export function RecipeBook({ dish, lang, notes, entries, partCost, onPublish, onUnpublish }: Props) {
  const recipes = recipesOf(dish, notes, partCost)
  const listed = new Map(entries.map((e) => [e.key, e.price]))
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
    // (item 1362: one made of the shop's own food, what of it goes into one: the fries' potato, the tempura's prawn and sweet potato)
    const bits = kd?.madeOf ? Object.entries(kd.madeOf).map(([k, q]) => MADE[k]?.(q, lang) ?? stockNameOf(k, lang) ?? k)
      : [stockNameOf(r.part.id, lang) ?? (item ? nameIn(lang, item) : r.part.name)]
    for (const k of r.part.dabs) bits.push(SEASON_NAME[lang][k])
    if (kd?.eggs) bits.push(t(lang, `蛋 ${kd.eggs} 顆`, `卵 ${kd.eggs}個`, `${kd.eggs} egg${kd.eggs > 1 ? 's' : ''}`))
    if (kd?.shiso) bits.push(t(lang, `紫蘇 ${kd.shiso} 片`, `大葉${kd.shiso}枚`, `${kd.shiso} shiso leaves`))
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
    return { list: recipeSteps(s, secs, donenessWord(r.best.doneness ?? 1.1, lang), lang), tips: timingTips(s, lang) }
  }
  // (in the menu's sections, each section's name over its first)
  let last: Section | null = null
  const rows: ReactNode[] = []
  for (const r of recipes) {
    const s = sectionOf(r.part.id)
    if (s !== last) rows.push(<li key={`sec-${s}`} className="rcp-section" aria-hidden="true">{sectionName(s, lang)}</li>)
    last = s
    const art = ART_OF[r.part.id] ?? r.part.id
    const price = listed.get(r.key)
    const how = steps(r)
    rows.push(
      <li key={r.key} className="rcp-card">
        <div className="rcp-pic"><FoodArt id={art} store={storageOf(art)} size={92} /></div>
        <div className="rcp-body">
          <div className="rcp-head">
            <FitLine className="rcp-name">{nameOf(r.part)}</FitLine>
            <span className="rcp-stars"><Stars value={starsOf(r.best.taste)} size="1em" /></span>
            {price !== undefined ? <span className="rcp-on">{t(lang, '菜單上', 'お品書き', 'On menu')} {money(price)}</span>
              : <span className="rcp-off">{t(lang, '未上架', '未掲載', 'Not listed')}</span>}
          </div>
          <p className="rcp-needs"><b>{t(lang, '材料', '材料', 'Needs')}</b>{needs(r)}</p>
          {how.list.length > 0 && <ol className="rcp-steps">{how.list.map((x, i) => <li key={i}>{x}</li>)}</ol>}
          {how.tips.length > 0 && <p className="rcp-tip">{t(lang, '小提醒：', 'ひとこと：', 'Tip: ')}{how.tips.join(lang === 'en' ? '; ' : '；')}</p>}
          {/* (item 1166) on the menu from here or off it, one button (items 1173, 1174: no price row: the menu's own, on the kitchen's menu) */}
          <div className="nb-publish rcp-publish">
            {price !== undefined ? <UnlistButton lang={lang} onConfirm={() => onUnpublish(r.key)} /> : (() => {
              const at = roast ? menuPrice(dish, r.part) : suggestPrice(r.cost)
              return (
                <button type="button" className="rcp-put" disabled={full}
                  title={full ? t(lang, `菜單滿了（${MENU_MAX} 樣）`, `メニューがいっぱい（${MENU_MAX} 品）`, `The menu’s full (${MENU_MAX})`)
                    : t(lang, `放上菜單：${money(at)}（價錢在廚房的菜單改）`, `メニューに載せる：${money(at)}（値段は厨房のメニューで）`, `On the menu at ${money(at)} (priced on the kitchen’s menu)`)}
                  onClick={() => onPublish({ key: r.key, shop: dish.id, name: r.part.name, ja: r.part.ja, price: at, parts: [r.part] })}>
                  <Glyph id="plus" size="12px" />{t(lang, '上架', '掲載', 'List')}</button>
              )
            })()}
          </div>
        </div>
      </li>,
    )
  }
  return (
    <div className="rcp">
      <MenuProgress dish={dish} lang={lang} entries={entries} />
      {recipes.length === 0
        ? <p className="notebook-empty rcp-empty">{t(lang, '還沒有食譜。關店時在右邊的牌子點菜試做、調味、吃一口，做過的菜就會照最好的那次寫成食譜放在這裡，好吃的按「上架」放上菜單。也可以到「廚房／料理研製」請二廚幫忙試做。',
          'まだレシピがありません。閉店中に右の札から試作して味見すると、一番うまくいった作り方でここに載ります。おいしいものは「掲載」でメニューへ。「厨房／料理研究」で二番手に頼むこともできます。',
          'No recipes yet. While closed, take a dish from the board on the right, season it, taste it: it’s written up here the way it came out best, and the good ones go on the menu with “List”. Or ask the sous chef under Kitchen / Test kitchen.')}</p>
        : <ul className="rcp-list">{rows}</ul>}
    </div>
  )
}
