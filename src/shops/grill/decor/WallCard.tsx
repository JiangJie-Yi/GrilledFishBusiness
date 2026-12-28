// (item 2034, the owner's 「門口名人簽名是漸進式獲得」) Something new hung by the way in: a card at the foot of the screen as the treasure chest's is (ui/hud/TreasureFound),
// its own picture on a patch of the wall's plaster, swinging twice as it's let go, where it's gone and what's said of it. One at a time, the chest's own first.
import { memo, useEffect, useRef } from 'react'
import { tl, type Lang } from '@/data/i18n'
import { tipIn } from '@/data/tipText'
import { FAME_BY, type FameId } from '@/data/wallFame'
import { FitLine } from '@/ui/kit/FitLine'
import { foundSound } from '@/ui/kit/treasureSound'
import { useTreasureNews } from '@/ui/kit/treasureStore'
import { useWallNews, wallNewsShown } from '@/ui/kit/wallFameStore'
import { pieceShown } from './wallPhotos'
import { whenWallPic } from './wallPics'

export const WallCard = memo(function WallCard({ lang }: { lang: Lang }) {
  const id = useWallNews(), chest = useTreasureNews()
  return id && !chest ? <Hung key={id} lang={lang} id={id} /> : null
})
/** a piece's picture, off the file the wall has it from, its longer side to its patch */
const PiecePic = memo(function PiecePic({ id, zh }: { id: string; zh: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null), shown = pieceShown(id, zh)
  useEffect(() => {
    if (!shown) return
    const [x, y, w, h] = shown.at
    whenWallPic(shown.file, (img) => { const g = ref.current?.getContext('2d'); if (g) { g.clearRect(0, 0, w, h); g.drawImage(img, x, y, w, h, 0, 0, w, h) } })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- (worked out from these two)
  }, [id, zh])
  return shown && <canvas ref={ref} width={shown.at[2]} height={shown.at[3]} className={shown.round ? 'is-round' : undefined} />
})
function Hung({ lang, id }: { lang: Lang; id: FameId }) {
  const { on } = FAME_BY[id], [title, hint] = pieceShown(id, lang === 'zh')?.tip ?? ['', ''], name = tipIn(title, lang)
  useEffect(() => foundSound(on === 'cork' ? 'paper' : 'wood', 0), [on])
  const where = on === 'cork' ? tl(lang, '貼到門口的留言板', '入口の伝言板に貼りました', 'Pinned on the board by the door') : tl(lang, '掛到門口的牆上', '入口の壁に掛けました', 'Up on the wall by the door')
  return (
    <button type="button" className="treasure-found is-g0" onClick={() => wallNewsShown(id)} onAnimationEnd={(e) => { if (e.target === e.currentTarget) wallNewsShown(id) }} aria-label={`${where}：${name}`}>
      <span className="wall-patch"><PiecePic id={id} zh={lang === 'zh'} /></span>
      <span className="treasure-found-words">
        <FitLine className="treasure-whence">{where}</FitLine>
        <FitLine className="treasure-name">{name}</FitLine>
        <FitLine className="treasure-about">{tipIn(hint, lang)}</FitLine>
      </span>
    </button>
  )
}
