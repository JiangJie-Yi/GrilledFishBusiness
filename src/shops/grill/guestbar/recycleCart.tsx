// The recycling bins before the shop (item 1114, the owner's 「請用 trash_can.glb 取代掉  外面的垃圾桶」: his own model, four wheelie bins in
// a row (grey, black, blue, green; Sketchfab's, public/models/trash_can.glb, its pictures made JPEG by blender/shrink_textures.py), for item
// 853's cart (子母回收車, 「這邊增加子母回收車」, blender/recyclecart.py: a steel cart on casters, three small bins on it) on the front gravel's
// end at the building's corner under the sake): three of them side by side there, each by what goes in as the cart's were (PET bottles blue,
// cans yellow (the grey one's picture coloured), glass bottles green), its label on its front: the cart's own three, cut from its picture.
// Not to be clicked: pointed at, they're named
import { useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { inkModel } from '@/scene/render/inkHull'
import { nameOver } from '@/shops/grill/bar'

const URL = import.meta.env.BASE_URL + 'models/trash_can.glb'
/** (the cart that was, for its labels' picture: the bins' material's, three columns, a bin's each) */
const CART_URL = import.meta.env.BASE_URL + 'models/recyclecart.glb'
useGLTF.preload(URL)
useGLTF.preload(CART_URL)

/** the bins left to right as one faces them: which of the model's, how its picture's coloured (linear; none: as made), which of the cart's
 * labels on its front, and how far along from its middle (its own mark drawn a little to one side on the green one) */
const BINS: { node: string; tint: [number, number, number] | null; label: number; dx: number }[] = [
  { node: 'TrashCan_Blue', tint: null, label: 0, dx: 0 },
  { node: 'TrashCan_Grey', tint: [3.4, 2.15, 0.16], label: 1, dx: 0 },
  { node: 'TrashCan_Green', tint: null, label: 2, dx: -0.008 },
]
/** a bin (the model's own, made in centimetres: metres here): across, front to back (its lid's hinge and handle at the back), tall; and
 * between two of them */
const BIN_W = 0.59, BIN_D = 0.608, BIN_GAP = 0.05
/** a label on a bin's front (metres, the cart's card's shape: 0.156 by 0.27 it was, on a bin half the size): across, how high its middle:
 * over the model's own mark on the front's upper panel, its word (RECYCLE) left whole under it (over both, the word's ends stood out either
 * side of it) */
const LABEL_W = 0.148, LABEL_H = 0.256, LABEL_Y = 0.866
/** the cart's label in its picture, bin k's (its column k of three, 341 px; the card on its front's flat, 0.022 to 0.178 across of 0.2, and
 * 0.2 to 0.47 up of 0.56 (blender/recyclecart.py's KINDS, FRONT_R, the card's cl, cr, cb, ct); as glTF's pictures are read, from the top) */
/** (scratch: a ray in at a bin's front) */
const FRONT_RAY = new THREE.Raycaster(), FRONT_FROM = new THREE.Vector3(), FRONT_IN = new THREE.Vector3(0, 0, -1)
const labelUV = (k: number) => ({ u0: (k * 341 + 37.5) / 1024, u1: (k * 341 + 303.5) / 1024, top: 1 - (256 + (0.47 / 0.56) * 512) / 1024, bottom: 1 - (256 + (0.2 / 0.56) * 512) / 1024 })

/** the row's size (made in metres, its foot's middle at its origin, its fronts toward +z): how far it reaches each way along x and z, and
 * the metre's length in the floor's frame it stands in (a wheelie bin 1.13 tall, two thirds of a person: as tall as the cart's handle was,
 * by the sake's barrels) */
export const RECYCLE_CART = { x: [-(1.5 * BIN_W + BIN_GAP), 1.5 * BIN_W + BIN_GAP], z: [-BIN_D / 2, BIN_D / 2], scale: 0.52 }

/** the bins, standing (the row's foot's middle at the origin, their fronts toward +z): pointed at, they say what they are */
export function RecycleCart() {
  const gltf = useGLTF(URL) as unknown as { scene: THREE.Group }
  const cart = useGLTF(CART_URL) as unknown as { scene: THREE.Group }
  const obj = useMemo(() => {
    const out = new THREE.Group()
    out.name = 'RecycleBins'
    gltf.scene.updateMatrixWorld(true)
    let pic: THREE.Texture | null = null
    cart.scene.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (!pic && m?.name === 'RecycleBins' && m.map) pic = m.map })
    const labels: THREE.BufferGeometry[] = []
    BINS.forEach((b, i) => {
      let src: THREE.Mesh | null = null
      gltf.scene.getObjectByName(b.node)?.traverse((o) => { if (!src && (o as THREE.Mesh).isMesh) src = o as THREE.Mesh })
      if (!src) return
      const m = src as THREE.Mesh
      // (its own shape where it stands in the model, its foot's middle to the origin, in metres, turned so its front (the model's -x) is +z;
      // then along the row to its place)
      const geo = m.geometry.clone().applyMatrix4(m.matrixWorld)
      geo.computeBoundingBox()
      const bb = geo.boundingBox!
      geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2).scale(0.01, 0.01, 0.01).rotateY(Math.PI / 2)
      const x = (i - 1) * (BIN_W + BIN_GAP)
      geo.translate(x, 0, 0)
      const made = m.material as THREE.MeshStandardMaterial
      const mat = new THREE.MeshToonMaterial({ map: made.map ?? null, normalMap: made.normalMap ?? null, color: '#ffffff' })
      if (b.tint) mat.color.setRGB(...b.tint)
      mat.name = `RecycleBin${i}`
      const bin = new THREE.Mesh(geo, mat)
      bin.name = `RecycleBin${i}`
      bin.castShadow = true
      bin.receiveShadow = true
      out.add(bin)
      // (its label on its front, as the front leans there: where the front is at the label's foot and its top, found by a ray in from before it
      // at its middle (the front's a few large faces: no points of its own there), a few millimetres off it)
      const y0 = LABEL_Y - LABEL_H / 2, y1 = LABEL_Y + LABEL_H / 2
      bin.updateMatrixWorld(true)
      const frontAt = (y: number) => { FRONT_RAY.set(FRONT_FROM.set(x + b.dx, y, 2), FRONT_IN); return FRONT_RAY.intersectObject(bin, false)[0]?.point.z }
      const zLow = frontAt(y0), zHigh = frontAt(y1), zMid = frontAt(LABEL_Y)
      if (zLow === undefined || zHigh === undefined || zMid === undefined) return
      const uv = labelUV(b.label)
      const card = new THREE.PlaneGeometry(LABEL_W, LABEL_H)
      const u = card.attributes.uv
      for (let k = 0; k < u.count; k++) u.setXY(k, u.getX(k) < 0.5 ? uv.u0 : uv.u1, u.getY(k) > 0.5 ? uv.top : uv.bottom)
      card.rotateX(-Math.atan2(zHigh - zLow, y1 - y0))
      // (and out as far again as the front bulges out at its middle past the line between its foot and top)
      card.translate(x + b.dx, LABEL_Y, (zLow + zHigh) / 2 + Math.max(0, zMid - (zLow + zHigh) / 2) + 0.005)
      labels.push(card)
    })
    if (labels.length && pic) {
      const geo = labels.length === 1 ? labels[0] : (() => {
        // (the three one shape: one draw)
        const g = new THREE.BufferGeometry()
        const n = labels.reduce((s, l) => s + l.attributes.position.count, 0)
        const p = new Float32Array(n * 3), nm = new Float32Array(n * 3), t = new Float32Array(n * 2), idx: number[] = []
        let at = 0
        for (const l of labels) {
          p.set(l.attributes.position.array as Float32Array, at * 3)
          nm.set(l.attributes.normal.array as Float32Array, at * 3)
          t.set(l.attributes.uv.array as Float32Array, at * 2)
          for (const v of l.index!.array) idx.push(v + at)
          at += l.attributes.position.count
          l.dispose()
        }
        g.setAttribute('position', new THREE.BufferAttribute(p, 3))
        g.setAttribute('normal', new THREE.BufferAttribute(nm, 3))
        g.setAttribute('uv', new THREE.BufferAttribute(t, 2))
        g.setIndex(idx)
        return g
      })()
      const card = new THREE.Mesh(geo, new THREE.MeshToonMaterial({ map: pic, color: '#ffffff' }))
      card.name = 'RecycleLabels'
      card.userData.label = true
      card.receiveShadow = true
      out.add(card)
    }
    inkModel(out, (m) => !!m.userData.label, { width: 0.0018, weld: true })
    return out
  }, [gltf, cart])
  return (
    <group {...nameOver('分類回收桶', '空瓶空罐分類回收')}>
      <primitive object={obj} />
    </group>
  )
}
