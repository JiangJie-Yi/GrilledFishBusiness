// (item 1781) What caught the eye of one reading the menu board at the door (guestbar/menuRead's BOARD_READ.think): its picture in a little
// thought bubble over them, of the speech bubbles' glass, off to the side over their head with two small rounds of it trailing down to them
// (a thought's, not a speech's tail): the rounds come one after another up from their head, the cloud floats up after them, rests a
// moment and fades. No words: a picture says it in every language. Kept out of the way of a word they say meanwhile (it's put away while
// their speech bubble's up)
import { memo, useRef, useState, type CSSProperties } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Html } from '@/scene/interact/Html'
import { useSaid } from '@/ui/kit/speechStore'
import { FoodArt, hasFoodArt } from '@/ui/art/FoodArt'
import { Glyph } from '@/ui/art/GameIcons'
import { storageOf } from '@/data/storage'
import { LABEL_STYLE, LABEL_Z } from './labelStyle'
import { BOARD_READ, type Thought } from './menuRead'

/** each thought up just now, drawn again only as one goes up or comes down */
export const BoardThoughts = memo(function BoardThoughts() {
  const [ver, setVer] = useState(BOARD_READ.ver)
  useFrame(() => { if (BOARD_READ.ver !== ver) setVer(BOARD_READ.ver) })
  const list: [number, Thought][] = []
  for (const [id, th] of BOARD_READ.think) list.push([id, th])
  return <>{list.map(([id, th]) => <ThoughtOver key={`${id}:${th.at}`} id={id} th={th} />)}</>
})

/** one thought, kept over its thinker's head as they go (their group's place in the bar's frame, where this is drawn too) */
function ThoughtOver({ id, th }: { id: number; th: Thought }) {
  const g = useRef<THREE.Group>(null)
  const said = useSaid(id)
  useFrame(() => {
    const o = g.current
    if (!o) return
    o.position.copy(th.obj.position)
    o.position.y += th.h
  })
  // (the dish's own picture, as the menu and the pantry draw it; a bowl for one there's none of)
  const art = th.dish?.id && hasFoodArt(th.dish.id) ? th.dish.id : null
  const style = { '--out': `${Math.max(0, th.until - th.at - 260)}ms` } as CSSProperties
  return (
    <group ref={g}>
      {!said && (
        <Html center zIndexRange={LABEL_Z} style={LABEL_STYLE}>
          <div className="g3-think" style={style} aria-hidden="true">
            <i className="think-dot is-small" />
            <i className="think-dot is-mid" />
            <span className="think-cloud">{art ? <FoodArt id={art} store={storageOf(art)} size={28} /> : <Glyph id="bowl" size={18} />}</span>
          </div>
        </Html>
      )}
    </group>
  )
}
