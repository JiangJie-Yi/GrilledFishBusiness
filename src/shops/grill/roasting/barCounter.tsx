import { memo } from 'react'
import * as THREE from 'three'
import { seatAlong, gateCut, type Gate, BAR_BASE_Z, type Counter } from '@/shops/grill/bar'
import { BAR_TOP } from './barPlaces'
import { TRAY_WOOD, BAR_BASE_WOOD, panelBox } from './common'
import { COVE_GLOW, ROUNDED_SLAB } from './barTop'
import { DRAWER, BarPiece } from './barTableware'
import { TRAY } from '@/shops/grill/guestbar/seatTrays'

function BarCounterImpl({ c, gate, noTop = false, butt = false }: { c: Counter; gate?: Gate
  /** its far end runs into the first counter's side */
  butt?: boolean
  /** its top drawn with the others' as one piece (BarTop), not its own */
  noTop?: boolean }) {
  const yaw = Math.atan2(-c.along.z, c.along.x)
  const L = c.length
  const G = gate ? gateCut(gate) : 0
  const end = gate?.end ?? 1
  // (the base, short of the gate)
  const baseL = L + 0.2 - G
  const baseX = -end * G / 2
  // (a counter butting into another runs its base on into the other's, so no slot opens between them at the corner (the owner saw the
  // floor through one: the side counter's base stopped 8 cm short of the long one's back))
  const run = butt ? 0.12 : 0
  // (where the top starts, on the near end: short of a gate there)
  return (
    <group position={c.at} rotation-y={yaw}>
      {!noTop && (
        <>
          <mesh position-y={BAR_TOP - 0.03} scale={[L + 0.3, 0.06, 0.62]} castShadow receiveShadow geometry={ROUNDED_SLAB}>
            <meshToonMaterial color="#ffffff" map={TRAY_WOOD} />
          </mesh>
          <mesh position-y={BAR_TOP - 0.03} scale={[(L + 0.3) * 1.008, 0.06 * 1.25, 0.62 * 1.035]} geometry={ROUNDED_SLAB}>
            <meshBasicMaterial color="#3b2a20" side={THREE.BackSide} />
          </mesh>
        </>
      )}
      {/* the cove light: a warm strip tucked into the inside corner where the top's underside meets the base, behind a little lip of the
          base's dark wood, so it's the base it lights and not the strip that's seen; its glow washing a little way down the base (it was
          out under the top's front edge, a bright bar in plain sight) */}
      <mesh name="bar-cove" position={[baseX, BAR_TOP - 0.066, BAR_BASE_Z[0] - 0.012]} rotation-x={Math.PI / 2}>
        <planeGeometry args={[baseL, 0.012]} /><meshBasicMaterial color="#ffcf88" toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[baseX, BAR_TOP - 0.074, BAR_BASE_Z[0] - 0.022]}>
        <boxGeometry args={[baseL, 0.022, 0.006]} /><meshToonMaterial color="#3a281a" />
      </mesh>
      {/* (held well off the base's face and drawn over it: a hair's breadth off, it fought the face for the same depth and flickered) */}
      <mesh position={[baseX, (BAR_TOP - 0.06) * 0.62, BAR_BASE_Z[0] - 0.007]} rotation-y={Math.PI}>
        <planeGeometry args={[baseL, (BAR_TOP - 0.06) * 0.76]} />
        {/* (laid on as light, added to the boards under it, not painted over them: their grain shows through the glow) */}
        <meshBasicMaterial map={COVE_GLOW} transparent depthWrite={false} toneMapped={false} blending={THREE.AdditiveBlending} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} />
      </mesh>
      {/* the base stands back on the cook's side, so the customers' knees go under the top: dark cedar boards standing in a frame, their
          grain at one scale along it (the table's own panelling, darker), the cove light washing down them */}
      {/* (it stands in the top's shadow, lit by nothing but the cove light: its boards glow a little with it, grain and all, or they'd be black) */}
      {/* (set back from the top's front edge clear of the drawer cases under the top: BAR_BASE_Z) */}
      <mesh position={[baseX + run / 2, (BAR_TOP - 0.06) / 2, (BAR_BASE_Z[0] + BAR_BASE_Z[1]) / 2]} castShadow
        geometry={panelBox(baseL + run, BAR_TOP - 0.06, BAR_BASE_Z[1] - BAR_BASE_Z[0], 0.55)}>
        <meshToonMaterial color="#d4c2b0" map={BAR_BASE_WOOD} emissive="#ffffff" emissiveMap={BAR_BASE_WOOD} emissiveIntensity={0.26} />
      </mesh>
      {/* (the raised lip on the cook's side, the step the food's handed over, with each place's number in it: both counters' as one, BarLip) */}
      {Array.from({ length: c.seats }, (_, n) => {
        const x = seatAlong(c, n)
        return (
          <group key={n} position={[x, BAR_TOP, 0]}>
            {/* (the case its drawer runs in, under the top's edge on the customer's side, to their right: BarDrawers draws the drawer) */}
            <group position={[DRAWER.x, -0.06, DRAWER.z]}><BarPiece name="BarDrawerCase" grain={n} /></group>
            {/* (item 1966: and the shallow one's, for a menu and their phone) */}
            <group position={[TRAY.x, TRAY.y, TRAY.z]}><BarPiece name="BarTrayCase" grain={n + 1} /></group>
            {/* (each customer's plate is set down a little back of the middle of their place and cleared away by GuestBar3D) in front of it,
                nearest them, the pair of chopsticks laid across, their tips to the customer's left (+x) up on the rest, which lies across
                them; behind on the left the little soy dish (on the right instead at a seat where it'd be off the top, by the gate) */}
            {/* (the chopsticks and their rest, the soy dish, the soy pot and wasabi: pieces of their own now, BarTableware) */}
          </group>
        )
      })}
    </group>
  )
}
export const BarCounter = memo(BarCounterImpl)
