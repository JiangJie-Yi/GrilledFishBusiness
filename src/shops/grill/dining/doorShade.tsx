// (item 2026, the owner's 「老闆下來前門就開了，很不合邏輯，請製作開門的動作」) Someone behind a door that's still shut, seen on its washi before their hand's on it: the lamp behind them throws their shadow on
// the paper, big, soft and faint as they come down the stair to it (out of the bathroom), smaller and darker up to it (game/world/doorHands' shadeOf); still where they are as the leaf's drawn off from
// before them. One soft picture, painted once; a pane before each door's paper, behind its grid, drawn only with someone there.
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { shadeOf, type DoorId } from '@/game/world/doorHands'
import { behindDoor } from '@/shops/grill/staff/doorRun'
import { skyNow } from './ambient'
import { canvasTex } from './base'

/** the picture: how wide and high, how far up from their feet its foot is, the middle of their head (the shop's measure: a fifth bigger than they are at the least, the lamp right behind them) */
const PIC = { w: 0.86, h: 1, foot: 0.2, head: 0.77 }
const SHADE = canvasTex(110, 128, (g) => {
  const k = 128 / PIC.h, x = 55, y = (up: number) => 128 - (up - PIC.foot) * k
  g.clearRect(0, 0, 110, 128)
  g.filter = 'blur(5px)'
  g.fillStyle = '#2b1b10'
  g.beginPath()
  g.ellipse(x, y(PIC.head), 0.19 * k, 0.2 * k, 0, 0, Math.PI * 2)
  // (their shoulders, and on down past its foot: held on down the paper from there)
  g.moveTo(x - 0.09 * k, y(0.62)); g.quadraticCurveTo(x - 0.22 * k, y(0.6), x - 0.235 * k, y(0.47)); g.lineTo(x - 0.25 * k, y(0)); g.lineTo(x + 0.25 * k, y(0)); g.lineTo(x + 0.235 * k, y(0.47)); g.quadraticCurveTo(x + 0.22 * k, y(0.6), x + 0.09 * k, y(0.62))
  g.fill()
  g.filter = 'none'
})
// (no smaller ones of it: its clear edge held all round it)
if (SHADE) { SHADE.generateMipmaps = false; SHADE.minFilter = THREE.LinearFilter }

const AT = new THREE.Vector3(), NOW = { dark: 0, big: 1 }
/** on a door's leaf, in the frame it slides in: its paper `wide` along the wall, from `foot` to `top` up it, `out` out of the wall */
export function DoorShade({ door, wide, foot, top, out }: { door: DoorId; wide: number; foot: number; top: number; out: number }) {
  const mesh = useRef<THREE.Mesh>(null)
  const pane = useMemo(() => new THREE.PlaneGeometry(wide, top - foot), [wide, foot, top])
  const look = useMemo(() => new THREE.MeshBasicMaterial({ name: 'DoorShade', map: SHADE ?? undefined, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }), [])
  useEffect(() => () => pane.dispose(), [pane])
  useEffect(() => () => look.dispose(), [look])
  useFrame((_, dt) => {
    const m = mesh.current
    if (!m) return
    const by = behindDoor(door, m, AT)
    shadeOf(by ? -AT.z : Infinity, NOW)
    const sky = skyNow(), want = NOW.dark * (sky === 'night' ? 0.62 : sky === 'dusk' ? 0.52 : 0.42)
    look.opacity += (want - look.opacity) * Math.min(1, dt * 7)
    m.visible = look.opacity > 0.004
    if (!m.visible || !by) return
    // (the picture laid over them: its four corners, as far off them as the pane's are)
    const p = pane.attributes.position, uv = pane.attributes.uv, w = PIC.w * NOW.big, h = PIC.h * NOW.big, head = (PIC.head - PIC.foot) / PIC.h
    for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + (p.getX(i) - AT.x) / w, head + (p.getY(i) - AT.y - PIC.head) / h)
    uv.needsUpdate = true
  })
  return <mesh ref={mesh} name="door-shade" position={[-out, (foot + top) / 2, 0]} rotation-y={-Math.PI / 2} geometry={pane} material={look} visible={false} raycast={() => {}} />
}
