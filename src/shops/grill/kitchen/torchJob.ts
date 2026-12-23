/**
 * (item 1562, the owner's 「然後烤台桌上增加噴燈，如果人多炭火生太慢，老闆或二廚會用噴燈加熱。」) The cassette torch's state, shared between those
 * who have a hand in it: kitchen/torch (it, its flame, who's sent for it: game/kitchen/torch's torchCall), Roasting (the owner's hands kept
 * from his round while he has it: CHEF_CARRY held with TORCH_KEY; the sticks on the bed, for where it's played), roasting/crewWalk (the
 * second cook's walk to the owner's place at the fire and back, his hands on it), app/domains/stage (the fire's heat catching faster under
 * its flame) and Roasting's coals (those under it kindling faster: torchKindle).
 */
import * as THREE from 'three'
import { kindleBoost, newPlayerTorch, type BedStick, type TorchHand } from '@/game/kitchen/torch'
import { keep } from '@/game/system/hotKeep'

/** what CHEF_CARRY holds while the owner has the torch: no piece's key, so his round takes nothing on or off the fire meanwhile (every hand
 * job of his waits on CHEF_CARRY's key being free) */
export const TORCH_KEY = '~torch'
/** (the Roasting frame) how far along the table from the fire's middle its user's hands are as it's played: over the seasonings' rack's two
 * low dishes (the wasabi's and the shichimi's, 0.17 and 0.34 along; their spoons 0.14 and 0.37, the tall brushes further off) */
export const TORCH_ALONG = 0.25

export const TORCH = keep(import.meta.hot, 'TORCH', {
  /** who has it (sent for it, walking to it, using it, walking back): none, the owner, the second cook */
  who: null as TorchHand | null,
  /** the second cook's part: walking over to the owner's place at the fire, there using it, walking back to his board (the owner's always `use`) */
  leg: 'use' as 'go' | 'use' | 'back',
  /** seconds (the shop's) into this use (game/kitchen/torch's TORCH_BEATS) */
  t: 0,
  /** how long (the shop's seconds) it's waited on its user's hands at the wait it's at (game/kitchen/torch's torchTick) */
  waited: 0,
  /** seconds (the shop's) since it was last put back (Infinity: not yet today) */
  since: Infinity,
  /** its flame on the coals just now (from half a flame, and reaching them): the bed catches faster (stage's heat) and glows up faster (Roasting) */
  heating: false,
  /** the skewers on the fire or waiting for it (Roasting's, each frame): 單多 */
  load: 0,
  /** the sticks of charcoal on the bed (Roasting's own list, never copied; its frame's): where the flame's played (game/kitchen/torch's coldSpot) */
  coals: [] as readonly (BedStick | null | undefined)[],
  /** (the Roasting frame) the stick it's played on this use, picked as it's taken up: the top of the still-black sticks' nearest one */
  target: new THREE.Vector3(),
  /** where it lies on the table (the world): its grip (where it's taken hold of), its length's way and its up */
  rest: new THREE.Vector3(), restAxis: new THREE.Vector3(1, 0, 0), restUp: new THREE.Vector3(0, 1, 0),
  /** (the world) where whoever uses it is to stand just now (by it as it's taken up and put back, turned a little off the coals as it's
   * played: kitchen/torch's SIDE_TURN), and the stick it's played on */
  stand: new THREE.Vector3(), aim: new THREE.Vector3(),
  /** (the world) what its user's turned to just now: it where it lies (reaching for it, putting it back), or a little left of the coals */
  face: new THREE.Vector3(),
  /** the second cook's hands while he has it (the world: on the can either side of its grip), his lean (radians, + forward) */
  hands: { left: new THREE.Vector3(), right: new THREE.Vector3() }, lean: 0,
  /** (the second cook's) his group while he has it (crewWalk's), for where the torch goes in his hands */
  body: null as THREE.Object3D | null,
  /** asked to be done at once (the owner back at his fire while the second cook has it): the flame put out and it put back */
  cut: false,
  /** (the world, for the probes) its nozzle's mouth just now, where its flame meets the coals and whether it does; `hitL` the same in the
   * Roasting frame (the sticks' own) */
  tip: new THREE.Vector3(), hit: new THREE.Vector3(), hitL: new THREE.Vector3(), hits: false,
  /** when the second cook was sent for it (performance.now()): the one who's sent and not at it after a minute's let go of it */
  sentAt: 0,
  /** (item 1867) the player's: clicked alight, or in his hand; `at`: what it's played on there (the Roasting frame, at the coals' height) */
  player: newPlayerTorch(), at: new THREE.Vector3(),
  /** how many times it's been used, by whom (for the probes) */
  uses: { owner: 0, second: 0 },
})
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __torch: TORCH })

/** how much faster a stick lying at (x, z) (the Roasting frame: the sticks' own, as Roasting has them) kindles just now: 1, or more under
 * the torch's flame (game/kitchen/torch's kindleBoost, by how far it lies from where the flame meets the bed) */
export function torchKindle(x: number, z: number) {
  if (!TORCH.heating || !TORCH.hits) return 1
  return kindleBoost(Math.hypot(x - TORCH.hitL.x, z - TORCH.hitL.z))
}
