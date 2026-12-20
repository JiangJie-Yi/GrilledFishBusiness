import * as THREE from 'three'

/**
 * Where each place on the bench stands (GuestBar3D's markers set them; it and the boss, sitting down, read them) and two vectors for a
 * bench's run (item 1795, out of seats.tsx): the boss took these from seats.tsx, which takes the fridges' stock, which takes the boss's
 * drink, a circle of imports that every hot update under it went round (12-21 00:01: a change to bar.ts ran Boss.tsx five times over)
 */
export const BENCH_MARKS = new Map<number, THREE.Object3D>()
export const BENCH_A = new THREE.Vector3(), BENCH_B = new THREE.Vector3()
