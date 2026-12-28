import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { CHEF_TALK, chefChips } from '@/data/chefTalk'
import type { Lang } from '@/data/i18n'
import type { Dish } from '@/data/menu'
import { findItem, MENU_MAX, MENU_MIN, partName, recipeKey, signature,
  houseLeft, type Entry, type Part, type Seasoning } from '@/data/recipes'
import { menuKindName, menuMix, offMenu } from '@/game/kitchen/menuMix'
import { Glyph } from '@/ui/art/GameIcons'
import { BOOK_AT, bookAsked, bookAskedAt, onOfficeFocus, type BookView } from '@/ui/kit/officeFocus'
import { panelSound } from '@/ui/kit/uiSound'
import { sectionRank } from '@/data/kitchenDishes'
import type { Notes, Talk, Try } from '@/game/types'
import type { CardAct } from '@/game/kitchen/chefTurn'
import { ChefCard } from './ChefCard'
import type { DaySpecial } from '@/game/kitchen/daySpecial'
import { DishList } from './DishList'
import { TrialLine } from './TrialLine'
import { SYMBOL, currencyNow, inCurrency, money, PLACES, RATE } from '@/data/currency'
import { onYenGrid } from '@/data/osaka'
/** (item 1738) a price in the books (NT$) as typed in the currency shown, and back (to the books' cent) */
export const shown = (ntd: number) => { const p = PLACES[currencyNow()]; return Math.round(inCurrency(ntd) * 10 ** p) / 10 ** p }
export const fromShown = (v: number) => (currencyNow() === 'NTD' ? Math.round(v) : Math.round(v * RATE[currencyNow()] * 100) / 100)

/** a dish's price on the menu, typed over in the currency shown: what's typed (`text`; null, nothing) stays in the box till it's confirmed, beside it or by Enter (item 1917, the owner's
 * 「我直接改價位沒改成功，或許要加個確認鍵會比較好」: each key was put on the menu as it was typed, and the box couldn't be emptied). `set`: just put to its new price */
export function PriceBox({ price, text, set, label, onType, onEnter }: { price: number; text: string | null; set: boolean; label: string; onType: (text: string) => void; onEnter: () => void }) {
  const cents = currencyNow() === 'USD' ? 0.01 : 1
  return (
    <label className={set ? 'is-set' : undefined}>{SYMBOL[currencyNow()]}<input type="number" min={cents} step={cents} inputMode="decimal" aria-label={label} value={text ?? shown(price)}
      onFocus={(ev) => { const el = ev.target; requestAnimationFrame(() => el.select()) }} onChange={(ev) => onType(ev.target.value)}
      onKeyDown={(ev) => { if (ev.key === 'Enter') { ev.preventDefault(); onEnter() } }} /></label>
  )
}

const DONE: Record<Lang, string[]> = {
  zh: ['生', '半熟', '剛好', '偏老', '焦了'],
  ja: ['生', '半生', 'ちょうど', '焼きすぎ', '焦げ'],
  en: ['raw', 'underdone', 'just right', 'overdone', 'burnt'],
}
export const donenessWord = (r: number, lang: Lang) =>
  DONE[lang][r < 0.75 ? 0 : r < 1 ? 1 : r < 1.35 ? 2 : r < 1.8 ? 3 : 4]

/** the best try at each food: what the chefs are shown (they may or may not follow it) */
export const bestOf = (n: Notes[string]) => n.tries.reduce((a, b) => (b.taste > a.taste ? b : a))

/** a dish worked out by trying it: a food, cooked one way (at the grill: with these seasonings) */
export type Recipe = { key: string; part: Part; best: Try; tries: number; cost: number }

/** every way each food of a shop has been tried, by recipe, each with its best try: in the menu's sections (item 470), the tastiest first
 * in each (panels/DishList: those on the menu, and those that aren't) */
export function recipesOf(dish: Dish, notes: Notes, partCost: (p: Part) => number): Recipe[] {
  const roast = dish.roast
  const kind = roast ? 'grill' : 'plain'
  const seasoned = kind !== 'plain'
  const short = (id: string) => roast?.names[id] ?? findItem(dish, id)?.name ?? id
  const recipes: Recipe[] = []
  for (const [id, n] of Object.entries(notes)) {
    const item = findItem(dish, id)
    // (the grill's ready-made sets aren't a dish to work out: their parts are)
    if (!item || (roast && (item as { includes?: object }).includes)) continue
    const by = new Map<string, Try[]>()
    for (const tr of n.tries) {
      const dabs = seasoned ? signature(tr.dabs) : []
      const k = recipeKey(id, dabs)
      by.set(k, [...(by.get(k) ?? []), tr])
    }
    for (const [k, tries] of by) {
      const dabs = seasoned ? signature(tries[0].dabs) : []
      const part: Part = { id, dabs, name: partName(item, short(id), id, dabs, 'zh', kind), ja: partName(item, short(id), id, dabs, 'ja', kind) }
      recipes.push({ key: k, part, best: tries.reduce((a, b) => (b.taste > a.taste ? b : a)), tries: tries.length, cost: partCost(part) })
    }
  }
  return recipes.sort((a, b) => sectionRank(a.part.id) - sectionRank(b.part.id) || b.best.taste - a.best.taste)
}

type Props = {
  dish: Dish
  lang: Lang
  notes: Notes
  entries: Entry[]
  onPublish: (e: Entry) => void
  onUnpublish: (key: string) => void
  onReprice: (key: string, price: number) => void
  /** (item 1917) the shop open: the menu's looked at only, changed once it's shut */
  open: boolean
  /** (item 2032) the day's special, where there's one: first on the menu's list */
  special?: DaySpecial | null
  /** what a part costs to make (the food and what goes on it), and what it's put on the menu at */
  partCost: (p: Part) => number
  putAt: (p: Part) => number
  /** the hired chef who can be asked (null: nobody to ask yet) */
  chef: string | null
  /** what's been said with him, and saying something to him (he answers, and cooks what he's asked) */
  talk: Talk[]
  onTalk: (text: string) => void
  /** (item 2028) a card under his words pressed; on a full menu, what would make way for a dish */
  onCard: (id: number, act: CardAct) => void
  outFor: (id: string) => string | null
}

const t = (lang: Lang, zh: string, ja: string, en?: string) => (lang === 'ja' ? ja : lang === 'en' ? en ?? zh : zh)

/** how far the menu is from opening (item 617: twenty counted, white rice and miso soup not among them, each of the four kinds its share): a
 * bar to the minimum, and what's left to do */
export function MenuProgress({ dish, lang, entries }: { dish: Dish; lang: Lang; entries: Entry[] }) {
  const min = MENU_MIN[dish.id] ?? 1
  const mix = menuMix(entries, min)
  const shortSay = mix.short.map((s) => `${menuKindName(s.kind, lang)} ${s.need - s.have}`).join(lang === 'en' ? ', ' : '、')
  return (
    <div className={`nb-progress${mix.ok ? ' is-ready' : ''}`}>
      <span>{t(lang, `菜單 ${entries.length}/${MENU_MAX}`, `メニュー ${entries.length}/${MENU_MAX}`, `Menu ${entries.length}/${MENU_MAX}`)}</span>
      <i><b style={{ width: `${Math.min(100, (mix.n / min) * 100)}%` }} /></i>
      <small>{mix.ok ? t(lang, '可以營業了', '営業できます', 'Ready to open')
        : mix.short.length ? t(lang, `還缺：${shortSay}`, `あと：${shortSay}`, `Short: ${shortSay}`)
        : t(lang, `還要 ${min - mix.n} 樣（白飯味噌湯不算）`, `あと ${min - mix.n} 品`, `${min - mix.n} more to open`)}</small>
    </div>
  )
}

/**
 * 廚房 (a tab of the office window, beside 人事): the menu (what's on it: re-price, take off, how it's made, make up sets), the dishes the kitchen can make that
 * aren't on it, to put on, and the second cook to ask what's worth trying (料理研製). The first two one list between them (panels/DishList; item 1900: the
 * recipe book was a tab of its own beside this one, item 1156, the same dishes over again)
 */
export function Notebook({ dish, lang, notes, entries, onPublish, onUnpublish, onReprice, open, special, partCost, putAt, chef, talk, onTalk, onCard, outFor }: Props) {
  const [prices, setPrices] = useState<Record<string, string>>({})
  const [picked, setPicked] = useState<string[]>([])
  const [setName, setSetName] = useState('')
  const [draft, setDraft] = useState('')
  const recipes = recipesOf(dish, notes, partCost), off = offMenu(recipes, entries).length
  // one thing at a time: the menu, what's not on it, or the second chef (to begin with, him, once there's one and nothing's been tried; nothing on the menu
  // yet, the dishes there are to put on it)
  // (item 2024: or the one asked for as the office was opened, or since (ui/kit/officeFocus))
  const askedAt = useSyncExternalStore(onOfficeFocus, bookAskedAt)
  const [at, setAt] = useState<{ view: BookView; of: number }>(() => ({ view: bookAsked() ?? (chef && !Object.keys(notes).length ? 'chef' : !entries.length && off ? 'off' : 'menu'), of: askedAt }))
  const view = askedAt > at.of ? BOOK_AT.view : at.view, setView = (v: BookView) => setAt({ view: v, of: askedAt })
  const T = CHEF_TALK[lang]
  const [hello] = useState(() => T.hello())
  const log = useRef<HTMLOListElement>(null)
  // (the latest line in view: by its id (item 2028), as the talk's kept to its last forty and its length then stays the same; and as the chat's opened again)
  const latest = talk[talk.length - 1]
  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight, behavior: 'smooth' })
  }, [latest?.id, view])
  const send = (text: string) => {
    if (!text.trim()) return
    onTalk(text)
    setDraft('')
  }
  const roast = dish.roast
  const full = entries.length >= MENU_MAX
  // (in English, made the menu's way from the food's English name: the dishes carry only their Chinese and Japanese)
  const enOf = (p: { id: string; dabs: Seasoning[]; name: string }) => {
    const item = findItem(dish, p.id)
    return item ? partName(item, item.en ?? p.name, p.id, p.dabs, 'en', roast ? 'grill' : 'plain') : p.name
  }
  const nameOf = (p: { name: string; ja: string; id?: string; dabs?: Seasoning[]; parts?: { id: string; dabs: Seasoning[]; name: string }[] }) =>
    lang === 'ja' ? p.ja : lang !== 'en' ? p.name : p.parts ? p.parts.map(enOf).join(' & ') : p.id && p.dabs ? enOf({ id: p.id, dabs: p.dabs, name: p.name }) : p.name
  // (item 1738: a price typed in the currency shown, kept in the books' NT$ (to the cent: ¥780 is NT$163.80, shown again as ¥780))
  const priceOf = (key: string, fallback: number) => {
    const v = Number(prices[key])
    return Number.isFinite(v) && v > 0 ? fromShown(v) : fallback
  }

  const singles = entries.filter((e) => e.parts.length === 1)
  const setParts = picked.map((k) => entries.find((e) => e.key === k)).filter((e): e is Entry => !!e)
  const setSum = setParts.reduce((n, e) => n + e.price, 0)

  return (
    // (a tab of the office window: 廚房 beside 人事)
    <div className="nb-embedded" aria-label={t(lang, '廚房', '厨房', 'Kitchen')}>
          {/* how far the menu is from opening */}
          <MenuProgress dish={dish} lang={lang} entries={entries} />
          <nav className="nb-views" role="tablist">
            {([['menu', t(lang, '菜單', 'メニュー', 'Menu'), entries.length], ['off', t(lang, '未上架', '未掲載', 'Off menu'), off], ['chef', t(lang, '料理研製', '料理研究', 'Test kitchen'), null]] as const).map(([k, label, n]) => (
              <button key={k} type="button" role="tab" data-view={k} aria-selected={view === k} onClick={() => setView(k)}>
                <Glyph id={k === 'menu' ? 'list' : k === 'off' ? 'book' : 'chef'} size={13} className="is-lead" />{label}{n !== null && <em key={n}>{n}</em>}
              </button>
            ))}
          </nav>

          {open && view !== 'chef' && <p className="nb-lock"><Glyph id="lock" size={14} />{t(lang, '營業中不能上架、下架、改價，打烊後再改', '営業中は掲載・価格を変えられません。閉店後にどうぞ', 'The menu can only be changed once the shop’s shut')}</p>}

          {view === 'menu' && (
            <>
              {entries.length === 0 ? (
                <p className="notebook-empty">{t(lang, '菜單還是空的：到「未上架」把做過的菜上架。上架兩樣以上，就能在這裡組套餐。', 'メニューはまだ空です。「未掲載」から作った料理を載せてください。二品以上でセットも組めます。', 'The menu’s empty: put on what you’ve made from “Off menu”. With two or more on, you can make up sets here.')}</p>
              ) : (
                <DishList shelf="on" dish={dish} lang={lang} recipes={recipes} entries={entries} partCost={partCost} putAt={putAt} onPublish={onPublish} onUnpublish={onUnpublish} onReprice={onReprice} open={open} special={special} />
              )}
              {/* make up a set from what's on the menu */}
              {!open && singles.length >= 2 && (
                <div className="nb-set">
                  <b>{t(lang, '組套餐', 'セットを作る', 'Make a set')}</b>
                  <div className="nb-set-picks">
                    {singles.map((e) => (
                      <label key={e.key} className={picked.includes(e.key) ? 'is-on' : ''}>
                        <input type="checkbox" checked={picked.includes(e.key)}
                          onChange={() => setPicked((p) => (p.includes(e.key) ? p.filter((x) => x !== e.key) : [...p, e.key].slice(0, 6)))} />
                        {nameOf(e)}
                      </label>
                    ))}
                  </div>
                  {setParts.length >= 2 && (
                    <div className="nb-publish">
                      <input className="nb-set-name" value={setName} placeholder={t(lang, `${setParts[0].name}套餐`, `${setParts[0].ja}セット`, `${setParts[0].ja} set`)}
                        onChange={(e) => setSetName(e.target.value)} maxLength={14} />
                      <label>{SYMBOL[currencyNow()]}<input type="number" min={currencyNow() === 'USD' ? 0.01 : 1} step={currencyNow() === 'USD' ? 0.01 : 1} inputMode="decimal" value={prices.__set ?? shown(onYenGrid(setSum * 0.9))}
                        onChange={(e) => setPrices((p) => ({ ...p, __set: e.target.value }))} /></label>
                      <small>{t(lang, `單點合計 ${money(setSum)}`, `単品計 ${money(setSum)}`, `À la carte ${money(setSum)}`)}</small>
                      <button type="button" disabled={full} onClick={() => {
                        const name = setName.trim() || `${setParts[0].name}套餐`
                        onPublish({ key: `set|${picked.join(',')}|${Date.now()}`, shop: dish.id, name, ja: setName.trim() || `${setParts[0].ja}セット`,
                          price: priceOf('__set', onYenGrid(setSum * 0.9)), parts: setParts.flatMap((e) => e.parts) })
                        setPicked([])
                        setSetName('')
                        setPrices((p) => ({ ...p, __set: '' }))
                      }}><Glyph id="plus" size={12} className="is-lead" />{t(lang, '上架套餐', 'セット掲載', 'List the set')}</button>
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {view === 'off' && (off
            ? <DishList shelf="off" dish={dish} lang={lang} recipes={recipes} entries={entries} partCost={partCost} putAt={putAt} onPublish={onPublish} onUnpublish={onUnpublish} onReprice={onReprice} open={open} />
            : <p className="notebook-empty">{recipes.length
              ? t(lang, '會做的菜都在菜單上了。想要新菜，到「料理研製」請二廚試做。', '作れる料理は全部メニューに載っています。新しい料理は「料理研究」で。', 'Everything you can make is on the menu. For something new, ask in the test kitchen.')
              : t(lang, '還沒有做過的菜。關店時在右邊的牌子點菜試做、調味、吃一口，做過的就會列在這裡；也可以請二廚試做。', 'まだ作った料理がありません。閉店中に右の札から試作して味見すると、ここに載ります。', 'Nothing made yet. While closed, take a dish from the board on the right, season it and taste it: it’s listed here. Or ask the sous chef.')}</p>)}

          {view === 'chef' && (
            <div className="nb-chef">
              {chef ? (
                <>
                  <ol className="nb-chat" ref={log} aria-live="polite">
                    <li className="from-chef"><b>{chef}</b>{hello}</li>
                    {talk.map((m) => (
                      <li key={m.id} className={`from-${m.from}${m.card ? ' has-card' : ''}${m.trial ? ' is-trial' : ''}`}>{m.from === 'chef' && <b>{chef}</b>}{m.trial ? <TrialLine at={m.trial} dish={dish} lang={lang} /> : m.text}
                        {/* (item 2028: the dish he's made, to put on the menu from here; what he's to be told, a press away) */}
                        {m.card && <ChefCard id={m.id} card={m.card} dish={dish} lang={lang} entries={entries} open={open} partCost={partCost} onCard={onCard} outFor={outFor} />}
                        {m.chips && <span className="nb-say">{m.chips.map((c) => <button key={c} type="button" disabled={m !== latest} onClick={() => send(c)}>{c}</button>)}</span>}
                      </li>
                    ))}
                    {/* (item 2028: he's heard, at once: three dots till he's answered) */}
                    {latest?.from === 'me' && <li className="from-chef is-thinking" aria-hidden="true"><b>{chef}</b><i /><i /><i /></li>}
                  </ol>
                  <form className="nb-chat-form" onSubmit={(e) => {
                    e.preventDefault()
                    send(draft)
                  }}>
                    <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={T.placeholder} aria-label={T.placeholder} />
                    <button type="submit" disabled={!draft.trim()}><Glyph id="send" size={13} className="is-lead" />{T.send}</button>
                  </form>
                  {/* (things often said, one tap away; the cooking uses up the food) */}
                  <div className="nb-chef-acts">
                    {/* (item 2024: and while any of the house's new dishes hasn't been tried, that next to a menu made up) */}
                    {chefChips(T, houseLeft(notes).length > 0).map((c) => <button key={c} type="button" onClick={() => send(c)}><Glyph id="chat" size={12} className="is-lead" />{c}</button>)}
                  </div>
                </>
              ) : (
                <p className="notebook-empty">{t(lang, '還沒有二廚。到「經營／人事」雇用廚師後，就能問他做菜的意見。',
                  'まだ二番手がいません。人事で料理人を雇うと相談できます。', 'No sous chef yet. Hire a cook under Office / Staff and you can ask them about dishes.')}</p>
              )}
            </div>
          )}
    </div>
  )
}

/**
 * Taking a dish off the menu (item 330, the owner's, 2026-11-18: 「下架的Button要改」): asked twice, so a slip doesn't take it off: the first
 * press arms it (its own icon, 「確定下架？」, filled red, a soft sound), a second within three seconds takes it off; left, it goes back as
 * it was. Its words on one line in each language
 */
export function UnlistButton({ lang, onConfirm }: { lang: Lang; onConfirm: () => void }) {
  const [armed, setArmed] = useState(false)
  useEffect(() => {
    if (!armed) return
    const k = window.setTimeout(() => setArmed(false), 3000)
    return () => window.clearTimeout(k)
  }, [armed])
  return (
    <button type="button" className={`nb-off${armed ? ' is-armed' : ''}`} aria-pressed={armed}
      title={armed ? t(lang, '再按一次就從菜單拿掉', 'もう一度押すとメニューから外す', 'Press again to take it off the menu') : undefined}
      onClick={() => {
        if (!armed) { setArmed(true); panelSound(true); return }
        setArmed(false)
        panelSound(false)
        onConfirm()
      }}>
      <Glyph id={armed ? 'check' : 'minus'} size="12px" />
      {armed ? t(lang, '確定下架？', '外しますか？', 'Unlist it?') : t(lang, '下架', '外す', 'Unlist')}
    </button>
  )
}
