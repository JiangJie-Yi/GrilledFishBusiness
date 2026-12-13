import * as THREE from 'three'

/**
 * (item 1611) The front's roof tiles out in the rain, darker as they're wet, as the earth and the stones before the shop are (ground.tsx's
 * GROUND_WET): their materials as they're made (shopFront's FacadeModel, lanterns' little roofs), each by its name (one made again takes the
 * old one's place: a remount, a hot update), with its colour dry; roofRain.tsx says how wet (setTilesWet). Only their colour changes (a
 * uniform): no program of theirs changes, the shop open or not (rule 7).
 */
type Tinted = THREE.Material & { color: THREE.Color }
const TILES = new Map<string, { mat: Tinted; dry: THREE.Color }>()
/** how much of their dry colour they show now (1 dry) */
let shade = 1

/** a roof's tiles' material, to darken with the wet; its colour now its dry one */
export function wetTile(mat: Tinted) {
  if (TILES.get(mat.name)?.mat === mat) return
  const dry = mat.color.clone()
  TILES.set(mat.name, { mat, dry })
  if (shade !== 1) mat.color.copy(dry).multiplyScalar(shade)
}
/** let go of one no longer drawn (its colour its dry one again) */
export function dryTile(mat: Tinted) {
  const was = TILES.get(mat.name)
  if (was?.mat !== mat) return
  mat.color.copy(was.dry)
  TILES.delete(mat.name)
}
/** every roof's tiles `s` of their dry colour (roofRain's wetShade) */
export function setTilesWet(s: number) {
  if (s === shade) return
  shade = s
  for (const { mat, dry } of TILES.values()) mat.color.copy(dry).multiplyScalar(s)
}
