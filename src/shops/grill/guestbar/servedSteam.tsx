import { memo, useState } from 'react'
import type * as THREE from 'three'
import { GRILL_SCALE } from '@/shops/grill/bar'
import { Wisp } from '@/shops/grill/roasting/piece'

/** what comes hot from the stove and the fryer (the tofu, the pickles and the hand roll don't) */
const HOT = new Set(['Tamagoyaki', 'Omurice', 'Fries', 'Tempura', 'Edamame', 'EggDropSoup'])
/** how far over the counter it steams from: a dish's food, a bowl's rim */
const DISH_UP = 0.03, SOUP_UP = 0.045
const HERE: [number, number, number] = [0, 0, 0]

/** (item 1831, the owner's 「看起來就很好吃」) a little steam off what's hot as it's set down before a customer, gone in a few seconds, the same as
 * over the food off the fire: the stove's and the fryer's dishes, and the miso soup */
export const ServedSteam = memo(function ServedSteam({ dishes, soups }: { dishes: { key: string; id: string; at: THREE.Vector3 }[]; soups: { key: string; at: THREE.Vector3 }[] }) {
  return (
    <>
      {dishes.map((d) => HOT.has(d.id) && <Puff key={`${d.key}:${d.id}`} at={d.at} up={d.id === 'EggDropSoup' ? SOUP_UP : DISH_UP} />)}
      {soups.map((b) => <Puff key={b.key} at={b.at} up={SOUP_UP} />)}
    </>
  )
})

/** one that steams once, however long its dish stays there (a Wisp is made in the kitchen's units, the bar's drawn GRILL_SCALE as large) */
function Puff({ at, up }: { at: THREE.Vector3; up: number }) {
  const [gone, setGone] = useState(false)
  return gone ? null : <group position={[at.x, at.y + up, at.z]} scale={1 / GRILL_SCALE}><Wisp at={HERE} onDone={() => setGone(true)} /></group>
}
