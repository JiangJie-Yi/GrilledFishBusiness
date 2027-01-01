/**
 * The player's own bowl of miso soup (item 1882, the owner's 「味僧湯鍋還太粗糙，且我要能互動裝湯。」; the rules game/kitchen/soupSelf): the ladle in the pot taken
 * hold of and dragged, dipped as it's over the soup, tipped out as it's over the bowl; a clean bowl off the stack by the pot (a click on it, or set out by
 * itself as the ladle's taken up); the full one dragged to whoever at the bar's asked for one, as a server's would be, or back over the pot; gone cold, a
 * click pours it away. The ladle's the one the staff fill theirs with (GuestBar3D draws it where SOUP_HAND has it), so one of them at a time.
 * All of it in the bar's frame.
 */
import { memo, useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { bowlHeat, bowlState, dipLadle, freshBowl, giveTo, lidBetween, lidCrest, overLid, pourBack, pourInto, ranLow, takesMore, type LidAt, type SelfBowl } from '@/game/kitchen/soupSelf'
import { addWares, noWares } from '@/game/service/ware'
import { minutesNow } from '@/ui/kit/clockStore'
import { glowLeave, glowOnly, HOVER } from '@/scene/interact/hoverGlow'
import { aimTip, dropTip, sayTip, setTip } from '@/scene/interact/hoverTip'
import { Steam } from '@/scene/effects/Steam'
import { SOUP, SOUP_HAND, SOUP_LID, WARE } from '@/shops/grill/bar'
import { getEdit } from '@/shops/grill/edit'
import { plateClink } from '@/shops/grill/sounds/restroomSound'
import { tapPourSound } from '@/shops/grill/sounds/waterJugSound'
import { fillSoup, heldLadle, ladleDip, ladleRest, useSoupStack, useSoupWan, type FillAt } from '@/shops/grill/kitchen/SideBowls'
import { potInHand } from '@/shops/grill/kitchen/counterStore'
import { POT_HELD_SAYS } from '@/shops/grill/kitchen/potEnd'

/** who a bowl let go of at `p` (the bar's frame) would go to: whose place it's by, where theirs is set, whether they've asked for one and nobody's bringing it */
export type SoupFor = { guest: number; seat: number; spot: THREE.Vector3; wants: boolean }
export type SoupHandProps = {
  /** the pot as the staff fill from it (SideBowls' FillAt), or null while it isn't there to be found */
  fillAt: () => FillAt | null
  /** one of the staff's at the pot with the ladle now */
  staffAt: () => boolean
  near: (ray: THREE.Ray) => SoupFor | null
  give: (to: SoupFor) => void
  /** the pot run low by the player's ladle: said by whoever keeps it */
  low: () => void
}

/** the stack by the pot: at most this many drawn of the clean ones there are */
const STACK = 5
/** how high over the pot's rim the ladle's carried, how long it's down in the soup, how long it takes to tip out (s) */
const OVER = 0.09, DIP_S = 0.3, POUR_S = 0.6
/** how near the bowl's middle the ladle pours into it, across the counter (the bar's metres) */
const BY_BOWL = 0.075
/** a press let go of this soon and this near is a click */
const CLICK_MS = 260, CLICK_PX = 7
const UP = new THREE.Vector3(0, 1, 0)
const ease = (x: number) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k) }

/** `on`: what the pointer's over as it's seen: the pot's mouth, the bowl, or nothing (it's carried on a level over both) */
type Ladle = { W: FillAt; cup: THREE.Vector3; want: THREE.Vector3; on: 'pot' | 'bowl' | null; load: number; dip: number; pour: number; from: number; up: boolean; auto: boolean; home: number; x: number; y: number; at: number }
type Carry = { want: THREE.Vector3; x: number; y: number; at: number; moved: boolean; to: SoupFor | null }

export const SoupHand = memo(function SoupHand({ fillAt, staffAt, near, give, low }: SoupHandProps) {
  const gl = useThree((s) => s.gl), camera = useThree((s) => s.camera), raycaster = useThree((s) => s.raycaster)
  const controls = useThree((s) => s.controls) as { enabled: boolean } | null
  const root = useRef<THREE.Group>(null), ladleHit = useRef<THREE.Group>(null), bowlObj = useRef<THREE.Group>(null), stackObj = useRef<THREE.Group>(null)
  const wan = useSoupWan(), stack = useSoupStack(STACK)
  const steam = useRef(0)
  /** the bowl set out, and where it is on its way to or from its place (`hop`: 1 there) */
  const bowl = useRef<{ b: SelfBowl; pos: THREE.Vector3; from: THREE.Vector3; hop: number; tip: number; gone: 'sink' | 'stack' | null } | null>(null)
  const ladle = useRef<Ladle | null>(null)
  const carry = useRef<Carry | null>(null)
  const off = useRef<(() => void) | null>(null)
  const places = useRef<{ at: number; W: FillAt | null; bowl: THREE.Vector3; stack: THREE.Vector3; rest: ReturnType<typeof ladleRest> | null }>({ at: -1e9, W: null, bowl: new THREE.Vector3(), stack: new THREE.Vector3(), rest: null })
  const S = useMemo(() => ({ plane: new THREE.Plane(), ray: new THREE.Ray(), m: new THREE.Matrix4(), p: new THREE.Vector3(), q: new THREE.Vector3(), w: new THREE.Vector3(), into: new THREE.Vector3() }), [])
  if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __soupPlaces: places })
  const over = useRef<'ladle' | 'bowl' | 'stack' | null>(null)
  const cleared = useRef(SOUP_HAND.clear)

  /** where the ladle, the bowl and the stack go, off the pot as it stands (it can be moved by hand with the shop shut): looked at again now and then. The bowl by the counter's
   * back edge behind the staff's own place for theirs, out from under the open lid; the stack by that edge too on the pot's other side, clear of the rice cooker and of the burner's
   * round tray (item 1970): out of the way of their hands, which come round the front of it */
  const find = (force = false) => {
    const now = performance.now(), P = places.current
    // (item 1989: nor while it's off its burner, being emptied)
    if ((!force && now - P.at < 900) || (P.W && potInHand())) return P
    P.at = now
    const W = fillAt()
    P.W = W
    if (!W) return P
    const side = Math.sign(S.p.copy(W.put).sub(W.top).dot(W.right)) || 1, out = Math.abs(S.p.dot(W.right))
    P.bowl.copy(W.put).addScaledVector(W.face, 0.18)
    P.stack.copy(W.top).addScaledVector(W.right, -side * out * 0.81).addScaledVector(W.face, 0.31).setY(W.low)
    P.rest = ladleRest(W)
    return P
  }
  /** the pointer's ray in the bar's frame */
  const rayAt = (x: number, y: number) => {
    const r = gl.domElement.getBoundingClientRect()
    raycaster.setFromCamera(S.w.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1, 0) as unknown as THREE.Vector2, camera)
    const g = root.current!
    g.updateWorldMatrix(true, false)
    return S.ray.copy(raycaster.ray).applyMatrix4(S.m.copy(g.matrixWorld).invert())
  }
  /** where that ray meets the level `h` */
  /** (item 2045) the pot's lid as it leans between the pot and the bowl, in the bar's frame; null while it isn't off */
  const leant = useRef<LidAt>({ x: 0, y: 0, z: 0, nx: 0, ny: 1, nz: 0, r: 0 })
  const lidOff = () => {
    const o = SOUP_LID.obj, g = root.current, l = leant.current
    if (!o || !g || !SOUP_LID.open) return null
    const e = S.m.copy(g.matrixWorld).invert().multiply(o.matrixWorld).elements, tall = Math.hypot(e[4], e[5], e[6])
    l.x = e[12]; l.y = e[13]; l.z = e[14]; l.nx = e[4] / tall; l.ny = e[5] / tall; l.nz = e[6] / tall; l.r = (SOUP_LID.r ?? 0) * Math.hypot(e[0], e[1], e[2])
    return Math.hypot(l.nx, l.nz) > 0.05 ? l : null
  }
  const onLevel = (x: number, y: number, h: number, out: THREE.Vector3) => { rayAt(x, y); return S.ray.intersectPlane(S.plane.set(UP, -h), S.q) ? out.copy(S.q) : null }
  const world = (p: THREE.Vector3) => root.current!.localToWorld(S.w.copy(p))
  const listen = (move: (x: number, y: number) => void, up: (x: number, y: number) => void) => {
    off.current?.()
    // (nothing else under the pointer lights up or says its name meanwhile: only what's done with what's in hand, dropTip)
    glowOnly(null); setTip(null)
    HOVER.carry = true
    if (controls) controls.enabled = false
    document.body.classList.add('is-carrying')
    document.body.style.cursor = 'grabbing'
    const m = (e: PointerEvent) => move(e.clientX, e.clientY)
    const u = (e: PointerEvent) => { stop(); up(e.clientX, e.clientY) }
    const stop = () => {
      window.removeEventListener('pointermove', m); window.removeEventListener('pointerup', u); window.removeEventListener('pointercancel', u)
      dropTip(null)
      HOVER.carry = false
      if (controls) controls.enabled = true
      document.body.classList.remove('is-carrying')
      document.body.style.cursor = ''
      off.current = null
    }
    window.addEventListener('pointermove', m); window.addEventListener('pointerup', u); window.addEventListener('pointercancel', u)
    off.current = stop
  }
  useEffect(() => () => { off.current?.(); SOUP_HAND.ladle = null; SOUP_HAND.busy = false }, [])

  /** a clean bowl off the stack to its place by the pot (its renge with it, as the staff take one); whether there's one there now */
  const setOut = () => {
    if (bowl.current) return !bowl.current.gone
    if (WARE.cab.soup <= 0 || WARE.cab.renge <= 0) return false
    WARE.cab = { ...WARE.cab, soup: WARE.cab.soup - 1, renge: WARE.cab.renge - 1 }
    WARE.ver++
    const from = places.current.stack.clone().setY(places.current.stack.y + 0.02 * Math.min(STACK, WARE.cab.soup))
    bowl.current = { b: freshBowl(), pos: from.clone(), from, hop: 0, tip: 0, gone: null }
    plateClink(world(from).clone())
    return true
  }
  /** the bowl done with: an unused one back on the stack, one that's had soup in it to the sink (its renge, never touched, back in its drawer) */
  const putBy = (to: 'sink' | 'stack') => {
    WARE.cab = { ...WARE.cab, soup: WARE.cab.soup + (to === 'stack' ? 1 : 0), renge: WARE.cab.renge + 1 }
    if (to === 'sink') WARE.sink = addWares(WARE.sink, { ...noWares(), soup: 1 })
    WARE.ver++
    bowl.current = null
  }

  const ladleSays = () => {
    if (potInHand()) return POT_HELD_SAYS
    if (staffAt()) return '員工正在裝湯，等他裝好'
    if (SOUP.pot.state === 'heating') return '湯還在加熱'
    if (SOUP.pot.state === 'empty') return '鍋裡沒有湯'
    return '拖著舀湯，倒進旁邊的湯碗｜點一下自動裝一碗'
  }
  const bowlSays = () => {
    const b = bowl.current
    if (!b) return ''
    const s = bowlState(b.b, minutesNow())
    return s === 'empty' ? '空的｜拖湯杓過來倒，點一下收回去' : s === 'part' ? '還沒滿，再舀一杓' : s === 'hot' ? '熱騰騰的｜拖去給點了味噌湯的客人，或倒回鍋裡' : '涼了，不能給客人｜點一下倒掉'
  }
  const stackSays = () => (WARE.cab.soup <= 0 ? '沒有乾淨的了，等洗好收回來' : bowl.current ? `乾淨的 ${WARE.cab.soup} 個` : `乾淨的 ${WARE.cab.soup} 個｜點一下拿一個來裝湯`)

  const takeLadle = (e: ThreeEvent<PointerEvent>) => {
    if (e.nativeEvent.button !== 0 || getEdit().on || ladle.current || carry.current) return
    e.stopPropagation()
    if (staffAt() || potInHand() || SOUP.pot.state !== 'hot') { sayTip({ title: '湯杓', hint: ladleSays() }); return }
    const P = find(true)
    if (!P.W || !P.rest) return
    SOUP_LID.open = true
    SOUP_HAND.busy = true
    if (!setOut()) sayTip({ title: '湯碗', hint: '沒有乾淨的湯碗，等洗好收回來' })
    const x = e.nativeEvent.clientX, y = e.nativeEvent.clientY
    const L: Ladle = { W: P.W, cup: P.rest.cup.clone(), want: ladleDip(P.W).above, on: 'pot', load: 0, dip: 0, pour: 0, from: 0, up: false, auto: false, home: 0, x, y, at: performance.now() }
    ladle.current = L
    listen((mx, my) => {
      if (Math.hypot(mx - x, my - y) <= CLICK_PX && performance.now() - L.at <= CLICK_MS) return
      // (by what's under the pointer, at its own height: carried on a level over the pot, it's nearer the eye, and the ladle wasn't over the soup when the pointer was)
      const rim = L.W.rimTop ?? L.W.top.y, b = bowl.current
      L.on = null
      if (onLevel(mx, my, rim, S.into) && Math.hypot(S.into.x - L.W.top.x, S.into.z - L.W.top.z) < L.W.r * 1.05) { L.on = 'pot'; L.want.copy(S.into) }
      else if (b && !b.gone && onLevel(mx, my, b.pos.y + 0.05, S.into) && Math.hypot(S.into.x - b.pos.x, S.into.z - b.pos.z) < BY_BOWL) { L.on = 'bowl'; L.want.copy(b.pos) }
      else onLevel(mx, my, rim + OVER, L.want)
    }, (ux, uy) => {
      // (a click: the whole bowl by itself, dip and pour till it's full)
      if (performance.now() - L.at < CLICK_MS && Math.hypot(ux - x, uy - y) <= CLICK_PX) L.auto = true
      else L.up = true
    })
  }
  const takeBowl = (e: ThreeEvent<PointerEvent>) => {
    const b = bowl.current
    if (e.nativeEvent.button !== 0 || getEdit().on || !b || b.gone || ladle.current || carry.current) return
    e.stopPropagation()
    const x = e.nativeEvent.clientX, y = e.nativeEvent.clientY, c: Carry = { want: b.pos.clone(), x, y, at: performance.now(), moved: false, to: null }
    carry.current = c
    b.hop = 1
    listen((mx, my) => {
      if (!c.moved && Math.hypot(mx - x, my - y) <= CLICK_PX) return
      c.moved = true
      const W = places.current.W
      if (!W) return
      onLevel(mx, my, W.low + 0.07, c.want)
      // (by a place at the bar: held over where it'd be set)
      const to = bowlState(b.b, minutesNow()) === 'empty' ? null : near(rayAt(mx, my).clone())
      if (to) c.want.copy(to.spot).setY(to.spot.y + 0.035)
      if (to?.guest !== c.to?.guest) {
        const how = to && giveTo(b.b, minutesNow(), to.wants)
        dropTip(!to ? null : { title: '味噌湯', hint: how === 'give' ? '放開就端給這位客人' : how === 'cold' ? '涼了，不能給客人' : how === 'part' ? '還沒裝滿' : '這位客人沒有在等味噌湯', warn: how !== 'give' })
      }
      c.to = to
    }, () => {
      carry.current = null
      const now = minutesNow(), s = bowlState(b.b, now), W = places.current.W
      if (!c.moved) {
        if (s === 'empty') { b.gone = 'stack'; b.hop = 0; b.from.copy(b.pos) } else if (s === 'cold') { b.gone = 'sink'; b.tip = 0; tapPourSound(world(b.pos).clone(), 'warm', 0.7) } else sayTip({ title: '味噌湯', hint: bowlSays() })
        return
      }
      if (c.to && giveTo(b.b, now, c.to.wants) === 'give') {
        give(c.to)
        plateClink(world(c.to.spot).clone())
        bowl.current = null
        sayTip({ title: '味噌湯', hint: '端給客人了' })
        return
      }
      if (c.to) sayTip({ title: '味噌湯', hint: s === 'cold' ? '涼了，不能給客人' : s === 'part' ? '還沒裝滿' : '這位客人沒有在等味噌湯', warn: true })
      // (let go of over the pot, still hot: back in it, the bowl to be washed)
      else if (W && (s === 'hot' || s === 'part') && Math.hypot(b.pos.x - W.top.x, b.pos.z - W.top.z) < W.r) {
        const p = pourBack({ pot: SOUP.pot, left: SOUP.left }, b.b.fill)
        SOUP.pot = p.pot; SOUP.left = p.left
        tapPourSound(world(b.pos).clone(), 'hot', 0.6)
        SOUP_LID.open = true
        putBy('sink')
        sayTip({ title: '味噌湯', hint: '倒回鍋裡了，湯碗收去洗' })
        return
      }
      setTip(null)
      b.from.copy(b.pos); b.hop = 0
    })
  }

  // (their labels: kept up to date while they're pointed at)
  const overOf = (what: 'ladle' | 'bowl' | 'stack', glow: () => THREE.Object3D | null) => ({
    onPointerOver: (e: ThreeEvent<PointerEvent>) => {
      if (getEdit().on || ladle.current || carry.current) return
      e.stopPropagation()
      over.current = what
      document.body.style.cursor = what === 'stack' ? 'pointer' : 'grab'
      glowOnly(glow())
      aimTip(e)
      tell()
    },
    onPointerOut: () => {
      if (over.current !== what) return
      over.current = null
      glowLeave(glow())
      if (ladle.current || carry.current) return
      document.body.style.cursor = ''
      setTip(null)
    },
  })
  const tell = () => {
    if (over.current === 'ladle') setTip({ title: '湯杓', hint: ladleSays() })
    else if (over.current === 'bowl' && bowl.current) setTip({ title: '味噌湯碗', hint: bowlSays() })
    else if (over.current === 'stack') setTip({ title: '湯碗', hint: stackSays() })
  }

  useFrame((_, dt0) => {
    const dt = Math.min(dt0, 0.05), P = find(), W = P.W
    // (a new day, or the shop shut: what was out on the counter's put away with the rest of the ware, which is counted afresh)
    if (cleared.current !== SOUP_HAND.clear) { cleared.current = SOUP_HAND.clear; bowl.current = null; ladle.current = null; carry.current = null; off.current?.(); SOUP_HAND.ladle = null; SOUP_HAND.busy = false }
    if (over.current && !ladle.current && !carry.current) tell()
    if (!W || !P.rest) return
    // ---- the stack: as many as are clean, up to STACK
    if (stackObj.current) { stackObj.current.position.copy(P.stack); stack.show(Math.min(STACK, WARE.cab.soup)) }
    // ---- the ladle's handle to be taken hold of, as it lies
    if (ladleHit.current) { const lies = SOUP_HAND.laid ?? P.rest; ladleHit.current.visible = !ladle.current; ladleHit.current.position.copy(lies.grip); ladleHit.current.quaternion.copy(lies.q) }
    const L = ladle.current, B = bowl.current, now = minutesNow()
    if (L) {
      const dip = ladleDip(W), rim = (W.rimTop ?? W.top.y) + OVER, r = (x: number, z: number) => Math.hypot(x - W.top.x, z - W.top.z)
      const wants = !!B && !B.gone && takesMore(B.b, now), can = wants && B.hop >= 1
      // (by itself: down into the soup, over to the bowl, till it's full)
      if (L.auto) { L.on = L.load > 0 && B ? 'bowl' : 'pot'; L.want.copy(L.on === 'bowl' ? B!.pos : dip.above); if (!L.load && !L.pour && (!wants || SOUP.pot.state !== 'hot')) { L.auto = false; L.up = true } }
      const inPot = L.on === 'pot', byBowl = L.on === 'bowl' && !!B, inside = r(L.cup.x, L.cup.z) < W.r * 1.05
      const to = S.p
      let tip = 0
      if (L.home > 0 || (L.up && L.pour <= 0 && !(byBowl && can && L.load > 0))) {
        // (let go of: what's in it back in the pot, over the mouth of it and down to where it lies)
        L.home += dt
        if (L.home < (inside ? 0.32 : 1.6) && L.cup.distanceTo(dip.above) > 0.03) { to.copy(dip.above) } else {
          if (L.load > 0) { const p = pourBack({ pot: SOUP.pot, left: SOUP.left }, L.load); SOUP.pot = p.pot; SOUP.left = p.left; L.load = 0 }
          to.copy(P.rest.cup)
        }
      } else if (L.pour > 0 || (byBowl && can && L.load > 0)) {
        // (over the bowl: tipped, what's in it down in a stream, level again)
        to.copy(B!.pos).setY(B!.pos.y + 0.09)
        if (L.pour > 0 || L.cup.distanceTo(to) < 0.02) {
          if (L.pour === 0) { L.from = L.load; tapPourSound(world(L.cup).clone(), 'hot', POUR_S * 0.7) }
          const was = L.pour
          L.pour += dt / POUR_S
          tip = 2.05 * ease(L.pour / 0.35) * (1 - ease((L.pour - 0.75) / 0.25))
          const run = (k: number) => ease((k - 0.18) / 0.55), gone = (run(L.pour) - run(was)) * L.from
          if (gone > 0 && B) { const p = pourInto(B.b, Math.min(gone, L.load), now); L.load = Math.max(0, L.load - Math.min(gone, L.load) + p.over); B.b = p.bowl }
          if (L.pour >= 1) {
            L.pour = 0
            if (L.load < 1e-3) L.load = 0
            if (B && B.b.fill > 1 - 1e-3) { B.b = { ...B.b, fill: 1 }; const t = { title: '味噌湯碗', hint: '裝滿了｜拖去給點了味噌湯的客人' }; if (HOVER.carry) dropTip(t); else sayTip(t) }
          }
        }
      } else if (inPot) {
        // (over the soup, nothing in it: down into it and up full; full, carried over it)
        to.copy(dip.above)
        // (as near where it's held as its cup goes in clear of the pot's wall)
        const d = r(L.want.x, L.want.z), most = W.r - 0.065, k = d > most ? most / d : 1
        to.x = W.top.x + (L.want.x - W.top.x) * k; to.z = W.top.z + (L.want.z - W.top.z) * k
        if (L.load <= 0 && SOUP.pot.state === 'hot' && L.cup.y < rim + 0.05) {
          to.y = dip.inSoup.y
          if (L.cup.y < dip.inSoup.y + 0.012) {
            L.dip += dt
            if (L.dip > DIP_S) {
              const was = SOUP.left, p = dipLadle({ pot: SOUP.pot, left: SOUP.left })
              SOUP.pot = p.pot; SOUP.left = p.left
              L.load = p.got; L.dip = 0
              tapPourSound(world(L.cup).clone(), 'hot', 0.25)
              if (ranLow(was, p.left)) low()
            }
          }
        } else to.y = rim
      } else { to.copy(L.want).setY(rim); L.dip = 0 }
      // (up out of the pot before it's off across the counter, and across before it's down in it: never through its wall)
      const far = Math.hypot(to.x - L.cup.x, to.z - L.cup.z) > 0.03
      const leaving = inside && r(to.x, to.z) > W.r * 0.98 && L.cup.y < rim - 0.02, coming = !inside && r(to.x, to.z) < W.r * 1.05 && far
      const k = 1 - Math.exp(-dt * (L.home > 0 ? 9 : 15))
      // (and up over the lid where it leans, its handle with it: item 2045, straight across it went through it)
      const lid = lidOff(), nx = L.cup.x + (to.x - L.cup.x) * k, nz = L.cup.z + (to.z - L.cup.z) * k, fx = -W.face.x, fz = -W.face.z
      const need = lid ? Math.max(overLid(lid, nx, nz, fx, fz), overLid(lid, L.cup.x, L.cup.z, fx, fz), lidBetween(lid, L.cup.x, L.cup.z, to.x, to.z) ? lidCrest(lid) : -Infinity) : -Infinity
      if (!leaving && !(lid && overLid(lid, nx, nz, fx, fz) > L.cup.y + 0.015)) { L.cup.x = nx; L.cup.z = nz }
      L.cup.y += (Math.max(leaving || (coming && to.y < rim) ? rim : to.y, need) - L.cup.y) * k
      const rest = L.home > 0 && inside ? ease(1 - (L.cup.y - P.rest.cup.y) / Math.max(0.05, rim - P.rest.cup.y)) : 0
      const beside = B && !B.gone ? 1 - ease((Math.hypot(L.cup.x - B.pos.x, L.cup.z - B.pos.z) - 0.03) / 0.12) : 0
      const pose = heldLadle(W, L.cup, -tip, rest, beside)
      // (the soup running out of its lip into the bowl)
      let stream: [THREE.Vector3, THREE.Vector3] | null = null
      if (L.pour > 0.2 && L.pour < 0.75 && B) {
        stream = [pose.lip, S.into.copy(pose.lip).setY(B.pos.y + 0.014 + 0.032 * B.b.fill)]
      }
      SOUP_HAND.ladle = { grip: pose.grip, q: pose.q, load: Math.min(1, L.load / 0.5), stream }
      if (L.home > 0 && L.cup.distanceTo(P.rest.cup) < 0.006) { ladle.current = null; SOUP_HAND.ladle = null; SOUP_HAND.busy = false }
    }
    // ---- the bowl
    const o = bowlObj.current
    if (o) o.visible = !!B
    if (B && o) {
      const c = carry.current
      if (c?.moved) B.pos.lerp(c.want, 1 - Math.exp(-dt * 18))
      else if (B.gone === 'sink') {
        // (tipped out, and off to be washed)
        B.tip += dt / 0.7
        if (B.tip >= 1) putBy('sink')
      } else if (B.hop < 1) {
        B.hop = Math.min(1, B.hop + dt / 0.38)
        const k = ease(B.hop), end = B.gone === 'stack' ? P.stack : P.bowl
        B.pos.lerpVectors(B.from, end, k).addScaledVector(UP, 0.09 * Math.sin(Math.PI * k))
        if (B.hop >= 1) { plateClink(world(B.pos).clone()); if (B.gone === 'stack') putBy('stack') }
      } else if (!c) B.pos.lerp(P.bowl, 1 - Math.exp(-dt * 20))
      o.position.copy(B.pos)
      o.rotation.x = B.gone === 'sink' ? 1.9 * ease(B.tip / 0.6) : 0
      o.position.y += B.gone === 'sink' ? 0.05 * ease(B.tip / 0.4) : 0
      fillSoup(wan.soup, B.b.fill * (B.gone === 'sink' ? 1 - ease((B.tip - 0.2) / 0.5) : 1))
      steam.current += ((B.gone ? 0 : bowlHeat(B.b, now) * (0.35 + 0.65 * B.b.fill)) - steam.current) * (1 - Math.exp(-dt * 3))
    } else steam.current = 0
  })
  return (
    <group ref={root} name="soup-hand">
      <group ref={ladleHit} name="soup-ladle" onPointerDown={takeLadle} {...overOf('ladle', () => SOUP_HAND.obj)}>
        {/* (its handle, from over the rim to its grip, in its own frame: SideBowls' HANDLE) */}
        <mesh position={[-0.115, -0.05, 0]} rotation-z={0.42} visible={false}><boxGeometry args={[0.27, 0.07, 0.075]} /></mesh>
      </group>
      <group ref={stackObj} name="soup-stack" onClick={(e) => { if (getEdit().on || ladle.current || carry.current) return; e.stopPropagation(); if (!setOut()) sayTip({ title: '湯碗', hint: stackSays() }) }}
        {...overOf('stack', () => stackObj.current)}>
        <primitive object={stack.root} />
        <mesh position-y={0.065} visible={false}><cylinderGeometry args={[0.058, 0.058, 0.14, 10]} /></mesh>
      </group>
      <group ref={bowlObj} name="soup-bowl" visible={false} onPointerDown={takeBowl} {...overOf('bowl', () => bowlObj.current)}>
        <primitive object={wan.root} />
        <mesh position-y={0.03} visible={false}><cylinderGeometry args={[0.06, 0.05, 0.07, 10]} /></mesh>
        <group position-y={0.05}><Steam width={0.075} height={0.15} opacity={0.34} layers={2} level={steam} face /></group>
      </group>
    </group>
  )
})
