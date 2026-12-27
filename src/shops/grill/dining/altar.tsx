import { offering, POUR_S } from '@/game/play/omiki'
import { blessingChime, bottleDown, pourSakeAt } from '@/shops/grill/sounds/shrineSound'
import { drinkOpenSound } from '@/shops/grill/sounds/restroomSound'
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { NO_RAY } from '@/scene/interact/pickable'
import { StaticBatch } from '@/scene/render/StaticBatch'
import { AnchoredLight } from '@/scene/render/AnchoredLight'
import { useGLTF } from '@react-three/drei'
import { tipOver, nameOver } from '@/shops/grill/bar'
import { Movable } from '@/shops/grill/editor/Movable'
import { getEdit } from '@/shops/grill/edit'
import { setTip } from '@/scene/interact/hoverTip'
import { canvasTex, ROOM_K } from './base'
import { DrinkBottle } from './bottles'
import { FILL } from './bottleGeometry'
import { offeringBottles } from './offeringBottle'
import { BOTTLE_H, DOWN_S, newPour, pourLasts, pourMoves, pourNow, type Held, type Into, type Place, type PourPlaces } from './offeringPour'
import { KAMIDANA_URL, kamidanaOf, KamiCopy, OrangePlate, SANBO_FLOOR, SanboPart, Sanbo, KamidanaModel, ContactShadow, BLESSING, SHRINE_OPEN, RIPPLE, SPARKS, MOTES, pointsEach, STAR, easeOut, ShrineDoors, SHRINE_LIFT, Kamidana, KAMI_SC, SHRINE_BACK, CUP_DZ_ALTAR, CUP_FLOOR, CUP_FULL, cupInnerR, GLOW } from './shrine'

/**
 * The altar on the shelf by the door: the household shrine (神棚), a pair of sake flasks (御神酒徳利) and a cup set out before it, a
 * dish of oranges. Offering the sake (a click) fills the cup and makes the shrine itself glow for a minute.
 */
/** a faint rainbow aura: a soft ring of the spectrum round a clear middle, fading out at its edge */
const AURA = canvasTex(128, 128, (g) => {
  // (a pale, warm glow ring, only a hint of colour round it (a faint, desaturated rainbow), broken up by grainy noise; painted per pixel, so a
  // repaint once the sign font loads gives the same picture)
  g.globalCompositeOperation = 'source-over'
  const img = g.createImageData(128, 128)
  const hash = (x: number, y: number) => {
    const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
    return h - Math.floor(h)
  }
  const vnoise = (x: number, y: number) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf)
    const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1)
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
  }
  for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
    const dx = (x - 63.5) / 64, dy = (y - 63.5) / 64, r = Math.hypot(dx, dy)
    const ring = Math.exp(-(((r - 0.66) / 0.17) ** 2)) * (r < 1 ? 1 : 0)
    const n = 0.55 * vnoise(x / 9, y / 9) + 0.3 * vnoise(x / 4, y / 4) + 0.15 * hash(x, y)
    const hue = (Math.atan2(dy, dx) / (2 * Math.PI) + 0.5 + n * 0.3) * 6
    const rgb = [0, 2, 4].map((o) => Math.max(0, Math.min(1, Math.abs(((hue + o) % 6) - 3) - 1)))
    const i = (y * 128 + x) * 4
    for (let k = 0; k < 3; k++) img.data[i + k] = 255 * (0.86 * [1, 0.93, 0.78][k] + 0.14 * rgb[k])
    img.data[i + 3] = 255 * ring * Math.max(0, Math.min(1, (n - 0.3) * 1.8))
  }
  g.putImageData(img, 0, 0)
})
/** the cups and their stand set out from where they were worked out: where the owner put them in the edit panel (X −0.015), and back 0.02
 * toward the shrine's steps with the shallower table (TABLE_DEEP). Item 1518 set them forward 0.018 again to make room for the mirror before
 * the shrine's doors at the steps' foot (3 mm either side of its base); item 1554 (the owner's 「樓梯深度做窄一些，讓八呎鏡比較有地方放」)
 * made the steps half as deep instead (blender/kamidana.py's SD), the mirror back with them, and the stand back here: its back 5.6 mm
 * before the mirror's base, the base 5.6 mm before the bottom step */
const CUPS_SHIFT = 0.005 + 0.025
/** the two 三方 stands (the shrine's little tables) and what's on them a size smaller (item 111, the owner's, 2026-11-14: "the shrine's little
 * table smaller"), from their feet */
const SANBO_SIZE = 0.8
/** where the owner set the cups' stand by hand (2026-11-11: z -0.05, then on 0.055 along and 0.066 further in), along and across */
const CUPS_SET = [0.055, -0.05 - 0.066] as const
/** where the cups stand along the shelf's depth (the offering's light comes from there) */
const CUPS_FX = 0.29 - 0.375 + CUPS_SHIFT
/** the altar shelf's depth, out from the wall: the god at the back, raised, the censer before him */
/** the whole shrine area drawn a size larger, its back still against the wall (item 1096: and ROOM_K of that, with the room's walls) */
export const ALTAR_SCALE = 1.2 * ROOM_K
export const ALTAR_D = 0.58
/** (item 1518) the mirror before the shrine's middle doors, at the steps' foot, in the shrine model's frame: its middle (blender/kamidana.py's
 * MS_X and MS_Y, as it prints them), its stand's foot on the shelf (item 1554: 1.68 cm further back, with the steps made shallower) */
const MIRROR_AT = { x: -0.04942, y: 0.0495 }
/** where the mirror stands, in the altar's frame (the shrine at the wall, scaled up): its halo, its aura and the rings of light thrown out
 * round it there */
const SHINKYO_AT: [number, number, number] = [ALTAR_D / 2 + SHRINE_BACK + KAMI_SC * (-0.14 + MIRROR_AT.x), KAMI_SC * (SHRINE_LIFT + MIRROR_AT.y), 0]
/** the light thrown out of the open doors while blessed, in the altar's frame: just before the middle doors, from the bay's middle (in the
 * model's frame 0.0504 in, 0.0733 up: where item 1517 stood the mirror, the light where it was then) */
const BAY_LIGHT: [number, number, number] = [ALTAR_D / 2 + SHRINE_BACK + KAMI_SC * (-0.14 + 0.0504) - 0.06, KAMI_SC * (SHRINE_LIFT + 0.0733) + 0.02, 0]
/** the offering table drawn shallower than it was modelled (ALTAR_D), its back still to the wall: the owner's, a little less deep (0.53);
 * what's on it brought back to fit, the cups, the flask, the oranges (a little smaller) and the sutra */
// (its front cut back again (the owner's, 2026-11-11: the table too big), to just before what stands on it: 0.47)
// (and again (the owner's, 2026-11-13: the empty strip along its front taken away, once what's on it had been set back toward the wall), to
// 1.5 cm before the front of the cups' stand, the foremost thing on it: 0.39)
// (and again, a little shallower and a little shorter (the owner's, 2026-11-15, item 119), the cups' stand set back 2.5 cm to stay on it, the
// vases and the book in toward the middle)
// (item 1131: the model builds it this deep (0.36) and 0.837 long, where the game had scaled a 0.58 by 0.9 one; this is how far forward of the
// wall it then stands, its back to the wall)
const TABLE_DEEP = 0.36 / ALTAR_D
/** where the two little lanterns stand on the shelf, in its frame: beside the shrine's base's front corners (its plinth out to 0.2475 across,
 * its front at 0.065), between it and the vases (from 0.325 across), behind the flask and the book */
// (forward of where they stood and in a little, either side of the cups' shortened stand, and a little smaller (the owner's, 2026-11-11):
// they stood at 0.07, 0.288, full size)
// (a touch smaller (the owner's, 2026-11-13, item 68): 0.85 before)
const SHRINE_LAMP_X = 0.0, SHRINE_LAMP_Z = 0.25, SHRINE_LAMP_SC = 0.75
/** where the flask stands, by the cups' stand (back 0.02 with them) */
const FLASK_X = -0.04
/** and its height: up over the beckoning cats' stand below it, by the door (item 1096: ROOM_K as high, with the room's walls) */
export const ALTAR_Y = 1.42 * ROOM_K
/** the small shrine's offering table (blender/kamidana.py's KamiTable): three keyaki boards, a dark lip with a gold line inside it, gold front
 * corners, the arched apron below; in the altar's own frame (its top's surface at y = 0, its front at x = -D/2) */
export function AltarTable() {
  // (the model builds it this deep and long (0.36 by 0.837), its corners square and its nails round: it was drawn so with a scale here, item
  // 1131)
  return <group position-x={(ALTAR_D / 2) * (1 - TABLE_DEEP)}><KamidanaModel part="table" /></group>
}
function Sutra() {
  return (
    // (in from the table's front with it, a little smaller, between the table's side lip and the lantern (it stood at -0.105, -0.34, full
    // size: out along the table it ran into the lip, in it ran into the lantern))
    <group position={[-0.073, 0.001, -0.351]} rotation-y={-Math.PI / 2} scale={0.85}><KamidanaModel part="sutra" /></group>
  )
}
/** (item 2027) where the bottle of sake offered stands while the blessing does: the shelf's front right corner, before the lantern and the flask, the only floor on it with room for one
 * (4 mm in from the lip, 1.2 cm off the lantern, 5 off the flask: measured off the models, tests/bdd/omiki); its label turned to the room and to the shrine's own view of it */
const BOTTLE_AT: [number, number, number] = [-0.018, 0, 0.334], BOTTLE_TURN = -1.2
/** how high the bottle is as it comes to the flask, when it's heard opened (s from the click); a sound that much late (the page away meanwhile) isn't made at all */
const OPENED_S = 0.1, LATE_S = 0.3
/** (the offering as it's played, and where things stand, in the shelf's frame: kept, not made each frame) */
const POUR = newPour(), STANDS: PourPlaces = { flask: { x: 0, y: 0, z: 0 }, bottle: { x: 0, y: 0, z: 0 }, cup: { x: 0, y: 0, z: 0 }, apart: CUP_DZ_ALTAR }
const AT = new THREE.Vector3(), HEARD = new THREE.Vector3(), PROXY = { proxy: true }
/** a place in `from`'s own frame, in `to`'s: through the world (each thing on the shelf is a piece of its own, moved as the owner's set it (items 21, 58)) */
const across = (x: number, y: number, z: number, from: THREE.Object3D, to: THREE.Object3D) => to.worldToLocal(from.localToWorld(AT.set(x, y, z)))
const noted = (p: Place, v: THREE.Vector3) => { p.x = v.x; p.y = v.y; p.z = v.z }
/** something's shadow, left on the board where it stood: fading and spreading as it's lifted off (`o` where it is now, `at` where it stands), not carried up with it */
function shadeLeft(sh: THREE.Object3D | null, o: Held, at: Place) {
  if (!sh) return
  const k = o.size > 0 ? THREE.MathUtils.smoothstep(Math.hypot(o.x - at.x, o.y - at.y, o.z - at.z), 0, 0.06) : 1
  sh.scale.setScalar(1 + 0.6 * k)
  sh.visible = k < 0.99
  sh.traverse((m) => { const mat = (m as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined; if (mat) mat.opacity = 1 - k })
}
/** what the flask, and the bottle by it, say when they're pointed at (item 2027): what a click does, and how many bottles there are for it */
const offerHint = () => {
  if (BLESSING.on) return '已經供上了，祝福還在'
  const n = offeringBottles()
  return n > 0 ? `點一下供清酒（用 1 瓶，剩 ${n} 瓶）` : '清酒沒有了，點一下去補貨'
}
export function Altar({ omiki }: { omiki?: { pouredAt: number | null; onPour: () => void; onLight?: () => void } }) {
  // (the offering (item 2027, ./offeringPour): a bottle of the shop's sake fills the flask, the flask the three cups in turn; then it's set back, the bottle left standing while the blessing does)
  const flaskRef = useRef<THREE.Group>(null)
  const flaskShadow = useRef<THREE.Group>(null)
  const bottleRef = useRef<THREE.Group>(null)
  const bottleShadow = useRef<THREE.Group>(null)
  const streamRef = useRef<THREE.Mesh>(null)
  /** how it stood last frame: offered or not, when the last one was over (0: none yet), whether any of it still moved (yes, to begin with: put once as it stands, should the room be drawn afresh with a
   * blessing on), how long since the click, what was being poured into (its sound starts as the stream does) */
  const was = useRef({ on: false, over: 0, moves: true, t: 99, into: null as Into })
  const liquid = useRef<(THREE.Mesh | null)[]>([null, null, null])
  // (the cups as they stand, moved by hand or not: the pour, the stream and the sake in them all go where they are)
  const cupsRef = useRef<THREE.Group>(null)
  // (the motes: while the offering stands, faint glowing ones drift up from the shrine)
  const burning = useRef(false)
  const motes = useRef<THREE.Points>(null)
  const moteMat = useRef<THREE.PointsMaterial>(null)
  const sparks = useRef<THREE.Points>(null)
  // (each mote its own: how fast it rises, round which way and how far it spirals, how it twinkles, when it starts, how big, its tint (gold,
  // a paler gold, nearly white, now and then a faint rose or sky), and a few large soft ones, as light out of focus)
  const moteRnd = useMemo(() => {
    let seed = 7
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    const tints = [[1, 0.78, 0.4], [1, 0.86, 0.55], [1, 0.95, 0.82], [1, 0.82, 0.7], [0.85, 0.92, 1]]
    return Array.from({ length: MOTES }, (_, i) => ({ speed: 0.025 + rnd() * 0.045, turn: (rnd() < 0.5 ? -1 : 1) * (0.6 + rnd() * 1.4), r0: 0.01 + rnd() * 0.03,
      twF: 2 + rnd() * 7, phase: rnd() * 6.28, z0: (rnd() - 0.5) * 0.6, rise: 0.32 + rnd() * 0.2, x0: -0.09 + rnd() * 0.12, offset: rnd(), size: i < 6 ? 2.2 + rnd() : 0.4 + rnd(),
      tint: tints[Math.floor(rnd() * (rnd() < 0.85 ? 3 : 5))] }))
  }, [])
  const sparkRnd = useMemo(() => {
    let seed = 11
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    return Array.from({ length: SPARKS }, () => ({ a: rnd() * Math.PI * 2, out: 0.12 + rnd() * 0.3, up: 0.05 + rnd() * 0.22, life: 0.9 + rnd() * 1.1, size: 0.5 + rnd() }))
  }, [])
  // (the talisman in the middle bay and the mirror before its doors, glowing, a soft halo and a faint rainbow aura round the mirror while the
  // offering stands (item 1517: the stone Ebisu's, before, glowing in his stone))
  const gltfK = useGLTF(KAMIDANA_URL) as unknown as { scene: THREE.Group }
  const shintaiMats = useMemo(() => {
    const out = new Set<THREE.MeshStandardMaterial | THREE.MeshToonMaterial>()
    const kp = kamidanaOf(gltfK.scene)
    for (const part of [kp.shintai, kp.shinkyo]) part.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      // (the paper and the polished bronze catch the light: materials of their own, nothing else in the shrine glows with them (the stands'
      // wood and the rim's gilt are the shrine's, and not copied: the gilt's reflection is the studio's, which a copy would lose))
      if (m.userData.mat !== 'KamiMirror' && m.userData.mat !== 'KamiFudaMain') return
      const mat = m.material as THREE.MeshStandardMaterial | THREE.MeshToonMaterial
      if (mat.emissive) { mat.emissive.set('#ffc860'); out.add(mat) }
    })
    return [...out]
  }, [gltfK])
  const halo = useRef<THREE.Sprite>(null)
  const aura = useRef<THREE.Sprite>(null)
  const ring = useRef<THREE.Sprite>(null)
  const ring2 = useRef<THREE.Sprite>(null)
  const flash = useRef<THREE.Sprite>(null)
  const lamp = useRef<THREE.PointLight>(null)
  const moteGeo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MOTES * 3), 3))
    g.setAttribute('size', new THREE.BufferAttribute(new Float32Array(MOTES), 1))
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(MOTES * 3), 3))
    g.setAttribute('alpha', new THREE.BufferAttribute(new Float32Array(MOTES), 1))
    return g
  }, [])
  const sparkGeo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SPARKS * 3), 3))
    g.setAttribute('size', new THREE.BufferAttribute(new Float32Array(SPARKS), 1))
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(SPARKS * 3), 3))
    g.setAttribute('alpha', new THREE.BufferAttribute(new Float32Array(SPARKS), 1))
    return g
  }, [])
  const sizes = moteGeo.attributes.size as THREE.BufferAttribute
  useFrame(({ clock, camera }, dt) => {
    const t = clock.elapsedTime
    // (the motes: each rises from the shrine's base and fades as it goes, over about three seconds, swaying a little)
    if (moteMat.current) moteMat.current.opacity += ((BLESSING.on ? 0.9 : 0) - moteMat.current.opacity) * Math.min(1, dt * 1.5)
    if (motes.current && moteMat.current && moteMat.current.opacity > 0.01) {
      const pos = moteGeo.attributes.position as THREE.BufferAttribute
      const col = moteGeo.attributes.color as THREE.BufferAttribute
      for (let i = 0; i < MOTES; i++) {
        // (each spirals up round the shrine at its own pace and turn, swelling in, twinkling, thinning as it climbs, gone at the top)
        const m = moteRnd[i]
        const life = (t * m.speed + m.offset) % 1
        const ang = m.phase + life * m.turn * Math.PI * 2
        const rr = m.r0 * (0.6 + life * 0.8)
        // (out in front of the open doors, where they're seen, not inside the shrine's walls)
        // (slowly up the whole face of the shrine, from its base to above its roof, spread across its width, in front of it)
        pos.setXYZ(i, m.x0 + Math.cos(ang) * rr * 0.5, 0.03 + life * m.rise, m.z0 + Math.sin(ang) * rr)
        // (in quickly, held, out softly near the top: the shelf's group is scaled, so all this is in its own small units)
        const fade = THREE.MathUtils.smoothstep(life, 0, 0.12) * (1 - THREE.MathUtils.smoothstep(life, 0.55, 1))
        const tw = 0.65 + 0.35 * Math.sin(t * m.twF + m.phase) ** 2
        sizes.setX(i, 0.045 * m.size * (0.7 + 0.3 * tw) * (0.6 + fade * 0.4))
        // (its tint, and the fade and the twinkle in its transparency: it shows by day as well as by night)
        col.setXYZ(i, m.tint[0], m.tint[1], m.tint[2])
        ;(moteGeo.attributes.alpha as THREE.BufferAttribute).setX(i, fade * tw * (m.size > 2 ? 0.35 : 1))
      }
      sizes.needsUpdate = true
      pos.needsUpdate = true
      col.needsUpdate = true
      ;(moteGeo.attributes.alpha as THREE.BufferAttribute).needsUpdate = true
    }
    // (offered, the sake stands in its cup for a minute and the shrine glows, then goes quiet; then another can be offered)
    const at = omiki?.pouredAt ?? null
    const stands = offering(at === null ? null : performance.now() - at), on = stands.on
    burning.current = on
    // (the blessing's strength: up as the pour ends, a pulse while it stands, down at its end; the doors open for it)
    const blessed = stands.lit
    // (as it comes down: the bowl's ring and the little bells)
    // (item 2020: and the blessing itself, the shop told in the very frame the light springs out: its card, the customers and what they order)
    if (blessed && !BLESSING.on) { blessingChime(); omiki?.onLight?.() }
    BLESSING.on = blessed
    BLESSING.k += ((BLESSING.on ? 1 : 0) - BLESSING.k) * Math.min(1, dt * 2.5)
    const pulse = 0.85 + 0.15 * Math.sin(t * 2.4)
    // (the mirror and the talisman: always a faint warm glow, much brighter while blessed)
    for (const m of shintaiMats) m.emissiveIntensity = 0.05 + 0.22 * BLESSING.k * pulse
    if (halo.current) {
      const hm = halo.current.material as THREE.SpriteMaterial
      // (at rest a breath of it, the mirror's own face (its shine, its rim) showing through: the stone's 0.1 washed it white (item 1517))
      hm.opacity = 0.05 + 0.28 * BLESSING.k * pulse
      halo.current.scale.setScalar(0.1 + 0.05 * BLESSING.k * pulse)
      // (drawn while the doors stand open, the god shown: shut and at rest there's nothing for it to show (item 567), the mirror before them
      // its own faint glow (item 1518))
      halo.current.visible = SHRINE_OPEN.k > 0
    }
    // (round the mirror a faint rainbow aura, its colours turning slowly, breathing)
    if (aura.current) {
      const am = aura.current.material as THREE.SpriteMaterial
      am.opacity = 0.32 * BLESSING.k * (0.8 + 0.2 * Math.sin(t * 1.3))
      am.rotation = t * 0.35
      aura.current.scale.setScalar(0.14 + 0.012 * Math.sin(t * 1.1))
      aura.current.visible = BLESSING.k > 0.01
    }
    // (the moment the offering's taken: a flash of light up from the cups, sparks thrown out from it in arcs, and two soft rings of light, one
    // after the other, thrown out round the mirror, easing as they spread, turning a little, fading as they go (item 1518: the mirror before the
    // doors now, they spread from it; laid on the shelf at its foot they were hidden under the cups' stand and the offerings, and where they were,
    // over the bay's floor, they'd have cut through it)
    const since0 = on ? (performance.now() - (at ?? 0)) / 1000 - POUR_S : -1
    for (const [r, delay, dur, size, peak] of [[ring.current, 0, 1.8, 0.34, 0.95], [ring2.current, 0.3, 2.2, 0.26, 0.7]] as const) {
      if (!r) continue
      const q = (since0 - delay) / dur
      r.visible = q > 0 && q < 1
      if (r.visible) {
        r.scale.setScalar(0.08 + easeOut(q) * size)
        const rm = r.material as THREE.SpriteMaterial
        rm.rotation = q * 0.6 * (delay ? -1 : 1)
        rm.opacity = peak * Math.min(1, q * 8) * (1 - q) ** 1.6
      }
    }
    if (flash.current) {
      const q = since0 / 0.7
      flash.current.visible = q > 0 && q < 1
      if (flash.current.visible) {
        ;(flash.current.material as THREE.SpriteMaterial).opacity = 0.7 * Math.sin(Math.PI * Math.min(1, q * 1.4)) * (1 - q)
        flash.current.scale.setScalar(0.12 + 0.3 * easeOut(q))
      }
    }
    if (sparks.current) {
      const on2 = since0 > 0 && since0 < 2.4
      sparks.current.visible = on2
      if (on2) {
        const pos = sparkGeo.attributes.position as THREE.BufferAttribute
        const siz = sparkGeo.attributes.size as THREE.BufferAttribute
        const col = sparkGeo.attributes.color as THREE.BufferAttribute
        for (let i = 0; i < SPARKS; i++) {
          const sp = sparkRnd[i]
          const q = Math.min(1, since0 / sp.life)
          const o = easeOut(q) * sp.out
          // (out from the cups and up, then falling back a little, as thrown)
          pos.setXYZ(i, CUPS_FX + Math.cos(sp.a) * o * 0.5, 0.04 + sp.up * Math.sin(Math.PI * Math.min(1, q * 1.2)) * 0.8, Math.sin(sp.a) * o)
          siz.setX(i, 0.045 * sp.size * (1 - q * 0.6) * Math.min(1, (1 - q) * 3))
          col.setXYZ(i, 1, 0.82 + 0.15 * (1 - q), 0.42 + 0.4 * (1 - q))
          ;(sparkGeo.attributes.alpha as THREE.BufferAttribute).setX(i, Math.min(1, (1 - q) * 2.5))
        }
        pos.needsUpdate = true; siz.needsUpdate = true; col.needsUpdate = true
        ;(sparkGeo.attributes.alpha as THREE.BufferAttribute).needsUpdate = true
      }
    }
    if (lamp.current) lamp.current.intensity = 0.3 * BLESSING.k * pulse
    // (item 2027: the offering as it's played, while any of it moves; the cups stay full and the bottle stands till the blessing's over, then it's taken away. In edit mode the bottle's shown at its
    // place, to be moved like the rest)
    const now = performance.now(), w = was.current, editing = getEdit().on
    if (on) w.over = 0
    else if (w.on) w.over = now
    w.on = on
    const since = on && at !== null ? (now - at) / 1000 : 99, gone = on ? -1 : w.over ? (now - w.over) / 1000 : 99
    const moves = editing || pourMoves(since, gone)
    const host = streamRef.current?.parent, f = flaskRef.current, b = bottleRef.current, cups = cupsRef.current, stream = streamRef.current
    if ((moves || w.moves) && host && f?.parent && b?.parent && cups && stream) {
      w.moves = moves
      for (const o of [host, f.parent, b.parent, cups]) o.updateWorldMatrix(true, false)
      noted(STANDS.flask, across(FLASK_X, 0, 0.3, f.parent, host))
      noted(STANDS.bottle, across(...BOTTLE_AT, b.parent, host))
      // (the middle cup's rim)
      noted(STANDS.cup, across(-0.3, 0.03, 0, cups, host))
      STANDS.cup.y += 0.05 - 0.03 * KAMI_SC
      const p = pourNow(since, gone, STANDS, POUR)
      if (moves) f.position.copy(across(p.flask.x, p.flask.y, p.flask.z, host, f.parent))
      else f.position.set(FLASK_X, 0, 0.3)
      f.rotation.x = p.flask.tip
      shadeLeft(flaskShadow.current, p.flask, STANDS.flask)
      if (editing && p.bottle.size <= 0) { p.bottle.x = STANDS.bottle.x; p.bottle.y = STANDS.bottle.y; p.bottle.z = STANDS.bottle.z; p.bottle.tip = 0; p.bottle.size = 1 }
      // (put away, it's next to nothing as well as hidden: a hidden thing still answers the pointer)
      b.visible = p.bottle.size > 0
      b.scale.setScalar(Math.max(1e-4, p.bottle.size))
      b.position.copy(across(p.bottle.x, p.bottle.y, p.bottle.z, host, b.parent))
      b.rotation.x = p.bottle.tip
      b.traverse((o) => { if ((o as THREE.Mesh).material === FILL) o.scale.y = p.level })
      shadeLeft(bottleShadow.current, p.bottle, STANDS.bottle)
      // (the stream thins in as it starts and out as it stops, wavering a little; twice as thick out of the bottle)
      stream.visible = p.flow > 0.01
      if (stream.visible) {
        const wide = p.flow * (p.into === 'flask' ? 1.9 : 1)
        stream.position.set(p.stream.x, (p.stream.top + p.stream.foot) / 2, p.stream.z)
        stream.scale.set(wide * (0.85 + 0.15 * Math.sin(since * 23)), p.stream.top - p.stream.foot, wide * (0.85 + 0.15 * Math.cos(since * 19)))
      }
      // (what shows in a cup is the sake's surface, rising from the cup's floor and always just inside its wall at that height (the cup's walls are solid, so the rest of it is hidden), never
      // through it)
      for (let i = 0; i < 3; i++) {
        const m = liquid.current[i]
        if (!m) continue
        m.visible = p.cups[i] > 0
        const h = CUP_FLOOR + (CUP_FULL - CUP_FLOOR) * p.cups[i]
        m.position.set(STANDS.cup.x, KAMI_SC * (0.03 - 0.0125 + h) + STANDS.cup.y - 0.05, STANDS.cup.z + (i - 1) * CUP_DZ_ALTAR)
        m.scale.setScalar(Math.max(0.0001, KAMI_SC * cupInnerR(h) * 0.96))
      }
      // (heard: the bottle opened as it comes, each pour as its stream starts (the owner's), the bottle set down)
      const due = (s: number) => w.t < s && since >= s && since - s < LATE_S
      if (due(OPENED_S)) drinkOpenSound('glass', b.getWorldPosition(HEARD), false)
      if (due(DOWN_S - 0.04)) bottleDown(b.getWorldPosition(HEARD), camera)
      if (p.into !== null && p.into !== w.into) pourSakeAt(pourLasts(p.into) - 0.05, f.getWorldPosition(HEARD), camera, p.into === 'flask' ? 0.6 : 1)
      w.into = p.into
    }
    w.t = on ? since : -1
  })
  const offer = (e: { stopPropagation: () => void }) => { e.stopPropagation(); if (getEdit().on) return; setTip(null); omiki?.onPour() }
  // (the shrine's front, in the altar's frame: its doors' plane, and the roof's)
  const SC = KAMI_SC
  // (the flask (blender/kamidana.py): clicked, it's lifted and pours the offering; a box round it to point at)
  const flask = (z: number, key: string) => (
    <group key={key} position={[0, 0, z]} onClick={offer} {...tipOver('御神酒', offerHint)}>
      <KamidanaModel part="flask" />
      <mesh position={[0, 0.075, 0]} visible={false}><boxGeometry args={[0.09, 0.16, 0.09]} /></mesh>
    </group>
  )
  return (
    <group>
      {/* the household shrine (神棚) on the shelf, up against the wall, a size larger than it hung up on a wall */}
      {/* (back against the wall: 1.8 cm further back than the table's back edge (the owner's, 2026-11-11: it stood 2.6 cm off the wall)) */}
      <Movable id="shrine" label="神龕"><group position-x={ALTAR_D / 2 + SHRINE_BACK} scale={SC}>
        {/* (pointed at, the shrine is only named (it isn't clicked: no glow, the cursor as it is); its doors and the flask are what's worked) */}
        <group onPointerOver={(e) => { e.stopPropagation(); if (getEdit().on) return; setTip({ title: '神棚', hint: '供奉惠比壽；點御神酒供酒，點門開關' }) }}
          onPointerOut={() => setTip(null)}>
          {/* (as wide and as shallow as the model builds it: it was drawn so with a scale here, its round parts oval, item 1131) */}
          <StaticBatch plain><Kamidana part="shrine" /></StaticBatch>
        </group>
        {/* (its doors, which open; the talisman inside, a piece of its own: where the model has it, built as the shrine's drawn (item 1131);
            its id the stone Ebisu's it took the place of (item 1517), so the owner's groups and what they set for it carry over. And the mirror
            before the middle doors at the steps' foot, a piece of its own, shown shut or open (item 1518, the owner's 「圓鏡應該是放在門外」)) */}
        <group position={[-0.14, SHRINE_LIFT, 0]}>
          <ShrineDoors />
          <Movable id="ebisu" label="御札"><group {...nameOver('御札', '惠比壽大神的御札，供在中間那扇門裡')}><KamidanaModel part="shintai" /></group></Movable>
          <Movable id="shinkyo" label="八咫鏡"><group {...nameOver('八咫鏡', '神鏡，供在神棚中間那扇門前')}><KamidanaModel part="shinkyo" /></group></Movable>
        </group>
      </group></Movable>
      {/* (the vases and the cups beside it, each its own piece: not part of what's pointed at, they don't light with it; the vases not batched,
          a batch takes no clicks, and clicked they change their flowers) */}
      {/* the two little lanterns before the shrine (神前灯籠, the owner's after their photo): beside its base's front corners, between it and
          the vases, lit; clear of the side doors as they open, of the flask and of the book */}
      {[-1, 1].map((sd) => (
        <Movable key={sd} id={`shrinelamp${sd}`} label={sd < 0 ? '神前廊燈（左）' : '神前廊燈（右）'}>
          <group position={[SHRINE_LAMP_X, 0, sd * SHRINE_LAMP_Z]} scale={SC * SHRINE_LAMP_SC} {...nameOver('【廊燈】神前廊燈', '供在神前的木造廊燈，柔和照亮神龕門戶。')}><StaticBatch plain><KamiCopy part="lantern" /></StaticBatch><ContactShadow r={0.032} /></group>
        </Movable>
      ))}
      <Movable id="vase-1" label="花瓶（左）"><group position-x={ALTAR_D / 2} scale={SC}><Kamidana part="vase-1" /></group></Movable>
      <Movable id="vase1" label="花瓶（右）"><group position-x={ALTAR_D / 2} scale={SC}><Kamidana part="vase1" /></group></Movable>
      {/* (5 cm along to the left as the owner set it by hand (2026-11-11)) */}
      <Movable id="shrinecups" label="清酒杯與琉璃台"><group ref={cupsRef} position-x={ALTAR_D / 2 + CUPS_SHIFT + CUPS_SET[0]} position-z={CUPS_SET[1]} scale={SC} {...nameOver('清酒杯', '供神的酒杯；點御神酒壺倒酒')}><StaticBatch plain><Kamidana part="cups" /></StaticBatch></group></Movable>
      <points ref={motes} geometry={moteGeo} frustumCulled={false} renderOrder={4}>
        <pointsMaterial ref={moteMat} map={STAR} vertexColors size={1} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} onBeforeCompile={pointsEach} />
      </points>
      {/* (the sparks thrown out from the cups as it's poured) */}
      <points ref={sparks} geometry={sparkGeo} frustumCulled={false} renderOrder={4} visible={false}>
        <pointsMaterial map={STAR} vertexColors size={1} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} onBeforeCompile={pointsEach} />
      </points>
      {/* (and the flash of light up from them) */}
      <sprite ref={flash} position={[CUPS_FX, 0.07, 0]} visible={false} renderOrder={5} raycast={NO_RAY}>
        <spriteMaterial map={GLOW} color="#ffe39a" transparent opacity={0} depthWrite={false} toneMapped={false} />
      </sprite>
      {/* (the mirror's halo, a faint glow while the doors are open (not drawn while they're shut, item 567), bright while blessed) */}
      <sprite ref={halo} position={[SHINKYO_AT[0] - 0.01, SHINKYO_AT[1], SHINKYO_AT[2]]} scale={0.1} renderOrder={4} raycast={NO_RAY}>
        <spriteMaterial map={GLOW} color="#ffd27a" transparent opacity={0.18} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </sprite>
      {/* (a faint rainbow aura round it while blessed, its colours slowly turning) */}
      <sprite ref={aura} position={[SHINKYO_AT[0] - 0.012, SHINKYO_AT[1], SHINKYO_AT[2]]} scale={0.14} visible={false} renderOrder={5} raycast={NO_RAY}>
        <spriteMaterial map={AURA} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </sprite>
      {/* (and as the offering's taken, two soft rings of light thrown out round the mirror, one after the other, just before its face (item
          1518); gold drawn over, not only added, so they show by day as well as by night) */}
      <sprite ref={ring} position={[SHINKYO_AT[0] - 0.008, SHINKYO_AT[1], SHINKYO_AT[2]]} visible={false} renderOrder={4} raycast={NO_RAY}>
        <spriteMaterial map={RIPPLE} color="#ffc95a" transparent opacity={0} depthWrite={false} toneMapped={false} />
      </sprite>
      <sprite ref={ring2} position={[SHINKYO_AT[0] - 0.009, SHINKYO_AT[1], SHINKYO_AT[2]]} visible={false} renderOrder={4} raycast={NO_RAY}>
        <spriteMaterial map={RIPPLE} color="#fff0c0" transparent opacity={0} depthWrite={false} toneMapped={false} />
      </sprite>
      {/* (item 1451: in the scene itself, following its place here: hidden with the wall as the camera went behind it, it had every lit material
          linked again) */}
      <AnchoredLight light={lamp} position={BAY_LIGHT} color="#ffc070" intensity={0} distance={0.9} decay={2} />
      {/* the offering of sake (御神酒): a pair of white flasks either side of the oranges, and a flat cup before them that the
          sake's poured into: only the shrine itself is clicked, to make the offering */}
      {/* (item 1137: the book the model makes is the 大祓詞, the Shinto great purification's prayer, as fits the god's shelf; it was named a
          sutra here, 般若心經, a Buddhist one, which is read before a Buddhist altar, not a shrine) */}
      <Movable id="sutra" label="祝詞本"><group {...nameOver('祝詞本', '大祓詞，神道的祝詞，供在神前')}><Sutra /></group></Movable>
      <Movable id="flask" label="御神酒壺"><group ref={flaskRef} position={[FLASK_X, 0, 0.3]}>{flask(0, 'f')}</group>
        <group ref={flaskShadow} position={[FLASK_X, 0, 0.3]}><ContactShadow r={0.055} /></group></Movable>
      {/* (item 2027: the bottle of the shop's sake it's filled from, there while the offering stands (the frames above put it where it is), its size the fridges' own; what the editor measures of it, there or not) */}
      <Movable id="offerbottle" label="供酒的清酒瓶">
        <group ref={bottleRef} position={BOTTLE_AT} scale={1e-4} visible={false} onClick={offer} {...tipOver('御神酒', offerHint)}>
          <group rotation-y={BOTTLE_TURN} scale={1 / ALTAR_SCALE}><DrinkBottle id="sake" wet open /></group>
        </group>
        <group ref={bottleShadow} position={BOTTLE_AT} visible={false}><ContactShadow r={0.045} /></group>
        <mesh visible={false} userData={PROXY} raycast={NO_RAY} position={[BOTTLE_AT[0], BOTTLE_H / 2, BOTTLE_AT[2]]}><boxGeometry args={[0.062, BOTTLE_H, 0.062]} /></mesh>
      </Movable>
      {/* (the clear sake: a thin stream down into the cup, and the cups, each filling with it) */}
      <mesh ref={streamRef} visible={false}>
        <cylinderGeometry args={[0.0012, 0.0012, 1, 6]} /><meshBasicMaterial color="#e6f4ff" transparent opacity={0.55} depthWrite={false} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} ref={(m) => { liquid.current[i] = m }} position={[ALTAR_D / 2 - 0.375 + CUPS_SHIFT, 0.035, [-CUP_DZ_ALTAR, 0, CUP_DZ_ALTAR][i]]} rotation-x={-Math.PI / 2} visible={false}>
          <circleGeometry args={[1, 24]} /><meshBasicMaterial color="#e3f1fb" transparent opacity={0.8} depthWrite={false} />
        </mesh>
      ))}
      {/* the oranges on their dish, a leaf on the top one */}
      {/* (in front of the cups' stand, a little smaller: where the owner set it in the edit panel (X −0.010, Z −0.203); brought back and made
          a touch smaller with the shallower table) */}
      {/* (the offerings on two 三方 stands (the owner's, 2026-11-11, after a photo): the oranges on one in the room the cups' stand leaves
          on its right, glutinous rice dumplings on the other before the left lantern) */}
      <Movable id="oranges" label="三方（橘子）">
        <group name="look-oranges" position={[-0.08, 0, 0.139]} scale={SANBO_SIZE} {...nameOver('椪柑', '供品，圓滿吉祥')}>
          <Sanbo /><group position-y={SANBO_FLOOR} scale={0.76}><OrangePlate bare /></group><ContactShadow r={0.05} />
        </group>
      </Movable>
      <Movable id="oranges2" label="三方（糯米糰子）">
        <group position={[-0.11, 0, -0.24]} scale={SANBO_SIZE} {...nameOver('糯米糰子', '供品，白糰子疊成小山')}>
          <Sanbo /><group position-y={SANBO_FLOOR}><SanboPart name="Dango" /></group><ContactShadow r={0.05} />
        </group>
      </Movable>
    </group>
  )
}
