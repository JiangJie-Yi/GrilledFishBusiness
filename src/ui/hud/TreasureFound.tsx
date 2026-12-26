// (item 1979, the owner's 「老闆可能會隨機獲得或是有客人、好友贈與的一些小道具物件會放入」) Something new for the treasure chest: a card at the foot of the screen, what it
// is on a patch of the chest's lining, who it's from and its story; there a few seconds (longer while it's pointed at), clicked away. One at a time.
import { memo, useEffect } from 'react'
import { tl, type Lang } from '@/data/i18n'
import { TREASURE_BY, type TreasureId } from '@/data/treasures'
import { TreasurePic } from '@/ui/art/TreasurePic'
import { FitLine } from '@/ui/kit/FitLine'
import { foundSound } from '@/ui/kit/treasureSound'
import { treasureShown, useTreasureBox, useTreasureNews } from '@/ui/kit/treasureStore'
import { whence } from '@/ui/kit/treasureWords'

export const TreasureFound = memo(function TreasureFound({ lang }: { lang: Lang }) {
  const id = useTreasureNews(), { open } = useTreasureBox()
  // (the chest open: it's seen in there)
  useEffect(() => { if (id && open) treasureShown(id) }, [id, open])
  return id && !open ? <Found key={id} lang={lang} id={id} /> : null
})
function Found({ lang, id }: { lang: Lang; id: TreasureId }) {
  const { got, books } = useTreasureBox(), { name, about, grade, made, size: [w, h] } = TREASURE_BY[id]
  useEffect(() => foundSound(made, grade), [made, grade])
  return (
    <button type="button" className={`treasure-found is-g${grade}`} onClick={() => treasureShown(id)} onAnimationEnd={(e) => { if (e.target === e.currentTarget) treasureShown(id) }}
      aria-label={tl(lang, `藏寶箱多了一件：${name[0]}`, `宝箱に「${name[1]}」`, `New in the treasure chest: ${name[2]}`)}>
      <span className="treasure-patch" style={{ '--fit': Math.max(w, h) } as React.CSSProperties}><TreasurePic id={id} /></span>
      <span className="treasure-found-words">
        <FitLine className="treasure-whence">{whence(lang, id, got, books)}</FitLine>
        <FitLine className="treasure-name">{tl(lang, ...name)}</FitLine>
        <FitLine className="treasure-about">{tl(lang, ...about)}</FitLine>
      </span>
    </button>
  )
}
