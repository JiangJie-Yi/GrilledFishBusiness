import { useRef, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { BatchParts } from '@/scene/render/StaticBatch'
import { setTip } from '@/scene/interact/hoverTip'
import { menuAt } from '@/game/service/menus'
import { SEATS_SAT, tipOver } from '@/shops/grill/bar'
import { getEdit } from '@/shops/grill/edit'
import { BAR_MENUS } from '@/shops/grill/guestbar/barMenus'
import { LOST, playerFinds } from '@/shops/grill/guestbar/lostPhones'
import { SEAT_TRAYS, TRAY, trayHeld } from '@/shops/grill/guestbar/seatTrays'
import { slide as drawerSound } from '@/shops/grill/till/TillDesk'
import { BAR_TOP } from './barPlaces'
import { BarPiece, underTop } from './barTableware'

/** what lies in one, to be pointed at while it's out (never drawn: the menu and the phone are, by guestbar/menuPile and guestbar/qrPhones) */
const INSIDE = new THREE.BoxGeometry(0.15, 0.018, 0.21).translate(0, TRAY.floor + 0.009, 0.126)
/**
 * (item 1966, the owner's 「座位底下新增一個抽屜，供客人放置menu或是手機」) The shallow drawer at a place's right, for a menu and a phone (guestbar/seatTrays): pulled out at a click while no one's
 * sat there and pushed home at another, as the tissues' is; slid by the hand of whoever has it out, a customer putting their phone or their menu in, a server come for one. The menu in it
 * clicked opens the menu; a phone someone's left in it, found. Shut, the batch the drawers are drawn in has it (`part`); drawn on its own while it's anything else.
 */
export function SeatTray({ x, seat, grain, batch, part }: { x: number; seat: number; grain: number; batch: RefObject<BatchParts | null>; part: string }) {
  const slider = useRef<THREE.Group>(null), own = useRef<THREE.Group>(null), felt = useRef<THREE.Group>(null)
  const st = useRef({ open: false, at: 0, hand: false, hov: false })
  const menuIn = () => menuAt(BAR_MENUS.list, seat)?.at === 'drawer', lost = () => LOST.list.some((p) => p.seat === seat && p.at === 'drawer')
  const says = () => (st.current.open ? '點抽屜推回去' : '給客人放菜單或手機｜點一下拉開')
  const inSays = (): [string, string] => (lost() ? ['客人忘了拿的手機', '點一下收到櫃檯保管'] : menuIn() ? ['菜單', '點一下打開菜單'] : ['座位抽屜', says()])
  useFrame((_, dt) => {
    const s = st.current, held = trayHeld(seat)
    if (s.open && SEATS_SAT.has(seat)) { s.open = false; drawerSound(true) }
    // (someone's hand on it: as far as that has it; let go of, home by itself)
    if (held >= 0) s.at = Math.max(held * TRAY.sat, s.open ? TRAY.out : 0)
    else {
      const want = s.open ? TRAY.out : 0
      if (s.at !== want) s.at = Math.abs(want - s.at) < 3e-4 ? want : s.at + (want - s.at) * Math.min(1, dt * 7)
    }
    if (held > 0 !== s.hand) { s.hand = held > 0; if (!s.open) drawerSound(!s.hand, 0.35) }
    const alone = s.at > 0 || s.hov || !batch.current
    if (own.current && own.current.visible !== alone) { own.current.visible = alone; batch.current?.show(part, !alone) }
    if (SEAT_TRAYS.at[seat] === s.at) return
    SEAT_TRAYS.at[seat] = s.at
    if (slider.current) slider.current.position.z = -s.at
    if (felt.current) felt.current.visible = s.at > 0.004
  })
  type Ev = Parameters<ReturnType<typeof tipOver>['onPointerOver']>[0]
  const hover = (e: { ray: THREE.Ray; point: THREE.Vector3; stopPropagation: () => void }, inside: boolean) => {
    if (getEdit().on) return
    if (underTop(e, slider.current)) { if (st.current.hov) { st.current.hov = false; tipOver('', '').onPointerOut(e as unknown as Ev) } return }
    e.stopPropagation()
    const [title, hint] = inside && st.current.open ? inSays() : ['座位抽屜', says()]
    if (!st.current.hov) { st.current.hov = true; tipOver(title, hint).onPointerOver(e as unknown as Ev) } else setTip({ title, hint })
  }
  const unhover = (e: Parameters<ReturnType<typeof tipOver>['onPointerOut']>[0]) => {
    if (!st.current.hov) return
    st.current.hov = false
    if (!getEdit().on) tipOver('', '').onPointerOut(e)
  }
  const toggle = () => {
    if (SEATS_SAT.has(seat)) { setTip({ title: '座位抽屜', hint: '客人坐著，等他走了再開' }); return }
    st.current.open = !st.current.open
    drawerSound(!st.current.open)
    setTip({ title: '座位抽屜', hint: says() })
  }
  return (
    <group position={[x, BAR_TOP + TRAY.y, TRAY.z]}>
      <group ref={slider} name={`seat-tray-${seat}`} onPointerMove={(e) => hover(e, false)} onPointerOut={unhover}
        onClick={(e) => { if (getEdit().on || underTop(e, slider.current)) return; e.stopPropagation(); toggle() }}>
        <group ref={own}><BarPiece name="BarTray" grain={grain} /></group>
        <group ref={felt} visible={false}><BarPiece name="BarTrayFelt" /></group>
        <mesh geometry={INSIDE} visible={false} onPointerMove={(e) => { if (st.current.open) hover(e, true) }}
          onClick={(e) => {
            if (getEdit().on || !st.current.open || underTop(e, slider.current)) return
            e.stopPropagation()
            if (lost()) { playerFinds(seat); setTip({ title: '座位抽屜', hint: says() }) }
            else if (menuIn()) window.dispatchEvent(new CustomEvent('jgs-menu'))
            else toggle()
          }} />
      </group>
    </group>
  )
}
