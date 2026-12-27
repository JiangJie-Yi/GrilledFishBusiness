// (item 1879, the owner's 「點開寶箱會打開介面，有格子的那種」; item 1979, his 「這邊要叫藏寶箱…請參考Diablo的道具格式」) The treasure chest under the beckoning
// cats, opened by a click on it (shops/grill/guestbar/catHoard): the chest itself seen into from above (blender/treasures.py's), each thing lying on as
// many of its squares as it takes, to be laid out as one likes (ui/panels/StashBox, the safe's panel too), all laid out again at a press; pointed at, its card says
// what it is and who gave it; clicked, it's taken out and seen large, those with a voice heard. What it hasn't got is only in the album (圖鑑), a mount left for each and how it's come by.
import { memo, useState, type CSSProperties } from 'react'
import { tl, type Lang } from '@/data/i18n'
import { GRADES, TREASURE_BY, TREASURES, type TreasureId } from '@/data/treasures'
import { laid, LUCK, type Got, type TreasureBooks } from '@/game/play/treasures'
import { Glyph } from '@/ui/art/GameIcons'
import { TreasurePic } from '@/ui/art/TreasurePic'
import { CHEST_PIC } from '@/ui/art/treasureSheet'
import { FitLine } from '@/ui/kit/FitLine'
import { treasureTune } from '@/ui/kit/treasureSound'
import { layTreasure, shutTreasureBox, tidyTreasures, treasureSeen, useTreasureBox } from '@/ui/kit/treasureStore'
import { farOf, howOf, whence } from '@/ui/kit/treasureWords'
import { tabSound, usePanelSound } from '@/ui/kit/uiSound'
import { StashBox } from './StashBox'

/** a thing's card: its name in its grade's colour, its story, where it's from, what it does */
function Words({ lang, id, got, books }: { lang: Lang; id: TreasureId; got: Got; books: TreasureBooks }) {
  const t = TREASURE_BY[id]
  return (
    <>
      <p className="treasure-name"><FitLine>{tl(lang, ...t.name)}</FitLine><small>{tl(lang, ...GRADES[t.grade])}</small></p>
      <FitLine className="treasure-about">{tl(lang, ...t.about)}</FitLine>
      <FitLine className="treasure-whence">{whence(lang, id, got, books)}</FitLine>
      {t.lucky && <FitLine className="treasure-luck">{tl(lang, `帶來好運：客人多 ${Math.round(LUCK * 100)}%`, `福を招く：お客さん +${Math.round(LUCK * 100)}%`, `Lucky: ${Math.round(LUCK * 100)}% more customers`)}</FitLine>}
    </>
  )
}

export const TreasureBox = memo(function TreasureBox({ lang }: { lang: Lang }) {
  const { open, got, books } = useTreasureBox()
  usePanelSound(open)
  return open ? <Chest lang={lang} got={got} books={books} /> : null
})

function Chest({ lang, got, books }: { lang: Lang; got: Got; books: TreasureBooks }) {
  const [album, setAlbum] = useState(false)
  const have = TREASURES.filter((t) => t.id in got)
  const leaf = (on: boolean) => { tabSound(); setAlbum(on) }
  const title = tl(lang, '藏寶箱', '宝箱', 'Treasure Chest')
  return (
    <StashBox<TreasureId> lang={lang} title={title} name={album ? tl(lang, '圖鑑', '図鑑', 'Album') : title} pic={CHEST_PIC} onShut={shutTreasureBox}
      things={have.map(({ id, name, grade, size, made }) => ({
        id, name: tl(lang, ...name), grade, size, made, at: got[id]!.at ?? [0, 0], fresh: got[id]!.fresh, pic: <TreasurePic id={id} />, words: <Words lang={lang} id={id} got={got} books={books} />,
      }))}
      would={(id, at) => laid(got, id, at)} lay={layTreasure} onSeen={treasureSeen} onOut={(id) => { const { tune } = TREASURE_BY[id]; if (tune) treasureTune(tune) }}
      cover={album && <Album lang={lang} got={got} books={books} />} onCoverShut={() => leaf(false)}
      tags={<>
        {!album && <button type="button" onClick={() => { tidyTreasures(); tabSound() }}><Glyph id="tidy" size={15} />{tl(lang, '整理', '整理', 'Tidy')}</button>}
        <button type="button" onClick={() => leaf(!album)} aria-pressed={album}><Glyph id={album ? 'box' : 'book'} size={15} />{album ? tl(lang, '回箱子', '箱に戻る', 'Chest') : <>{tl(lang, '圖鑑', '図鑑', 'Album')}<small>{have.length} / {TREASURES.length}</small></>}</button>
      </>} />
  )
}

/** the album: a mount for each there is, what's been got printed on its own, how the rest are come by told as one's pointed at */
function Album({ lang, got, books }: { lang: Lang; got: Got; books: TreasureBooks }) {
  const [on, setOn] = useState<TreasureId | null>(null), n = TREASURES.filter((t) => t.id in got).length
  const t = on && TREASURE_BY[on]
  return (
    <div className="treasure-album" onPointerLeave={() => setOn(null)}>
      <ul>
        {TREASURES.map(({ id, size: [w, h], name, grade }) => (
          <li key={id}>
            <button type="button" className={id in got ? `is-g${grade}` : 'is-missing'} aria-label={id in got ? tl(lang, ...name) : howOf(lang, id, books)} style={{ '--fit': Math.max(w, h) } as CSSProperties} onPointerEnter={() => setOn(id)} onFocus={() => setOn(id)}>
              {id in got && <TreasurePic id={id} />}
            </button>
          </li>
        ))}
      </ul>
      <footer aria-live="polite">
        {!t ? <><FitLine className="treasure-name">{tl(lang, `收到 ${n} 件，還有 ${TREASURES.length - n} 件`, `${n} 点、あと ${TREASURES.length - n} 点`, `${n} found, ${TREASURES.length - n} to come`)}</FitLine><FitLine className="treasure-about">{tl(lang, '指著空格，看怎麼得到', '空きを指すと手に入れ方', 'Point at an empty mount for how to get it')}</FitLine></>
          : t.id in got ? <><FitLine className="treasure-name">{tl(lang, ...t.name)}</FitLine><FitLine className="treasure-about">{whence(lang, t.id, got, books)}</FitLine></>
          : <><FitLine className="treasure-name">{tl(lang, '還沒有', 'まだない', 'Not yet')}{farOf(lang, t.id, books) && <small>{farOf(lang, t.id, books)}</small>}</FitLine><FitLine className="treasure-about">{howOf(lang, t.id, books)}</FitLine></>}
      </footer>
    </div>
  )
}
