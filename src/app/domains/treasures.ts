// (item 1879) the chest under the beckoning cats: told of the shop's books as they change, and what comes into it said once in the log
import { useCallback, useEffect } from 'react'
import { tl } from '@/data/i18n'
import { TREASURES, type TreasureId } from '@/data/treasures'
import { getClock } from '@/ui/kit/clockStore'
import { onStampUp } from '@/ui/kit/stampStore'
import { fullHouseTreasure, tellTreasures, useTreasureOpen } from '@/ui/kit/treasureStore'
import { SAKE_TASTED } from '@/shops/grill/bar'
import type { ChatCore } from '@/app/core/chat'
import type { MoneyCore } from '@/app/core/money'
import type { ShopCore } from '@/app/core/shop'
import type { DayLogPart } from './dayLog'
import type { StaffPart } from './staff'

export function useTreasures(chatCore: ChatCore, moneyCore: MoneyCore, shopCore: ShopCore, dayLogPart: DayLogPart, staffPart: StaffPart) {
  const { langRef, talk } = chatCore
  const { dayLog } = dayLogPart
  const { tripDay } = staffPart
  const guests = moneyCore.days.total, { stars, n: reviews } = shopCore.shopRating
  // (opened, told again: the sakes tasted aren't the page's own state)
  const open = useTreasureOpen()
  const say = useCallback((id: TreasureId) => {
    const name = TREASURES.find((t) => t.id === id)!.name
    talk('owner', tl(langRef.current, `把「${name[0]}」收進千兩箱了。`, `「${name[1]}」を千両箱にしまっておこう。`, `${name[2]}: into the treasure chest it goes.`))
  }, [talk, langRef])
  useEffect(() => {
    for (const id of tellTreasures({ days: dayLog, guests, stars, reviews, tasted: SAKE_TASTED.list.length, trip: tripDay >= 0 }, getClock().day)) say(id)
  }, [dayLog, guests, stars, reviews, tripDay, open, say])
  useEffect(() => onStampUp((s) => { if (s.kind === 'house' && fullHouseTreasure(getClock().day)) say('ooiri') }), [say])
}
