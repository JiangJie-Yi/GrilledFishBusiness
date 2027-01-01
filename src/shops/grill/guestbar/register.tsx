import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { StaticBatch } from '@/scene/render/StaticBatch'
import { warmLater } from '@/scene/render/Prewarm'
import { CLOTH_MAT, foldedCloth } from '@/scene/props/clothShapes'
import { newPrepNow, prepAt, PRESS_AT } from '@/game/staff/tillPrep'
import { QUIET, quietCount, SQUARE_BEATS, squareAt, WIPE_EDGE, wipeAt } from '@/game/staff/quietTill'
import { RegionAtlas } from '@/scene/render/RegionAtlas'
import { Omamori } from '@/shops/grill/decor/Omamori'
import type { Lang } from '@/data/i18n'
import { setTip } from '@/scene/interact/hoverTip'
import { HOVER } from '@/scene/interact/hoverGlow'
import { LuckyCat } from '@/shops/grill/decor/LuckyCat'
import { IpadModel } from '@/shops/grill/till/Ipad'
import { OrderPhone } from '@/shops/grill/till/OrderPhone'
import { phoneHands, type CallKeys } from '@/shops/grill/till/phoneHands'
import { SPARE, SpareHeld, spareHands, type RegisterSpots } from '@/shops/grill/till/spareHands'
import { PHONE, onPhone } from '@/shops/grill/till/phoneState'
import { TillBoxes } from '@/shops/grill/till/TillBoxes'
import { TillKeyRing } from '@/shops/grill/till/TillKeys'
import { RedBook3D } from '@/shops/grill/till/RedBook3D'
import { TvRemote } from '@/shops/grill/till/TvRemote'
import { TillStoolModel } from '@/shops/grill/decor/BarFurnish'
import { stoolSound } from '@/shops/grill/sounds/restroomSound'
import { TillCounter } from '@/shops/grill/till/TillCounter'
import { CAT_STAND_H, scanWindow, TillBellLive, TillDeskPiece, TillMatLive } from '@/shops/grill/till/TillDesk'
import { beep, behindBody, chime, DRAWER_FRONT, DRAWER_KEY, showKeyTip, turnKey, liftOn, rattle, RECEIPT_TEX, REGISTER, RegisterBody, RegisterDrawer, RegisterKeys, registerTag, registerText, useRegisterModel } from '@/shops/grill/till/cashRegister'
import { Movable } from '@/shops/grill/editor/Movable'
import { getEdit } from '@/shops/grill/edit'
import { CashModels, CashPile, useCash, useCashShape } from '@/shops/grill/till/Cash'
import { changeShapes, CUP_MOST, cupShape, NOTE_UP, REG_CUPS, REG_WELLS, shareOf, tenderShape, WELL_MOST, wellShape } from '@/shops/grill/till/cashModel'
import { cashName, cashText, isNote, piecesOf } from '@/data/cash'
import { currencyNow, type Currency } from '@/data/currency'
import { PAY_SHORT } from '@/game/world/payStep'
import { CHANGE_SLIP_STEPS, CHANGE_STEPS, newTrayNow, NOTE_STEPS, takeOut, trayAt, trayBeats, type Denom, type TrayNow } from '@/game/money/till'
import { CARD_DONE, CARD_OK, CARD_TAP, CARRIER, cardAt, FEED_K, fedOut, invoiceOf, lastRung, newScanNow, PAY_TAP, RING_MOST, ringGo, RUNG_K, scanAt, SLIP_STEPS, takesUp, TORN_K } from '@/game/money/invoice'
import { cashierIn, LATE_GRIPE, TILL_CASH, TILL_STATE, POINTER_HINT, tipOver, PAY_REACH, PAY_HANDS, TILL_COUNT, TILL_PREP } from '@/shops/grill/bar'
import { BUYING, COUNTER_REST, COUNTER_WHO, managerSat, PAYING, payingTimes, QUIET_TILL, slipOff, STOOL_HANDS, stoolIn, TILL_CHAIR_OUT, TILL_STOOL_OUT } from '@/shops/grill/till/paying'
import { SIGNING, tillAsked } from './vanNow'
import { bagOf, TILL_FRAME } from '@/shops/grill/till/bagOver'
import { chairAt, COUNTER_SEATS, spellOf, stoolTuck, TABLET, tabletAt, tabletEnd, type TabletNow } from '@/game/staff/counterCrew'
import { SHOP } from '@/game/world/shopState'
import { tick } from '@/scene/kit/speed'
import { bendSlip, drawInvoice, SLIP, SLIP_MAT, slipGeometry } from '@/shops/grill/till/invoiceSlip'
import { HELD, heldBy } from '@/shops/grill/till/custHeld'
import { approveSound, printSound, scanSound, tearSound } from '@/shops/grill/till/tillSounds'
import { folkSpec } from '@/scene/people/FolkFigure'
import { hash } from '@/scene/people/Person3D'
import { getClock } from '@/ui/kit/clockStore'
import { dateAt } from '@/game/world/clock'
import { tl } from '@/data/i18n'
import { FOLK_FIT } from './decorTex'
import { MenuPile } from './menuPile'
import { PEOPLE_SCALE } from './fixedSizes'

/** the boxes on the till's low shelf, each its own piece, and its name in the developer panel */
const TILL_BOXES = [['bags', '紙袋'], ['napkins', '紙巾'], ['rolls', '收銀紙捲'], ['coasters', '杯墊'], ['chopsticks', '割箸']] as const
/** where the red book lies (the till's frame): on the chopsticks' box (its top 0.236 up, x 0.299 to 0.521, z -0.097 to 0.217), its foot and
 * ribbon toward the cashier, all of it on the box */
const RED_BOOK_AT = [0.41, 0.2365, 0.03] as const
const RED_BOOK_TURN = 0.12
/** (item 1589) where the key ring hangs by the walnut stand's left side, in the stand's own frame (the stand's at [-0.21, top, -0.005] in the
 * till's): on a brass arm screwed to the side's outside face (x -0.238) a centimetre under its top board, 4 cm back from here and 4 cm in (blender/
 * tillkeys.py's FOOT); the keys hang clear of the marble (2.1 cm over it at their lowest) and of the drawers as they come out. (Item 1979: it was
 * 10 cm toward the front from the stand's middle, right on the side: behind the stand from the till's own view, never seen nor pointed at) */
const KEY_RING_ON_STAND = [-0.278, 0.118, 0.186] as const

/**
 * The till by the door (帳場): a counter of the bar's dark wood under a pale top with a rounded edge, set back on the
 * bar's side of the way in with room behind it for the cashier. On it the cash register (its keys, its drawer, the
 * customers' display), the tablet with its invoice printer, the card reader and the carriers' scanner (item 1409), a tray for the
 * change, a cup of pens, a little bell to ring, the お会計 sign facing the customers, and a beckoning cat (招き猫) for luck.
 */
/** where the cashier's chair stands behind the till (its frame: x along the bar, +z behind it), and its seat's height (the model's) (item 516:
 * 6 cm further back than it was, its front had touched the counter's back and the cashier's knees went 4.6 cm into it all the time they sat;
 * the takeaway stand behind it still 10 cm clear of its back; item 1410: 3.5 cm more, as the bigger register's drawer comes out that much
 * nearer whoever's sat in it, the stand 6.5 cm clear) */
const TILL_CHAIR: [number, number, number] = [0.05, 0, 0.735]
// (item 1859, the owner's 「椅子太高記得裁減一下高度」: 0.452, 10 cm under the counter's top (0.69), their hands 28 over it; their elbows, 0.27 over the seat, now 2.5 cm over it)
const TILL_SEAT = 0.342
/** (item 1859) where a hand takes hold of it to pull it out or push it in: its crest rail by the post on its open side (its own way round, as it stands) */
const CHAIR_GRIP: [number, number, number] = [-0.15, 0.718, 0.277]
/** how fast it's pushed in with nobody's hand on it, left out (chairAt's, a second) */
const CHAIR_IN_S = 2.6
/** (item 1409) where the carriers' scanner stands, over the counter's top on the walnut stand (its top at 0.15): its front right corner (the
 * cashier's way round: the customers' left), 4 cm from the change tray, 1.4 from the omamori, 1 in from the stand's front edge (here as the
 * pieces' own places are: -0.3, -0.13 in the register's frame, which RegisterLive works in, its piece moved by 0.281, -0.025 from them) */
const SCANNER_AT: [number, number, number] = [-0.0194, 0.15, -0.1553]
/** the helper's stool along from the chair, turned a little to it (blender/tillstools.py's TillStoolLow, 34 cm to its seat), and its seat's
 * height as the chair's is measured (the rush's dome over the frame): where the owner sits, put at the till with a cashier on (item 1103) */
const TILL_STOOL: [number, number, number] = [-0.44, 0, 0.68]
/** (item 1403) where the shop's phone lies on the counter (its middle, as the pieces' own places are: -0.49, 0.345 in RegisterLive's frame), turned a little from
 * square */
const PHONE_AT = [-0.209, 0.32] as const, PHONE_YAW = 0.12
/** the TV's remote on the marble left of the walnut stand (its middle, as the pieces' own places are), turned a little from square: 3 cm clear of the key ring on
 * the stand's side, 15 of the bell, 3 in from the marble's edge; the hands and the takeaways' bags go by 5 cm and more over it */
const REMOTE_AT = [-0.555, -0.1] as const, REMOTE_YAW = 0.06
const TILL_STOOL_YAW = -0.28
const STOOL_SEAT = 0.352
/** (item 1409) how far back on the stool its mark is (its own way round): sat on its middle, the second's belly was 1.2 cm in the marble's edge */
const STOOL_BACK = 0.016
/** (item 1546) where a hand takes hold of the stool to pull it out or push it in (its own way round, as it stands): its seat's edge on its open side, its top;
 * the hand's middle a little out past the edge (at the edge, the boss's mittens were 1.9 cm in its seat's frame all the while he pulled it and pushed it) */
const STOOL_GRIP: [number, number, number] = [-0.215, 0.44, 0]
/** (item 1546) the stool where its sitter has it (till/paying's TILL_STOOL_OUT: in under the counter's top with nobody on it, out where it's sat on): turned
 * about its own middle and in toward the counter (the till's frame), set only as it moves */
const TUCK_NOW = { inward: 0, turn: 0 }
function StoolTuck({ children }: { children: ReactNode }) {
  const g = useRef<THREE.Group>(null)
  const was = useRef(NaN)
  useFrame(() => {
    const o = g.current, k = TILL_STOOL_OUT.k
    if (!o || k === was.current) return
    was.current = k
    const { inward, turn } = stoolTuck(k, TUCK_NOW), c = Math.cos(turn), sn = Math.sin(turn), [px, , pz] = TILL_STOOL
    o.rotation.y = turn
    o.position.set(px - (c * px + sn * pz), 0, pz - (c * pz - sn * px) - inward)
  })
  return <group ref={g}>{children}</group>
}
/** (item 1859) the chair where whoever's getting on it or off it has it (till/paying's TILL_CHAIR_OUT; game/staff/counterCrew's chairAt): in under the counter's top with
 * nobody on it, pulled out and round to them, drawn in with them on it; its legs heard on the boards as it's moved */
const CHAIR_NOW = { inward: 0, aside: 0, turn: 0 }, CHAIR_W = new THREE.Vector3()
function ChairTuck({ children }: { children: ReactNode }) {
  const g = useRef<THREE.Group>(null)
  const was = useRef({ k: NaN, moved: -1e9 })
  useFrame((_, dt) => {
    const o = g.current, S = TILL_CHAIR_OUT, now = performance.now()
    if (!o) return
    if (now - S.at > 300) S.k = cashierIn() ? 2 : Math.max(0, S.k - Math.min(0.1, dt) * CHAIR_IN_S)
    const w = was.current
    if (S.k === w.k) return
    // (a scrape as it starts to go: each pull, each draw in)
    if (Math.abs(S.k - w.k) > 1e-3) { if (now - w.moved > 160 && Math.abs(S.k - w.k) < 0.5) stoolSound(o.getWorldPosition(CHAIR_W)); w.moved = now }
    w.k = S.k
    const { inward, aside, turn } = chairAt(S.k, CHAIR_NOW), c = Math.cos(turn), sn = Math.sin(turn), [px, , pz] = TILL_CHAIR
    o.rotation.y = turn
    o.position.set(px - (c * px + sn * pz) + aside, 0, pz - (c * pz - sn * px) - inward)
  })
  return <group ref={g}>{children}</group>
}
// (the till and all on and about it, some thirty pieces: likewise drawn again only for its own changes)
export const Register = memo(RegisterImpl, (a, b) => a.yaw === b.yaw && a.top === b.top && a.lang === b.lang && a.at.equals(b.at))
function RegisterImpl({ at, yaw, top, lang }: { at: THREE.Vector3; yaw: number; top: number; lang: Lang }) {
  return (
    <>
      {/* (two seats of their own behind it (blender/tillstools.py), clear of its back: the cashier's walnut chair squarely behind the
          register, where the cashier sits (the unseen mark on its seat, which Roasting sits them on, the chair's way round), and a helper's
          stool of the same make along from it) */}
      <Movable id="till-stool-hi" label="收銀椅">
        {/* (item 1859: in under the counter's top while nobody's on it, pulled out by whoever sits on it and pushed back in after (ChairTuck); where a hand takes
            hold of its back) */}
        <group position={at} rotation-y={yaw}><ChairTuck><StaticBatch plain>
          <group position={TILL_CHAIR} scale={PEOPLE_SCALE}><TillStoolModel which="High" /></group>
        </StaticBatch>
          <group position={TILL_CHAIR}><group name="till-chair-grip" position={CHAIR_GRIP} rotation-y={Math.PI / 2} /></group>
        </ChairTuck></group>
        <group position={at} rotation-y={yaw}><group name="cashier-seat" position={[TILL_CHAIR[0], TILL_SEAT * PEOPLE_SCALE, TILL_CHAIR[2]]} /></group>
      </Movable>
      <Movable id="till-stool-lo" label="收銀矮凳">
        {/* (item 1546: in under the counter's top while nobody's on it, pulled out and pushed back in by whoever sits on it (StoolTuck); and where their hand
            takes hold of it, its seat's edge on its open side) */}
        <group position={at} rotation-y={yaw}><StoolTuck><StaticBatch plain>
          <group position={TILL_STOOL} rotation-y={TILL_STOOL_YAW} scale={PEOPLE_SCALE}><TillStoolModel which="Low" /></group>
        </StaticBatch>
          <group position={TILL_STOOL} rotation-y={TILL_STOOL_YAW}><group name="till-stool-grip" position={STOOL_GRIP} /></group>
        </StoolTuck></group>
        {/* (its seat's mark, as the chair's: the owner's, put at the till with a cashier on (item 1103, staff/Boss.tsx); facing as it does; where it's sat on, out) */}
        <group position={at} rotation-y={yaw}><group position={TILL_STOOL} rotation-y={TILL_STOOL_YAW}><group name="helper-seat" position={[0, STOOL_SEAT * PEOPLE_SCALE, STOOL_BACK]} /></group></group>
      </Movable>
      <Movable id="till-counter" label="收銀櫃檯" blocks><StaticBatch plain>
      <group position={at} rotation-y={yaw}>
      {/* (local x along the bar, +z toward the cashier, behind it) */}
      {/* the counter itself, from blender/tillcounter.py: its dark body with the lit bamboo and the lantern window, the marble top, the walnut partition */}
      <TillCounter top={top} />
      </group>
      </StaticBatch></Movable>
      <Movable id="till-register" label="收銀機（含抽屜）">
        <StaticBatch plain>
      <group position={at} rotation-y={yaw}>
      {/* the register, an electronic one of the kind every shop has: a cream cash drawer (a lock and a label on its front)
          under a body whose sloped panel carries the keys (the coloured function keys to the left, the grey number pad, the
          big cream keys and the teal total key to the right), the till roll's cover at the back with its paper coming
          out, a small operator's display on a stalk, and over it all the customers' display, its green figures facing both ways */}
      <group position={[REG_AT.x, top, REG_AT.z]} rotation-y={Math.PI} scale={REG_SC}>
        {/* the register itself, from blender/register.py: the drawer's case, the body on it with its keys, the displays' housings, the deck */}
        <RegisterBody />
        {/* the cables: one tidy bundle out of the back through a grommet, held to the counter by a clip, with the card reader's lead and the tablet's branching from it */}
        <mesh position={[0.05, 0.12, 0.151]}><boxGeometry args={[0.03, 0.018, 0.012]} /><meshToonMaterial color="#2a2c30" /></mesh>
        {/* (the cables go with the register: moved in edit mode, they come along) */}
        {/* the cables: the register's power, the card reader's and the tablet's leads, into the grommet in the top */}
        <mesh geometry={REG_CABLES.power}><meshToonMaterial color="#17171a" /></mesh>
        {/* (the grommet: a dark metal ring let into the top, the hole black inside it) */}
        <mesh position={[GROMMET[0], 0.0009, GROMMET[2]]} rotation-x={-Math.PI / 2}><ringGeometry args={[0.0062, 0.012, 28]} /><meshToonMaterial color="#3a3c40" /></mesh>
        <mesh position={[GROMMET[0], 0.0007, GROMMET[2]]} rotation-x={-Math.PI / 2}><circleGeometry args={[0.0062, 24]} /><meshBasicMaterial color="#060607" /></mesh>
      </group>
      </group>
        </StaticBatch>
        <RegisterLive at={at} yaw={yaw} top={top} lang={lang} />
      </Movable>
      <Movable id="till-card" label="刷卡機"><StaticBatch plain>
      <group position={at} rotation-y={yaw}>
      {/* the card reader on its cradle, its face to the customers (blender/tilldesk.py), on the desk mat */}
      <group position={[-0.38, top, -0.1]}><TillDeskPiece name="TillCardReader" /></group>
      </group>
      </StaticBatch></Movable>
      <Movable id="till-printer" label="明細印表機" baseTurn={[0, 180, 0]}><StaticBatch plain>
      <group position={at} rotation-y={yaw}>
      {/* the tablet's invoice printer (blender/tilldesk.py), on the walnut stand: its slip is RegisterLive's, fed out as it's printed (item 1409) */}
      <group position={[-0.38, top, 0.12]}><TillDeskPiece name="TillPrinter" /></group>
      </group>
      </StaticBatch></Movable>
      <Movable id="till-tray" label="找零盤" baseTurn={[0, 180, 0]}><StaticBatch plain>
      <group position={at} rotation-y={yaw}>
      {/* the change tray (カルトン, blender/tilldesk.py): black resin, its floor ribbed, ありがとうございました in gold along its edge */}
      {/* (item 1382, the owner's 「請將零錢盤移至平板後方」: on the walnut stand before the tablet's back, between the pen cup and the card
          reader (edit.ts's BASES), its lettered edge turned to the customer; each of them reaches it from their side, RegisterLive's) */}
      <group position={[0.0, top, -0.4]}><TillDeskPiece name="TillTray" /></group>
      </group>
      </StaticBatch></Movable>
      <Movable id="till-scanner" label="條碼掃描器"><StaticBatch plain>
      <group position={at} rotation-y={yaw}>
      {/* (item 1409, the owner's 「然後會問要不要刷載具，這再加入一下，這部份是兩台都可以用。」: the one scanner both machines read carriers with, on the
          walnut stand's free front corner by the change tray, its words to the customers (blender/tilldesk.py)) */}
      <group position={[SCANNER_AT[0], top + SCANNER_AT[1], SCANNER_AT[2]]}><TillDeskPiece name="TillScanner" /></group>
      </group>
      </StaticBatch></Movable>
      <Movable id="till-pens" label="筆筒"><StaticBatch plain>
      <group position={at} rotation-y={yaw}>
      {/* the pen cup, full (blender/tilldesk.py), on the desk mat */}
      <group position={[-0.52, top, 0.12]}><TillDeskPiece name="TillPens" /></group>
      </group>
      </StaticBatch></Movable>
      <Movable id="till-omamori" label="御守" baseTurn={[0, -114, 0]}>
      <group position={at} rotation-y={yaw}>
      {/* an omamori, 開運招福 (the owner's, after their picture; blender/omamori.py): on the desk mat, leaning back on the pen cup */}
      <group position={[-0.46, top + 0.002, 0.16]} rotation={[-0.2, -0.35, 0]}><Omamori /></group>
      </group>
      </Movable>
      <Movable id="till-bell" label="服務鈴" baseTurn={[0, 25, 0]}>
      <group position={at} rotation-y={yaw}>
      {/* the service bell (blender/tilldesk.py): rung with a click */}
      <group position={[-0.52, top, -0.1]}>
        <TillBellLive tip={lang === 'ja' ? tipOver('呼び鈴', 'クリックで鳴らす') : tipOver('服務鈴', '點一下按鈴')} onRing={() => !getEdit().on} />
      </group>
      </group>
      </Movable>
      <Movable id="till-mat" label="木質台座（含抽屜）">
      <group position={at} rotation-y={yaw}>
      {/* the walnut stand the reader, the printer, the pens and the tablet stand on (blender/tilldesk.py); its drawers, the shop's spare money in them,
          opened by the owner's key ring dragged to their locks, shut and locked with a click (not batched) */}
      <group position={[-0.21, top, -0.005]}>
        <TillMatLive editing={() => getEdit().on} />
      </group>
      </group>
      </Movable>
      <Movable id="till-ingot" label="元寶"><StaticBatch plain>
      <group position={at} rotation-y={yaw}>
      {/* a gold ingot (元寶) on its red stand, for wealth, by the money tree (blender/tilldesk.py); item 1964, the owner's 「元寶往左移」: 21 cm along to it, the menus where it stood */}
      <group position={[-0.09, top, -0.34]} rotation-y={0.3} scale={1.5}><TillDeskPiece name="TillIngot" /></group>
      </group>
      </StaticBatch></Movable>
      <Movable id="till-menus" label="菜單（一疊）">
      <group position={at} rotation-y={yaw}>
      {/* (item 1964, the owner's 「然後增加一疊menu，總共12份」) the shop's twelve menus in a pile (guestbar/menuPile), at the till's corner by the gate, their covers read from the
          customers' side; fewer of them as they're taken along the bar */}
      <group position={[-0.417, top, -0.32]} rotation-y={Math.PI + 0.07}><MenuPile /></group>
      </group>
      </Movable>
      <Movable id="till-tree" label="招財樹"><StaticBatch plain>
      <group position={at} rotation-y={yaw}>
      {/* a money tree (pachira) in its red pot, by the cat (blender/tilldesk.py) */}
      <group position={[0.12, top, -0.34]}><TillDeskPiece name="TillMoneyTree" /></group>
      </group>
      </StaticBatch></Movable>
      <Movable id="till-cat" label="櫃檯招財貓" baseTurn={[0, -45, 0]}>
      <group position={at} rotation-y={yaw}>
      <group position={[0.45, top, -0.23]} rotation-y={Math.PI}>
        {/* the beckoning cat, bigger, at the till's corner by the door, facing the customers, sat up on a river stone (blender/tilldesk.py);
            not batched: it waves its paw (a batch would take every pose of the wave at once, a fan of paws) */}
        {/* (item 1410: 2 cm back, the bigger register's back where the stone's front was) */}
        <TillDeskPiece name="TillCatStand" />
        <group position-y={CAT_STAND_H}><LuckyCat kind={1} height={0.46} /></group>
      </group>
      </group>
      </Movable>
      {TILL_BOXES.map(([k, zh]) => (
        <Movable key={k} id={`till-box-${k}`} label={`紙箱（${zh}）`}>
          <group position={at} rotation-y={yaw}><TillBoxes part={k} lang={lang} /></group>
        </Movable>
      ))}
      <Movable id="till-manual" label="收銀機操作說明書">
        <group position={at} rotation-y={yaw}><TillBoxes part="manual" lang={lang} /></group>
      </Movable>
      {/* (item 1589, the owner's 「…重新拓完後都集中在側邊，像掛鑰匙圈那樣，然後統一由這支開啟或鎖這兩個抽屜」: the shop's keys on one ring (till/TillKeys),
          hung on a little hook on the walnut stand's left side; its door key opens either drawer. Item 1637, the owner's 「然後要叫老闆的鑰匙圈」: the
          owner's key ring, dragged off its hook and its key touched to a drawer's lock) */}
      <Movable id="till-keyring" label="老闆的鑰匙圈">
        <group position={at} rotation-y={yaw}>
          <group position={[-0.21 + KEY_RING_ON_STAND[0], top + KEY_RING_ON_STAND[1], -0.005 + KEY_RING_ON_STAND[2]]}><TillKeyRing editing={() => getEdit().on} /></group>
        </group>
      </Movable>
      {/* (item 1405, the owner's 「底下紅圈放一本紅皮書，裏頭詳細記載著現場客人、外送訂單、外帶客人 的流程。」: the red book (till/RedBook3D), lying
          on the chopsticks' box on the low shelf, its title toward the cashier, a little askew; clicked, it opens) */}
      <Movable id="till-redbook" label="紅皮書">
        <group position={at} rotation-y={yaw}>
          <group position={RED_BOOK_AT} rotation-y={RED_BOOK_TURN}><RedBook3D lang={lang} /></group>
        </group>
      </Movable>
      <Movable id="till-ipad" label="平板（iPad）">
      <group position={at} rotation-y={yaw}>
        {/* the order tablet, an iPad on a folding stand, at the cashier's right hand, its screen toward the cashier, leaning back a little */}
        <group position={[0.5, top, 0.1]}>
          {/* (the model from blender/ipad.py: the tablet, its screen the order screen, on its folding stand; not batched: its screen is touched) */}
          <IpadModel lang={lang} />
        </group>
      </group>
      </Movable>
      <Movable id="till-phone" label="接單手機">
      <group position={at} rotation-y={yaw}>
        {/* (item 1403, the owner's 「新增手機，用來接外送訂單+外帶」: the shop's phone, where they circled: on the marble before the stand's left drawer, between
            the hands of whoever's on the stool; the drawers go over it as they come out (2 cm clear)) */}
        <group position={[PHONE_AT[0], top, PHONE_AT[1]]} rotation-y={PHONE_YAW}><OrderPhone lang={lang} /></group>
      </group>
      </Movable>
      {/* (the owner's, 12-24, 「然後有TV遙控器在收銀台上」: the TV's remote (till/TvRemote); clicked, it switches the TV over the way in) */}
      <Movable id="till-tvremote" label="電視遙控器">
        <group position={at} rotation-y={yaw}>
          <group position={[REMOTE_AT[0], top, REMOTE_AT[1]]} rotation-y={REMOTE_YAW}><TvRemote lang={lang} /></group>
        </group>
      </Movable>
      {/* (item 574's till region, step 3: the toon pictures of every till piece's still batch above packed on one atlas (scene/render/
          slotAtlas: the models' own pictures too), so the room's merge draws them a few at a time, not one a picture; only the till's pieces
          (their edit ids), though it looks in all that's beside them) */}
      <RegionAtlas name="till" pick={inTill} />
    </>
  )
}
/** (item 574's till region) a mesh of one of the till's pieces: the nearest piece it's in is one of the till's (`till-…`) */
const inTill = (m: THREE.Object3D) => {
  for (let q: THREE.Object3D | null = m; q; q = q.parent) if (q.userData.editId) return String(q.userData.editId).startsWith('till-')
  return false
}

/** the little plates on the notes' slots */
/** a cable run as a tube through the given points (in the register's own units), black rubber */
const cable = (pts: [number, number, number][], r = 0.0042) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.4), 36, r, 6, false)
/** where the register's lead goes down through the counter's top: a grommet under the register's back, out of sight (the register's own units) */
const GROMMET: [number, number, number] = [0.05, 0, 0.13]
const REG_CABLES = {
  // (out of its back, held close down the case's back, under the case's back edge and into the grommet below: from above, none of it shows)
  power: cable([[0.05, 0.12, 0.158], [0.05, 0.104, 0.175], [0.05, 0.06, 0.178], [0.05, 0.006, 0.178], [0.05, 0.0026, 0.16], [GROMMET[0], -0.012, GROMMET[2]]], 0.0045),
}
/** the register's size in the till, its body and its working parts (drawer, keys, displays) alike (item 1410, the owner's 「收銀機再幫我加大一些」:
 * 1.15 of its model's, the same every way; as it's modelled it was at one with the tablet, printer and card reader beside it, and 1.4 times
 * that, before, out of scale with them). Its middle in the till's frame: its left side 1 cm further out to the pen cup, its right 2 cm from
 * the partition's foot, its back 0.9 cm off the cat's stone (measured face to face). How far its drawer comes out, there: to 1.3 cm off
 * whoever's sat at it, the coin cups and the near half of the notes' compartments out from under the case; and its stop there, with that one's give */
const REG_SC = 1.15
const REG_AT = { x: 0.07, z: 0.058 }, DRAWER_OUT = 0.25, DRAWER_STOP = 1.03
/**
 * The insert's layout (blender/register.py's RegInsert), in the register's own units, in the drawer's frame: the middles of the four notes'
 * compartments along the back and of the six coin cups along the front, each from the cashier's left, their floors' heights, and the cups'
 * floors' slope (which kind's in which: till/cashModel's REG_WELLS and REG_CUPS, by the currency shown). The money in them is drawn at the
 * till's own scale (1 / REG_SC). When the register was
 * brought down from 1.4 times its model's size these stayed in the old, 1.4 times larger units: the outer cups' coins lay outside the drawer
 * on either side and the 10000s stuck out over it (the owner: "the till's burst")
 */
const WELL_X = [0.1253, 0.0418, -0.0418, -0.1253] as const, CUP_X = [0.1392, 0.0835, 0.0278, -0.0278, -0.0835, -0.1392] as const
const NOTE_Z = 0.067, NOTE_Y = 0.021
const COIN_Z = -0.079, COIN_Y = 0.02, COIN_TILT = -0.12
/** (item 1978) where a note's compartment or a coin's cup is along the insert (the first of its two, a kind with two; the middle for one the drawer hasn't) */
const placeX = (k: Denom) => {
  const cur = currencyNow(), note = isNote(k, cur), i = (note ? REG_WELLS : REG_CUPS)[cur].indexOf(k)
  return i < 0 ? 0 : (note ? WELL_X : CUP_X)[i]
}
/** a point in the insert (the drawer's frame), in the till's frame, with the drawer out as far as `open` (into `out`, or a new one) */
const insertToTill = (ix: number, iy: number, iz: number, top: number, open: number, out = new THREE.Vector3()) =>
  out.set(REG_AT.x - ix * REG_SC, top + iy * REG_SC, REG_AT.z - iz * REG_SC + DRAWER_OUT * open)
const smooth = (e0: number, e1: number, x: number) => THREE.MathUtils.smoothstep(x, e0, e1)
/** (item 1503) the register's places the cashier goes to with the spare money, its drawer out as far as `open`: over its thousands, its notes' near
 * end (as the owner's hand takes them up, item 1213), and along its coin cups' floors, the biggest's end to the smallest's (made once, the frame's own numbers
 * put in as it's asked) */
const REG_SPOTS = { top: 0, open: 0 }
const SPOTS: RegisterSpots = {
  note: (kind, out) => { insertToTill(placeX(kind), NOTE_Y + 0.011, NOTE_Z, REG_SPOTS.top, REG_SPOTS.open, out); out.z += BUNDLE_NEAR; return out },
  cups: (u, out) => insertToTill(CUP_X[0] + (CUP_X[5] - CUP_X[0]) * u, COIN_Y + 0.007, COIN_Z, REG_SPOTS.top, REG_SPOTS.open, out),
}
const regSpots = (top: number, open: number) => { REG_SPOTS.top = top; REG_SPOTS.open = open; return SPOTS }
// (item 1356: the note held out over the tray and the cashier's hands at the drawer (NOTE_HELD, DRAWER_LEFT, off TRAY_AT, the tray's old
// place before the register: the owner's since put it at the till's end, and the money was laid where it had been) went with the tray's way)
const PAY_H = new THREE.Vector3()
/** (item 1382) the money in the customer's hand, put with their hand as their figure says where it is (bar's PAY_REACH.follow), in the same
 * frame: the note on its way down to the tray (`note`, how far it's let go of, 0..1; below 0 not in their hand) and their change on its way
 * up off it (`change`, how far it's taken up), the tray's places for each, and the register's frame; RegisterLive's frame sets them, before
 * their figure's (a customer's figure comes after the till's, and their hand's put in their own frame) */
// (item 1409: and their invoice up off it likewise (`slip`, its head `slipOff` from their hand), and their phone or their card, held out all the
// way (`thing`, its middle `thingOff` from their hand))
const CUST_HELD = { note: -1, change: -1, noteTray: new THREE.Vector3(), changeTray: new THREE.Vector3(), tg: null as THREE.Object3D | null,
  cg: null as THREE.Object3D | null, root: null as THREE.Object3D | null, slip: -1, slipTray: new THREE.Vector3(), slipOff: new THREE.Vector3(),
  ig: null as THREE.Object3D | null, thing: null as THREE.Object3D | null, thingOff: new THREE.Vector3() }
const FOLLOW_H = new THREE.Vector3()
/** (item 1953) from the middle of their hand to their note's, held out before it by its near end: over the tray's middle with their hand short of that (PAY_SHORT) */
const NOTE_OFF = new THREE.Vector3(PAY_SHORT.note[0], -0.02, PAY_SHORT.note[1])
/** (item 2044) a note let go of on its way to the tray, `k` of it gone (`at`: in their hand, and where it is then): up over the edge of the wood the tray's on first, then slid
 * over to it, low over the tray's rim and in. Their arms are short of the tray by a hand, a child's by two: lifted across, it flew over there by itself */
const SLID = { up: 0.4, along: 0.2, in: 0.86, over: 0.012 } as const
function slideNote(at: THREE.Vector3, tray: THREE.Vector3, k: number) {
  const y = at.y
  at.lerp(tray, smooth(SLID.along, 1, k))
  at.y = THREE.MathUtils.lerp(y, tray.y + SLID.over, smooth(0, SLID.up, k)) - SLID.over * smooth(SLID.in, 1, k)
}
function followHand(hand: THREE.Vector3) {
  const h = CUST_HELD
  if (!h.root || (h.note < 0 && h.change < 0 && h.slip < 0 && !h.thing)) return
  h.root.worldToLocal(FOLLOW_H.copy(hand))
  if (h.thing) h.thing.position.copy(FOLLOW_H).add(h.thingOff)
  if (h.slip >= 0 && h.ig) slipUp(h.ig, FOLLOW_H)
  if (h.note >= 0 && h.tg) {
    slideNote(h.tg.position.copy(FOLLOW_H).add(NOTE_OFF), h.noteTray, h.note)
  }
  if (h.change >= 0 && h.cg) {
    h.cg.position.copy(h.changeTray).lerp(FOLLOW_H, h.change)
    h.cg.position.y += Math.sin(Math.PI * h.change) * 0.02
  }
}
/** (item 1213) the owner taking the drawer up after closing, sat in the cashier's chair (TILL_COUNT): where his bank bag lies on the
 * counter (its middle), beside the drawer on his left (the till's -x), turned a quarter round, its length toward the register: clear of the
 * open drawer's front (1.6 cm) and of the desk mat behind (5 cm), on the counter's marble to its near edge (at (-0.16, 0.4), lain across,
 * the open drawer's tray went over 13 cm of it); where the notes are counted in his hands, before his chest over the
 * drawer's front (out past his belly: at 0.53 they were 0.14 inside it, tests/e2e/_till1213sink.mjs); and the drawer's front's middle off the 100s' cup (as the cashier's left hand was on it as she was paid, item 1133) (the till's frame, the
 * heights over its top) */
// (item 1410: with the bigger register, the bag as far off the drawer's end; the counting as far off him, his chair further back; the front's
// point so that the tray's top and the front's inner face are where Boss has them from it; and a bundle's near end, where he takes it, as far
// before the register's face as it was: the face comes further out over the notes)
const BAG_AT = new THREE.Vector3(-0.22, 0, 0.34), COUNT_AT = new THREE.Vector3(0.06, 0.13, 0.47), FRONT_OFF = new THREE.Vector3(0, 0.0135, 0.073)
const BUNDLE_NEAR = 0.023
const COUNT_S = new THREE.Vector3()
/**
 * (item 1238) the cashier getting the till ready before the doors open (TILL_PREP, game/staff/tillPrep), in the till's frame. Her hand's
 * middle (the bone StaffFigure's handsAt puts where it's sent) is 0.052-0.054 over its underside (tests/e2e/_tillprep1238.mjs): sent
 * PREP_UNDER over what it's to be on (at 0.03 it went 1.6-2.4 cm into the cloth and the counter's top, and into the key panel). A hand as
 * wide as two of the drawer's cups doesn't go down into one: it comes down onto its walls' tops (over `top`: the coins' 0.039, the notes'
 * 0.05, measured with the drawer out), the fingers in it, and lifts off them PREP_LIFT going between compartments (and a little of it off
 * each note or pair), a pair of coins slid in toward her PREP_SLIDE. Her other hand along the drawer's front from the counting one, to her
 * left of it (as the cashier's left was on it as she was paid, item 1133: the two never pass each other), on its top edge (0.074 over
 * `top`, its middle in the insert's frame at PREP_FRONT_IZ), kept on it (from PREP_OTHER_MIN: the front's end is at -0.142) and the
 * counting hand kept PREP_APART along from it; pushing the drawer home, both palms on the front's face (out at PREP_PUSH_IZ), at the height
 * of its upper half. The cloth (a hand towel folded in two, the servers' rag's blue: as small as the boss's, 0.11 by 0.07 here (the till's
 * frame is at twice the world's), it was all under her hand, 0.14 across, and from above only a corner of it showed), her hand on its near
 * half (PREP_GRIP: the rest of it out before her hand); the patches of the counter it wipes, along before the register between its
 * drawer's front (0.285, item 1410) and the counter's near edge (0.455) (tests/e2e/_tillmap1238.mjs), her hand's middle from side to side
 * PREP_ALONG, in toward her only at a stroke's two ends (game/staff/tillPrep's WIPE_BOW of PREP_IN, item 1406); her other hand meanwhile on
 * the counter, off the patch to her left (clear of the stand with the printer, from x -0.24 and z 0.225 in)
 */
const PREP_UNDER = 0.055, PREP_LIFT = 0.035, PREP_SLIDE = 0.03, PREP_OTHER_X = -0.09, PREP_OTHER_MIN = -0.13, PREP_APART = 0.075
const PREP_RIM = { coin: 0.039 * REG_SC, note: 0.05 * REG_SC }, PREP_FRONT_Y = 0.074, PREP_FRONT_IZ = -0.172, PREP_PUSH_IZ = -0.2525
const PREP_CLOTH = [0.16, 0.0075, 0.1] as const, PREP_GRIP = 0.022
const PREP_PATCH_X = [-0.03, 0.09, 0.21], PREP_PATCH_Z = 0.391, PREP_ALONG = 0.035, PREP_IN = 0.022, PREP_REST = new THREE.Vector3(-0.17, 0, 0.055)
// (item 1718, the owner's 「抹布樣式要升級」: a rounded box in the rag's blue) a bar cloth folded in three, the servers' own (scene/props/clothShapes), damp
const PREP_CLOTH_GEO = foldedCloth('table', PREP_CLOTH[0], PREP_CLOTH[1], PREP_CLOTH[2], 0.3)
if (typeof document !== 'undefined') { const g = new THREE.Group(); g.add(new THREE.Mesh(PREP_CLOTH_GEO, CLOTH_MAT)); warmLater(g) }
const PREP_V = new THREE.Vector3(), PREP_W = new THREE.Vector3(), PREP_KEY = new THREE.Vector3(), PREP_NOW = newPrepNow()
/**
 * (item 1356, the owner's 「如果有找零錢的話，記得員工要拿零錢盤並把錢放在上面給客人，以及與客人的互動」, and item 1382, his 「放在零錢盤上給
 * 彼此，請將零錢盤移至平板後方」) the change tray stays where it's put (on the walnut stand before the tablet's back), each of them reaching it
 * from their own side as game/money/till's trayAt has it; in the till's frame (tests/e2e/_standgeo1382.mjs): the customer's hand up over the
 * partition before them (its top 0.216 over the counter's, as high as the tops of their heads) and down to it; the cashier's round the pen
 * cup, from by her (WAY_READY, clear of the drawer's end) along the gap between the register (its upper part's end at x -0.126, over its
 * case's, -0.16, item 1410) and the pen cup (its side at -0.257), her hand (11.6 cm across) in the middle of it, to between the omamori and the money
 * tree's leaves (from z -0.065 and to -0.184), in the middle of that, on the customer's side of the pen cup and the omamori, and on to it;
 * WAY_Y over the counter's top (over the stand's, 0.15, and the tray on it), rounding each corner WAY_ROUND short
 */
// (item 1382: at x -0.204 and z -0.135 her hand went 1 to 2 mm by the pen cup's side and 3 mm by the tree's leaves, tests/e2e/_tray1382.mjs)
const WAY_X = -0.19, WAY_Y = 0.24, WAY_NEAR_Z = 0.3, WAY_FAR_Z = -0.125, WAY_ROUND = 0.05
const WAY_READY = [-0.2, 0.145, 0.415] as const
/** the height its money lies at (on the ribs of its floor, 3.6 mm up), and how high coins laid on a customer's notes stand over them */
const TRAY_FLOOR = 0.0038, ON_NOTES = 0.0032
/** (the cashier's other hand as she's at it: where it is as she sits idle, over the counter's top by her (on her right, before her chest),
 * her working hand going about under it and before it. On the drawer's front, out with it as it came out (item 1238's palm as it pushes it
 * home), it went 9.6 cm into her belly: out, the drawer's front comes to 1.3 cm off it; on the counter by her, between the drawer's end (x
 * 0.291) and the partition's side, 0.7 to 2.1 cm into the partition's end post (9 cm there for a hand 10 across), tests/e2e/_tray1382.mjs) */
const OTHER_REST = [0.14, 0.265, 0.45] as const
/** (how much nearer her than the note's place in the drawer her working hand comes down onto the compartment's walls: over the note's place,
 * the back of her hand went 3.9 cm into the register's front over the drawer, its face 2.1 cm behind the note's place with the drawer out;
 * 5 cm nearer, 2 mm into the case's top edge; 6 cm nearer, the front of her hand came down by the back of the customer's display
 * (RegCustDisplay) as near as nothing, and 6 mm into it, tests/e2e/_tray1382.mjs; item 1410: 2.3 cm more, the bigger register's face level
 * with the note's place) */
const SLOT_IN = 0.098
/** the customer's hand over the tray's middle (its foot's) as they lay their note on it and as they take their change up off it; how high
 * over the counter's top their hand goes, out over the partition to the tray and back (its top 0.216 over it; the hand's middle over it by
 * the hand's half-height and 2 cm); how high the cashier's working hand comes up off the tray or out of the drawer */
// (item 1356's PAYER_LIFT, 0.15, took it over the counter's edge and the bell before them to the tray at the till's bell end)
const NOTE_HAND = 0.065, CHANGE_HAND = 0.065, PAYER_LIFT = 0.31, WORK_LIFT = 0.03
/** how high the change lies on the tray under a hand on it, and how small it's gathered in a hand (its pieces drawn closer and smaller) */
const CHANGE_PILE = 0.004, CHANGE_HELD = 0.7
/** where she turns to as she's at it: between the tray's middle and the drawer's notes (with it out), TURN_DRAWER of the way to the drawer;
 * how far she leans out over the till after her working hand (radians): LEAN_SOME whenever she's at it, and up to LEAN_MORE more as that
 * hand's out further from her chair (from LEAN_NEAR to LEAN_FAR, the till's frame: the tray's some 0.95 from it); her little bow as they
 * thank her */
// (item 1382: LEAN_MORE 0.45 while she was bent at a standing one's waist, her middle swung back under her and her head barely out; rocked
// forward in her chair about her middle (roasting/crewWalk's SEAT_BEND), at 0.51 she went out 29 degrees, her head 20 cm out over the
// register, tests/e2e/_trayshot1382.mjs)
const TURN_DRAWER = 0.5, TURN_PRINTER = 0.35, LEAN_SOME = 0.06, LEAN_MORE = 0.32, LEAN_DRAWER = 0.09, LEAN_NEAR = 0.5, LEAN_FAR = 0.85, PAY_BOW = 0.14
/** (item 1978) where the change's notes and its coins lie on the tray, its own frame: along it on the customer's side (+z, its lettered edge, turned to them), and
 * beside them (till/cashModel's changeShapes). In a hand the coins are on the notes, the two in its middle: how far each has come over to it then */
const CHANGE_NOTES_Z = 0.031, CHANGE_COINS_Z = -0.034
/** where the cashier turns to with a payment, of the drawer's: over its last compartment, on her right */
const TURN_X = WELL_X[3]
/** (the payment by the tray now; the tray's frame in the till's and its turn (its place, its scale); when the customer's note's gone into the
 * drawer, and when the cashier's laid the change) */
const TRAY_NOW = newTrayNow()
const TRAY_M = new THREE.Matrix4(), TRAY_Q = new THREE.Quaternion(), TRAY_H = new THREE.Vector3(), TRAY_S = new THREE.Vector3()
const beatEnd = (b: 'note' | 'change', slip: boolean) => trayBeats(slip).find(([n]) => n === b)![2]
const NOTE_END = beatEnd('note', false), CHANGE_END = beatEnd('change', false), CHANGE_SLIP_END = beatEnd('change', true)
const TV_A = new THREE.Vector3(), TV_B = new THREE.Vector3(), TV_C = new THREE.Vector3(), TV_Q = new THREE.Vector3(), TV_R = new THREE.Vector3()
const TV_S = new THREE.Vector3()
const READY = new THREE.Vector3(), MEET = new THREE.Vector3()
const CASH_A = new THREE.Vector3(), CASH_B = new THREE.Vector3(), PAYER_AT = new THREE.Vector3(), MONEY_Q = new THREE.Quaternion(), SLOT_Q = new THREE.Quaternion()
const SEAT_W = new THREE.Vector3(), SEAT_P = new THREE.Vector3(), SEAT_F = new THREE.Vector3(), TURN_AT = new THREE.Vector3()
const UP = new THREE.Vector3(0, 1, 0)
/** (item 1356) the tray's frame in the till's, where its piece is (its Movable's: moved in edit mode, the hands go to it there; a batch's
 * originals' world matrices worked out afresh, not kept up) */
function trayFrames(root: THREE.Object3D, obj: THREE.Object3D) {
  obj.updateWorldMatrix(true, false)
  TRAY_M.copy(root.matrixWorld).invert().multiply(obj.matrixWorld)
  TRAY_M.decompose(TRAY_H, TRAY_Q, TRAY_S)
}
/** a point on the tray, its own frame, in the till's frame */
const onTray = (x: number, y: number, z: number, out: THREE.Vector3) => out.set(x, y, z).applyMatrix4(TRAY_M)
/** (the points the cashier's hand goes through along a way, filled as it's wanted: up to five; and a point worked out along it) */
const WAY_PTS = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]
const WAY_V = new THREE.Vector3()
/** the point `s` along the way through the first `n` of WAY_PTS, by its length (held to its ends) */
function wayPoint(n: number, s: number, out: THREE.Vector3) {
  if (s <= 0) return out.copy(WAY_PTS[0])
  for (let i = 1; i < n; i++) {
    const d = WAY_PTS[i].distanceTo(WAY_PTS[i - 1])
    if (s <= d) return out.lerpVectors(WAY_PTS[i - 1], WAY_PTS[i], d > 1e-9 ? s / d : 1)
    s -= d
  }
  return out.copy(WAY_PTS[n - 1])
}
/** her hand `t` (0 to 1) of the way along the first `n` of WAY_PTS, setting off and coming in gently, and round its corners (the points
 * WAY_ROUND before and after where it is averaged in: none at its ends) */
function alongWay(n: number, t: number, out: THREE.Vector3) {
  let len = 0
  for (let i = 1; i < n; i++) len += WAY_PTS[i].distanceTo(WAY_PTS[i - 1])
  const s = smooth(0, 1, t) * len, r = Math.min(WAY_ROUND, s, len - s)
  wayPoint(n, s, out).multiplyScalar(2)
  out.add(wayPoint(n, s - r, WAY_V)).add(wayPoint(n, s + r, WAY_V))
  return out.multiplyScalar(0.25)
}
/**
 * (item 1409, the owner's 「要記得收銀機跟平板是不同的，有就是說會有兩個地方會印發票」「只是刷卡是同一個地方」「然後會問要不要刷載具…這部份是兩台都可以
 * 用」) The rest of a payment, in the till's frame, as game/money/invoice and till have it in its own time: the bill rung up (cash on the
 * register's keys, a card on the tablet's screen), their phone over the scanner, their card over the reader, their invoice out of the
 * register's slot or the tablet's printer, torn off and laid on the change tray.
 *
 * Whoever's at it works with the same hand as at the tray (her left, by the pen cup; `CASH_A`), her other (`CASH_B`) pressing the subtotal and
 * the cash key and tearing the register's slip. A hand on a key is KEY_HAND over the key's foot (the hand's middle PREP_UNDER over its
 * underside, the key 1.3 cm high), up off it KEY_UP going to the next; on the tablet's glass SCREEN_HAND out from it, TAP_UP off it between two
 */
const KEY_HAND = 0.0127 + PREP_UNDER, KEY_UP = 0.026, SCREEN_HAND = 0.056, TAP_UP = 0.024
/** the places she goes to: the keys' feet, the tablet's screen (its middle, its way up, its way out), the printer's slot, the reader's and the
 * scanner's middles; taken as each customer steps up, where each piece stands then (they can be moved in edit mode) */
const SPOT = { D1: new THREE.Vector3(), D2: new THREE.Vector3(), SUBTOTAL: new THREE.Vector3(), CASH: new THREE.Vector3(), screen: new THREE.Vector3(),
  screenX: new THREE.Vector3(), screenUp: new THREE.Vector3(), screenOut: new THREE.Vector3(), printer: new THREE.Vector3(), reader: new THREE.Vector3(), scan: new THREE.Vector3() }
const PIECES = new Map<string, THREE.Object3D>()
/** a point of a piece's own frame in the till's (the piece found by its name once; not there, `out` as it was) */
function pointOn(scene: THREE.Object3D, root: THREE.Object3D, name: string, x: number, y: number, z: number, out: THREE.Vector3) {
  let o = PIECES.get(name)
  if (!o?.parent) { o = scene.getObjectByName(name); if (!o) return; PIECES.set(name, o) }
  o.updateWorldMatrix(true, false)
  root.worldToLocal(o.localToWorld(out.set(x, y, z)))
}
function takeSpots(scene: THREE.Object3D, root: THREE.Object3D) {
  for (const key of ['D1', 'D2', 'SUBTOTAL', 'CASH'] as const) pointOn(root, root, `Key_${key}`, 0, 0, 0, SPOT[key])
  pointOn(scene, root, 'IpadScreen', 0, 0, 0, SPOT.screen)
  pointOn(scene, root, 'IpadScreen', 0, 1, 0, SPOT.screenUp)
  pointOn(scene, root, 'IpadScreen', 0, 0, 1, SPOT.screenOut)
  SPOT.screenUp.sub(SPOT.screen).normalize()
  SPOT.screenOut.sub(SPOT.screen).normalize()
  SPOT.screenX.crossVectors(SPOT.screenUp, SPOT.screenOut)
  pointOn(scene, root, 'TillPrinter', 0, 0.0853, 0.03, SPOT.printer)
  pointOn(scene, root, 'TillCardReader', 0, 0.047, 0, SPOT.reader)
  pointOn(scene, root, 'TillScanner', 0, 0.027, 0.006, SPOT.scan)
}
/** where each at the counter has their hands, ready (the working one, the other), and the mark they sit on: the chair's as at the tray; on the low
 * stool, before the tablet, right where they are as they sit there idle facing it (StaffFigure's: going out to them, nothing moves), 3 cm clear of
 * the other's working hand on their right */
export const COUNTER = {
  chair: { mark: 'cashier-seat', ready: WAY_READY, other: OTHER_REST },
  stool: { mark: 'helper-seat', ready: [-0.59, 0.14, 0.425], other: [-0.345, 0.135, 0.425] },
} as const
/** where the owner's hands lie on the marble before him, sat in either with nothing to do (till/paying's COUNTER_REST) */
const HIS_REST = { chair: { right: [-0.17, 0.075, 0.4], left: [0.17, 0.075, 0.4] }, stool: { right: [-0.61, 0.075, 0.4], left: [-0.345, 0.075, 0.4] } } as const
/** (item 1654, the owner's 「測到這邊明明沒有客人，有點像在瞎忙，不像真人」: with nobody to serve, the one in the chair tapped at the register's keys
 * two seconds in every seven (StaffFigure's own hands), the second on the stool held one hand over the tablet and the other by the register
 * (COUNTER.stool's ready hands) all the while they sat) where the crew's hands rest on the marble before them with nothing to do (till/paying's
 * COUNTER_REST): lying on it, in from its near edge, clear of the register, the tablet and what stands on the counter; and how far round to the
 * tablet the stool's one sits then, of the turn to it (`turn`: turned right round to it to work at it, a payment by card or its touches) */
export const CHAIR_REST = { right: [-0.15, 0.06, 0.41], left: [0.13, 0.06, 0.41] }
export const STOOL_REST = { right: [-0.56, 0.06, 0.41], left: [-0.41, 0.06, 0.41], turn: 1 }
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __stoolRest: STOOL_REST, __chairRest: CHAIR_REST })
/** her working hand waiting for the card, before the tablet; the tablet's button it's settled with, off its screen's middle (along it, up it), and the
 * cards of its menu she touches (till/Ipad's: four along, three down; none where her hand would meet the printer by it) */
const CARD_WAIT = [-0.43, 0.215, 0.35] as const, PAY_BTN = [0.086, -0.074] as const
const DISHES = [[0, 0], [1, 0], [2, 0], [3, 0], [1, 1], [2, 1], [3, 1], [2, 2], [3, 2]].map(([c, r]) => [-0.1056 + c * 0.042, 0.0405 - r * 0.0457] as const)
/** the register's slot in the till's frame (its model's, over the counter's top) */
const REG_SLOT = [REG_AT.x + 0.025 * REG_SC, 0.2165 * REG_SC, REG_AT.z - 0.076 * REG_SC] as const
/** how the slip stands out of a slot, its lean at its foot and at its head, all of it out (paper off a roll curls back from its print: off to the
 * customers' side); where its head is then, from the slot */
const STAND_FOOT = 0.04, STAND_HEAD = 0.5
const SLIP_HEAD = (() => { let y = 0, z = 0; for (let i = 0; i < 6; i++) { const a = STAND_FOOT + ((STAND_HEAD - STAND_FOOT) * (i + 0.5)) / 6; y += (SLIP.h / 6) * Math.cos(a); z -= (SLIP.h / 6) * Math.sin(a) } return new THREE.Vector3(0, y, z) })()
/** her hand by a slip's head as she takes it by it: the hand's middle from the head (her fingers round it, her hand on her side of it), where it comes
 * to it from, and drawn back with it as it tears. Her other hand at the register's: by its right corner, clear of the customers' display on its
 * other side, and over the keys on its way there and back */
const TIP = new THREE.Vector3(0, 0.015, 0.042), SLIP_OVER = new THREE.Vector3(0, 0.022, 0.03), TEAR = new THREE.Vector3(0.012, 0.016, 0.014)
const REG_GRIP_X = 0.036, KEYS_OVER = [0.15, 0.36, 0.2] as const
/** the two hands met before her, the slip passed from one to the other (the working one's, the other's) */
const MEET_A = [-0.055, 0.205, 0.43] as const, MEET_B = [0.068, 0.225, 0.43] as const
/** the working hand's way to the tablet's printer, round the tablet's side before it (from the slot's middle along, over the counter's top, across), and on
 * from it over the reader to the tray */
const PRN_NEAR = [0.035, 0.345, 0.27] as const, READER_OVER = [-0.648, 0.365, 0] as const
/** how far down from her fingers the slip's head is once it's held out flat before her hand (TIP's height over it, and this); in the palm with the
 * change, under it; where it lies on the tray (its middle that much to the customers' side of the tray's, the change on its upper half),
 * off the tray's ribs */
const FLAT_DOWN = 0.018, IN_PALM = PREP_UNDER + 0.0052, SLIP_OUT = 0.018, SLIP_UP = 0.0006
/** the customer's hand at the scanner (from its window's middle: their phone out before it, 1.6 cm over the glass) and at the reader (from its
 * middle, their card out over its screen), and how they hold each: from their hand's middle to the phone's (its screen up, and face down) and
 * the card's */
// (item 1953: each held by its near end, so the hand's as far short of the machine as that lets it; the phone out the way their arm goes, SCAN_YAW round from
// straight across the counter)
const SCAN_YAW = 0.7, PHONE_FWD = 0.085, PHONE_OUT = [Math.sin(SCAN_YAW) * PHONE_FWD, Math.cos(SCAN_YAW) * PHONE_FWD] as const
const SCAN_HAND = new THREE.Vector3(-PHONE_OUT[0], 0.044, -PHONE_OUT[1]), CARD_HAND = new THREE.Vector3(0, 0.05, -0.075)
const PHONE_Y = [0.02, -0.025] as const, PHONE_Q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), SCAN_YAW), CARD_OFF = new THREE.Vector3(0, -0.022, 0.085)
/** her hand over from the last dish to the tablet's button to settle the bill, at the longest, and back from it by (the payment's own time) */
const TO_PAY = 0.08, RING_BACK = 0.29
/** her hand from what she's at on the tablet to a card that's come (s) */
const SPELL_CUT = 0.3
const SCAN_NOW = newScanNow()
const TABLET_NOW: TabletNow = { reach: 0, at: 0, down: 0 }
/** (item 1654) a small job of the till's between bills (till/paying's QUIET_TILL) as it is this frame: the counter's wipe, the change tray squared; how
 * high the hand's middle comes over the tray's floor as it squares it, and how far it nudges it (the till's frame); where the hand is (scratch) */
const WIPE_NOW = { cloth: false, k: 0, along: 0, across: 0 }, SQUARE_NOW = { reach: 0, nudge: 0 }
const SQUARE_UP = 0.015, SQUARE_NUDGE = 0.02, QUIET_LEAN_WIPE = 0.12, QV_A = new THREE.Vector3(), QV_R = new THREE.Vector3()
/** (item 1654) where a seat's mark is in the till's frame and the way it faces (SEAT_P, SEAT_F), as a payment's turn has them; whether it's there */
function seatFrame(scene: THREE.Object3D, root: THREE.Object3D, mark: string) {
  let sm = PIECES.get(mark)
  if (!sm?.parent) { sm = scene.getObjectByName(mark); if (!sm) return false; PIECES.set(mark, sm) }
  root.worldToLocal(SEAT_P.copy(sm.getWorldPosition(SEAT_W)))
  root.worldToLocal(SEAT_F.set(0, 0, -1).transformDirection(sm.matrixWorld).add(SEAT_W)).sub(SEAT_P)
  return true
}
/** how far the second turns on the stool to the tablet before them, from how the stool's turned to the chair */
function stoolTurn(scene: THREE.Object3D, root: THREE.Object3D) {
  const name = COUNTER.stool.mark
  let m = PIECES.get(name)
  if (!m?.parent) { m = scene.getObjectByName(name); if (!m) return 0; PIECES.set(name, m) }
  root.worldToLocal(SEAT_P.copy(m.getWorldPosition(SEAT_W)))
  root.worldToLocal(SEAT_F.set(0, 0, -1).transformDirection(m.matrixWorld).add(SEAT_W)).sub(SEAT_P)
  const x = SPOT.screen.x - SEAT_P.x, z = SPOT.screen.z - SEAT_P.z
  return Math.atan2(SEAT_F.z * x - SEAT_F.x * z, SEAT_F.x * x + SEAT_F.z * z)
}
const INVOICE_GEO = slipGeometry()
/** (how the slip's bent now: bent again only as that changes) */
const BENT = { out: -1, foot: 0, head: 0, byHead: false }
function bend(out: number, foot: number, head: number, byHead: boolean) {
  if (Math.abs(BENT.out - out) < 1e-4 && Math.abs(BENT.foot - foot) < 1e-3 && Math.abs(BENT.head - head) < 1e-3 && BENT.byHead === byHead) return
  BENT.out = out; BENT.foot = foot; BENT.head = head; BENT.byHead = byHead
  bendSlip(INVOICE_GEO, out, foot, head, byHead)
}
/** how it lies, flat on the tray or held out to it: its middle up a little off its ends, as paper off a roll does (radians, at its ends); all but
 * flat with the change on it (bowed the other way, its middle was down in the tray's mat, two strips of it showing) */
const SLIP_BOW = [0.1, 0.02] as const
const X_AXIS = new THREE.Vector3(1, 0, 0), SLIP_Q = new THREE.Quaternion(), SLIP_W = new THREE.Vector3(), SLIP_V = new THREE.Vector3(), LAID_Q = new THREE.Quaternion()
const FLAT_Q = new THREE.Quaternion().setFromAxisAngle(X_AXIS, -Math.PI / 2), CARD_Q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI).multiply(FLAT_Q)
/**
 * the slip in a hand whose middle's at `at`, by its head: `lay` 0 as it stood in its slot, its print to her; 1 held out flat, its foot out before her
 * hand to the customers, turned over on the way so its print's up and theirs to read. `palm` 0 in her fingers, 1 in her palm with the change;
 * `dx` how far along from its middle she took hold of it; `bow` how it's bowed laid flat (SLIP_BOW)
 */
function slipIn(ig: THREE.Object3D, at: THREE.Vector3, lay: number, palm: number, dx: number, bow: number) {
  bend(1, STAND_FOOT + (-bow - STAND_FOOT) * lay, STAND_HEAD + (bow - STAND_HEAD) * lay, true)
  ig.quaternion.setFromAxisAngle(X_AXIS, (Math.PI / 2) * lay).multiply(SLIP_Q.setFromAxisAngle(UP, Math.PI * smooth(0.1, 0.95, lay)))
  ig.position.set(at.x - dx * (1 - lay), at.y - (TIP.y + FLAT_DOWN * lay) * (1 - palm) - IN_PALM * palm, at.z - TIP.z * (1 - palm))
}
/** the slip on its way up off the tray into the customer's hand (`hand`, the till's frame), and in it */
function slipUp(ig: THREE.Object3D, hand: THREE.Vector3) {
  const h = CUST_HELD
  ig.position.copy(h.slipTray).lerp(SLIP_W.copy(hand).add(h.slipOff), h.slip)
  ig.position.y += Math.sin(Math.PI * h.slip) * 0.02
}
/** a place on the tablet's screen, `x` along it and `y` up it from its middle, her hand `off` out from touching it */
const onScreen = (x: number, y: number, off: number, out: THREE.Vector3) =>
  out.copy(SPOT.screen).addScaledVector(SPOT.screenX, x).addScaledVector(SPOT.screenUp, y).addScaledVector(SPOT.screenOut, SCREEN_HAND + off)
/** the key a go at the bill's on, or the dish on the tablet's menu: where her hand is, down on it */
function ringSpot(i: number, lines: number, items: number, card: boolean, id: number, out: THREE.Vector3) {
  const goes = Math.min(RING_MOST, Math.max(1, lines)), go = Math.min(goes - 1, Math.max(0, i))
  if (card) { const [x, y] = DISHES[Math.floor(hash(id, 71 + go) * DISHES.length) % DISHES.length]; return onScreen(x, y, 0, out) }
  out.copy(Math.ceil((go + 1) * (lines / goes)) > items ? SPOT.D2 : SPOT.D1)
  out.y += KEY_HAND
  return out
}
/** (item 1954) a call's order keyed in by the hand that isn't at the phone (till/phoneHands): sat on the stool, on the tablet's menu, those of its dishes on that hand's side, its button to send it; in
 * the chair, the register's keys, a dish by its key and the subtotal's to send it */
const CALL_DISHES = DISHES.filter(([x]) => x > -0.03)
/** (the one its places were last looked up for) */
const CALL_SEEN = { at: null as typeof PHONE.at }
const callKeys: CallKeys = (seat, i, sends, up, whose, out) => {
  if (seat === 'stool') { const [x, y] = sends ? PAY_BTN : CALL_DISHES[Math.floor(hash(whose, 91 + i) * CALL_DISHES.length) % CALL_DISHES.length]; onScreen(x, y, TAP_UP * up, out); return }
  out.copy(sends ? SPOT.SUBTOTAL : i % 2 ? SPOT.D2 : SPOT.D1).y += KEY_HAND + KEY_UP * up
}
/** her working hand ringing the bill up at `u` of the payment's own time (into `out`): down on each in turn, up off it on to the next */
function ringHand(u: number, lines: number, items: number, card: boolean, id: number, out: THREE.Vector3) {
  const go = ringGo(u, lines), i = Math.floor(go), f = go - i, up = Math.sin(Math.PI * f)
  ringSpot(i, lines, items, card, id, out).lerp(ringSpot(i + 1, lines, items, card, id, WAY_V), smooth(0.2, 0.8, f))
  if (card) out.addScaledVector(SPOT.screenOut, TAP_UP * up)
  else out.y += KEY_UP * up
  return out
}
/** a key pressed by her other hand, gone to it from where it rests and back, at `at`: how far out to it and how far down on it (0 to 1) */
const outTo = (k: number, at: number) => smooth(at - 0.085, at - 0.02, k) * (1 - smooth(at + 0.02, at + 0.085, k))
const downAt = (k: number, at: number) => smooth(at - 0.02, at, k) * (1 - smooth(at + 0.004, at + 0.022, k))
const NO_RAY = () => {}
/** (item 1133) whether the paying customer's figure has said where their hand is just now (PAY_REACH.hand: their money's held there) */
const handNow = () => PAY_REACH.id >= 0 && PAY_REACH.id === TILL_STATE.payer && performance.now() - PAY_REACH.handAt < 250
/**
 * the register's moving parts, apart from the batched till: its drawer, which slides out (by hand, a click on it, or on its own as a
 * customer pays), its displays, which read what's being paid, and the money going about: the note the customer lays on the coin tray, which
 * the cashier takes into the drawer, and the change that comes back out onto the tray for the customer to take
 */
function RegisterLive({ at, yaw, top, lang }: { at: THREE.Vector3; yaw: number; top: number; lang: Lang }) {
  const drawer = useRef<THREE.Group>(null)
  const drawerHover = useRef(false)
  const keyHover = useRef(false)
  const setDrawerKeyHover = (on: boolean, ev: Event) => {
    if (keyHover.current === on) return
    keyHover.current = on
    const key = useRegisterModel.cached()?.drawerKey ?? null
    liftOn(key, on)
    showKeyTip(on ? 'DRAWER_KEY' : null, lang)
    POINTER_HINT.hand = Math.max(0, POINTER_HINT.hand + (on ? 1 : -1))
    const el = ev.target as HTMLElement | null
    if (el?.style) el.style.cursor = on || POINTER_HINT.hand ? 'pointer' : ''
  }
  const setDrawerHover = (on: boolean, ev: Event) => {
    if (drawerHover.current === on) return
    drawerHover.current = on
    liftOn(useRegisterModel.cached()?.drawer ?? null, on)
    setTip(on ? { title: tl(lang, '收銀抽屜', 'レジのドロア', 'Till drawer'), hint: tl(lang, '點一下拉開／推回（上鎖時拉不開）', 'クリックで開閉（施錠中は開かない）', 'Click to open / close (won’t open locked)') } : null)
    POINTER_HINT.hand = Math.max(0, POINTER_HINT.hand + (on ? 1 : -1))
    const el = ev.target as HTMLElement | null
    if (el?.style) el.style.cursor = on || POINTER_HINT.hand ? 'pointer' : ''
  }
  const cash = useRef<THREE.Group>(null)
  const tender = useRef<THREE.Group>(null)
  const change = useRef<THREE.Group>(null), changeNotes = useRef<THREE.Group>(null), changeCoins = useRef<THREE.Group>(null)
  // (in development: the note and the change as they go about, for item 1133's probe of whose hand they're in)
  if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __payMoney: { tender, change } })
  // (item 1382: the money in the customer's hand put with it as their figure puts it (followHand), till the till's gone)
  useEffect(() => {
    PAY_REACH.follow = followHand
    return () => {
      if (PAY_REACH.follow === followHand) PAY_REACH.follow = null
      CUST_HELD.note = CUST_HELD.change = CUST_HELD.slip = -1
      CUST_HELD.tg = CUST_HELD.cg = CUST_HELD.ig = CUST_HELD.thing = CUST_HELD.root = null
    }
  }, [])
  // (item 1409: the till's frame, for a takeaway's bag on its way over the counter (till/bagOver))
  useLayoutEffect(() => {
    const root = tender.current?.parent ?? null
    TILL_FRAME.root = root; TILL_FRAME.top = top
    return () => { if (TILL_FRAME.root === root) TILL_FRAME.root = null }
  }, [top])
  const open = useRef(0)
  const vel = useRef(0)
  const innerShown = useRef<boolean | null>(null)
  const warmFrames = useRef(0)
  /** (whether the drawer was last sent out: it rings as it's let go) */
  const sentOut = useRef(false)
  const [pay, setPay] = useState<{ cur: Currency; tender: readonly Denom[]; change: readonly Denom[] }>({ cur: currencyNow(), tender: [], change: [] })
  const money = useCash()
  // (what's in the drawer, drawn: follows TILL_CASH as customers pay in and the owner takes out)
  const [inDrawer, setInDrawer] = useState(TILL_CASH.drawer)
  const drawerSeen = useRef(TILL_CASH.drawer)
  /** the owner takes a compartment's money: only with the drawer out, and it goes to the shop's cash */
  const takeCash = (e: { stopPropagation: () => void }, k: Denom) => {
    e.stopPropagation()
    if (getEdit().on || open.current < 0.5) return
    if (!TILL_CASH.drawer[k]) return
    const r = takeOut(TILL_CASH.drawer, k)
    TILL_CASH.drawer = r.drawer
    TILL_CASH.onTake?.(r.amount)
    beep('ok')
  }
  // (item 1978: named as the currency shown names it, by its own money's worth)
  const cashTip = (k: Denom) => {
    const all = cashText(k * inDrawer[k], inDrawer.cur)
    return tipOver(cashName(lang, k, inDrawer.cur), inDrawer[k] ? tl(lang, `點一下取出 ${all}，加進現金`, `クリックで ${all} を取り出す`, `Click to take ${all} into cash`)
      : tl(lang, '這格是空的', 'この仕切りは空', 'This one is empty'))
  }
  const paySeen = useRef('')
  const led = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 160
    c.height = 40
    return new THREE.CanvasTexture(c)
  }, [])
  const shown = useRef('')
  const slip = useRef<THREE.Mesh>(null)
  const slipGeo = useMemo(() => new THREE.PlaneGeometry(0.054, 0.062).translate(0, 0.031, 0), [])
  /** (item 1238) the register's NOSALE key the cashier opens it with before the doors open, found as it's first wanted; whether it's gone
   * down this time; the cloth she wipes the counter with */
  const prepKey = useRef<THREE.Object3D | null>(null)
  const prepKeyed = useRef(false)
  const prepCloth = useRef<THREE.Mesh>(null)
  /** (item 1356) the change tray's piece (TillDesk's TillTray), found as it's first wanted */
  const trayObj = useRef<THREE.Object3D | null>(null)
  /** (item 1409) the invoice; the payment last seen (its number, how far it was on, the scanner's light): what happens once in each, as it comes to it */
  const invoice = useRef<THREE.Mesh>(null)
  const was = useRef({ n: -1, k: -1, u: -1, lit: null as 'red' | 'green' | null })
  /** (item 1409) the second at the counter: sat there (`here`), how far they're turned on the stool to the tablet; and at it with nobody's card to
   * take (counterCrew's spells): how far into this one, how many touches, the rest after it, and which dish of its menu each is on; where their hand was
   * at it last (the till's frame), and how far it's come away from there to the card that cut it short */
  // (item 1654: `seq` the till's quiet's tablet job last begun (QUIET_TILL), `work` whether this one's work (an order, the day's menu) or a look at it
  // between bills; `turnK` how far round to the tablet they are of `turn` (STOOL_REST's), eased)
  const spell = useRef({ here: false, turn: 0, t: 0, n: 0, rest: 1, on: [] as number[], last: new THREE.Vector3(), cut: 1, bought: -1e9, seq: -1, work: false,
    turnK: 1 })
  useFrame((fr, delta) => {
    // (the drawer: out while a customer's paying, or when it's been clicked open, easing out and in)
    // (a spring: opening, the latch lets go and it shoots out, meets its stop and settles back; shutting, it's pushed home and meets its stop with a
    // small bounce)
    // (pointed at while shut, it comes out a hair, as if a finger's on it)
    // (item 1213: and while the owner's sat at it taking the night's money up (staff/Boss.tsx's TILL_COUNT): locked or not, it's his key)
    // (item 1238: and while the cashier's counting the day's change before the doors open (TILL_PREP))
    // (item 1654: or once in a quiet hour, the notes and the big coins (till/paying's QUIET_TILL, game/staff/quietTill's quietCount))
    const prep = TILL_PREP.on && performance.now() - TILL_PREP.at < 250
      ? prepAt(TILL_PREP.t, PREP_NOW, QUIET_TILL.chair.q.act === 'count' ? quietCount() : undefined) : null
    // (item 1503: and while the cashier takes a note out of it for the spare money, and tips what she brings back from there into it)
    const want = Math.max(TILL_STATE.drawer, TILL_STATE.manual ? 1 : 0, TILL_COUNT.on ? 1 : 0, prep?.drawer ? 1 : 0, SPARE.reg, drawerHover.current ? 0.025 : 0)
    if (want > 0.5 !== sentOut.current) {
      sentOut.current = want > 0.5
      if (sentOut.current) chime()
    }
    const dt2 = Math.min(delta, 0.03)
    const opening = want > open.current
    const stiff = opening ? 300 : 140, damp = opening ? 19 : 20
    vel.current += ((want - open.current) * stiff - vel.current * damp) * dt2
    open.current += vel.current * dt2
    // (it can't go in past shut: it stops there, with a little of its speed given back)
    if (open.current < 0) { open.current = 0; vel.current = Math.abs(vel.current) * 0.25 }
    // (item 1409: nor out past its stop but for that one's give: it ran an eighth further on, its front 0.8 cm in the belly of whoever's sat at it)
    else if (open.current > DRAWER_STOP) { open.current = DRAWER_STOP; vel.current = -Math.abs(vel.current) * 0.25 }
    // (locked, pulled at: it knocks out a hair against the lock and back, twice)
    const rt = (performance.now() - REGISTER.rattleAt) / 1000
    const knock = rt < 0.3 ? Math.abs(Math.sin(rt * Math.PI * 2 / 0.15)) * 0.0025 * (1 - rt / 0.3) : 0
    if (drawer.current) drawer.current.position.z = (-open.current * DRAWER_OUT) / REG_SC - knock
    if (cash.current) cash.current.visible = open.current > 0.15 || warmFrames.current < 40
    // (its inside drawn only once it's out a little: shut, it's all in the dark of the till; and its first few dozen frames, unseen inside
    // the shut till, so the programs it's drawn with (its shadow's too) are made as the shop loads, not at the first pull a minute in)
    const inside = open.current > 0.02 || ++warmFrames.current < 40
    if (inside !== innerShown.current) {
      innerShown.current = inside
      for (const o of useRegisterModel.cached()?.inner ?? []) o.visible = inside
    }
    if (drawerSeen.current !== TILL_CASH.drawer) { drawerSeen.current = TILL_CASH.drawer; setInDrawer(TILL_CASH.drawer) }
    // (what's being paid, as notes and coins to draw: changes only with the customer)
    const key = `${currencyNow()}|${TILL_STATE.tender}|${TILL_STATE.change}`
    if (paySeen.current !== key) {
      paySeen.current = key
      setPay({ cur: currencyNow(), tender: piecesOf(TILL_STATE.tender), change: piecesOf(TILL_STATE.change) })
    }
    const k = TILL_STATE.k
    // (a receipt rung up by hand at the keys: fed out over a moment, left hanging till it's torn off, a click, or a while has passed. Item 1409:
    // those alone: a customer's is their invoice, below)
    const sl = slip.current
    if (sl) {
      const t = REGISTER.printAt < 0 ? -1 : (performance.now() - REGISTER.printAt) / 1000
      if (t > 20) REGISTER.printAt = -1
      sl.visible = t >= 0 && t <= 20
      if (sl.visible) { sl.scale.y = Math.max(0.01, smooth(0, 0.3 + 0.4 * REGISTER.printLen, t) * REGISTER.printLen); sl.position.y = 0.2185 }
    }
    // (item 1356, the owner's 「如果有找零錢的話，記得員工要拿零錢盤並把錢放在上面給客人，以及與客人的互動」, and item 1382, his 「放在零錢盤上
    // 給彼此」: cash is paid by the change tray where it stands, as game/money/till's trayAt has it in the payment's own time: the customer
    // reaches over the partition and lays their note on it; the cashier's hand goes round the pen cup to it, takes the note into the drawer,
    // takes their change out and lays it on it; they take it up; their hands and hers, her turn and lean, their nod. (Item 1133's had the
    // note and the change laid where the tray had been, before the register; item 1356's first go slid the tray to her and back)
    // Item 1409: before it the bill rung up and their phone over the scanner, and with it their invoice; a card on the tablet's side
    // (game/money/invoice's cardAt): see SPOT
    const tg = tender.current, cg = change.current, ig = invoice.current
    const payer = TILL_STATE.payer, root = tg?.parent, card = TILL_STATE.card, paper = PAYING.paper, u = PAYING.u, PT = payingTimes(), w = was.current
    let tn: TrayNow | null = null
    if (payer >= 0 && k >= 0 && root && !getEdit().on) {
      if (w.n !== PAYING.n) {
        w.n = PAYING.n
        w.k = w.u = -1
        heldBy(payer)
        takeSpots(fr.scene, root)
      }
      if (!trayObj.current?.parent) trayObj.current = fr.scene.getObjectByName('TillTray') ?? null
      if (trayObj.current) tn = card ? cardAt(k, TRAY_NOW, paper) : trayAt(k, TRAY_NOW, paper)
    }
    const seat = COUNTER[PAYING.seat], lines = TILL_STATE.parts.length
    /** (something that happens once, at `at` of the paying's time: now) */
    const comes = (at: number) => !!tn && at >= 0 && w.k >= 0 && w.k < at && k >= at
    // (the customer's hand: with their phone over the scanner, their card over the reader, over the tray's middle with their note or for what's on
    // it; up over the partition on its way out to each and back (`lift`). Not out a second time with nothing on the tray to take)
    const sn = scanAt(u, !!tn && PAYING.carrier, SCAN_NOW)
    let reach = 0, thing: 'phone' | 'card' | null = null
    if (tn) {
      trayFrames(root!, trayObj.current!)
      let lift = tn.lift
      if (sn.reach > 0) { PAYER_AT.copy(SPOT.scan).add(SCAN_HAND); reach = sn.reach; lift = sn.lift; thing = 'phone' }
      else if (card && tn.grip === 'note') { PAYER_AT.copy(SPOT.reader).add(CARD_HAND); reach = tn.reach; thing = 'card' }
      // (item 1953: at the tray's near edge, not over its middle; its own frame's turned round to them)
      else { const at = PAY_SHORT[tn.grip]; onTray(at[0], tn.grip === 'note' ? NOTE_HAND : CHANGE_HAND, at[1], PAYER_AT); reach = tn.grip === 'change' && !takesUp(TILL_STATE.change, card, paper) ? 0 : tn.reach }
      if (lift > 0) PAYER_AT.y += Math.max(0, top + PAYER_LIFT - PAYER_AT.y) * lift
      // (the cashier's: her other hand where it is as she sits idle; her working hand by her, ready, where what it's at doesn't take it)
      CASH_A.set(seat.ready[0], top + seat.ready[1], seat.ready[2])
      CASH_B.set(seat.other[0], top + seat.other[1], seat.other[2])
      READY.copy(CASH_A)
      // (the bill rung up: a card on the tablet, each dish touched on its menu and the button to settle it, her hand by it while they hold their card
      // to the reader, and the button again once it's gone through: the invoice printed, or onto their phone; cash on the register's keys,
      // her other hand on the subtotal, and later on the cash key)
      if (card) {
        TV_A.set(CARD_WAIT[0], top + CARD_WAIT[1], CARD_WAIT[2])
        if (u < RING_BACK) {
          ringHand(u, lines, TILL_STATE.items, true, payer, CASH_A).lerp(onScreen(PAY_BTN[0], PAY_BTN[1], TAP_UP * (1 - downAt(u, PAY_TAP)), TV_B),
            smooth(Math.max(lastRung(lines) + 0.008, PAY_TAP - TO_PAY), PAY_TAP - 0.012, u))
          CASH_A.lerp(TV_A, smooth(PAY_TAP + 0.015, RING_BACK, u))
        } else if (k < 1) {
          CASH_A.copy(TV_A).lerp(onScreen(PAY_BTN[0], PAY_BTN[1], TAP_UP * (1 - downAt(k, CARD_TAP)), TV_B), smooth(CARD_TAP - 0.08, CARD_TAP - 0.018, k))
          if (!paper) CASH_A.lerp(READY, smooth(CARD_TAP + 0.02, CARD_DONE, k))
        }
      } else {
        const back = smooth(RUNG_K, RUNG_K + 0.075, u)
        if (back < 1) { ringHand(u, lines, TILL_STATE.items, false, payer, CASH_A).lerp(READY, back); CASH_A.y += Math.sin(Math.PI * back) * 0.03 }
        const st = outTo(u, RUNG_K), ck = outTo(k, PT.payIn)
        if (st > 0) { TV_A.copy(SPOT.SUBTOTAL).y += KEY_HAND + KEY_UP * (1 - downAt(u, RUNG_K)); CASH_B.lerp(TV_A, st) }
        else if (ck > 0) { TV_A.copy(SPOT.CASH).y += KEY_HAND + KEY_UP * (1 - downAt(k, PT.payIn)); CASH_B.lerp(TV_A, ck) }
      }
    }
    // (her working hand: round to the tray along her way (WAY_*), the note taken up off it, carried back round and down into its place in the
    // drawer and let go of in it; the change taken up out of its cup (or its note's compartment), carried round to the tray, laid on it, and
    // back round to by her (NOTE_STEPS, CHANGE_STEPS); the money under it while it's in it)
    // (item 1409: and their invoice: with the change, her other hand over the keys to the register's slot for it as the change waits before her,
    // the slip torn off and passed to the hand with the change (CHANGE_SLIP_STEPS); a card's, her working hand round to the tablet's printer,
    // the slip torn off it and over to the tray (SLIP_STEPS). `slipAt`: where it is: in its slot (0), in her other hand (1) or her working
    // hand (2), how far passed from the one to the other (between them), on the tray (3); `slipLay` how far it's turned over flat, `slipDrop`
    // how far down onto the tray)
    let held: 'note' | 'change' | null = null, noteIn = -1, layT = 1
    let slipAt = k >= 1 ? 3 : 0, slipLay = 1, slipDrop = 0
    const nTender = pay.tender.reduce((n, v) => n + (isNote(v) ? 1 : 0), 0), tenderH = NOTE_UP * Math.max(1, nTender) + (nTender < pay.tender.length ? ON_NOTES : 0)
    if (tn?.work === 'slip') {
      const t = tn.workT, S = SLIP_STEPS, mid = S.over + (S.torn - S.over) * 0.5
      // (by the slip's head; over the tray, her hand on the cashier's side of it, the slip's head on its place under her fingers)
      TV_Q.copy(SPOT.printer).add(SLIP_HEAD).add(TIP)
      onTray(0, TRAY_FLOOR + PREP_UNDER + 0.014, SLIP_OUT - SLIP.h / 2 - TIP.z, TV_C)
      if (t < S.over) {
        WAY_PTS[0].copy(CASH_A)
        WAY_PTS[1].set(SPOT.printer.x + PRN_NEAR[0], top + PRN_NEAR[1], PRN_NEAR[2])
        WAY_PTS[2].copy(TV_Q).add(SLIP_OVER)
        alongWay(3, t / S.over, CASH_A)
        slipAt = 0
      } else if (t < S.torn) {
        CASH_A.copy(TV_Q).addScaledVector(SLIP_OVER, 1 - smooth(S.over, mid, t)).addScaledVector(TEAR, smooth(mid + (S.torn - mid) * 0.6, S.torn, t))
        slipAt = 0
      } else if (t < S.carried) {
        const e = (t - S.torn) / (S.carried - S.torn)
        WAY_PTS[0].copy(TV_Q).add(TEAR)
        WAY_PTS[1].set(READER_OVER[0], top + READER_OVER[1], READER_OVER[2])
        WAY_PTS[2].copy(TV_C).y += WORK_LIFT
        alongWay(3, e, CASH_A)
        slipAt = 2
        slipLay = smooth(0.05, 0.75, e)
      } else if (t < S.laid) {
        slipDrop = smooth(S.carried, S.laid, t)
        CASH_A.copy(TV_C).y += WORK_LIFT * (1 - slipDrop)
        slipAt = 2
      } else {
        WAY_PTS[0].copy(TV_C)
        WAY_PTS[1].set(READER_OVER[0], top + READER_OVER[1], READER_OVER[2])
        WAY_PTS[2].set(SPOT.printer.x + PRN_NEAR[0], top + PRN_NEAR[1], PRN_NEAR[2])
        WAY_PTS[3].copy(READY)
        alongWay(4, (t - S.laid) / (1 - S.laid), CASH_A)
        slipAt = 3
      }
    } else if (tn?.work) {
      const t = tn.workT
      // (the note's place in the drawer, and the hand on the compartment's walls over it)
      // (item 1410: the drawer's places taken with it out, as it is by the time her hand's down in it: taken as far out as it was, her hand
      // set off for where the note's place is with it shut, 0.9 cm into the front of the keys as it sprang open, tests/e2e/_tray1382.mjs)
      insertToTill(pay.tender.length ? placeX(pay.tender[0]) : TURN_X, NOTE_Y + 0.011, NOTE_Z, top, 1, TV_R)
      const slotHand = top + PREP_RIM.note + PREP_UNDER
      if (tn.work === 'note') {
        const S = NOTE_STEPS, mid = (S.over + S.pick) / 2
        // (over the note on the tray)
        onTray(0, TRAY_FLOOR + tenderH + PREP_UNDER + WORK_LIFT, 0, TV_Q)
        if (t < S.over) {
          WAY_PTS[0].copy(CASH_A)
          WAY_PTS[1].set(WAY_X, top + WAY_Y, WAY_NEAR_Z)
          WAY_PTS[2].set(WAY_X, top + WAY_Y, WAY_FAR_Z)
          WAY_PTS[3].copy(TV_Q)
          alongWay(4, t / S.over, CASH_A)
        } else if (t < mid) CASH_A.copy(TV_Q).setY(TV_Q.y - WORK_LIFT * smooth(S.over, mid, t))
        else if (t < S.pick) { CASH_A.copy(TV_Q).setY(TV_Q.y - WORK_LIFT * (1 - smooth(mid, S.pick, t))); held = 'note'; layT = 0 }
        else if (t < S.carried) {
          const e = (t - S.pick) / (S.carried - S.pick)
          WAY_PTS[0].copy(TV_Q)
          WAY_PTS[1].set(WAY_X, top + WAY_Y, WAY_FAR_Z)
          WAY_PTS[2].set(WAY_X, top + WAY_Y, WAY_NEAR_Z)
          WAY_PTS[3].set(TV_R.x, slotHand, TV_R.z + SLOT_IN)
          alongWay(4, e, CASH_A)
          held = 'note'
          layT = smooth(0, 1, e)
        } else { noteIn = smooth(S.carried, 1, t); CASH_A.set(TV_R.x, slotHand + WORK_LIFT * noteIn, TV_R.z + SLOT_IN) }
      } else {
        const S = paper ? CHANGE_SLIP_STEPS : CHANGE_STEPS, mid = (S.reach + S.pick) / 2, first = pay.change[0], some = first !== undefined
        // (over the tray where the change is laid; up off the note's place in the drawer)
        // (item 1409: with their invoice in her palm under the change, its head by her hand's middle and its foot out to the customers: her hand that
        // much nearer her than the tray's middle)
        onTray(0, TRAY_FLOOR + CHANGE_PILE + PREP_UNDER + WORK_LIFT, paper ? SLIP_OUT - SLIP.h / 2 : 0, TV_C)
        TV_B.set(TV_R.x, slotHand + WORK_LIFT, TV_R.z + SLOT_IN)
        // (given exactly, and nothing printed: nothing to lay, the hand back by her from the drawer)
        if (!some && !paper) CASH_A.lerpVectors(TV_B, CASH_A, smooth(0, 0.4, t))
        else {
          if (some && !isNote(first)) insertToTill(placeX(first), 0, COIN_Z, top, 1, TV_Q).setY(top + PREP_RIM.coin + PREP_UNDER)
          else if (some) { insertToTill(placeX(first), 0, NOTE_Z, top, 1, TV_Q).setY(slotHand); TV_Q.z += SLOT_IN }
          // (item 1409: with an invoice, up out of the drawer (or off it, given exactly) to before her, met there by her other hand with the slip,
          // and carried on from there)
          MEET.set(MEET_A[0], top + MEET_A[1], MEET_A[2])
          const from = paper ? CHANGE_SLIP_STEPS.passed : S.pick
          if (some) TV_A.copy(TV_Q).y += WORK_LIFT
          else TV_A.copy(TV_B)
          if (some && t < S.reach) CASH_A.copy(TV_B).lerp(TV_A, smooth(0, S.reach, t))
          else if (some && t < mid) CASH_A.copy(TV_Q).setY(TV_Q.y + WORK_LIFT * (1 - smooth(S.reach, mid, t)))
          else if (some && t < S.pick) { CASH_A.copy(TV_Q).setY(TV_Q.y + WORK_LIFT * smooth(mid, S.pick, t)); held = 'change'; layT = 0 }
          else if (t < from) {
            CASH_A.copy(TV_A).lerp(MEET, smooth(some ? S.pick : 0, CHANGE_SLIP_STEPS.met, t))
            if (some) { held = 'change'; layT = 0 }
          } else if (t < S.carried) {
            WAY_PTS[0].copy(paper ? MEET : TV_A)
            WAY_PTS[1].set(WAY_X, top + WAY_Y, WAY_NEAR_Z)
            WAY_PTS[2].set(WAY_X, top + WAY_Y, WAY_FAR_Z)
            WAY_PTS[3].copy(TV_C)
            alongWay(4, (t - from) / (S.carried - from), CASH_A)
            if (some) held = 'change'
            layT = 0
          } else if (t < S.laid) { layT = smooth(S.carried, S.laid, t); CASH_A.copy(TV_C).setY(TV_C.y - WORK_LIFT * layT); if (some) held = 'change' }
          else {
            // (back round to by her, ready)
            WAY_PTS[0].copy(TV_C)
            WAY_PTS[1].set(WAY_X, top + WAY_Y, WAY_FAR_Z)
            WAY_PTS[2].set(WAY_X, top + WAY_Y, WAY_NEAR_Z)
            WAY_PTS[3].copy(READY)
            alongWay(4, (t - S.laid) / (1 - S.laid), CASH_A)
          }
          // (item 1409: her other hand: over the keys to the slip, by its corner, torn off, back to the hand with the change, and to where it rests)
          if (paper) {
            const Q = CHANGE_SLIP_STEPS
            TV_Q.set(REG_SLOT[0] + REG_GRIP_X, top + REG_SLOT[1], REG_SLOT[2]).add(SLIP_HEAD).add(TIP)
            WAY_PTS[1].set(KEYS_OVER[0], top + KEYS_OVER[1], KEYS_OVER[2])
            if (t >= Q.out && t < Q.at) { WAY_PTS[0].copy(CASH_B); WAY_PTS[2].copy(TV_Q); alongWay(3, (t - Q.out) / (Q.at - Q.out), CASH_B) }
            else if (t >= Q.at && t < Q.torn) CASH_B.copy(TV_Q).addScaledVector(TEAR, smooth(Q.at + (Q.torn - Q.at) * 0.5, Q.torn, t))
            else if (t >= Q.torn && t < Q.back) { WAY_PTS[0].copy(TV_Q).add(TEAR); WAY_PTS[2].set(MEET_B[0], top + MEET_B[1], MEET_B[2]); alongWay(3, (t - Q.torn) / (Q.back - Q.torn), CASH_B) }
            else if (t >= Q.back) CASH_B.copy(TV_A.set(MEET_B[0], top + MEET_B[1], MEET_B[2]).lerp(CASH_B, smooth(Q.passed, Q.passed + 0.14, t)))
            slipAt = t < Q.torn ? 0 : t < Q.back ? 1 : t < Q.passed ? 1 + smooth(Q.back, Q.passed, t) : t < Q.laid ? 2 : 3
            slipLay = smooth(Q.torn, Q.back, t)
            slipDrop = smooth(Q.carried, Q.laid, t)
          }
        }
      }
    }
    // (the note: in the customer's hand as it comes out to the tray (their figure saying where the hand is, or where it's sent), let go of down
    // onto the tray's middle, there till the cashier takes it up, in her hand round to the drawer and into its place in it; gone once it's in)
    CUST_HELD.note = CUST_HELD.change = CUST_HELD.slip = -1
    CUST_HELD.tg = tg
    CUST_HELD.cg = cg
    CUST_HELD.ig = ig
    CUST_HELD.thing = null
    CUST_HELD.root = root ?? null
    const theirs = !!root && handNow()
    if (theirs) root.worldToLocal(PAY_H.copy(PAY_REACH.hand)); else PAY_H.copy(PAYER_AT)
    if (tg) {
      tg.visible = !!tn && !card && k >= 0.33 && (tn.work === 'note' || (tn.work === null && k < NOTE_END))
      if (tg.visible && tn) {
        onTray(0, TRAY_FLOOR, 0, TV_S)
        MONEY_Q.setFromAxisAngle(UP, 0.1).premultiply(TRAY_Q)
        SLOT_Q.setFromAxisAngle(UP, Math.PI / 2)
        tg.quaternion.copy(MONEY_Q)
        if (k < 0.46) {
          const drop = smooth(0.4, 0.46, k)
          slideNote(tg.position.copy(PAY_H).add(NOTE_OFF), TV_S, drop)
          if (theirs) { CUST_HELD.note = drop; CUST_HELD.noteTray.copy(TV_S) }
        } else if (held === 'note') {
          tg.position.copy(CASH_A).setY(CASH_A.y - PREP_UNDER - tenderH)
          tg.quaternion.slerp(SLOT_Q, layT)
        } else if (noteIn >= 0) {
          tg.position.set(TV_R.x, top + PREP_RIM.note - tenderH, TV_R.z + SLOT_IN).lerp(TV_R, noteIn)
          tg.quaternion.copy(SLOT_Q)
        } else tg.position.copy(TV_S)
      }
    }
    // (the change: in her hand from its cup, gathered, carried round and laid out on the tray; there till the customer takes it up into their
    // hand, and put away as their hand goes back)
    if (cg) {
      cg.visible = !!tn && !card && pay.change.length > 0
        && (held === 'change' || (tn.work === 'change' && tn.workT >= (paper ? CHANGE_SLIP_STEPS : CHANGE_STEPS).laid) || k >= (paper ? CHANGE_SLIP_END : CHANGE_END))
        && !(tn.taken >= 1 && tn.reach < 0.98)
      if (cg.visible && tn) {
        cg.quaternion.copy(TRAY_Q)
        // (item 1409: on their invoice, laid under it)
        onTray(0, TRAY_FLOOR + (paper ? SLIP_UP * 2 : 0), 0, TV_S)
        if (held === 'change') {
          cg.position.copy(CASH_A).setY(CASH_A.y - PREP_UNDER - CHANGE_PILE)
          if (paper) cg.position.lerp(TV_S, layT)
          cg.scale.setScalar(CHANGE_HELD + (1 - CHANGE_HELD) * layT)
        } else {
          cg.position.copy(TV_S)
          if (tn.taken > 0) {
            if (theirs) { CUST_HELD.change = tn.taken; CUST_HELD.changeTray.copy(TV_S) }
            cg.position.lerp(PAY_H, tn.taken)
            cg.position.y += Math.sin(Math.PI * tn.taken) * 0.02
          }
          cg.scale.setScalar(1 - (1 - CHANGE_HELD) * tn.taken)
        }
        // (item 1978: gathered in a hand, its coins on its notes; laid out on the tray, the two side by side)
        const both = !!changeNotes.current?.children.length && !!changeCoins.current?.children.length, g = both ? (held === 'change' ? 1 - layT : tn.taken) : 0
        changeNotes.current?.position.set(0, 0, -CHANGE_NOTES_Z * g)
        changeCoins.current?.position.set(0, both ? g * (NOTE_UP * pay.change.reduce((n, v) => n + (isNote(v) ? 1 : 0), 0) + 0.001) : 0, -CHANGE_COINS_Z * g)
      }
    }
    // (item 1409: their invoice: as it begins to print a slip's off the roll and its picture drawn; fed out of the register's slot or the tablet's
    // printer, torn off, in her hand (or from one to the other), on the tray, up into the customer's hand with the change, folded smaller in it
    // as it's put away. None to print, and no carrier: they're put out by it (their visit's scored already: added to it))
    if (comes(PT.print) && !PAYING.printed) {
      PAYING.printed = true
      slipOff()
      // (item 1474: the shop's date, the game's (the computer's before))
      drawInvoice(invoiceOf(PAYING.n, TILL_STATE.bill, getClock().minute, dateAt(getClock())))
      if (!card) REGISTER.printAt = -1
      printSound(root!.localToWorld(card ? SLIP_V.copy(SPOT.printer) : SLIP_V.set(REG_SLOT[0], top + REG_SLOT[1], REG_SLOT[2])), (FEED_K * Math.max(delta, 1e-3)) / Math.max(u - w.u, 1e-4))
    }
    if (!paper && !PAYING.carrier && comes(card ? CARD_TAP : PT.payIn + 0.015)) LATE_GRIPE.add(payer, 'receipt')
    if (ig) {
      const taken = tn?.grip === 'change' ? tn.taken : 0
      ig.visible = !!tn && paper && k >= PT.print && !(taken >= 1 && reach < 0.12)
      if (ig.visible && tn) {
        ig.scale.setScalar(1)
        if (slipAt === 0) {
          const f = Math.max(0.02, fedOut(k, PT.print))
          bend(f, STAND_FOOT, STAND_FOOT + (STAND_HEAD - STAND_FOOT) * f, false)
          if (card) ig.position.copy(SPOT.printer)
          else ig.position.set(REG_SLOT[0], top + REG_SLOT[1], REG_SLOT[2])
          ig.quaternion.identity()
        } else {
          const bow = SLIP_BOW[card ? 0 : 1]
          LAID_Q.copy(TRAY_Q).multiply(FLAT_Q)
          onTray(0, TRAY_FLOOR + SLIP_UP, SLIP_OUT - SLIP.h / 2, TV_S)
          if (slipAt < 3) {
            if (slipAt < 2) {
              slipIn(ig, CASH_A, 1, 1, 0, bow)
              SLIP_V.copy(ig.position)
              slipIn(ig, CASH_B, slipLay, 0, REG_GRIP_X, bow)
              ig.position.lerp(SLIP_V, slipAt - 1)
            } else slipIn(ig, CASH_A, slipLay, card ? 0 : 1, 0, bow)
            if (slipDrop > 0) { ig.position.lerp(TV_S, slipDrop); ig.quaternion.slerp(LAID_Q, slipDrop) }
          } else {
            const to = bow + (0.65 - bow) * taken
            bend(1, -to, to, true)
            ig.quaternion.copy(LAID_Q)
            ig.position.copy(TV_S)
            if (taken > 0) {
              // (its middle in their hand, its head on from it)
              CUST_HELD.slipOff.set(0, SLIP.h / 2, 0).applyQuaternion(LAID_Q).y -= 0.012
              CUST_HELD.slipTray.copy(TV_S)
              CUST_HELD.slip = taken
              slipUp(ig, PAY_H)
              if (!theirs) CUST_HELD.slip = -1
              ig.scale.setScalar((1 - 0.3 * taken) * smooth(0.1, 0.5, reach))
            }
          }
        }
      }
    }
    if (paper && comes(card ? TORN_K.tablet : TORN_K.register)) tearSound(root!.localToWorld(SLIP_V.copy(card ? CASH_A : CASH_B)))
    // (item 1409: the scanner's window lit under their phone, its beep as it's read; the reader's as their card's gone through)
    scanWindow(sn.lit)
    if (sn.lit === 'green' && w.lit !== 'green') scanSound(root!.localToWorld(SLIP_V.copy(SPOT.scan)))
    w.lit = sn.lit
    if (card && comes(CARD_OK)) approveSound(root!.localToWorld(SLIP_V.copy(SPOT.reader)))
    // (their phone, its screen up as it comes out, turned face down over the scanner; their card; grown out of nothing in their hand as it comes
    // out and gone again as it's back by them)
    if (HELD.phone && HELD.card) {
      const held = thing === 'phone' ? HELD.phone : thing === 'card' ? HELD.card : null, out = smooth(0.02, 0.2, reach)
      HELD.phone.visible = held === HELD.phone && out > 0.01
      HELD.card.visible = held === HELD.card && out > 0.01
      if (held?.visible) {
        if (thing === 'phone') {
          const over = smooth(0.45, 0.95, reach)
          held.quaternion.setFromAxisAngle(X_AXIS, Math.PI / 2).multiply(SLIP_Q.setFromAxisAngle(UP, Math.PI * over)).premultiply(PHONE_Q)
          CUST_HELD.thingOff.set(PHONE_OUT[0], PHONE_Y[0] + (PHONE_Y[1] - PHONE_Y[0]) * over, PHONE_OUT[1])
          held.scale.setScalar(FOLK_FIT * folkSpec(payer).size * PEOPLE_SCALE * out)
        } else {
          held.quaternion.copy(CARD_Q)
          CUST_HELD.thingOff.copy(CARD_OFF)
          held.scale.setScalar(out)
        }
        held.position.copy(PAY_H).add(CUST_HELD.thingOff)
        if (theirs) CUST_HELD.thing = held
      }
    }
    // (item 1133, the owner's 「角色間行為避免僵硬」: the money changes hands, no money going from one to the other by itself: the customer's hand
    // out where it's at)
    if (reach > 0) { root!.localToWorld(PAY_REACH.at.copy(PAYER_AT)); PAY_REACH.id = payer; PAY_REACH.k = reach }
    else if (PAY_REACH.id >= 0) { PAY_REACH.id = -1; PAY_REACH.k = 0 }
    PAY_REACH.nod = tn ? tn.nod : 0
    PAY_REACH.nodId = tn && tn.nod > 0 ? payer : -1
    // (the cashier's hands while she's at it: her working hand where it's at, her other where it is idle; turned from how she sits round
    // to between the tray and the drawer, and leant out after her working hand as far as it's out from her chair, while she's at it
    // (`engaged`); sat back once it's back, and a little bow with the customer's thanks)
    // (item 1409: whoever's at the counter it is, the chair's or the stool's (`seat`); from as they step up, ringing the bill up, till their hands are
    // in. A card: turned to between the tablet and its printer all the while; leant out after whichever hand's the further out)
    const hands = PAYING.seat === 'stool' ? STOOL_HANDS : PAY_HANDS, others = PAYING.seat === 'stool' ? PAY_HANDS : STOOL_HANDS
    // (the second's turned to the tablet all the while they're sat there: the stool's turned a little to the chair, and their left hand was in the
    // other's working one)
    const sp = spell.current, stoolNow = !!root && stoolIn() && !getEdit().on
    if (stoolNow && !sp.here) { takeSpots(fr.scene, root!); sp.turn = stoolTurn(fr.scene, root!) }
    sp.here = stoolNow
    const base = PAYING.seat === 'stool' && stoolNow ? sp.turn : 0
    others.on = false
    others.lean = 0
    // (item 1654: round to the tablet at work at it (its touches, a bag, the phone, a small job, before the doors open; the owner always), else only
    // as far as STOOL_REST's turn, eased)
    const stoolWork = (sp.n > 0 && sp.t < tabletEnd(sp.n)) || bagOf('stool') || onPhone('stool') || QUIET_TILL.stool.q.act !== 'rest' || COUNTER_WHO.stool === 'owner' || !SHOP.open
    sp.turnK += ((stoolWork ? 1 : STOOL_REST.turn) - sp.turnK) * Math.min(1, tick(delta) * 3)
    others.turn = PAYING.seat !== 'stool' && stoolNow ? sp.turn * sp.turnK : 0
    hands.on = !!tn && (tn.hands || (!card && k < 0.4))
    if (tn && PAYING.seat === 'stool') {
      if (sp.n && sp.t < tabletEnd(sp.n)) sp.cut = 0
      if (sp.cut < 1) { sp.cut = Math.min(1, sp.cut + tick(delta) / SPELL_CUT); CASH_A.lerpVectors(sp.last, CASH_A, smooth(0, 1, sp.cut)) }
    } else sp.cut = 1
    if (hands.on) { root!.localToWorld(hands.right.copy(CASH_A)); root!.localToWorld(hands.left.copy(CASH_B)) }
    // (item 1545: both her hands idle at it just now, the bill rung up (her working hand back from the keys or the screen, her other off the
    // subtotal key) and their money not out yet (a card: before her hand goes to the screen again as it's read): a call that's rung on may be
    // taken up meanwhile, the payment held the moment it takes (till/phoneState's busy call))
    PAYING.still = !!tn && (card ? u > RING_BACK + 0.01 && k < CARD_TAP - 0.09
      : u > Math.max(RUNG_K + 0.09, PAYING.carrier ? CARRIER.home + 0.01 : 0) && k < PT.payIn - 0.09)
    // (item 1654: the crew resting their hands on the marble before them, not over the tablet nor at the register's keys: CHAIR_REST, STOOL_REST)
    if (root) for (const s of COUNTER_SEATS) {
      const his = COUNTER_WHO[s] === 'owner', to = COUNTER_REST[s], mine = s === 'chair' ? CHAIR_REST : STOOL_REST
      const right = his ? HIS_REST[s].right : mine.right, left = his ? HIS_REST[s].left : mine.left
      root.localToWorld(to.right.set(right[0], top + right[1], right[2]))
      root.localToWorld(to.left.set(left[0], top + left[1], left[2]))
      to.on = true
    }
    let payTurn = base, payLean = 0
    const atKeys = tn && !card ? smooth(0, 0.05, u) * (1 - smooth(RUNG_K + 0.02, RUNG_K + 0.09, u)) : 0
    if (tn && (tn.engaged > 0 || atKeys > 0)) {
      let sm = PIECES.get(seat.mark)
      if (!sm?.parent) { sm = fr.scene.getObjectByName(seat.mark); if (sm) PIECES.set(seat.mark, sm) }
      if (sm) {
        root!.worldToLocal(SEAT_P.copy(sm.getWorldPosition(SEAT_W)))
        root!.worldToLocal(SEAT_F.set(0, 0, -1).transformDirection(sm.matrixWorld).add(SEAT_W)).sub(SEAT_P)
        // (item 1382: turned to between the tray and the drawer all the while she's at it, not after her working hand as it goes: turned only
        // as she sets to and as she sits back, her hand ready by her. StaffFigure puts her hands where they're sent with her turned as she
        // was, before roasting/crewWalk turns her on in the frame; turned after her hand as it went, it was thrown 4 to 14 cm across its way,
        // into the register's side in the gap by the pen cup, tests/e2e/_tray1382.mjs)
        if (card) TV_A.lerpVectors(SPOT.screen, SPOT.printer, TURN_PRINTER).sub(SEAT_P)
        else { onTray(0, 0, 0, TURN_AT); TV_A.lerpVectors(TURN_AT, insertToTill(TURN_X, 0, NOTE_Z, top, 1, TV_B), TURN_DRAWER).sub(SEAT_P) }
        payTurn = base + (Math.atan2(SEAT_F.z * TV_A.x - SEAT_F.x * TV_A.z, SEAT_F.x * TV_A.x + SEAT_F.z * TV_A.z) - base) * tn.engaged
        const far = Math.max(Math.hypot(CASH_A.x - SEAT_P.x, CASH_A.z - SEAT_P.z), Math.hypot(CASH_B.x - SEAT_P.x, CASH_B.z - SEAT_P.z))
        // (less with the drawer out before her: as she put the change on the tray, her belly was 0.9 cm in its front)
        payLean = (LEAN_SOME + (LEAN_MORE - (card ? 0 : LEAN_DRAWER * open.current)) * smooth(LEAN_NEAR, LEAN_FAR, far)) * Math.max(tn.engaged, atKeys)
      }
    }
    hands.turn = payTurn
    hands.lean = payLean + (tn ? Math.sin(Math.PI * tn.bow) * PAY_BOW : 0)
    // (item 1409: the second, on the stool with nobody's card to take: at the tablet now and then, a few of its dishes touched one after another, the
    // orders in and what's on tonight; before the doors open hardly a rest between, the day's menu set up on it (item 1238's 「閉店時，有人物
    // 在店內時，應該要找事做。」)
    // (item 1654, the owner's 「測到這邊明明沒有客人，有點像在瞎忙，不像真人」: open, not every six to twelve seconds whatever's going on: at it for the
    // manager's order, and between bills now and then as the till's quiet has it (QUIET_TILL: the orders looked over with customers in, a touch or
    // two with nobody), the other small jobs and sitting easy between)
    if (root && stoolNow && !(tn && PAYING.seat === 'stool') && !bagOf('stool') && !onPhone('stool')) {
      sp.t += tick(delta)
      // (item 1549: the manager's order just put through (app/domains/shopSim's rounds): at the tablet to it as soon as he's done with the touches he's at,
      // no rest first; let go if he's been at something else a while)
      const now = performance.now(), buying = BUYING.at > sp.bought && now - BUYING.at < 20000 && COUNTER_WHO.stool === BUYING.who && !(sp.n && sp.t < tabletEnd(sp.n))
      const ready = !SHOP.open && !SHOP.leaving && !SHOP.closing, qs = QUIET_TILL.stool, quiet = qs.q.act === 'tablet' && qs.q.seq !== sp.seq && qs.who === COUNTER_WHO.stool
      if (buying || quiet || (ready && sp.t >= (sp.n ? tabletEnd(sp.n) : 0) + sp.rest)) {
        if (buying) sp.bought = BUYING.at
        if (quiet) sp.seq = qs.q.seq
        const s = spellOf(Math.random, ready)
        sp.t = 0; sp.n = quiet && !buying ? Math.max(1, qs.q.n) : s.n; sp.rest = s.rest; sp.work = buying || !quiet
        sp.on.length = 0
        for (let i = 0; i < sp.n; i++) { const d = Math.floor(Math.random() * (DISHES.length - 1)); sp.on.push(i && d >= sp.on[i - 1] ? d + 1 : d) }
        takeSpots(fr.scene, root)
        sp.turn = stoolTurn(fr.scene, root)
      }
      if (sp.n && sp.t < tabletEnd(sp.n)) {
        const T = tabletAt(sp.t, sp.n, TABLET_NOW), i = Math.floor(T.at), a = DISHES[sp.on[i]], b = DISHES[sp.on[Math.min(sp.n - 1, i + 1)]], S = COUNTER.stool
        // (item 1654: the crew's hand out to it from where it rests on the marble and back there, the other left lying (STOOL_REST); the owner's as it was)
        const mine = COUNTER_WHO.stool !== 'owner', from = mine ? STOOL_REST.right : S.ready, other = mine ? STOOL_REST.left : S.other
        TV_A.set(from[0], top + from[1], from[2]).lerp(onScreen(a[0] + (b[0] - a[0]) * (T.at - i), a[1] + (b[1] - a[1]) * (T.at - i), TAP_UP * (1 - T.down), TV_B), T.reach)
        root.localToWorld(STOOL_HANDS.right.copy(sp.last.copy(TV_A)))
        root.localToWorld(STOOL_HANDS.left.set(other[0], top + other[1], other[2]))
        STOOL_HANDS.on = true
        STOOL_HANDS.lean = LEAN_SOME * T.reach
        // (item 1654: at work at it, not between bills: the till's quiet holds off its small jobs the while (roasting/crewWalk))
        if (sp.work) QUIET_TILL.stool.work = now
      }
    } else if (sp.n) { sp.t = 0; sp.n = 0; sp.rest = TABLET.rest[0] }
    // (item 1403: whoever's on the shop's phone: their hands at it, and it in them)
    if (root && PHONE.at !== CALL_SEEN.at) { CALL_SEEN.at = PHONE.at; if (PHONE.at) takeSpots(fr.scene, root) }
    if (root) phoneHands(fr.scene, root, top, COUNTER, (s) => (s === 'stool' && stoolNow ? sp.turn : 0), callKeys)
    // (item 1503: the cashier off to the spare money in the walnut stand's drawers, the till quiet: her hands at it, the register's drawer out for her)
    if (root && !getEdit().on) spareHands(fr.scene, root, top, tick(delta), COUNTER.chair, regSpots(top, open.current))
    w.k = tn ? k : -1
    w.u = tn ? u : -1
    // (item 1213: the owner at the drawer after closing: where his hand goes for the compartment or cup he's at, with the drawer as far out
    // as it is (its money a little over the insert's floor, as the cashier's), where his bag's held and where the notes are counted, the world's)
    if (TILL_COUNT.on && root) {
      const ck = TILL_COUNT.k, note = ck > 0 && isNote(ck)
      const v = note ? insertToTill(placeX(ck), NOTE_Y + 0.011, NOTE_Z, top, open.current)
        : ck > 0 ? insertToTill(placeX(ck), COIN_Y + 0.007, COIN_Z, top, open.current) : null
      if (v && note) v.z += BUNDLE_NEAR
      if (v) root.localToWorld(TILL_COUNT.at.copy(v))
      root.localToWorld(TILL_COUNT.bag.set(BAG_AT.x, top + BAG_AT.y, BAG_AT.z))
      root.localToWorld(TILL_COUNT.count.set(COUNT_AT.x, top + COUNT_AT.y, COUNT_AT.z))
      root.localToWorld(TILL_COUNT.front.copy(insertToTill(0, COIN_Y + 0.007, COIN_Z, top, open.current)).add(FRONT_OFF))
      TILL_COUNT.scale = root.getWorldScale(COUNT_S).x
      TILL_COUNT.open = open.current
      TILL_COUNT.seen = performance.now()
    }
    // (item 1238: the cashier getting the till ready before the doors open (TILL_PREP, game/staff/tillPrep): her hands where it has her, the
    // drawer as far out as it is (her other hand on its front, along from the counting one); the key going down as she presses it; the
    // cloth under her hand as she wipes the counter, and put away (hidden) with the rest of it)
    const cl = prepCloth.current
    if (prep && root) {
      if (!prepKey.current?.parent) prepKey.current = root.getObjectByName('Key_NOSALE') ?? null
      if (prepKey.current) root.worldToLocal(prepKey.current.getWorldPosition(PREP_KEY))
      else PREP_KEY.set(0.15, top + 0.18, 0.07)
      if (prep.act === 'key') {
        if (prep.p < PRESS_AT) prepKeyed.current = false
        else if (!prepKeyed.current) { prepKeyed.current = true; REGISTER.pressed.set('NOSALE', performance.now()); beep('ok') }
        PREP_V.copy(PREP_KEY)
        PREP_V.y += PREP_UNDER + (1 - prep.down) * PREP_LIFT
        PREP_W.set(PREP_KEY.x + PREP_OTHER_X * 1.6, top + PREP_UNDER, PREP_PATCH_Z + 0.05)
      } else if (prep.act === 'move' || prep.act === 'count') {
        const k = prep.k, note = k > 0 && isNote(k)
        insertToTill(k > 0 ? placeX(k) : 0, 0, note ? NOTE_Z : COIN_Z, top, open.current, PREP_V)
        PREP_V.y = top + (note ? PREP_RIM.note : PREP_RIM.coin) + PREP_UNDER + (prep.act === 'move' ? PREP_LIFT : (1 - prep.down) * PREP_LIFT * 0.6)
        if (prep.act === 'count' && !note) PREP_V.z += (prep.slide - 0.5) * PREP_SLIDE
        insertToTill(0, PREP_FRONT_Y, PREP_FRONT_IZ, top, open.current, PREP_W)
        PREP_W.y += PREP_UNDER
        PREP_W.x = Math.max(PREP_OTHER_MIN, PREP_V.x + PREP_OTHER_X)
        PREP_V.x = Math.max(PREP_V.x, PREP_W.x + PREP_APART)
      } else if (prep.act === 'shut') {
        insertToTill(0, 0, PREP_PUSH_IZ, top, open.current, PREP_V)
        PREP_V.y = top + PREP_UNDER + 0.005
        PREP_W.copy(PREP_V)
        PREP_V.x += 0.06
        PREP_W.x -= 0.06
      } else {
        const e = prep.act === 'shift' ? prep.p * prep.p * (3 - 2 * prep.p) : 0
        const px = PREP_PATCH_X[prep.patch] + (PREP_PATCH_X[prep.next] - PREP_PATCH_X[prep.patch]) * e
        PREP_V.set(px + prep.along * PREP_ALONG, top + PREP_CLOTH[1] + PREP_UNDER, PREP_PATCH_Z + prep.across * PREP_IN)
        PREP_W.set(px + PREP_REST.x, top + PREP_UNDER, PREP_PATCH_Z + PREP_REST.z)
        if (cl) {
          cl.position.set(PREP_V.x, top + PREP_CLOTH[1] / 2 + 0.001, PREP_V.z - PREP_GRIP)
          cl.rotation.y = prep.along * 0.12
        }
      }
      if (cl) cl.visible = prep.act === 'wipe' || prep.act === 'shift'
      root.localToWorld(TILL_PREP.right.copy(PREP_V))
      root.localToWorld(TILL_PREP.left.copy(PREP_W))
      TILL_PREP.lean = prep.act === 'key' ? 0.16 : prep.act === 'wipe' || prep.act === 'shift' ? 0.12 : 0.1
      TILL_PREP.seen = performance.now()
    }
    // (item 1654, the owner's 「測到這邊明明沒有客人，有點像在瞎忙，不像真人」: the counter between its bills (till/paying's QUIET_TILL, game/staff/
    // quietTill), a small job of the till's now and then: the chair's cloth over the counter before the register once (the patches it's readied
    // with before the doors open, tillPrep's 1 and 2), put down under her hand and taken up again; the change tray squared on its stand from
    // either seat, the hand round to it the way it goes there with a payment (the chair's round the pen cup, the stool's round the tablet's side
    // and over the reader), a nudge, and back, turned to it and leant out as for a payment there. The working hand from where it rests and back
    // to it (CHAIR_REST, STOOL_REST), eased; the other left lying where it is. Their hands where it says, the world's)
    let wiping = false
    for (const s of COUNTER_SEATS) {
      const qs = QUIET_TILL[s], act = qs.q.act
      // (item 1999, the owner's 「會由掌櫃簽收」: the driver's slip laid on the change tray before the manager: his hand out to it with the pen, his name put, and back; over whatever small job he's at)
      const sg = root && tillAsked() && COUNTER_WHO[s] === managerSat() ? SIGNING.ask : null
      if (sg && root && seatFrame(fr.scene, root, COUNTER[s].mark)) {
        const rest = s === 'chair' ? CHAIR_REST : STOOL_REST, base = s === 'chair' ? 0 : sp.turn * sp.turnK
        root.localToWorld(qs.left.set(rest.left[0], top + rest.left[1], rest.left[2]))
        root.localToWorld(QV_R.set(rest.right[0], top + rest.right[1], rest.right[2]))
        qs.right.lerpVectors(QV_R, sg.tip, sg.k).y += 0.05 * Math.sin(Math.PI * sg.k)
        root.worldToLocal(TV_A.copy(sg.tip)).sub(SEAT_P)
        qs.turn = base + (Math.atan2(SEAT_F.z * TV_A.x - SEAT_F.x * TV_A.z, SEAT_F.x * TV_A.x + SEAT_F.z * TV_A.z) - base) * sg.k * 0.8
        qs.lean = (LEAN_SOME + LEAN_MORE * smooth(LEAN_NEAR, LEAN_FAR, Math.hypot(TV_A.x, TV_A.z))) * sg.k
        qs.on = true
        qs.seen = performance.now()
        continue
      }
      qs.on = !!root && !getEdit().on && COUNTER_WHO[s] !== 'owner' && qs.who === COUNTER_WHO[s] && (s === 'chair' ? cashierIn() : stoolNow) && (act === 'wipe' || act === 'tray')
      if (!qs.on || !root) continue
      const chair = s === 'chair', t = qs.q.t, rest = chair ? CHAIR_REST : STOOL_REST
      // (where the working hand rests, the till's frame, and the other, the world's)
      QV_R.set(rest.right[0], top + rest.right[1], rest.right[2])
      root.localToWorld(qs.left.set(rest.left[0], top + rest.left[1], rest.left[2]))
      if (act === 'wipe') {
        const wp = wipeAt(t, WIPE_NOW), px = PREP_PATCH_X[1] + (PREP_PATCH_X[2] - PREP_PATCH_X[1]) * wp.k
        const into = smooth(0, WIPE_EDGE, t) * (1 - smooth(QUIET.wipe - WIPE_EDGE, QUIET.wipe, t))
        PREP_V.set(px + wp.along * PREP_ALONG, top + PREP_CLOTH[1] + PREP_UNDER, PREP_PATCH_Z + wp.across * PREP_IN)
        if (cl && wp.cloth) { cl.position.set(PREP_V.x, top + PREP_CLOTH[1] / 2 + 0.001, PREP_V.z - PREP_GRIP); cl.rotation.y = wp.along * 0.12; wiping = true }
        root.localToWorld(qs.right.lerpVectors(QV_R, PREP_V, into))
        qs.lean = QUIET_LEAN_WIPE * into
        qs.turn = 0
      } else {
        if (!trayObj.current?.parent) trayObj.current = fr.scene.getObjectByName('TillTray') ?? null
        if (!trayObj.current || !seatFrame(fr.scene, root, COUNTER[s].mark)) { qs.on = false; continue }
        trayFrames(root, trayObj.current)
        const sq = squareAt(t, SQUARE_NOW)
        onTray(0, TRAY_FLOOR + PREP_UNDER + SQUARE_UP, sq.nudge * SQUARE_NUDGE, TV_C)
        WAY_PTS[0].copy(QV_R)
        if (chair) { WAY_PTS[1].set(WAY_X, top + WAY_Y, WAY_NEAR_Z); WAY_PTS[2].set(WAY_X, top + WAY_Y, WAY_FAR_Z) }
        else { WAY_PTS[1].set(SPOT.printer.x + PRN_NEAR[0], top + PRN_NEAR[1], PRN_NEAR[2]); WAY_PTS[2].set(READER_OVER[0], top + READER_OVER[1], READER_OVER[2]) }
        WAY_PTS[3].copy(TV_C)
        if (t < SQUARE_BEATS.out) alongWay(4, t / SQUARE_BEATS.out, QV_A)
        else if (t > QUIET.tray - SQUARE_BEATS.back) alongWay(4, (QUIET.tray - t) / SQUARE_BEATS.back, QV_A)
        else QV_A.copy(TV_C)
        root.localToWorld(qs.right.copy(QV_A))
        if (chair) { onTray(0, 0, 0, TURN_AT); TV_A.lerpVectors(TURN_AT, insertToTill(TURN_X, 0, NOTE_Z, top, 1, TV_B), TURN_DRAWER).sub(SEAT_P) }
        else TV_A.lerpVectors(SPOT.screen, SPOT.printer, TURN_PRINTER).sub(SEAT_P)
        const base = chair ? 0 : sp.turn * sp.turnK, far = Math.hypot(QV_A.x - SEAT_P.x, QV_A.z - SEAT_P.z)
        qs.turn = base + (Math.atan2(SEAT_F.z * TV_A.x - SEAT_F.x * TV_A.z, SEAT_F.x * TV_A.x + SEAT_F.z * TV_A.z) - base) * sq.reach
        qs.lean = (LEAN_SOME + LEAN_MORE * smooth(LEAN_NEAR, LEAN_FAR, far)) * sq.reach
      }
      qs.seen = performance.now()
    }
    if (cl && !(prep && root) && cl.visible !== wiping) cl.visible = wiping
    const text = registerText()
    const tag = registerTag()
    if (shown.current === `${tag}|${text}`) return
    shown.current = `${tag}|${text}`
    const g = (led.image as HTMLCanvasElement).getContext('2d')!
    g.fillStyle = '#07100a'
    g.fillRect(0, 0, 160, 40)
    g.font = 'bold 30px "Courier New", monospace'
    g.textAlign = 'right'
    g.textBaseline = 'middle'
    g.fillStyle = '#5cff7a'
    g.shadowColor = '#5cff7a'
    g.shadowBlur = 7
    g.fillText(text, 152, 21)
    // (the word saying what the figures are, small, dimmer, at the left)
    g.font = 'bold 11px "Noto Sans TC", "Noto Sans JP", sans-serif'
    g.textAlign = 'left'
    g.shadowBlur = 3
    g.fillStyle = '#9dffb0'
    g.fillText(tag, 6, 9)
    led.needsUpdate = true
  })
  // (item 1978: what's in the drawer, each of its compartments and cups with the kind it's for; and the change's two shapes, its notes and its coins)
  const wells = REG_WELLS[inDrawer.cur], cups = REG_CUPS[inDrawer.cur], here = money?.cur === inDrawer.cur
  const paid = money?.cur === pay.cur, back = paid ? pay.change.join() : ''
  const backNotes = useCashShape(money, back, (s) => changeShapes(s, pay.change).notes), backCoins = useCashShape(money, back, (s) => changeShapes(s, pay.change).coins)
  return (
    <group position={at} rotation-y={yaw}>
      <CashModels />
      {/* (the note the customer lays down: on the coin tray's dish) */}
      {/* (item 1503: the note the cashier takes to the spare money, and the coins she brings back) */}
      <SpareHeld />
      <group ref={tender} visible={false}>
        <CashPile of={paid ? pay.tender.join() : ''} make={(s) => tenderShape(s, pay.tender)} />
      </group>
      {/* (item 1409: a customer's invoice on paper; their phone and their card, held out over the till) */}
      <mesh ref={invoice} name="till-invoice" geometry={INVOICE_GEO} material={SLIP_MAT} visible={false} raycast={NO_RAY} />
      {HELD.phone && <primitive object={HELD.phone} />}
      {HELD.card && <primitive object={HELD.card} />}
      {/* (item 1238: the cashier's cloth, out as she wipes the counter before the doors open) */}
      <mesh ref={prepCloth} name="till-prep-cloth" geometry={PREP_CLOTH_GEO} material={CLOTH_MAT} visible={false} raycast={NO_RAY} />
      {/* (the change on the tray (item 1356: laid out in the tray's own frame, its group turned as the tray is): the notes along it, the coins
          in a row or two beside them) */}
      <group ref={change} visible={false}>
        <group ref={changeNotes}>{backNotes && <mesh geometry={backNotes} material={money!.mat} raycast={NO_RAY} receiveShadow />}</group>
        <group ref={changeCoins}>{backCoins && <mesh geometry={backCoins} material={money!.mat} raycast={NO_RAY} receiveShadow />}</group>
      </group>
      <group position={[REG_AT.x, top, REG_AT.z]} rotation-y={Math.PI} scale={REG_SC}>
        {/* the drawer: its front panel (a lock, the label, a pull slot) and its tray behind it, in one piece that comes out; clicked, it opens */}
        <group ref={drawer} onClick={(e) => {
          e.stopPropagation()
          if (getEdit().on || behindBody(e)) return
          // (its key: turned a quarter, locking it or unlocking it)
          if (DRAWER_KEY.test(e.object.name)) { turnKey(); return }
          if (!DRAWER_FRONT.test(e.object.name)) return
          // (opened by hand only if it isn't locked; pushed shut whether or not)
          if (!TILL_STATE.manual && REGISTER.state.drawerLocked) { rattle(); return }
          TILL_STATE.manual = !TILL_STATE.manual
          // (and the till's own panel with it, the drawer's money in sight to take (App's, item 366))
          window.dispatchEvent(new CustomEvent('jgs-till', { detail: TILL_STATE.manual }))
        }} onPointerMove={(e) => {
          e.stopPropagation()
          // (only its front can be taken hold of, and only where it can be seen: not through the case from the side or behind; nor with the
          // owner carried over it (item 1103: only where he'd be put lights up))
          const seen = !getEdit().on && !HOVER.carry && !behindBody(e)
          const onKey = seen && DRAWER_KEY.test(e.object.name)
          setDrawerKeyHover(onKey, e.nativeEvent)
          setDrawerHover(seen && !onKey && DRAWER_FRONT.test(e.object.name), e.nativeEvent)
        }} onPointerOut={(e) => { setDrawerHover(false, e.nativeEvent); setDrawerKeyHover(false, e.nativeEvent) }}>
          {/* (its front and its tray, from the model) */}
          <RegisterDrawer />
          {/* (the insert: each compartment and cup where the model has it, the money in it at the till's own scale) */}
          <group ref={cash} visible={false}>
            {/* the money in the insert (the insert itself is the model's): the notes face up in their compartments under the weights, the coins in
                files in their cups, on their floors' slope (item 1978: till/cashModel's; the drawer's front is this frame's -z, so each is turned round) */}
            {/* (as many as there are, a stack's worth at most; clicked, the owner takes them; a touch area over each, so even an empty one can be
                pointed at) */}
            {WELL_X.map((x, i) => {
              const kind = wells[i], n = here ? Math.min(shareOf(wells, i, inDrawer[kind]), WELL_MOST) : 0
              return (
                <group key={x} position={[x, NOTE_Y, NOTE_Z]} onClick={(e) => takeCash(e, kind)} {...cashTip(kind)}>
                  <CashPile of={n ? `${kind}|${n}` : ''} make={(s) => wellShape(s, kind, n)} scale={1 / REG_SC} rotation-y={Math.PI} />
                  <mesh visible={false} position-y={0.007}><boxGeometry args={[0.072, 0.021, 0.114]} /></mesh>
                </group>
              )
            })}
            {CUP_X.map((x, i) => {
              const kind = cups[i], n = here ? Math.min(shareOf(cups, i, inDrawer[kind]), CUP_MOST) : 0
              return (
                <group key={x} position={[x, COIN_Y, COIN_Z]} rotation-x={COIN_TILT} onClick={(e) => takeCash(e, kind)} {...cashTip(kind)}>
                  <CashPile of={n ? `${kind}|${n}` : ''} make={(s) => cupShape(s, kind, n)} scale={1 / REG_SC} rotation-y={Math.PI} />
                  <mesh visible={false} position-y={0.006}><boxGeometry args={[0.044, 0.014, 0.12]} /></mesh>
                </group>
              )
            })}
          </group>
        </group>
        {/* the keys and the mode lock */}
        <RegisterKeys lang={lang} />
        {/* the receipt (clicked, it's torn off) */}
        <mesh ref={slip} geometry={slipGeo} visible={false} position={[-0.025, 0.2185, 0.076]} rotation={[0.2, Math.PI, 0]}
          {...tipOver(tl(lang, '收據', 'レシート', 'Receipt'), tl(lang, '點一下撕下', 'クリックで切り取る', 'Click to tear it off'))}
          onClick={(e) => { e.stopPropagation(); if (!getEdit().on && TILL_STATE.k < 0) REGISTER.printAt = -1 }}>
          <meshBasicMaterial map={RECEIPT_TEX} toneMapped={false} side={THREE.DoubleSide} />
        </mesh>
        {/* the operator's display, in the housing's own pose: upright, facing straight out of the front */}
        <group position={[0.085, 0.252, 0.05]} rotation={[-0.04, 0, 0]}>
          <mesh position-z={-0.0086} rotation={[0, Math.PI, 0]}><planeGeometry args={[0.13, 0.04]} /><meshBasicMaterial map={led} toneMapped={false} /></mesh>
        </group>
        {/* the customers' display on its stalk */}
        <group position={[0.085, 0.33, 0.12]} rotation-y={(24 * Math.PI) / 180}><group rotation-x={-0.18}>
          <mesh position-z={0.0113}><planeGeometry args={[0.15, 0.044]} /><meshBasicMaterial map={led} toneMapped={false} /></mesh>
        </group></group>
      </group>
    </group>
  )
}
