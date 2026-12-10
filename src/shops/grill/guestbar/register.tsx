import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { StaticBatch } from '@/scene/render/StaticBatch'
import { warmLater } from '@/scene/render/Prewarm'
import { newPrepNow, prepAt, PRESS_AT } from '@/game/staff/tillPrep'
import { RegionAtlas } from '@/scene/render/RegionAtlas'
import { Omamori } from '@/shops/grill/decor/Omamori'
import type { Lang } from '@/data/i18n'
import { setTip } from '@/scene/interact/hoverTip'
import { HOVER } from '@/scene/interact/hoverGlow'
import { LuckyCat } from '@/shops/grill/decor/LuckyCat'
import { IpadModel } from '@/shops/grill/till/Ipad'
import { TillBoxes } from '@/shops/grill/till/TillBoxes'
import { TillStoolModel } from '@/shops/grill/decor/BarFurnish'
import { TillCounter } from '@/shops/grill/till/TillCounter'
import { CAT_STAND_H, TillBellLive, TillDeskPiece, TillMatLive } from '@/shops/grill/till/TillDesk'
import { beep, behindBody, chime, DRAWER_FRONT, DRAWER_KEY, showKeyTip, turnKey, liftOn, rattle, RECEIPT_TEX, REGISTER, RegisterBody, RegisterDrawer, RegisterKeys, registerTag, registerText, useRegisterModel } from '@/shops/grill/till/cashRegister'
import { Movable } from '@/shops/grill/editor/Movable'
import { getEdit } from '@/shops/grill/edit'
import { changeOf, CoinPile, CoinStack, isNote, NoteStack, type CoinKind, type Note } from '@/shops/grill/till/Cash'
import { CHANGE_STEPS, newTrayNow, NOTE_STEPS, payHands, takeOut, TRAY_BEATS, trayAt, type Denom, type TrayNow } from '@/game/money/till'
import { TILL_CASH, TILL_STATE, POINTER_HINT, tipOver, PAY_REACH, PAY_HANDS, TILL_COUNT, TILL_PREP } from '@/shops/grill/bar'
import { tl } from '@/data/i18n'
import { PEOPLE_SCALE } from './staffPoses'

/** the boxes on the till's low shelf, each its own piece, and its name in the developer panel */
const TILL_BOXES = [['bags', '紙袋'], ['napkins', '紙巾'], ['rolls', '收銀紙捲'], ['coasters', '杯墊'], ['chopsticks', '割箸']] as const

/**
 * The till by the door (帳場): a counter of the bar's dark wood under a pale top with a rounded edge, set back on the
 * bar's side of the way in with room behind it for the cashier. On it the cash register (its keys, its drawer, the
 * customers' display), a card reader, a receipt printer with its paper curling out, a tray for the change, a cup of
 * pens, a little bell to ring, the お会計 sign facing the customers, and a beckoning cat (招き猫) for luck.
 */
/** where the cashier's chair stands behind the till (its frame: x along the bar, +z behind it), and its seat's height (the model's) (item 516:
 * 6 cm further back than it was, its front had touched the counter's back and the cashier's knees went 4.6 cm into it all the time they sat;
 * the takeaway stand behind it still 10 cm clear of its back; item 1410: 3.5 cm more, as the bigger register's drawer comes out that much
 * nearer whoever's sat in it, the stand 6.5 cm clear) */
const TILL_CHAIR: [number, number, number] = [0.05, 0, 0.735]
const TILL_SEAT = 0.452
/** the helper's stool along from the chair, turned a little to it (blender/tillstools.py's TillStoolLow, 34 cm to its seat), and its seat's
 * height as the chair's is measured (the rush's dome over the frame): where the owner sits, put at the till with a cashier on (item 1103) */
const TILL_STOOL: [number, number, number] = [-0.44, 0, 0.68]
const TILL_STOOL_YAW = -0.28
const STOOL_SEAT = 0.352
// (the till and all on and about it, some thirty pieces: likewise drawn again only for its own changes)
export const Register = memo(RegisterImpl, (a, b) => a.yaw === b.yaw && a.top === b.top && a.lang === b.lang && a.at.equals(b.at))
function RegisterImpl({ at, yaw, top, lang }: { at: THREE.Vector3; yaw: number; top: number; lang: Lang }) {
  return (
    <>
      {/* (two seats of their own behind it (blender/tillstools.py), clear of its back: the cashier's walnut chair squarely behind the
          register, where the cashier sits (the unseen mark on its seat, which Roasting sits them on, the chair's way round), and a helper's
          stool of the same make along from it) */}
      <Movable id="till-stool-hi" label="收銀高腳凳">
        <StaticBatch plain>
          <group position={at} rotation-y={yaw}><group position={TILL_CHAIR} scale={PEOPLE_SCALE}><TillStoolModel which="High" /></group></group>
        </StaticBatch>
        <group position={at} rotation-y={yaw}><group name="cashier-seat" position={[TILL_CHAIR[0], TILL_SEAT * PEOPLE_SCALE, TILL_CHAIR[2]]} /></group>
      </Movable>
      <Movable id="till-stool-lo" label="收銀矮凳"><StaticBatch plain>
        <group position={at} rotation-y={yaw}><group position={TILL_STOOL} rotation-y={TILL_STOOL_YAW} scale={PEOPLE_SCALE}><TillStoolModel which="Low" /></group></group>
      </StaticBatch>
        {/* (its seat's mark, as the chair's: the owner's, put at the till with a cashier on (item 1103, staff/Boss.tsx); facing as it does) */}
        <group position={at} rotation-y={yaw}><group name="helper-seat" position={[TILL_STOOL[0], STOOL_SEAT * PEOPLE_SCALE, TILL_STOOL[2]]} rotation-y={TILL_STOOL_YAW} /></group>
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
      {/* the receipt printer, its slip curling out (blender/tilldesk.py), on the desk mat */}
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
      {/* the walnut stand the reader, the printer, the pens and the tablet stand on (blender/tilldesk.py); its drawers open with a click (not batched) */}
      <group position={[-0.21, top, -0.005]}>
        <TillMatLive editing={() => getEdit().on}
          tip={(open) => lang === 'ja' ? tipOver('引き出し', open ? 'クリックで閉める' : 'クリックで開ける') : tipOver('抽屜', open ? '點一下關上' : '點一下拉開')} />
      </group>
      </group>
      </Movable>
      <Movable id="till-ingot" label="元寶"><StaticBatch plain>
      <group position={at} rotation-y={yaw}>
      {/* a gold ingot (元寶) on its red stand, for wealth, between the bell and the cat (blender/tilldesk.py) */}
      <group position={[-0.3, top, -0.34]} rotation-y={0.3} scale={1.5}><TillDeskPiece name="TillIngot" /></group>
      </group>
      </StaticBatch></Movable>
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
      <Movable id="till-ipad" label="平板（iPad）">
      <group position={at} rotation-y={yaw}>
        {/* the order tablet, an iPad on a folding stand, at the cashier's right hand, its screen toward the cashier, leaning back a little */}
        <group position={[0.5, top, 0.1]}>
          {/* (the model from blender/ipad.py: the tablet, its screen the order screen, on its folding stand; not batched: its screen is touched) */}
          <IpadModel lang={lang} />
        </group>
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
 * whoever's sat at it, the coin cups and the near half of the notes' compartments out from under the case */
const REG_SC = 1.15
const REG_AT = { x: 0.07, z: 0.058 }, DRAWER_OUT = 0.25
/**
 * The insert's layout (blender/register.py's RegInsert), in the register's own units, in the drawer's frame: the middles of the notes'
 * compartments along the back (the 2000 one holds coin rolls) and of the six coin cups along the front, their floors' heights, the cups'
 * floors' slope, and how many coins lie in each. The money in them is drawn at the till's own scale (1 / REG_SC). When the register was
 * brought down from 1.4 times its model's size these stayed in the old, 1.4 times larger units: the outer cups' coins lay outside the drawer
 * on either side and the 10000s stuck out over it (the owner: "the till's burst")
 */
const NOTE_X: Record<Note, number> = { 10000: 0.1253, 5000: 0.0418, 1000: -0.1253 }
const NOTE_Z = 0.067, NOTE_Y = 0.021
const COIN_CUPS: [CoinKind, number, number][] = [[500, 0.1392, 14], [100, 0.0835, 24], [50, 0.0278, 15], [10, -0.0278, 26], [5, -0.0835, 11], [1, -0.1392, 18]]
const COIN_Z = -0.079, COIN_Y = 0.02, COIN_TILT = -0.12
/** a point in the insert (the drawer's frame), in the till's frame, with the drawer out as far as `open` (into `out`, or a new one) */
const insertToTill = (ix: number, iy: number, iz: number, top: number, open: number, out = new THREE.Vector3()) =>
  out.set(REG_AT.x - ix * REG_SC, top + iy * REG_SC, REG_AT.z - iz * REG_SC + DRAWER_OUT * open)
const smooth = (e0: number, e1: number, x: number) => THREE.MathUtils.smoothstep(x, e0, e1)
/** (item 1133) how far over the card reader's face a card's held (the world) */
// (item 1356: the note held out over the tray and the cashier's hands at the drawer (NOTE_HELD, DRAWER_LEFT, off TRAY_AT, the tray's old
// place before the register: the owner's since put it at the till's end, and the money was laid where it had been) went with the tray's way)
const CARD_UP = 0.05
const PAY_H = new THREE.Vector3()
/** (item 1382) the money in the customer's hand, put with their hand as their figure says where it is (bar's PAY_REACH.follow), in the same
 * frame: the note on its way down to the tray (`note`, how far it's let go of, 0..1; below 0 not in their hand) and their change on its way
 * up off it (`change`, how far it's taken up), the tray's places for each, and the register's frame; RegisterLive's frame sets them, before
 * their figure's (a customer's figure comes after the till's, and their hand's put in their own frame) */
const CUST_HELD = { note: -1, change: -1, noteTray: new THREE.Vector3(), changeTray: new THREE.Vector3(), tg: null as THREE.Object3D | null,
  cg: null as THREE.Object3D | null, root: null as THREE.Object3D | null }
const FOLLOW_H = new THREE.Vector3()
function followHand(hand: THREE.Vector3) {
  const h = CUST_HELD
  if (!h.root || (h.note < 0 && h.change < 0)) return
  h.root.worldToLocal(FOLLOW_H.copy(hand))
  if (h.note >= 0 && h.tg) {
    h.tg.position.lerpVectors(FOLLOW_H, h.noteTray, h.note)
    h.tg.position.y += Math.sin(Math.PI * h.note) * 0.03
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
 * PREP_ALONG and in toward her PREP_IN; her other hand meanwhile on the counter, off the patch to her left (clear of the stand with the printer,
 * from x -0.24 and z 0.225 in)
 */
const PREP_UNDER = 0.055, PREP_LIFT = 0.035, PREP_SLIDE = 0.03, PREP_OTHER_X = -0.09, PREP_OTHER_MIN = -0.13, PREP_APART = 0.075
const PREP_RIM = { coin: 0.039 * REG_SC, note: 0.05 * REG_SC }, PREP_FRONT_Y = 0.074, PREP_FRONT_IZ = -0.172, PREP_PUSH_IZ = -0.2525
const PREP_CLOTH = [0.16, 0.0075, 0.1] as const, PREP_GRIP = 0.022
const PREP_PATCH_X = [-0.03, 0.09, 0.21], PREP_PATCH_Z = 0.391, PREP_ALONG = 0.035, PREP_IN = 0.022, PREP_REST = new THREE.Vector3(-0.17, 0, 0.055)
const PREP_CLOTH_GEO = new RoundedBoxGeometry(PREP_CLOTH[0], PREP_CLOTH[1], PREP_CLOTH[2], 1, 0.002)
const PREP_CLOTH_MAT = new THREE.MeshToonMaterial({ color: '#3f78b5' })
if (typeof document !== 'undefined') { const g = new THREE.Group(); g.add(new THREE.Mesh(PREP_CLOTH_GEO, PREP_CLOTH_MAT)); warmLater(g) }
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
/** the height its money lies at (on the ribs of its floor, 3.6 mm up) and a note's thickness there (Cash's NoteStack) */
const TRAY_FLOOR = 0.0038, NOTE_THICK = 0.0024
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
const TURN_DRAWER = 0.5, LEAN_SOME = 0.06, LEAN_MORE = 0.32, LEAN_NEAR = 0.5, LEAN_FAR = 0.85, PAY_BOW = 0.14
/** where each piece of the change lies on the tray, its own frame (x along it): the notes along its length on the customer's side (+z, its
 * lettered edge, turned to them), the coins in a row or two of up to five beside them (or in its middle, with no notes) */
const changeNoteAt = (i: number): [number, number, number] => [0.004 * i, NOTE_THICK * i, 0.031]
function changeCoinAt(j: number, n: number, notes: boolean): [number, number, number] {
  const rows = n > 5 ? 2 : 1, first = Math.ceil(n / rows), row = j < first ? 0 : 1, inRow = row ? n - first : first, i = row ? j - first : j
  const z = notes ? (rows === 1 ? -0.03 : row ? -0.048 : -0.022) : rows === 1 ? 0 : row ? -0.016 : 0.016
  return [(i - (inRow - 1) / 2) * 0.03, 0, z]
}
/** (the payment by the tray now; the tray's frame in the till's and its turn (its place, its scale); when the customer's note's gone into the
 * drawer, and when the cashier's laid the change) */
const TRAY_NOW = newTrayNow()
const TRAY_M = new THREE.Matrix4(), TRAY_Q = new THREE.Quaternion(), TRAY_H = new THREE.Vector3(), TRAY_S = new THREE.Vector3()
const NOTE_END = TRAY_BEATS.find(([b]) => b === 'note')![2], CHANGE_END = TRAY_BEATS.find(([b]) => b === 'change')![2]
const TV_A = new THREE.Vector3(), TV_B = new THREE.Vector3(), TV_C = new THREE.Vector3(), TV_Q = new THREE.Vector3(), TV_R = new THREE.Vector3()
const TV_S = new THREE.Vector3()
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
  const change = useRef<THREE.Group>(null)
  // (in development: the note and the change as they go about, for item 1133's probe of whose hand they're in)
  if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __payMoney: { tender, change } })
  // (item 1382: the money in the customer's hand put with it as their figure puts it (followHand), till the till's gone)
  useEffect(() => {
    PAY_REACH.follow = followHand
    return () => {
      if (PAY_REACH.follow === followHand) PAY_REACH.follow = null
      CUST_HELD.note = CUST_HELD.change = -1
      CUST_HELD.tg = CUST_HELD.cg = CUST_HELD.root = null
    }
  }, [])
  const open = useRef(0)
  const vel = useRef(0)
  const innerShown = useRef<boolean | null>(null)
  const warmFrames = useRef(0)
  /** (whether the drawer was last sent out: it rings as it's let go) */
  const sentOut = useRef(false)
  const [pay, setPay] = useState<{ tender: Note[]; change: (Note | CoinKind)[] }>({ tender: [], change: [] })
  // (what's in the drawer, drawn: follows TILL_CASH as customers pay in and the owner takes out)
  const [inDrawer, setInDrawer] = useState(TILL_CASH.drawer)
  const drawerSeen = useRef(TILL_CASH.drawer)
  /** the owner takes a compartment's money: only with the drawer out, and it goes to the shop's cash */
  const takeCash = (e: { stopPropagation: () => void }, k: Denom) => {
    e.stopPropagation()
    if (getEdit().on || open.current < 0.5) return
    const r = takeOut(TILL_CASH.drawer, k)
    if (!r.amount) return
    TILL_CASH.drawer = r.drawer
    TILL_CASH.onTake?.(r.amount)
    beep('ok')
  }
  const cashTip = (k: Denom) => tipOver(
    tl(lang, `${k.toLocaleString()} 円${k >= 1000 ? '鈔' : '硬幣'}`, `${k.toLocaleString()} 円${k >= 1000 ? '札' : '玉'}`, `¥${k.toLocaleString()} ${k >= 1000 ? 'notes' : 'coins'}`),
    inDrawer[k] ? tl(lang, `點一下取出 ¥${(k * inDrawer[k]).toLocaleString()}，加進現金`, `クリックで ¥${(k * inDrawer[k]).toLocaleString()} を取り出す`, `Click to take ¥${(k * inDrawer[k]).toLocaleString()} into cash`)
      : tl(lang, '這格是空的', 'この仕切りは空', 'This one is empty'))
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
  /** (item 1133) the card reader on the till's desk (TillDesk's TillCardReader), found as it's first wanted */
  const reader = useRef<THREE.Object3D | null>(null)
  /** (item 1238) the register's NOSALE key the cashier opens it with before the doors open, found as it's first wanted; whether it's gone
   * down this time; the cloth she wipes the counter with */
  const prepKey = useRef<THREE.Object3D | null>(null)
  const prepKeyed = useRef(false)
  const prepCloth = useRef<THREE.Mesh>(null)
  /** (item 1356) the change tray's piece (TillDesk's TillTray), found as it's first wanted; the cashier's chair's mark (how she sits: the way
   * she's turned from) */
  const trayObj = useRef<THREE.Object3D | null>(null)
  const seatMark = useRef<THREE.Object3D | null>(null)
  useFrame((fr, delta) => {
    // (the drawer: out while a customer's paying, or when it's been clicked open, easing out and in)
    // (a spring: opening, the latch lets go and it shoots out, runs a little past where it stops and settles back; shutting, it's pushed home and
    // meets its stop with a small bounce)
    // (pointed at while shut, it comes out a hair, as if a finger's on it)
    // (item 1213: and while the owner's sat at it taking the night's money up (staff/Boss.tsx's TILL_COUNT): locked or not, it's his key)
    // (item 1238: and while the cashier's counting the day's change before the doors open (TILL_PREP))
    const prep = TILL_PREP.on && performance.now() - TILL_PREP.at < 250 ? prepAt(TILL_PREP.t, PREP_NOW) : null
    const want = Math.max(TILL_STATE.drawer, TILL_STATE.manual ? 1 : 0, TILL_COUNT.on ? 1 : 0, prep?.drawer ? 1 : 0, drawerHover.current ? 0.025 : 0)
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
    const key = `${TILL_STATE.tender}|${TILL_STATE.change}`
    if (paySeen.current !== key) {
      paySeen.current = key
      setPay({ tender: TILL_STATE.tender ? (changeOf(TILL_STATE.tender) as Note[]) : [], change: TILL_STATE.change ? changeOf(TILL_STATE.change) : [] })
    }
    const k = TILL_STATE.k
    // (the receipt: printed out of its window while the customer pays, torn off and gone as they take their change)
    const sl = slip.current
    if (sl && k >= 0) {
      sl.visible = TILL_STATE.slip && k >= 0.3 && k < 0.95
      if (sl.visible) { sl.scale.y = Math.max(0.01, smooth(0.3, 0.52, k) * REGISTER.printLen); sl.position.y = 0.2185 + smooth(0.88, 0.95, k) * 0.05 }
    } else if (sl) {
      // (a receipt printed by hand at the keys: fed out over a moment, left hanging till it's torn off, a click, or a while has passed)
      const t = REGISTER.printAt < 0 ? -1 : (performance.now() - REGISTER.printAt) / 1000
      if (t > 20) REGISTER.printAt = -1
      sl.visible = t >= 0 && t <= 20
      if (sl.visible) { sl.scale.y = Math.max(0.01, smooth(0, 0.3 + 0.4 * REGISTER.printLen, t) * REGISTER.printLen); sl.position.y = 0.2185 }
    }
    // (item 1356, the owner's 「如果有找零錢的話，記得員工要拿零錢盤並把錢放在上面給客人，以及與客人的互動」, and item 1382, his 「放在零錢盤上
    // 給彼此」: cash is paid by the change tray (TILL_STATE.tray) where it stands, as game/money/till's trayAt has it in the payment's own time:
    // the customer reaches over the partition and lays their note on it; the cashier's hand goes round the pen cup to it, takes the note into
    // the drawer, takes their change out and lays it on it; they take it up; their hands and hers, her turn and lean, their nod. (Item 1133's
    // had the note and the change laid where the tray had been, before the register; item 1356's first go slid the tray to her and back)
    const tg = tender.current, cg = change.current
    const payer = TILL_STATE.payer, root = tg?.parent
    let tn: TrayNow | null = null
    if (TILL_STATE.tray && payer >= 0 && k >= 0 && root && !getEdit().on) {
      if (!trayObj.current?.parent) trayObj.current = fr.scene.getObjectByName('TillTray') ?? null
      if (trayObj.current) tn = trayAt(k, TRAY_NOW)
    }
    if (tn) {
      trayFrames(root!, trayObj.current!)
      // (the customer's hand: over the tray's middle with their note, or for their change; up over the partition on its way out to it and
      // back (`lift`))
      onTray(0, tn.grip === 'note' ? NOTE_HAND : CHANGE_HAND, 0, PAYER_AT)
      if (tn.lift > 0) PAYER_AT.y += Math.max(0, top + PAYER_LIFT - PAYER_AT.y) * tn.lift
      // (the cashier's: her other hand where it is as she sits idle (OTHER_REST); her working hand by her, ready, where what it's at doesn't
      // take it)
      CASH_B.set(OTHER_REST[0], top + OTHER_REST[1], OTHER_REST[2])
      CASH_A.set(WAY_READY[0], top + WAY_READY[1], WAY_READY[2])
    }
    // (her working hand: round to the tray along her way (WAY_*), the note taken up off it, carried back round and down into its place in the
    // drawer and let go of in it; the change taken up out of its cup (or its note's compartment), carried round to the tray, laid on it, and
    // back round to by her (NOTE_STEPS, CHANGE_STEPS); the money under it while it's in it)
    let held: 'note' | 'change' | null = null, noteIn = -1, layT = 1
    const nTender = Math.max(1, pay.tender.length), tenderH = NOTE_THICK * nTender
    if (tn?.work) {
      const t = tn.workT
      // (the note's place in the drawer, and the hand on the compartment's walls over it)
      // (item 1410: the drawer's places taken with it out, as it is by the time her hand's down in it: taken as far out as it was, her hand
      // set off for where the note's place is with it shut, 0.9 cm into the front of the keys as it sprang open, tests/e2e/_tray1382.mjs)
      insertToTill(NOTE_X[pay.tender[0] ?? 1000], NOTE_Y + 0.011, NOTE_Z, top, 1, TV_R)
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
        const S = CHANGE_STEPS, mid = (S.reach + S.pick) / 2, first = pay.change[0]
        // (over the tray where the change is laid; up off the note's place in the drawer)
        onTray(0, TRAY_FLOOR + CHANGE_PILE + PREP_UNDER + WORK_LIFT, 0, TV_C)
        TV_B.set(TV_R.x, slotHand + WORK_LIFT, TV_R.z + SLOT_IN)
        // (given exactly: nothing to lay, the hand back by her from the drawer)
        if (first === undefined) CASH_A.lerpVectors(TV_B, CASH_A, smooth(0, 0.4, t))
        else {
          const cup = isNote(first) ? undefined : COIN_CUPS.find(([c]) => c === first)
          if (cup) insertToTill(cup[1], 0, COIN_Z, top, 1, TV_Q).setY(top + PREP_RIM.coin + PREP_UNDER)
          else { insertToTill(NOTE_X[first as Note], 0, NOTE_Z, top, 1, TV_Q).setY(slotHand); TV_Q.z += SLOT_IN }
          if (t < S.reach) CASH_A.copy(TV_B).lerp(TV_A.copy(TV_Q).setY(TV_Q.y + WORK_LIFT), smooth(0, S.reach, t))
          else if (t < mid) CASH_A.copy(TV_Q).setY(TV_Q.y + WORK_LIFT * (1 - smooth(S.reach, mid, t)))
          else if (t < S.pick) { CASH_A.copy(TV_Q).setY(TV_Q.y + WORK_LIFT * smooth(mid, S.pick, t)); held = 'change'; layT = 0 }
          else if (t < S.carried) {
            WAY_PTS[0].copy(TV_Q).setY(TV_Q.y + WORK_LIFT)
            WAY_PTS[1].set(WAY_X, top + WAY_Y, WAY_NEAR_Z)
            WAY_PTS[2].set(WAY_X, top + WAY_Y, WAY_FAR_Z)
            WAY_PTS[3].copy(TV_C)
            alongWay(4, (t - S.pick) / (S.carried - S.pick), CASH_A)
            held = 'change'
            layT = 0
          } else if (t < S.laid) { layT = smooth(S.carried, S.laid, t); CASH_A.copy(TV_C).setY(TV_C.y - WORK_LIFT * layT); held = 'change' }
          else {
            // (back round to by her, ready)
            WAY_PTS[0].copy(TV_C)
            WAY_PTS[1].set(WAY_X, top + WAY_Y, WAY_FAR_Z)
            WAY_PTS[2].set(WAY_X, top + WAY_Y, WAY_NEAR_Z)
            WAY_PTS[3].copy(CASH_A)
            alongWay(4, (t - S.laid) / (1 - S.laid), CASH_A)
          }
        }
      }
    }
    // (the note: in the customer's hand as it comes out to the tray (their figure saying where the hand is, or where it's sent), let go of down
    // onto the tray's middle, there till the cashier takes it up, in her hand round to the drawer and into its place in it; gone once it's in)
    CUST_HELD.note = -1
    CUST_HELD.change = -1
    CUST_HELD.tg = tg
    CUST_HELD.cg = cg
    CUST_HELD.root = root ?? null
    if (tg) {
      tg.visible = !!tn && k >= 0.33 && (tn.work === 'note' || (tn.work === null && k < NOTE_END))
      if (tg.visible && tn) {
        onTray(0, TRAY_FLOOR, 0, TV_S)
        MONEY_Q.setFromAxisAngle(UP, 0.1).premultiply(TRAY_Q)
        SLOT_Q.setFromAxisAngle(UP, Math.PI / 2)
        tg.quaternion.copy(MONEY_Q)
        if (k < 0.46) {
          const drop = smooth(0.4, 0.46, k)
          tg.position.lerpVectors(handNow() ? root!.worldToLocal(PAY_H.copy(PAY_REACH.hand)) : PAYER_AT, TV_S, drop)
          tg.position.y += Math.sin(Math.PI * drop) * 0.03
          if (handNow()) { CUST_HELD.note = drop; CUST_HELD.noteTray.copy(TV_S) }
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
      cg.visible = !!tn && pay.change.length > 0 && (held === 'change' || (tn.work === 'change' && tn.workT >= CHANGE_STEPS.laid) || k >= CHANGE_END)
        && !(tn.taken >= 1 && tn.reach < 0.98)
      if (cg.visible && tn) {
        cg.quaternion.copy(TRAY_Q)
        if (held === 'change') {
          cg.position.copy(CASH_A).setY(CASH_A.y - PREP_UNDER - CHANGE_PILE)
          cg.scale.setScalar(CHANGE_HELD + (1 - CHANGE_HELD) * layT)
        } else {
          onTray(0, TRAY_FLOOR, 0, cg.position)
          if (tn.taken > 0) {
            if (handNow()) { CUST_HELD.change = tn.taken; CUST_HELD.changeTray.copy(cg.position) }
            cg.position.lerp(handNow() ? root!.worldToLocal(PAY_H.copy(PAY_REACH.hand)) : PAYER_AT, tn.taken)
            cg.position.y += Math.sin(Math.PI * tn.taken) * 0.02
          }
          cg.scale.setScalar(1 - (1 - CHANGE_HELD) * tn.taken)
        }
      }
    }
    // (item 1133, the owner's 「角色間行為避免僵硬」: the money changes hands, no money going from one to the other by itself. By the tray, the
    // customer's hand where trayAt has it (not out a second time when there's no change to take); a card held out to the reader while it's paid
    // (payHands))
    let reach = 0
    if (tn) {
      reach = tn.grip === 'change' && TILL_STATE.change <= 0 ? 0 : tn.reach
      if (reach > 0) root!.localToWorld(PAY_REACH.at.copy(PAYER_AT))
    } else {
      const ph = payHands(payer >= 0 && root && TILL_STATE.card ? k : -1, true)
      reach = ph.reach
      if (ph.with === 'card') {
        if (!reader.current?.parent) reader.current = fr.scene.getObjectByName('TillCardReader') ?? null
        if (reader.current) { reader.current.getWorldPosition(PAY_REACH.at); PAY_REACH.at.y += CARD_UP } else reach = 0
      }
    }
    if (reach > 0) { PAY_REACH.id = payer; PAY_REACH.k = reach } else if (PAY_REACH.id >= 0) { PAY_REACH.id = -1; PAY_REACH.k = 0 }
    PAY_REACH.nod = tn ? tn.nod : 0
    PAY_REACH.nodId = tn && tn.nod > 0 ? payer : -1
    // (the cashier's hands while she's at it: her working hand where it's at, her other where it is idle; turned from how she sits round
    // to between the tray and the drawer, and leant out after her working hand as far as it's out from her chair, while she's at it
    // (`engaged`); sat back once it's back, and a little bow with the customer's thanks)
    PAY_HANDS.on = !!tn && tn.hands
    if (PAY_HANDS.on) { root!.localToWorld(PAY_HANDS.right.copy(CASH_A)); root!.localToWorld(PAY_HANDS.left.copy(CASH_B)) }
    let payTurn = 0, payLean = 0
    if (tn && tn.engaged > 0) {
      if (!seatMark.current?.parent) seatMark.current = fr.scene.getObjectByName('cashier-seat') ?? null
      const sm = seatMark.current
      if (sm) {
        root!.worldToLocal(SEAT_P.copy(sm.getWorldPosition(SEAT_W)))
        root!.worldToLocal(SEAT_F.set(0, 0, -1).transformDirection(sm.matrixWorld).add(SEAT_W)).sub(SEAT_P)
        // (item 1382: turned to between the tray and the drawer all the while she's at it, not after her working hand as it goes: turned only
        // as she sets to and as she sits back, her hand ready by her. StaffFigure puts her hands where they're sent with her turned as she
        // was, before roasting/crewWalk turns her on in the frame; turned after her hand as it went, it was thrown 4 to 14 cm across its way,
        // into the register's side in the gap by the pen cup, tests/e2e/_tray1382.mjs)
        onTray(0, 0, 0, TURN_AT)
        TV_A.lerpVectors(TURN_AT, insertToTill(NOTE_X[1000], 0, NOTE_Z, top, 1, TV_B), TURN_DRAWER).sub(SEAT_P)
        payTurn = Math.atan2(SEAT_F.z * TV_A.x - SEAT_F.x * TV_A.z, SEAT_F.x * TV_A.x + SEAT_F.z * TV_A.z) * tn.engaged
        payLean = (LEAN_SOME + LEAN_MORE * smooth(LEAN_NEAR, LEAN_FAR, Math.hypot(CASH_A.x - SEAT_P.x, CASH_A.z - SEAT_P.z))) * tn.engaged
      }
    }
    PAY_HANDS.turn = payTurn
    PAY_HANDS.lean = payLean + (tn ? Math.sin(Math.PI * tn.bow) * PAY_BOW : 0)
    // (item 1213: the owner at the drawer after closing: where his hand goes for the compartment or cup he's at, with the drawer as far out
    // as it is (its money a little over the insert's floor, as the cashier's), where his bag's held and where the notes are counted, the world's)
    if (TILL_COUNT.on && root) {
      const ck = TILL_COUNT.k
      const cup = ck > 0 && ck < 1000 ? COIN_CUPS.find(([c]) => c === ck) : undefined
      const v = ck >= 1000 ? insertToTill(NOTE_X[ck as Note] ?? 0, NOTE_Y + 0.011, NOTE_Z, top, open.current)
        : cup ? insertToTill(cup[1], COIN_Y + 0.007, COIN_Z, top, open.current) : null
      if (v && ck >= 1000) v.z += BUNDLE_NEAR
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
        const k = prep.k, cup = k > 0 && k < 1000 ? COIN_CUPS.find(([c]) => c === k) : undefined
        if (k >= 1000) insertToTill(NOTE_X[k as Note] ?? 0, 0, NOTE_Z, top, open.current, PREP_V)
        else insertToTill(cup?.[1] ?? 0, 0, COIN_Z, top, open.current, PREP_V)
        PREP_V.y = top + (k >= 1000 ? PREP_RIM.note : PREP_RIM.coin) + PREP_UNDER + (prep.act === 'move' ? PREP_LIFT : (1 - prep.down) * PREP_LIFT * 0.6)
        if (prep.act === 'count' && k < 1000) PREP_V.z += (prep.slide - 0.5) * PREP_SLIDE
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
    } else if (cl?.visible) cl.visible = false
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
  const coinList = pay.change.filter((v): v is CoinKind => !isNote(v))
  const noteList = pay.change.filter((v): v is Note => isNote(v))
  return (
    <group position={at} rotation-y={yaw}>
      {/* (the note the customer lays down: on the coin tray's dish) */}
      <group ref={tender} visible={false}>
        {pay.tender.map((v, i) => <NoteStack key={i} kind={v} n={1} position={[i * 0.006, i * NOTE_THICK, i * 0.006]} rotation-y={0.07 * i} />)}
      </group>
      {/* (item 1238: the cashier's cloth, out as she wipes the counter before the doors open) */}
      <mesh ref={prepCloth} name="till-prep-cloth" geometry={PREP_CLOTH_GEO} material={PREP_CLOTH_MAT} visible={false} raycast={NO_RAY} />
      {/* (the change on the tray (item 1356: laid out in the tray's own frame, its group turned as the tray is): the notes along it, the coins
          in a row or two beside them) */}
      <group ref={change} visible={false}>
        {noteList.map((v, i) => <NoteStack key={`n${i}`} kind={v} n={1} position={changeNoteAt(i)} rotation-y={i % 2 ? -0.05 : 0.05} />)}
        {coinList.map((v, j) => <CoinStack key={`c${j}`} kind={v} n={1} position={changeCoinAt(j, coinList.length, noteList.length > 0)} />)}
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
            {/* the money in the insert (the insert itself is the model's): the notes face up in their compartments under the weights, a stray one
                askew on top; the coins heaped loose in their cups, on their floors' slope */}
            {/* (as many as there are, a stack's worth at most; clicked, the owner takes them) */}
            {(Object.keys(NOTE_X).map(Number) as Note[]).map((kind, i) => {
              const n = Math.min(inDrawer[kind], 12)
              return (
                <group key={kind} position={[NOTE_X[kind], NOTE_Y, NOTE_Z]} onClick={(e) => takeCash(e, kind)} {...cashTip(kind)}>
                  <group scale={1 / REG_SC}>
                    {n > 1 && <NoteStack kind={kind} n={n - 1} rotation-y={Math.PI / 2 + (i - 1) * 0.012} />}
                    {n > 0 && <NoteStack kind={kind} n={1} position={[0.002 * (i - 1), 0.0012 * (n - 1) + 0.001, -0.004]} rotation-y={Math.PI / 2 + 0.05 - i * 0.03} />}
                  </group>
                  {/* (a touch area over the compartment, so even an empty one can be pointed at) */}
                  <mesh visible={false} position-y={0.007}><boxGeometry args={[0.072, 0.021, 0.114]} /></mesh>
                </group>
              )
            })}
            {COIN_CUPS.map(([kind, x]) => (
              <group key={kind} position={[x, COIN_Y, COIN_Z]} rotation-x={COIN_TILT} onClick={(e) => takeCash(e, kind)} {...cashTip(kind)}>
                {inDrawer[kind] > 0 && <CoinPile kind={kind} n={Math.min(inDrawer[kind], 40)} w={0.04 * REG_SC} d={0.11 * REG_SC} seed={kind} scale={1 / REG_SC} />}
                <mesh visible={false} position-y={0.006}><boxGeometry args={[0.044, 0.014, 0.12]} /></mesh>
              </group>
            ))}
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
