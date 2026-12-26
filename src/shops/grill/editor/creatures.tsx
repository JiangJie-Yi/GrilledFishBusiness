// (item 1865, the owner's 「貓咪與蟑螂、老鼠只要是生物也得算進去，只是要分類好」) The shop's animals on the character viewer's stand, each the very figure
// drawn in the shop: the cats off the street (guestbar/strayCat's, in each coat, by its own poses and its own walk) and the pests (guestbar/pests').
import { useContext, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { CAT_COATS, type CatCoat } from '@/game/world/strayCats'
import { CAT_URL, crouch, easePose, faceOn, gait, groom, makeFigure, posed, sit, stand, STRIDE, WALK, zero, type Figure } from '@/shops/grill/guestbar/strayCat'
import { MANNER } from '@/shops/grill/guestbar/catMoves'
import { PestFigure, STAND_SPEED, type PestKind } from '@/shops/grill/guestbar/pests'
import { OnTread } from '@/scene/people/tread'

/** what one's to do on the stand: a cat all of them, a pest stand or go */
export type CreatureAct = 'stand' | 'walk' | 'sit' | 'groom' | 'low'
export type Creature = { cat: CatCoat } | { pest: PestKind }
/** (item 1963) how fast one goes on its feet (the bar's units a second: a cat at its coat's own walk) */
export const creatureSpeed = (of: Creature) => ('cat' in of ? WALK * MANNER[of.cat].pace : STAND_SPEED[of.pest])

/**
 * The cats made for the viewer, one of each coat for each of its places (the stage, a portrait), kept once made: its little canvas has a graphics
 * context of its own, and a coat's picture shared with the street's cats (one picture, a place on it each: coatOn), let go of and sent up again as one
 * cat took the next one's place, came up black. Each has its own quarter of it here.
 */
const CATS = new Map<string, Figure>()
const COAT_CELL = 512, COAT_EDGE = 16
function catOf(gltf: { scene: THREE.Group }, coat: CatCoat, place: string) {
  const key = `${place}|${coat}`
  let fig = CATS.get(key)
  if (fig) return fig
  fig = makeFigure(gltf)
  const all = fig.mat.map, img = all?.image as (CanvasImageSource & { width: number }) | undefined
  if (all && img) {
    const k = Math.max(0, CAT_COATS.indexOf(coat)), u = img.width / (2 * COAT_CELL), size = COAT_CELL - 2 * COAT_EDGE
    const c = document.createElement('canvas')
    c.width = c.height = size
    c.getContext('2d')!.drawImage(img, ((k % 2) * COAT_CELL + COAT_EDGE) * u, (Math.floor(k / 2) * COAT_CELL + COAT_EDGE) * u, size * u, size * u, 0, 0, size, size)
    const own = new THREE.CanvasTexture(c)
    own.flipY = all.flipY
    own.colorSpace = all.colorSpace
    own.anisotropy = 4
    fig.mat.map = own
    all.dispose()
  }
  fig.root.visible = true
  CATS.set(key, fig)
  return fig
}

function CatOnStand({ coat, act, place }: { coat: CatCoat; act: CreatureAct; place: string }) {
  const gltf = useGLTF(CAT_URL) as unknown as { scene: THREE.Group }
  const fig = useMemo(() => catOf(gltf, coat, place), [gltf, coat, place])
  const pose = useRef({ cur: zero(), want: zero(), ph: 0, t: 0, begun: false, gone: 0 }), tread = useContext(OnTread)
  useFrame((_, dt0) => {
    const s = pose.current, dt = Math.min(dt0, 0.1), p = s.want
    s.t += dt
    // (item 1851: as its coat walks on the street; item 1963: its paws by how far the floor's gone under them)
    const m = MANNER[coat], went = tread ? (tread.gone - s.gone) / tread.size : 0
    s.gone = tread?.gone ?? 0
    if (act === 'walk') { s.ph = (s.ph + went / (STRIDE * m.stride)) % 1; gait(p, s.ph, false, s.t, STRIDE * m.stride, m) }
    else if (act === 'sit') sit(p, 0.35 * Math.sin(s.t * 0.7), s.t)
    else if (act === 'groom') groom(p, s.t)
    else if (act === 'low') crouch(p)
    else stand(p, 0.35 * Math.sin(s.t * 0.7), s.t)
    // (there at once as it's first put on the stand, for its fitting)
    if (s.begun) easePose(s.cur, p, dt)
    else { Object.assign(s.cur, p); s.begun = true }
    posed(fig, s.cur)
    faceOn(fig, 0, s.t % 4.1 < 0.16 ? 1 : 0)
  })
  return <primitive object={fig.root} />
}

/** `place`: which of the viewer's it's for */
export function CreatureOnStand({ of, act, place }: { of: Creature; act: CreatureAct; place: 'stage' | 'portrait' }) {
  return 'cat' in of ? <CatOnStand coat={of.cat} act={act} place={place} /> : <PestFigure kind={of.pest} run={act === 'walk'} />
}
