// A phone draws the shop flat, in 2D (game/device; the owner's: the web is 3D, a phone 2D): nothing of the 3D shop is fetched on one. Every
// model and picture the 3D shop preloads as its modules load (useGLTF.preload, useLoader.preload) is let go by when the page opens on a phone
// (they were all fetched, 54 models, for a page that never drew them); should the window grow to a computer's size later, the 3D loads as it's
// drawn. Imported first of all (main.tsx), before any module that preloads.
//
// (item 1833) And with it what else has to be so before the first file's asked for and the first picture's painted: each address with its
// content's hash, what's under way counted, what the page asked for as it opened handed over, the painted pictures kept off the graphics card, the
// models' own pictures read (a model can be there, and be read, before main.tsx's file is run).
// main.tsx asks for those first too, but in the build the modules the editor's page shares (the signs, the lamps, the toilets) are in a file of
// their own that's run before main.tsx's: 27 models were asked for there by an address of no version (item 478), and the shop didn't wait for them.
// Here they come before any of those, which all come by this gate.
import './assetVersions'
import './FilesIn'
import './filesHanded'
import './canvasKeep'
import { transcoderFirst } from './ktx2'
import * as THREE from 'three'
import { useLoader } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { phoneDevice, showsFlat } from '@/game/system/device'

/** whether the browser says it's a phone: its own word where it gives one, else what it calls itself */
export const MOBILE = typeof navigator !== 'undefined'
  && phoneDevice(navigator.userAgent, (navigator as Navigator & { userAgentData?: { mobile?: boolean } }).userAgentData?.mobile)

/** a phone when the page opened: by its size or by its word */
export const FLAT_AT_START = typeof window !== 'undefined' && showsFlat({ width: window.innerWidth, height: window.innerHeight, mobile: MOBILE })

if (FLAT_AT_START) {
  useGLTF.preload = (() => {}) as typeof useGLTF.preload
  useLoader.preload = (() => {}) as typeof useLoader.preload
}

/** what waits for the 3D to be drawn (on a phone at the start: nothing else does), and whether it has been */
const waiting: (() => void)[] = []
let drawn = !FLAT_AT_START
/** the 3D view's been made (App's Canvas, as it's created): what was waiting for it goes now */
export function markDrawn() {
  if (drawn) return
  drawn = true
  for (const fn of waiting.splice(0)) fn()
}
/** `fn` now, or on a phone at the start once the 3D is drawn: what the 3D shop fetches or paints as its modules load (its pictures, its
 * signs' lettering) */
export function whenDrawn(fn: () => void) {
  if (drawn) fn(); else waiting.push(fn)
}
whenDrawn(transcoderFirst)
/**
 * A picture from public/textures made as a module loads (the cook table's woods, the walls' plaster and boards): loaded at once, as
 * TextureLoader does, or on a phone at the start only once the 3D is drawn (item 516: six of them, 1.5 MB, were fetched for the phone's card
 * all the same). Its settings are set on it as they'd be on TextureLoader's.
 */
export function shopPicture(file: string) {
  const t = new THREE.Texture()
  whenDrawn(() => new THREE.ImageLoader().load(import.meta.env.BASE_URL + 'textures/' + file, (img) => {
    t.image = img
    t.needsUpdate = true
  }))
  return t
}
