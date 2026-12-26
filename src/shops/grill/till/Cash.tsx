// (item 1978) The money in the room, a component each: the file of the currency shown (CashModels), and money lying one on another somewhere (CashPile). What
// it looks like and how it's put together are cashModel's; the register's drawer, the walnut stand's two, the change tray and whoever has some in hand say
// how many of what.
import { memo, Suspense, useEffect, useLayoutEffect, useMemo, useSyncExternalStore } from 'react'
import { useGLTF } from '@react-three/drei'
import type * as THREE from 'three'
import { currencyNow } from '@/data/currency'
import { NO_RAY } from '@/scene/interact/pickable'
import { useStudio } from '@/scene/render/studio'
import { useCurrency } from '@/ui/kit/currency'
import { cashNow, cashUrl, onCash, showCash, type CashSet } from './cashModel'

function CashFile() {
  const cur = useCurrency()
  const gltf = useGLTF(cashUrl(cur)) as unknown as { scene: THREE.Group }
  useLayoutEffect(() => showCash(cur, gltf.scene), [cur, gltf])
  useStudio()
  return null
}
/** the money's file, the currency shown's: another fetched as it's picked, the last one's money left where it is till it's here (nothing else waits on it) */
export const CashModels = memo(function CashModels() { return <Suspense fallback={null}><CashFile /></Suspense> })
// (the one shown with the rest of the shop as it loads; the other two only if they're picked)
useGLTF.preload(cashUrl(currencyNow()))

/** the money that's drawn now; null till the first file's here */
export const useCash = () => useSyncExternalStore(onCash, cashNow)
/** a shape put together of the money shown, again only as `of` changes (what it's of: '' nothing), the last one let go */
export function useCashShape(set: CashSet | null, of: string, make: (set: CashSet) => THREE.BufferGeometry | null) {
  // (made anew for another currency's money or another pile, not for another `make`: it's the same one, written where it's called)
  // oxlint-disable-next-line react-hooks/exhaustive-deps
  const shape = useMemo(() => (set && of ? make(set) : null), [set, of])
  useEffect(() => () => shape?.dispose(), [shape])
  return shape
}
/** money lying somewhere: one shape, one draw, the pointer let through it (what it's in takes it) */
export function CashPile({ of, make, ...rest }: { of: string; make: (set: CashSet) => THREE.BufferGeometry | null } & Record<string, unknown>) {
  const set = useCash(), shape = useCashShape(set, of, make)
  return shape && <mesh geometry={shape} material={set!.mat} raycast={NO_RAY} receiveShadow {...rest} />
}
