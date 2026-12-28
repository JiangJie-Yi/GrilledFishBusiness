import type { Lang } from '@/data/i18n'
import type { Dish } from '@/data/menu'
import { MENU_MAX, recipeKey, signature, type Entry, type Part } from '@/data/recipes'
import { WHY } from '@/data/chefTalk'
import { dishName, partOf } from '@/game/kitchen/chefChat'
import { stepped, whyOf, type CardAct } from '@/game/kitchen/chefTurn'
import { capSides } from '@/game/kitchen/sideDish'
import { findItem, SEASON_NAME } from '@/data/recipes'
import { money } from '@/data/currency'
import type { TalkCard } from '@/game/types'
import { Glyph } from '@/ui/art/GameIcons'
import { DishArt } from '@/ui/art/DishArt'
import { FitLine } from '@/ui/kit/FitLine'
import { tabSound } from '@/ui/kit/uiSound'

/*
 * What the second cook puts in front of the owner in the talk with him (item 2028, the owner's 「這個有BUG，假設是我手動key字，他不會有反應。」: he made it, said so, and what was to be done with it was on
 * another page): the dish he's made, on a slip of paper as it's served (the recipe page's own picture), how it came out in a seal and why in one line, what it's to be sold at with a step down and up, and
 * one press to put it on the menu; on it, it's a wooden tag as the one gone up on the shop's wall, with a press to take it back. A full menu, the press takes its worst seller off for it, by its name;
 * with customers in, it waits (item 1917). A dish taken off, or priced anew, is a tag of its own, to be taken back the same.
 */

type Props = {
  id: number
  card: TalkCard
  dish: Dish
  lang: Lang
  entries: Entry[]
  /** customers in: nothing on the menu changed (item 1917) */
  open: boolean
  partCost: (p: Part) => number
  onCard: (id: number, act: CardAct) => void
  /** on a full menu, what makes way for it */
  outFor: (id: string) => string | null
}
const t = (lang: Lang, zh: string, ja: string, en: string) => (lang === 'ja' ? ja : lang === 'en' ? en : zh)

export function ChefCard({ id, card, dish, lang, entries, open, partCost, onCard, outFor }: Props) {
  const press = (act: CardAct) => () => onCard(id, act)
  const undo = (
    <button type="button" className="cc-undo" disabled={open} onClick={press({ a: 'undo' })}><Glyph id="undo" size={12} />{t(lang, '復原', '元に戻す', 'Undo')}</button>
  )
  /** a change to the menu as a wooden tag: what it is, what became of it, and back */
  const tag = (name: string, art: string, say: React.ReactNode, end: React.ReactNode, off = false) => (
    <div className={`chef-card is-tag${off ? ' is-off' : ''}`}>
      <span className="cc-pic"><DishArt dish={art} /></span>
      <FitLine className="cc-name" min={11}>{name}</FitLine>
      <span className="cc-say">{say}</span>
      {end}
    </div>
  )
  if (card.kind !== 'dish') {
    const e = card.entry, p = e.parts[0], done = card.did && !card.did.undone
    const name = e.parts.length > 1 ? (lang === 'ja' ? e.ja : e.name) : dishName(dish, p.id, p.dabs, lang), art = recipeKey(p.id, p.dabs)
    const from = money(e.price), to = card.kind === 'price' ? money(card.to) : ''
    const say = card.did?.undone ? t(lang, '已復原', '元のまま', 'As it was') : card.kind === 'off' ? (done ? t(lang, '已下架', '外しました', 'Off the menu') : money(e.price)) : <>{from}<Glyph id="play" size={8} />{to}</>
    return tag(name, art, say, done ? undo : card.did ? null : (
      <button type="button" className="cc-put is-small" disabled={open} onClick={press({ a: 'do' })}>{card.kind === 'off' ? t(lang, '下架', '外す', 'Take off') : t(lang, '改價', '決定', 'Set')}</button>
    ), card.kind === 'off')
  }
  const part = partOf(dish, card.id, signature(card.dabs)), name = lang === 'zh' ? part.name : dishName(dish, card.id, part.dabs, lang), art = recipeKey(card.id, part.dabs)
  // (one name, one dish: on the menu under it, whichever way its seasonings go)
  const on = entries.find((e) => e.parts.length === 1 && e.parts[0].name === part.name)
  if (on) return tag(name, art, <>{card.did ? t(lang, '已上架', '掲載中', 'On the menu') : t(lang, '已在菜單上', '掲載済み', 'On the menu')}<strong>{money(on.price)}</strong></>, card.did ? undo : null)
  const why = whyOf(dish, { id: card.id, dabs: part.dabs }, card.taste), food = findItem(dish, card.id)
  const foodName = !food ? name : lang === 'ja' ? food.ja ?? food.name : lang === 'en' ? (food.en ?? food.name).toLowerCase() : dish.roast?.names[card.id] ?? food.name
  const k = why.k ? SEASON_NAME[lang][why.k] : '', line = WHY[lang](why.say, foodName, k, why.salty)
  // (a small plate no dearer than the cheapest main: item 1673)
  const at = (price: number) => capSides([...entries, { key: '', shop: dish.id, name: '', ja: '', price, parts: [part] }]).at(-1)!.price
  const price = at(card.price), up = at(stepped(price, 1)), cost = partCost(part), out = entries.length >= MENU_MAX ? outFor(card.id) : null
  const step = (to: number) => () => { tabSound(); onCard(id, { a: 'price', price: to }) }
  return (
    <div className="chef-card">
      <span className="cc-pic"><DishArt dish={art} /></span>
      <div className="cc-text">
        <FitLine className="cc-name">{name}</FitLine>
        <FitLine className="cc-why" min={11}>{line.charAt(0).toUpperCase() + line.slice(1)}</FitLine>
      </div>
      {card.taste !== null && <span className="cc-seal" aria-label={t(lang, `${card.taste} 分`, `${card.taste} 点`, `${card.taste} out of 100`)}>{card.taste}</span>}
      <div className="cc-price">
        <button type="button" disabled={open} aria-label={t(lang, '便宜一點', '安く', 'Cheaper')} onClick={step(stepped(price, -1))}><Glyph id="minus" size={14} /></button>
        <strong className={price < cost ? 'is-loss' : undefined} title={price < cost ? t(lang, `低於成本 ${money(cost)}`, `原価 ${money(cost)} を下回ります`, `Under its cost, ${money(cost)}`) : undefined}>{money(price)}</strong>
        <button type="button" disabled={open || up <= price} aria-label={t(lang, '貴一點', '高く', 'Dearer')} onClick={step(up)}><Glyph id="plus" size={14} /></button>
      </div>
      <button type="button" className="cc-put" disabled={open} onClick={press({ a: 'do' })}>
        <Glyph id={open ? 'lock' : out ? 'swap' : 'plus'} size={14} />
        <FitLine min={11}>{open ? t(lang, '收店後', '閉店後に', 'After closing') : out ? t(lang, `換掉〈${out}〉`, `〈${out}〉と入れ替え`, `Swap out ${out}`) : t(lang, '上架', '載せる', 'Put on menu')}</FitLine>
      </button>
      <div className="cc-more">
        {why.say !== 'crisp' && why.say !== 'neat' && why.say !== 'heat' && !!dish.roast && card.id in dish.roast.times && (
          <button type="button" onClick={press({ a: 'retune' })}><Glyph id="refresh" size={12} />{t(lang, '再調一下', '味を変える', 'Another seasoning')}</button>
        )}
        <button type="button" onClick={press({ a: 'another' })}><Glyph id="chef" size={13} />{t(lang, '換一道', '別の料理', 'Another dish')}</button>
      </div>
    </div>
  )
}
