// (item 2013, the owner's 「保險箱要做的跟藏寶箱一樣」) The safe upstairs, opened by a click on it: the same panel as the treasure chest's (ui/panels/StashBox), its
// picture the safe seen into. The money in it lies on the squares in the currency shown, strapped, loose and in coins, just what's there
// (game/money/safeStacks); only looked at and laid out, never taken: the owner's own trips up with the takings go on as they did.
import { memo, useMemo } from 'react'
import { CASH, cashName, cashText, unitsOf } from '@/data/cash'
import { tl, type Lang } from '@/data/i18n'
import { layStack, placedStacks, safeStacks, sizeOfStack, STRAP, type SafeStack } from '@/game/money/safeStacks'
import type { Currency } from '@/data/currency'
import { CashPic } from '@/ui/art/CashPic'
import { Glyph } from '@/ui/art/GameIcons'
import { CHEST_PIC } from '@/ui/art/treasureSheet'
import { useCurrency } from '@/ui/kit/currency'
import { FitLine } from '@/ui/kit/FitLine'
import { laySafe, shutSafe, useSafe } from '@/ui/kit/safeStore'
import { tabSound, usePanelSound } from '@/ui/kit/uiSound'
import { StashBox } from './StashBox'

/** the safe's own picture, seen from where the chest's is (blender/treasures.py's `safe`): its squares the same */
const PIC = { ...CHEST_PIC, file: 'textures/safe-box.webp' }

/** what a pile's card says: which, how many, what they come to, how they're kept */
function Words({ lang, s, cur }: { lang: Lang; s: SafeStack; cur: Currency }) {
  const sum = cashText(s.v * s.n, cur), n = s.n.toLocaleString('en-US')
  return (
    <>
      <p className="treasure-name"><FitLine>{cashName(lang, s.v, cur)}</FitLine><small>{s.note ? tl(lang, `${n} 張`, `${n}枚`, `${n} ${s.n > 1 ? 'notes' : 'note'}`) : tl(lang, `${n} 枚`, `${n}枚`, `${n} ${s.n > 1 ? 'coins' : 'coin'}`)}</small></p>
      <FitLine className="treasure-about">{tl(lang, `一共 ${sum}`, `合わせて ${sum}`, `${sum} in all`)}</FitLine>
      <FitLine className="treasure-whence">{s.straps
        ? s.straps > 1 ? tl(lang, `${s.straps} 束，每 ${STRAP} 張綁一束`, `${s.straps}束（${STRAP}枚ずつ帯封）`, `${s.straps} straps of ${STRAP}`) : tl(lang, `整整 ${STRAP} 張，用紙帶綁好`, `ちょうど${STRAP}枚、帯封つき`, `A full strap of ${STRAP}`)
        : !s.note ? tl(lang, '零錢', '小銭', 'Small change') : s.v === CASH[cur].notes[0] ? tl(lang, '還沒滿一束的鈔票', 'まだ束になっていない札', 'Loose, not yet a full strap') : tl(lang, '零散的鈔票', 'ばらの札', 'Loose notes')}</FitLine>
    </>
  )
}

export const SafeBox = memo(function SafeBox({ lang }: { lang: Lang }) {
  const { step } = useSafe()
  usePanelSound(step === 'open')
  return step === 'open' ? <Safe lang={lang} /> : null
})

function Safe({ lang }: { lang: Lang }) {
  const { held, lies } = useSafe(), cur = useCurrency(), units = unitsOf(held, cur)
  const list = useMemo(() => safeStacks(units, cur), [units, cur]), at = useMemo(() => placedStacks(list, lies), [list, lies])
  return (
    <StashBox<string> lang={lang} title={tl(lang, '保險箱', '金庫', 'Safe')} pic={PIC} onShut={shutSafe}
      things={list.map((s) => ({
        id: s.id, name: cashName(lang, s.v, cur), n: `×${s.n.toLocaleString('en-US')}`, grade: s.straps ? 2 : s.note ? 1 : 0, size: sizeOfStack(s.id), at: at[s.id].at, made: s.note ? 'paper' : 'metal',
        pic: <CashPic cur={cur} v={s.v} n={s.n} straps={s.straps} />, words: <Words lang={lang} s={s} cur={cur} />,
      }))}
      would={(id, to) => layStack(at, id, to)} lay={(id, to) => { const next = layStack(at, id, to); if (next) laySafe(next); return !!next }}
      tags={<>
        {list.length > 0 && <button type="button" onClick={() => { laySafe({}); tabSound() }}><Glyph id="tidy" size={15} />{tl(lang, '整理', '整理', 'Tidy')}</button>}
        <output>{tl(lang, '共', '合計', 'Total')}<b>{cashText(units, cur)}</b></output>
      </>}>
      {!list.length && <p className="treasure-none"><FitLine>{tl(lang, '現在是空的', '今は空です', 'Nothing in it yet')}</FitLine><FitLine>{tl(lang, '打烊後，老闆會把營收拿上來收好', '閉店後、店主が売上をしまいに来ます', 'The owner puts the takings in after closing')}</FitLine></p>}
    </StashBox>
  )
}
