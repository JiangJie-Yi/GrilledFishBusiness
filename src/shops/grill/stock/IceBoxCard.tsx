// (item 2032, the owner's 「特殊魚貨可拿來料理自己吃(提升最大精神值)、烤給員工犒賞(提升親密值)、拿來當高級料理賣(當日限定)」) The ice box's card, by a click on the box in the shop or as a rare fish is put down in
// it: the fish on its ice, and the three things to be done with it, each saying what comes of it and when; pressed, or the fish dragged over to one. And his book of fish rubbings (魚拓帖): a page
// to each of the eight, printed in ink off the fish itself, the biggest he's had of it; one he hasn't, its outline and its season.
import { memo, useRef, useState, type PointerEvent } from 'react'
import type { Lang } from '@/data/i18n'
import { DISHES } from '@/data/menu'
import { money } from '@/data/currency'
import { marketCards } from '@/data/marketText'
import { isSpecial, portionsOf, SPECIAL_FISH, SPECIAL_IDS, weightSaid } from '@/data/specialFish'
import { isFull, pagesOf } from '@/game/play/fishRubbings'
import { spiritMost, vigorAfter } from '@/game/staff/bossVigor'
import { MEAL_BOND, MEAL_PAIR } from '@/game/staff/crewTreat'
import type { Use } from '@/game/stock/specialCatch'
import { FitLine } from '@/ui/kit/FitLine'
import { FoodArt } from '@/ui/art/FoodArt'
import { Glyph } from '@/ui/art/GameIcons'
import { useClock } from '@/ui/kit/clockStore'
import { useEsc } from '@/ui/kit/useEsc'
import { stampSound, usePanelSound } from '@/ui/kit/uiSound'
import { CardHead } from './MarketCards'
import { canUse, openCard, SPECIAL, usedWhen, useSpecial } from './specialNow'

const STORE = DISHES[0].id, USES: readonly Use[] = ['self', 'treat', 'special']
const ICONS = { self: 'bowl', treat: 'people', special: 'flag' } as const

function Box({ lang }: { lang: Lang }) {
  const w = marketCards(lang), { box, up, vigor, had, book } = useSpecial((s) => s.kept)
  // (what may be done, and when, goes by the clock and who's in)
  useClock((c) => Math.floor(c.minute / 5))
  const [over, setOver] = useState<Use | null>(null)
  const held = useRef<{ x: number; y: number; el: HTMLElement } | null>(null)
  const fish = box.fish, id = fish && isSpecial(fish.id) ? fish.id : null
  if (!fish || !id) return <p className="mkt-empty">{w.empty}</p>
  const f = SPECIAL_FISH[id], n = up?.left ?? portionsOf(id, fish.kg)
  const press = (use: Use) => { if (!SPECIAL.app?.use(use)) stampSound() }
  const under = (e: PointerEvent) => (document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-use]')?.dataset.use as Use | undefined) ?? null
  const down = (e: PointerEvent<HTMLElement>) => { held.current = { x: e.clientX, y: e.clientY, el: e.currentTarget }; e.currentTarget.setPointerCapture(e.pointerId); e.currentTarget.classList.add('is-held') }
  const move = (e: PointerEvent) => {
    const h = held.current
    if (!h) return
    h.el.style.translate = `${e.clientX - h.x}px ${e.clientY - h.y}px`
    const u = under(e)
    setOver(u && u !== box.use && !canUse(u) ? u : null)
  }
  const drop = (e: PointerEvent) => {
    const h = held.current, u = h && under(e)
    held.current = null
    setOver(null)
    if (h) { h.el.style.translate = ''; h.el.classList.remove('is-held') }
    if (u && u !== box.use && !canUse(u)) press(u)
  }
  const does: Record<Use, string> = {
    self: w.does.self(spiritMost(vigor), spiritMost(vigorAfter(vigor, !had.includes(id)))), treat: w.does.treat(MEAL_BOND.feast, MEAL_PAIR.feast), special: w.does.special(n, money(up?.price ?? f.price)),
  }
  return (<>
    <div className="mkt-ice">
      <span className="mkt-fish" onPointerDown={down} onPointerMove={move} onPointerUp={drop} onPointerCancel={drop}><FoodArt id={id} store={STORE} size={150} band /></span>
      <p><b><FitLine min={13}>{f.name[lang]}</FitLine></b><span>{w.whole(weightSaid(fish.kg), portionsOf(id, fish.kg))}</span><small>{f.about[lang]}</small></p>
      <span className="mkt-stamp">{w.rare}</span>
    </div>
    <div className="mkt-uses">
      {USES.map((u) => {
        const no = canUse(u), on = box.use === u
        return (
          <button key={u} type="button" data-use={u} className={`is-${u}${on ? ' is-on' : ''}${over === u ? ' is-over' : ''}`} disabled={!!no && !on} aria-pressed={on} onClick={() => press(u)}>
            <Glyph id={ICONS[u]} size={22} /><b><FitLine min={11}>{w.use[u]}</FitLine></b><span><FitLine min={9}>{does[u]}</FitLine></span>
            <small>{on ? (u === 'special' && up ? w.left(up.left) : <><Glyph id="check" size={10} />{w.set}・{w.when[u === 'special' ? 'wall' : usedWhen(u)]}</>) : no ? w.not[no] : w.when[u === 'special' ? 'wall' : usedWhen(u)]}</small>
          </button>
        )
      })}
    </div>
    <footer><small>{!box.use ? w.unsaid : canUse(box.use) ? '' : w.again}</small><button type="button" className="mkt-book" onClick={() => openCard('book')}><Glyph id="fish" size={14} />{w.book}<b>{pagesOf(book)}/8</b></button></footer>
  </>)
}

function Book({ lang }: { lang: Lang }) {
  const w = marketCards(lang), book = useSpecial((s) => s.kept.book)
  return (<>
    <ol>
      {SPECIAL_IDS.map((id) => {
        const p = book[id], f = SPECIAL_FISH[id]
        return (
          <li key={id} className={p ? 'is-had' : ''} title={p ? f.about[lang] : undefined}>
            <FoodArt id={id} store={STORE} size={104} band />
            <b><FitLine min={11}>{p ? f.name[lang] : '？'}</FitLine></b>
            {p ? <span>{weightSaid(p.kg)}・{w.page(p.day)}</span> : <span><FitLine min={9}>{f.season[lang]}</FitLine></span>}
            <small>{p ? `${p.how ? w.how[p.how] : ''}${p.times > 1 ? `${p.how ? '・' : ''}${w.times(p.times)}` : ''}` : ''}</small>
          </li>
        )
      })}
    </ol>
    <p>{isFull(book) ? w.flag : w.goal}</p>
  </>)
}

export const IceBoxCard = memo(function IceBoxCard({ lang }: { lang: Lang }) {
  const card = useSpecial((s) => (s.card === 'box' || s.card === 'book' ? s.card : null)), w = marketCards(lang)
  usePanelSound(!!card)
  useEsc(!!card, () => openCard(null))
  if (!card) return null
  return card === 'box'
    ? <section className="mkt-card mkt-box" aria-label={w.ice}><CardHead title={w.ice} close={w.close} onClose={() => openCard(null)} /><Box lang={lang} /></section>
    : <section className="mkt-card mkt-prints" aria-label={w.book}><CardHead title={w.book} close={w.close} onClose={() => openCard(null)} /><Book lang={lang} /></section>
})
