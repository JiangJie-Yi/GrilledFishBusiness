/**
 * (item 2034) What's on its way to the wall by the way in, in the owner's hands (guestbar/wallRound): each piece as the wall itself draws it (dining/wallSigns), moved with him till
 * it hangs. Kept here by the one, asked for by the other. No React.
 */
import * as THREE from 'three'
import type { FameId } from '@/data/wallFame'
import { keep } from '@/game/system/hotKeep'

/** a piece up for being carried: where it's to hang (the world's, its own frame: the wall at its x 0, the room toward -x, y up, its picture's right toward +z), into `m`; how big it is there (its own units,
 * its scale the frame's); drawn at `m` instead, from then on (null: not to be seen) */
export type HeldPiece = { rest: (m: THREE.Matrix4) => THREE.Matrix4; size: readonly [w: number, h: number]; put: (m: THREE.Matrix4 | null) => void }
export const WALL_HANDS = keep(import.meta.hot, 'WALL_HANDS', new Map<FameId, HeldPiece>())
