import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { nameOver } from '@/shops/grill/bar'
import { Movable } from '@/shops/grill/editor/Movable'
import { canvasTex } from './base'
import { ATLAS_H, ATLAS_W, CH, CW, PH, POSTER_ART, PW, paintPosterAtlas } from './coolPosterArt'

/**
 * (item 1199, the owner's 「然後旁邊牆壁多一些清涼海報」, on the stock room's back wall beside its window (item 1198); item 1217, the
 * owner's 「這邊的清涼海報是指辣妹那種」) the summer posters an izakaya's back room has up: three brewers' campaign posters, each a grown
 * woman in a bikini with the drink, and the 氷 flag's 「かき氷はじめました」 (their pictures, and the old paper and tape: coolPosterArt).
 * One picture for all four, one material: in the room's merge, one draw.
 */
/** each poster: its picture, its paper's size in the room (a B2's shape, the notice a little smaller), where it hangs (its middle: back
 * from the wall's far end, up from the floor, both the stock room's measure) and its slant (degrees); its name in the editor.
 * In a row along the plaster over the wainscot (its rail at 0.9, the wall's top 1.65): the notice by the window, then the three posters */
const COOL_POSTERS = [
  { id: 'poster-kakigori', label: '告示（かき氷はじめました）', art: 'kakigori', w: 0.25, back: 0.77, up: 1.27, tilt: 2 },
  { id: 'poster-nagisa', label: '清涼海報（なぎさ生ビール）', art: 'nagisa', w: 0.375, back: 1.113, up: 1.29, tilt: -1.5 },
  { id: 'poster-kamome', label: '清涼海報（かもめハイボール）', art: 'kamome', w: 0.375, back: null, end: 0.832, up: 1.28, tilt: 1.2 },
  { id: 'poster-aozora', label: '清涼海報（青空レモンサワー）', art: 'aozora', w: 0.375, back: 2.167, up: 1.29, tilt: -0.8 },
] as const
const POSTERS_TEX = canvasTex(ATLAS_W, ATLAS_H, paintPosterAtlas)
const POSTERS_MAT = new THREE.MeshToonMaterial({ color: '#ffffff', map: POSTERS_TEX, alphaTest: 0.5 })
POSTERS_MAT.name = 'CoolPosters'
/** one poster's quad: its paper and its tape's margin, facing out of the wall (-x), its picture's cell */
function posterGeometry(p: (typeof COOL_POSTERS)[number]) {
  const w = p.w * (CW / PW), h = p.w * (PH / PW) * (CH / PH)
  const g = new THREE.PlaneGeometry(w, h)
  const [cx, cy] = POSTER_ART[p.art].cell
  const u0 = cx / 2, u1 = (cx + 1) / 2, v1 = 1 - cy / 2, v0 = 1 - (cy + 1) / 2
  const uv = g.attributes.uv as THREE.BufferAttribute
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) ? u1 : u0, uv.getY(i) ? v1 : v0)
  // (turned to face -x, the room, along the wall z)
  g.rotateY(-Math.PI / 2)
  return g
}
const POSTER_TIP = ['海報', '夏天的啤酒、調酒宣傳海報與刨冰告示'] as const
/** the posters on the stock room's back wall (x its face, the room toward -x; zEnd its far end; along z, up y) */
export function CoolPosters({ x, zEnd }: { x: number; zEnd: number }) {
  const meshes = useMemo(() => COOL_POSTERS.map((p) => {
    const m = new THREE.Mesh(posterGeometry(p), POSTERS_MAT)
    m.name = p.id
    m.receiveShadow = true
    m.userData.worldMerge = true
    return m
  }), [])
  useEffect(() => () => { for (const m of meshes) m.geometry.dispose() }, [meshes])
  return (
    <>
      {COOL_POSTERS.map((p, k) => (
        <Movable key={p.id} id={p.id} label={p.label}>
          <primitive object={meshes[k]} position={p.back === null ? [p.end, p.up, zEnd - 0.0084] : [x - 0.002 - k * 0.0004, p.up, zEnd - p.back]}
            rotation={[(p.tilt * Math.PI) / 180, p.back === null ? -Math.PI / 2 : 0, 0, 'YXZ']} {...nameOver(...POSTER_TIP)} />
        </Movable>
      ))}
    </>
  )
}
