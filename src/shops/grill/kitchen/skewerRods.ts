// The grill skewers as they stand in their buckets (kitchen/SkewerStore) and as they're carried off to be washed and back (guestbar/skewerBunch): one shape, two skins
import * as THREE from 'three'
import { ironSkewer } from './skewerShape'

/** a grill skewer (skewerShape: the same one as on the food, a flat bar to a point, a little steel fish at its top for a handle, item 711),
 * as long as shows standing in a holder (they stand point down in it, their upper part and fish out of it); its middle at its origin; its
 * fish a little smaller than the loop's size was (0.012), the bucket's bunch not one crowd of fish */
export const ROD = (() => {
  const g = ironSkewer(0.176, 0.0045, 0.002, 0.02, 0.0105)
  g.translate(0, -0.1, 0)
  return g
})()
export const STEEL = new THREE.MeshStandardMaterial({ color: '#c9ccd1', metalness: 0.85, roughness: 0.35 })
export const SOOTY = new THREE.MeshStandardMaterial({ color: '#7d7a75', metalness: 0.7, roughness: 0.6 })
