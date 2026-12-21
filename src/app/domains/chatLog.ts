// (item 1140: out of App.tsx) the talk log on the page, the goals and the house
import { useRef, useCallback, type UIEvent, useLayoutEffect, useEffect } from 'react'
import { BOSS_FX } from '@/shops/grill/staff/Boss'
import { goalBonus } from '@/game/money/dayGoal'
import { tl } from '@/data/i18n'
import { DISHES } from '@/data/menu'
import { fullHouse } from '@/game/money/fullHouse'
import { GRILL_SEATS } from '@/shops/grill/bar'
import { blessingSound, stampSound } from '@/ui/kit/uiSound'
import { onStampUp, stampHouse } from '@/ui/kit/stampStore'
import { stampLine } from '@/ui/hud/crowdWords'
import type { ChatCore } from '@/app/core/chat'
import type { MoneyCore } from '@/app/core/money'
import type { GuestsPart } from './guests'
import type { KitchenCore } from '@/app/core/kitchen'
import type { ShopCore } from '@/app/core/shop'
import { money } from '@/data/currency'

export function useChatLog(chatCore: ChatCore, moneyCore: MoneyCore, shopCore: ShopCore, kitchenCore: KitchenCore, guestsPart: GuestsPart) {
  const { chat, chatPinned, langRef, talk } = chatCore
  const { dayStart } = moneyCore
  const { ai } = shopCore
  const { active } = kitchenCore
  const { guestsBy } = guestsPart
  // (the log's list, and whether it's at its newest (not scrolled up to read back): kept at the foot as lines come in while it is)
  const chatEl = useRef<HTMLUListElement>(null)
  // (held at the newest unless it's been scrolled up to read)
  const onChatScroll = useCallback((e: UIEvent<HTMLUListElement>) => { const el = e.currentTarget; chatPinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 24 }, [chatPinned])
  useLayoutEffect(() => { const el = chatEl.current; if (el && chatPinned.current) el.scrollTop = el.scrollHeight }, [chat, chatPinned])
  // (the wheel over the log scrolls it, though the pointer goes through it: taken before the view's zoom has it)
  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      const el = chatEl.current
      if (!el || el.scrollHeight <= el.clientHeight + 1) return
      const r = el.getBoundingClientRect()
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return
      el.scrollTop += e.deltaY
      e.preventDefault()
      e.stopPropagation()
    }
    window.addEventListener('wheel', onWheel, { capture: true, passive: false })
    return () => window.removeEventListener('wheel', onWheel, { capture: true })
  }, [])
  // (today's target for the takings passed (ui/DayGoal, item 175): the owner delighted, a hop, coins and hearts, and his word in the log)
  const onGoal = useCallback(() => {
    const st = dayStart.current
    if (!st) return
    // (made, for the day's sheet, whatever's given back after: those still waiting as it shuts are refunded, and the sheet said it was missed
    // after the shop had cheered it)
    st.made = true
    BOSS_FX.joyAt = performance.now()
    const sum = `${money(st.goal.toLocaleString('en-US'))}`
    // (and what it brings (item 650): word going round, more in tomorrow; days running, said so)
    const run = st.streak + 1, more = Math.round(goalBonus(run) * 100)
    talk('owner', run > 1
      ? tl(langRef.current, `今天的目標 ${sum} 達成了！連續 ${run} 天，口碑傳開，明天客人會多 ${more}%！`, `今日の目標 ${sum} 達成！${run} 日連続、評判が広まって明日は客が ${more}% 増えるぞ！`, `Today's target of ${sum} made! ${run} days running: word's going round, ${more}% more customers tomorrow!`)
      : tl(langRef.current, `今天的目標 ${sum} 達成了！口碑傳開，明天客人會多 ${more}%。`, `今日の目標 ${sum} 達成！評判が広まって明日は客が ${more}% 増えるぞ。`, `Today's target of ${sum} made! Word will go round: ${more}% more customers tomorrow.`))
  }, [talk, dayStart, langRef])
  /** (the orders said in the log just now: the same customer's same dish again at once (two of it ordered together, next to each other or
   * not) is its line with how many, 點了 味噌烤香菇×2, as a takeaway's order is called (item 56: two lines the same, one after the other,
   * in a busy evening's log)) */
  // (a full house (大入り, item 209, game/fullHouse): every stool at the bar taken by someone sat at it; a red stamp over the room, its drum
  // and bell, and the owner's word in the log; once as it fills, again only once it's emptied a little and filled again)
  // (item 1775: its card one in the queue with the buffs' (ui/kit/stampStore), ahead of any of theirs waiting; its thump and word as it
  // comes up, below)
  const house = useRef({ armed: true })
  useEffect(() => {
    const g = guestsBy[DISHES[active].id] ?? []
    const seated = g.filter((x) => x.seat !== undefined && x.seat >= 0 && (x.state === 'waiting' || x.state === 'eating')).length
    const r = fullHouse(house.current, seated, ai ? GRILL_SEATS.length : 0)
    house.current = { armed: r.armed }
    if (r.full) stampHouse()
  }, [guestsBy, active, ai])
  // (item 1775: as each card comes up (the full house's, a buff's come on): the drum and the bell, and the owner's word in the log)
  useEffect(() => onStampUp((s) => {
    if (s.kind === 'buff' && s.buff === 'blessed') blessingSound()
    else stampSound()
    talk('owner', stampLine(s, langRef.current))
  }), [talk, langRef])
  return { chatEl, onChatScroll, onGoal }
}
export type ChatLogPart = ReturnType<typeof useChatLog>
