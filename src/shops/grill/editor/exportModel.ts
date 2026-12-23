// Developer mode's export (item 1799, the owner's 「幫我追加一項功能，在開發者模式下可以 export」「export 3D 模型」): what's chosen (a piece, a
// group, all those picked), the figure on the character viewer's stand, or the whole shop, saved as one .glb by the browser. The making of it
// (scene/render/exportGlb, the pictures, three's writer) is fetched only when something's exported.
import * as THREE from 'three'
import { leavesOf, ROOM_TURN } from '@/game/system/editGroups'
import type { ExportPart } from '@/scene/render/exportGlb'
import { FIGURES } from '@/shops/grill/bar'
import { editWords, getEdit, nameOf, toast } from '@/shops/grill/edit'
import { STAFF_SCALE } from '@/shops/grill/guestbar/fixedSizes'
import { PIECE_GROUPS } from './Movable'

type View = { scene: THREE.Scene; gl: THREE.WebGLRenderer }
let shop: View | null = null
let stand: (View & { figure: () => THREE.Object3D | null }) | null = null
/** the shop's own view, for what's exported out of it (SceneTally hands it over); undone by what it gives back */
export function setExportShop(v: View) { shop = v; return () => { if (shop === v) shop = null } }
/** the character viewer's, and the figure on its stand */
export function setExportStand(v: View & { figure: () => THREE.Object3D | null }) { stand = v; return () => { if (stand === v) stand = null } }

const DEG = Math.PI / 180
/** a figure of its own height in the shop (its own frame's; fixedSizes: a figure 0.97 tall at STAFF_SCALE and the shop's own scale of 2) */
const FIGURE_SIZE = STAFF_SCALE * 2
const isCam = (id: string) => id.startsWith('viewcam-')
const isPiece = (o: THREE.Object3D) => typeof o.userData.editId === 'string'
/** the room square to the file's axes */
const roomFrame = () => new THREE.Matrix4().makeRotationY(-ROOM_TURN * DEG)
/** a piece square to them as it was made, however it's turned in the room */
function ownFrame(o: THREE.Object3D) {
  o.updateWorldMatrix(true, false)
  const q = new THREE.Quaternion()
  o.matrixWorld.decompose(new THREE.Vector3(), q, new THREE.Vector3())
  return new THREE.Matrix4().makeRotationFromQuaternion(q.invert())
}

/** what's chosen now saved; nothing chosen, the whole shop */
export function exportNow() { return getEdit().selected || getEdit().picked.length ? exportSelected() : exportShop() }

export async function exportSelected() {
  const s = getEdit(), T = editWords()
  const chosen = [...new Set([s.selected, ...s.picked].filter((x): x is string => !!x))]
  const ids = [...new Set(chosen.flatMap((id) => leavesOf(s.groups, id)))].filter((id) => !isCam(id) && PIECE_GROUPS.get(id)?.size)
  if (!shop || !ids.length) { toast(chosen.length ? T.exportCam : T.exportNone, 'warn'); return }
  // (a piece on another that's chosen as well is a thing of its own; one that isn't goes with what it's on, as it does when that's moved)
  const mine = new Set(ids)
  const parts = ids.map((id): ExportPart => ({ name: nameOf(id), roots: PIECE_GROUPS.get(id)!, apart: (o) => isPiece(o) && mine.has(o.userData.editId as string) }))
  const name = chosen.length === 1 ? nameOf(chosen[0]) : T.exportMany(nameOf(chosen[0]), ids.length)
  await save(name, parts, shop, ids.length === 1 ? ownFrame([...PIECE_GROUPS.get(ids[0])!][0]) : roomFrame(), true, false)
}

/** the whole shop as it stands, each piece a thing of its own, less those hidden by hand and less its people (they come and go: each can be
 * saved from the character viewer) */
export async function exportShop() {
  if (!shop) return
  const T = editWords(), people = new Set<THREE.Object3D>(FIGURES.keys())
  const apart = (o: THREE.Object3D) => isPiece(o) || people.has(o)
  const parts: ExportPart[] = [{ name: T.exportBuilding, roots: [shop.scene], apart }]
  for (const [id, roots] of PIECE_GROUPS) if (!isCam(id)) parts.push({ name: nameOf(id), roots, apart })
  await save(T.exportWhole, parts, shop, roomFrame(), false, true)
}

/** the figure on the character viewer's stand, as it's posed this moment, stood facing the front, as tall as it is in the shop (`size`: how much bigger
 * its own frame is there; an animal's, the shop's own scale) */
export async function exportFigure(name: string, size = FIGURE_SIZE) {
  const o = stand?.figure()
  if (!stand || !o) { toast(editWords().exportNoFigure, 'warn'); return }
  o.updateWorldMatrix(true, false)
  const frame = new THREE.Matrix4().makeScale(size, size, size).multiply(o.matrixWorld.clone().invert())
  await save(name, [{ name, roots: [o] }], stand, frame, true, false)
}

let busy = false
async function save(name: string, parts: ExportPart[], view: View, frame: THREE.Matrix4, onFoot: boolean, small: boolean) {
  const T = editWords()
  if (busy) { toast(T.exportBusy, 'warn'); return }
  busy = true
  toast(T.exporting(name), 'edit')
  try {
    const [{ buildExport, glbName }, { exportPictures }, { GLTFExporter }] = await Promise.all([
      import('@/scene/render/exportGlb'), import('@/scene/render/exportPictures'), import('three/examples/jsm/exporters/GLTFExporter.js')])
    // (the page kept going: let go of every few hundredths of a second, how far it's got said every second and a half)
    let rested = performance.now(), said = rested
    const breathe = async (done: number, of: number) => {
      const now = performance.now()
      if (now - said > 1500) { said = now; toast(T.exportingAt(name, Math.round((100 * done) / of)), 'edit') }
      if (now - rested < 24) return
      await new Promise((r) => window.setTimeout(r))
      rested = performance.now()
    }
    const made = await buildExport(parts, { pictures: exportPictures(view.gl, small), frame, stand: onFoot, breathe,
      uniforms: (m) => (view.gl.properties.get(m) as { uniforms?: Record<string, { value: unknown }> }).uniforms })
    if (!made.meshes) { toast(T.exportEmpty(name), 'warn'); return }
    made.scene.name = name
    if (parts.length > 1) toast(T.exportWriting(name), 'edit')
    await new Promise((r) => window.setTimeout(r))
    const glb = (await new GLTFExporter().parseAsync(made.scene, { binary: true, trs: true, onlyVisible: false })) as ArrayBuffer
    made.scene.traverse((o) => { (o as THREE.Mesh).geometry?.dispose() })
    const file = glbName(`火鉢-${name}`)
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([glb], { type: 'model/gltf-binary' }))
    a.download = file
    a.click()
    window.setTimeout(() => URL.revokeObjectURL(a.href), 60_000)
    toast(T.exported(file, made.tris, glb.byteLength / 1048576) + (made.lost ? T.exportLost(made.lost) : ''), 'edit', 6000)
  } catch (e) {
    console.error('export', e)
    toast(T.exportFail(e instanceof Error ? e.message : String(e)), 'warn', 6000)
  } finally { busy = false }
}
