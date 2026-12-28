// (item 2024, off the owner's list of a robata's: salt flung on by the handful) What's salted from up high for all to see (handDabs' SHOWN) has its salt falling by
// itself, off the owner's fingers down onto it and past it, like snow. Its grains are its own: as big as a spice's off the fingers just over the food (tools' GRAINS) they
// were two dots of the picture across from behind the cook (view 2), and nobody saw the salt fall. Drawn as those are, by the same program, and only while any's in the air.
import { memo, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { SOFT_DOT } from '@/scene/effects/softDot'
import { tick } from '@/scene/kit/speed'
import { letUp } from '@/game/staff/dabs'
import type { Piece } from './piece'
import { alongOf } from './tongsCarry'

/** how many can be in the air; of all that goes on a piece, how many; how big one is; how fast they fall (a flake's way, not a stone's); how long what's let go of at one beat
 * takes to run out between his fingers (s); how wide it runs; how many of them go on past what they're for, down into the fire; how long it's in the air at the least, and so much more
 * for each metre off to the side of it his hand is (s): his arm's a short one (item 2012), the middle of the fire a metre past it, so it's flung up and over, and comes down on it like
 * snow all the same (straight across to it, it was a white streak a third of a second long) */
const MOST = 260, HANDFUL = 200, SIZE = 0.048, FALL = 3.4, RUNS = 0.34, WIDE = 0.07, PAST = 0.3, AIR = { least: 0.35, each: 0.45 }
/** (Roasting's lotOn) some of it let go of `from` his fingers over `onto` (the fire's frame), `share` of all of it */
export const SALT_SNOW: { fling: ((from: THREE.Vector3, onto: Piece, share: number) => void) | null } = { fling: null }
const TO = new THREE.Vector3(), AWAY = -1e4

export const SaltSnow = memo(function SaltSnow() {
  const own = useRef<THREE.Points>(null)
  const s = useMemo(() => {
    const pos = new Float32Array(MOST * 3).fill(AWAY), geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(MOST * 3).fill(1), 3))
    const material = new THREE.PointsMaterial({ size: SIZE, sizeAttenuation: true, vertexColors: true, map: SOFT_DOT, alphaTest: 0.5 })
    // (each: where it's let go of, how fast it goes, how long till then, how long it's got left to fall)
    return { pos, geometry, material, from: new Float32Array(MOST * 3), vel: new Float32Array(MOST * 3), wait: new Float32Array(MOST), left: new Float32Array(MOST), next: 0, up: 0 }
  }, [])
  useEffect(() => {
    SALT_SNOW.fling = (from, onto, share) => {
      const { vel, wait, left } = s
      for (let n = Math.round(HANDFUL * share); n > 0; n--) {
        const i = s.next, x = from.x + (Math.random() - 0.5) * WIDE, z = from.z + (Math.random() - 0.5) * WIDE
        s.next = (i + 1) % MOST
        alongOf(onto, 0.08 + 0.86 * Math.random(), TO)
        const up = from.y - TO.y, t = Math.max(Math.sqrt((2 * Math.max(0.1, up)) / FALL), AIR.least + AIR.each * Math.hypot(TO.x - x, TO.z - z))
        s.from.set([x, from.y, z], i * 3)
        vel.set([(TO.x + (Math.random() - 0.5) * WIDE - x) / t, letUp(up, t, FALL), (TO.z + (Math.random() - 0.5) * WIDE - z) / t], i * 3)
        if (left[i] <= 0) s.up++
        wait[i] = RUNS * Math.random()
        left[i] = Math.random() < PAST ? 2 * t : t
      }
      if (own.current) own.current.visible = true
    }
    return () => { SALT_SNOW.fling = null; s.geometry.dispose(); s.material.dispose() }
  }, [s])
  useFrame((_, delta) => {
    if (!s.up) return
    const dt = tick(delta), { pos, from, vel, wait, left } = s
    for (let i = 0; i < MOST; i++) {
      if (left[i] <= 0) continue
      const j = i * 3
      if (wait[i] > 0) { wait[i] -= dt; if (wait[i] > 0) { pos[j + 1] = AWAY; continue } pos[j] = from[j]; pos[j + 1] = from[j + 1]; pos[j + 2] = from[j + 2] }
      left[i] -= dt
      vel[j + 1] -= FALL * dt
      for (let c = 0; c < 3; c++) pos[j + c] += vel[j + c] * dt
      // (into the table's top, or done: far out of sight)
      if (left[i] <= 0 || pos[j + 1] < 0.004) { left[i] = 0; pos[j + 1] = AWAY; s.up-- }
    }
    s.geometry.attributes.position.needsUpdate = true
    if (!s.up && own.current) own.current.visible = false
  })
  return <points ref={own} geometry={s.geometry} material={s.material} visible={false} frustumCulled={false} renderOrder={3} />
})
