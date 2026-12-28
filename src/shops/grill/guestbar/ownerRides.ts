// (item 2032) What's laid on the owner's figure the last thing each frame as he's out with his scooter (guestbar/ownerWalker moves it, guestbar/marketRide says how): what's on his head, that
// turned to look about, and how much of him's to be seen past the ground's end down the road, where the scooter under him is gone too (guestbar/vanModel's shownAt).
import * as THREE from 'three'
import { thinWithFade } from '@/scene/people/rigidSkin'

type Head = { head: THREE.Object3D | null; tache: THREE.Object3D | null; band: THREE.Object3D | null; hair: THREE.Object3D | null; bandY: number }
const HEADS = new WeakMap<THREE.Object3D, Head>()
function headOf(model: THREE.Object3D): Head {
  let h = HEADS.get(model)
  if (!h) {
    const at = (name: string) => model.getObjectByName(name) ?? null, band = at('BossBand')
    HEADS.set(model, (h = { head: at('BossHeadBone'), tache: at('BossMoustache'), band, hair: at('BossNightHair'), bandY: band?.position.y ?? 0 }))
  }
  return h
}
/** how far over his head his headband's held as it's brought down on it (the model's units) */
const BAND_OVER = 0.15
/** his headband on (1) or off, `up` of the way over its place; his own hair under it, so tall (0: none of it seen, 1 as it is by itself): pressed flat it goes out to the sides */
export function wearOn(model: THREE.Object3D, band: number, hair: number, up: number) {
  const h = headOf(model), wide = hair > 0 ? 2 - Math.min(1.2, hair) : 0
  if (h.band) { h.band.scale.setScalar(band); h.band.position.y = h.bandY + BAND_OVER * up }
  h.hair?.scale.set(wide, hair, wide)
}
const TURN = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), NECK = new THREE.Vector3()
/** his head turned to his left by `a` (radians) about his neck, as it's been bowed and tipped: his moustache, a part of its own beside it, with it */
export function turnHead(model: THREE.Object3D, a: number) {
  const { head, tache } = headOf(model), n = head?.userData.nod as { neck: number[] } | undefined
  if (!head || !n || Math.abs(a) < 1e-4) return
  TURN.setFromAxisAngle(UP, a); NECK.fromArray(n.neck)
  for (const o of [head, tache]) if (o && o.parent === head.parent) { o.position.sub(NECK).applyQuaternion(TURN).add(NECK); o.quaternion.premultiply(TURN) }
}

// ---- gone down the road, bit by bit: his own copy of what he's painted with while he is (the same program: it's hashed from the start, staff/Boss), his ink line thinned with it, as the crew's
// are (scene/people/StaffFigure)
type Faded = { o: THREE.Object3D; was: Map<THREE.Mesh, THREE.Material>; mats: THREE.Material[]; inks: THREE.Mesh[] }
let faded: Faded | null = null
function whole() {
  if (!faded) return
  faded.was.forEach((m, mesh) => { mesh.material = m })
  for (const m of faded.mats) m.dispose()
  for (const i of faded.inks) { i.userData.fade = 1; i.visible = true }
  faded = null
}
/** `k` of him to be seen (0..1); `o` his figure's group */
export function fadeOwner(o: THREE.Object3D, k: number) {
  if (k >= 0.999) { whole(); return }
  if (faded && faded.o !== o) whole()
  if (!faded) {
    const f: Faded = { o, was: new Map(), mats: [], inks: [] }
    faded = f
    o.traverse((q) => {
      const mesh = q as THREE.SkinnedMesh, m = mesh.material as THREE.Material
      if (!mesh.isSkinnedMesh || Array.isArray(m)) return
      if (m.type === 'ShaderMaterial') { thinWithFade(mesh); f.inks.push(mesh); return }
      const c = m.clone()
      c.onBeforeCompile = m.onBeforeCompile
      c.customProgramCacheKey = m.customProgramCacheKey
      f.was.set(mesh, m); f.mats.push(c)
      mesh.material = c
    })
  }
  for (const m of faded.mats) m.opacity = k
  for (const i of faded.inks) { i.userData.fade = k; i.visible = k > 0.04 }
}
