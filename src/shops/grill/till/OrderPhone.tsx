import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useGLTF } from '@react-three/drei'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { tl, type Lang } from '@/data/i18n'
import { LINES } from '@/data/lines'
import { platformOf } from '@/data/platforms'
import { BUSY_BACK_AT, BUSY_HELLO_AT, BUSY_SORRY_AT } from '@/game/guests/busyCall'
import { ANSWERED_AT, BACK_AT, dishCount, DOWN_AT, HELLO_AT, TAKEN_AT, type PhoneOrder } from '@/game/guests/phoneOrders'
import { hhmm } from '@/game/world/clock'
import { SHOP, STAFF_TALK } from '@/game/world/shopState'
import { crewWord } from '@/game/world/speechPace'
import { Html } from '@/scene/interact/Html'
import { setTip } from '@/scene/interact/hoverTip'
import { zr } from '@/scene/interact/htmlProps'
import { tick } from '@/scene/kit/speed'
import { inkModel } from '@/scene/render/inkHull'
import { tipOver } from '@/shops/grill/bar'
import { getEdit } from '@/shops/grill/edit'
import { Glyph } from '@/ui/art/GameIcons'
import { getClock } from '@/ui/kit/clockStore'
import { openPhone, phoneList, phonePaused } from '@/ui/kit/phoneStore'
import { PHONE_OBJ } from './phoneHands'
import { clearFace, drawPhone, faceKind, faceNew, newFace, PHONE_SCREEN, type PhoneFace } from './phoneScreen'
import { PHONE, phoneSeat, type Ring } from './phoneState'
import { shutDrawers } from './TillDesk'
import { glassSound, laidSound, phoneSays, ringSound } from './tillSounds'

/**
 * The shop's phone, the delivery apps' orders and the takeaways rung in come in on it (item 1403, the owner's 「新增手機，用來接外送訂單+外帶」; blender/orderphone.py:
 * a red case, 火鉢 and 「外送・外帶專用」 on its back, its glass up), flat on the marble before the walnut stand, its foot to whoever's at the counter. One coming in,
 * its screen lights in the app's colour (a call: the caller), it buzzes about on the stone and rings, a glow round it and a tag over it; whoever's at the counter
 * takes it (till/phoneState, their hands till/phoneHands'), or the player, with a click on it or on its tag. Nothing ringing, pointed at it says what came last, a
 * click lists the day's (ui/panels/PhoneOrders). In the frame its piece has it: its back's middle at the origin
 */
const URL = import.meta.env.BASE_URL + 'models/orderPhone.glb'
/** (item 1951, the owner's 「然後改大支一點」) how much bigger than its model it's drawn: as big in whoever's hand it's in as everybody's own (scene/people/phoneLook), 17.4 cm by 36 of the shop's */
const SIZE = 1.115
/** a soft round of light, for its glow on the marble */
const GLOW = (() => {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!, k = g.createRadialGradient(32, 32, 2, 32, 32, 32)
  k.addColorStop(0, 'rgba(255,255,255,0.9)'); k.addColorStop(0.45, 'rgba(255,255,255,0.5)'); k.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = k
  g.fillRect(0, 0, 64, 64)
  return new THREE.CanvasTexture(c)
})()
/** (how far round it the glow goes: to the marble's edge before it) */
const GLOW_GEO = new THREE.PlaneGeometry(0.25, 0.222).rotateX(-Math.PI / 2)
/** how it rings: again every so often, in bursts it buzzes by (from each go's start, s): a call in two long ones with its trill, an app's in two short ones */
const RINGS = { call: { every: 3, on: [[0, 0.42], [0.5, 0.92]] }, app: { every: 2.6, on: [[0, 0.22], [0.34, 0.56]] } } as const
/** how long it shows what came of the last one (ms) */
const SHOWN_MS = 6000
/** the screen at least this many pixels across on the page: drawn again as anything on it changes; smaller, as it shows another thing altogether; not at all out of view
 * (till/Ipad's sight, item 800) */
const SEEN_PX = 45
const SEEN = { sphere: new THREE.Sphere(), frustum: new THREE.Frustum(), m: new THREE.Matrix4(), v: new THREE.Vector3() }
function sight(s: THREE.Mesh, camera: THREE.Camera, pageHeight: number): 0 | 1 | 2 {
  if (!s.geometry.boundingSphere) s.geometry.computeBoundingSphere()
  const sphere = SEEN.sphere.copy(s.geometry.boundingSphere!).applyMatrix4(s.matrixWorld)
  if (!SEEN.frustum.setFromProjectionMatrix(SEEN.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)).intersectsSphere(sphere)) return 0
  const d = SEEN.v.setFromMatrixPosition(camera.matrixWorld).distanceTo(sphere.center), fov = (camera as THREE.PerspectiveCamera).fov ?? 40
  return d <= sphere.radius || (sphere.radius / d) * pageHeight / Math.tan(THREE.MathUtils.degToRad(fov) / 2) >= SEEN_PX ? 2 : 1
}
/** whether it's ringing: till its button's pressed, or it's taken up */
const ringing = () => { const r = PHONE.ring, a = PHONE.at; return !!r && (!a || (!!a.seat && a.t < (r.by === 'app' ? TAKEN_AT.app : ANSWERED_AT))) }
const FACE = newFace()
function faceNow(now: number, lang: Lang): PhoneFace {
  const f = FACE, r = PHONE.ring, a = PHONE.at, got = PHONE.got, m = PHONE.missed
  clearFace(f)
  f.lang = lang
  f.minute = Math.floor(getClock().minute)
  if (r) { f.by = r.by; f.id = r.id; f.n = r.want }
  const took = got && (r ? got.id === r.id : now - got.at < SHOWN_MS) ? got : null
  if (r && ringing()) f.kind = 'ring'
  else if (r && r.by === 'call') { f.kind = 'talk'; f.sec = Math.max(0, Math.floor(a!.t - (a!.seat ? ANSWERED_AT : 0))) }
  else if (took) { f.kind = took.dishes.length ? 'took' : took.late ? 'late' : 'none'; f.by = took.by; f.id = took.id; f.n = 0; f.dishes = took.dishes; f.told = took.told }
  else if (r) f.kind = 'took'
  else if (m && now - m.at < SHOWN_MS) { f.kind = 'missed'; f.by = m.by; f.id = m.id }
  else if (SHOP.open) { f.kind = 'list'; f.list = phoneList(); f.paused = phonePaused() }
  return f
}

const AT = new THREE.Vector3()
export function OrderPhone({ lang }: { lang: Lang }) {
  const gltf = useGLTF(URL) as unknown as { scene: THREE.Group }
  const { root, screen } = useMemo(() => {
    const r = gltf.scene.clone(true)
    let s: THREE.Mesh | null = null
    r.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      if (m.name === 'OrderPhoneScreen') { s = m; m.material = new THREE.MeshBasicMaterial({ map: PHONE_SCREEN, toneMapped: false }); return }
      m.material = new THREE.MeshToonMaterial({ map: (m.material as THREE.MeshStandardMaterial).map })
      m.castShadow = true
      m.receiveShadow = true
    })
    inkModel(r, (m) => m.name === 'OrderPhoneScreen', { width: 0.0009, weld: true })
    return { root: r, screen: s as THREE.Mesh | null }
  }, [gltf])
  const lie = useRef<THREE.Group>(null), it = useRef<THREE.Group>(null), shake = useRef<THREE.Group>(null), glow = useRef<THREE.Mesh>(null)
  useLayoutEffect(() => {
    PHONE_OBJ.lie = lie.current
    PHONE_OBJ.it = it.current
    return () => { PHONE_OBJ.lie = PHONE_OBJ.it = null }
  }, [])
  const glowMat = useMemo(() => new THREE.MeshBasicMaterial({ map: GLOW, transparent: true, depthWrite: false, toneMapped: false }), [])
  /** the one ringing as last seen: whose, since when, which go of its ring it's on */
  const rang = useRef({ id: 0, at: 0, go: -1 })
  const was = useRef({ taken: false, up: false, missed: PHONE.missed, over: false, said: '' })
  /** the tag over it: the one ringing with nobody at it */
  const [tag, setTag] = useState<Ring | null>(null)
  /** what's said of it, pointed at: what's ringing, else what came last */
  const words = () => {
    const r = PHONE.ring
    if (r && !PHONE.at) return { title: r.by === 'app' ? tl(lang, `${platformOf(r.id).name} 外送單`, `${platformOf(r.id).name}の注文`, `${platformOf(r.id).name} order`) : tl(lang, '外帶電話', 'お持ち帰りの電話', 'Takeaway call'),
      hint: tl(lang, '點一下接起來', 'クリックで受ける', 'Click to take it') }
    const o = phoneList().find((x) => x.state !== 'ringing'), more = tl(lang, '點一下看今天的單', 'クリックで今日の注文', "Click for the day's orders")
    return { title: tl(lang, '接單手機', '注文用スマホ', "The shop's phone"), hint: o ? `${lastWord(o, lang)}${tl(lang, '・', '・', '. ')}${more}` : more }
  }
  useFrame(({ camera, size }, delta) => {
    const now = performance.now(), r = PHONE.ring, a = PHONE.at, rings = ringing(), w = was.current, R = rang.current
    // (the tag over it up while nobody's at it yet)
    const want = r && !a && !getEdit().on ? r : null
    if (tag !== want) setTag(want)
    if (r && R.id !== r.id) {
      R.id = r.id; R.at = now; R.go = -1
      const p = platformOf(r.id)
      glowMat.color.set(r.by === 'call' ? '#59e39a' : p.colour === '#17181b' ? p.ink : p.colour)
    }
    // (the stand's drawers, over it when they're out, pushed in for whoever's to take it)
    if (r && (a?.seat || phoneSeat())) shutDrawers()
    // (buzzing about on the marble, its ring heard, the light round it)
    let buzz = 0
    if (r && rings && tick(delta) > 0) {
      const B = RINGS[r.by], s = (now - R.at) / 1000, go = Math.floor(s / B.every), x = s - go * B.every
      if (go !== R.go) { R.go = go; ringSound(lie.current!.getWorldPosition(AT), r.by, B.on) }
      for (const [b0, b1] of B.on) if (x >= b0 && x < b1) buzz = 1
      glowMat.opacity = 0.35 + 0.4 * (0.5 + 0.5 * Math.cos((x / B.every) * Math.PI * 4))
    }
    if (glow.current && glow.current.visible !== rings) glow.current.visible = rings
    const sh = shake.current
    if (sh) {
      sh.rotation.y = buzz * Math.sin(now * 0.23) * 0.016
      sh.position.x = buzz * Math.sin(now * 0.31) * 0.0011
      sh.position.z = buzz * Math.sin(now * 0.27 + 1) * 0.0009
    }
    // (what whoever's taken it says: into it, or of an app's order as they read it)
    if (r && a?.seat && a.who) {
      const say = (text: string, ms: number) => STAFF_TALK.push(crewWord(now + r.id * 0.001, a.who, text, ms)), got = PHONE.got?.id === r.id ? PHONE.got : null, L = LINES[lang]
      if (r.by === 'app') { if (!a.said && got) { a.said = 1; if (got.dishes.length) say(L.phoneTaken(platformOf(r.id).name, dishCount(got.dishes)), 2200) } }
      else if (a.busy) {
        // (item 1545: taken up in the middle of a payment: a moment asked for as it's wedged at the shoulder, sorry to have kept them once it's at the
        // ear after, then what they'd like said back as any call's)
        if (a.said < 1 && a.t >= BUSY_HELLO_AT) { a.said = 1; say(L.phoneHold, 1700) }
        else if (a.said < 2 && a.t >= BUSY_SORRY_AT) { a.said = 2; say(L.phoneResume, 1200) }
        else if (a.said < 3 && a.t >= BUSY_BACK_AT && (got || a.t > BUSY_BACK_AT + 1)) {
          a.said = 3
          say(got?.dishes.length ? L.phoneBack(dishCount(got.dishes), hhmm(got.told)) : got?.late ? L.phoneLate : L.phoneSorry, 2500)
        }
      } else if (a.said < 1 && a.t >= HELLO_AT) { a.said = 1; say(L.phoneHello, 1500) }
      else if (a.said < 2 && a.t >= BACK_AT && (got || a.t > BACK_AT + 1)) { a.said = 2; say(got?.dishes.length ? L.phoneBack(dishCount(got.dishes), hhmm(got.told)) : got?.late ? L.phoneLate : L.phoneSorry, 2500) }
    }
    // (its button pressed, the order gone through, the phone laid down again, nobody come to it)
    const taken = !!a?.taken, up = r?.by === 'call' && !!a?.seat && !a.stand && a.t > 1 && (a.busy || a.t < DOWN_AT)
    if (taken && !w.taken && r?.by === 'app') { const p = lie.current!.getWorldPosition(AT); glassSound(p); phoneSays(p, true) }
    if (w.up && !up) laidSound(lie.current!.getWorldPosition(AT))
    if (PHONE.missed !== w.missed && PHONE.missed) phoneSays(lie.current!.getWorldPosition(AT), false)
    w.taken = taken; w.up = up; w.missed = PHONE.missed
    if (w.over) { const t = words(), k = t.title + t.hint; if (k !== w.said) { w.said = k; setTip(t) } }
    if (!screen) return
    const seen = sight(screen, camera, size.height), f = seen ? faceNow(now, lang) : null
    if (f && (seen === 2 ? faceNew(f) : faceKind(f))) drawPhone(f)
  })
  type Ev = ThreeEvent<PointerEvent>
  const point = (e: Ev, over: boolean) => {
    const t = words(), h = tipOver(t.title, t.hint)
    was.current.over = over && !getEdit().on
    was.current.said = t.title + t.hint
    ;(over ? h.onPointerOver : h.onPointerOut)(e as never)
  }
  const take = () => { if (PHONE.ring && !PHONE.at) PHONE.asked = true }
  const p = tag?.by === 'app' ? platformOf(tag.id) : null
  return (
    <group ref={lie} name="order-phone">
      <mesh ref={glow} geometry={GLOW_GEO} material={glowMat} position-y={0.0008} visible={false} raycast={NO_RAY} renderOrder={1} />
      <group ref={it}>
        <group ref={shake} onPointerOver={(e) => point(e, true)} onPointerOut={(e) => point(e, false)}
          onClick={(e) => { e.stopPropagation(); if (getEdit().on) return; if (PHONE.ring && !PHONE.at) take(); else openPhone(true) }}>
          <primitive object={root} scale={SIZE} />
        </group>
      </group>
      {tag && (
        <Html position={TAG_AT} center zIndexRange={TAG_Z}>
          <button type="button" className={`phone-tag is-${tag.by}`} style={p ? ({ '--app': p.colour, '--app-ink': p.ink } as React.CSSProperties) : undefined} onClick={take}>
            <Glyph id={tag.by === 'app' ? 'bag' : 'call'} size={15} />
            <b>{p ? p.name : tl(lang, '外帶電話', 'お持ち帰り', 'Takeaway call')}</b>
            {p && <span>{tl(lang, `${tag.want} 道`, `${tag.want}品`, `${tag.want} ${tag.want === 1 ? 'dish' : 'dishes'}`)}</span>}
            <em>{p ? tl(lang, '接單', '受ける', 'Accept') : tl(lang, '接聽', '出る', 'Answer')}</em>
          </button>
        </Html>
      )}
    </group>
  )
}
const NO_RAY = () => {}
const TAG_AT: [number, number, number] = [0, 0.17, 0], TAG_Z = zr(36, 26)
/** the last one, in a few words: whose, how many dishes, and the time it's for or what came of it */
function lastWord(o: PhoneOrder, lang: Lang) {
  const who = o.by === 'app' ? platformOf(o.id).name : tl(lang, '電話外帶', 'お電話', 'Phone'), n = dishCount(o.dishes)
  if (o.state === 'missed') return tl(lang, `${who} 沒接到`, `${who} 取りこぼし`, `${who}: missed`)
  if (o.state === 'soldOut') return tl(lang, `${who} 已售完`, `${who} 売り切れ`, `${who}: sold out`)
  if (o.state === 'late') return tl(lang, `${who} 來不及，已退單`, `${who} 間に合わず取消`, `${who}: too late, cancelled`)
  const dishes = tl(lang, `${who} ${n} 道`, `${who} ${n}品`, `${who}, ${n} ${n === 1 ? 'dish' : 'dishes'}`)
  return o.state === 'fetched' ? tl(lang, `${dishes} 已取走`, `${dishes} 受取済み`, `${dishes}: fetched`) : o.state === 'left' ? tl(lang, `${dishes} 等太久走了`, `${dishes} 待ちきれず`, `${dishes}: gave up waiting`)
    : tl(lang, `${dishes} ${hhmm(o.told ?? 0)}`, `${dishes} ${hhmm(o.told ?? 0)}`, `${dishes} for ${hhmm(o.told ?? 0)}`)
}
useGLTF.preload(URL)
