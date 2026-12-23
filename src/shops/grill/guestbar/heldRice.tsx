// The rice in the third cook's hands (items 1824 and 1831: a white pebble with a dark block in it, and a white disc in the washing bowl, before):
// the rice ball they're shaping and the raw rice they're washing, made with the kitchen's dishes (blender/stovefood.py) and drawn in their material.
import { NO_RAY } from '@/scene/interact/pickable'
import { useStoveFood } from '@/shops/grill/kitchen/stoveFood'

/** the rice ball between their hands (item 129), the grill's own, as big as it's served, lying flat: bare, and with its seaweed on (platerActing shows
 * the one or the other, and stands it up and rolls it over by the group they're in) */
export function HeldRiceBall() {
  const food = useStoveFood()
  return (
    // (in the food's units: two to a metre here)
    <group scale={0.5}>
      <mesh name="ball-bare" geometry={food.shape([['PrepBare', 0]])} material={food.mat} receiveShadow raycast={NO_RAY} userData-inked />
      <mesh name="ball-nori" visible={false} geometry={food.shape([['PrepBall', 0]])} material={food.mat} receiveShadow raycast={NO_RAY} userData-inked />
    </group>
  )
}

/** the raw rice in the washing bowl, under its clouded water */
export function WashedRice() {
  const food = useStoveFood()
  return <mesh name="bowl-rice" geometry={food.shape([['WashRice', 0]])} material={food.mat} position={[0, 0.052, 0]} receiveShadow raycast={NO_RAY} userData-inked />
}
