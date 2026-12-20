// (item 1703) the bins' printed words shown in the page's language: their picture's offset moved to its band (game/world/printLang), again
// whenever the page's language is changed; sharpened for the slant they're seen at from before the shop (the owner's 「廚餘的文字很糊」)
import * as THREE from 'three'
import { bandOffset, printLangOf } from '@/game/world/printLang'
import { ON_LANG } from '@/shops/grill/dining/ambient'

/** the textures followed (each once, however many models share it) */
const FOLLOWED = new Set<THREE.Texture>()
/** how sharp at a slant: the most the card allows is asked for where it's drawn (three caps it to the card's own) */
const ANISOTROPY = 8

function show(t: THREE.Texture) {
  const y = bandOffset(printLangOf(typeof document === 'undefined' ? '' : document.documentElement.lang))
  if (t.offset.y !== y) t.offset.y = y
}

/** a model's printed words' picture shown in the page's language from now on (and its sharpening at a slant) */
export function followLang(tex: THREE.Texture | null | undefined) {
  if (!tex || FOLLOWED.has(tex)) return
  FOLLOWED.add(tex)
  tex.anisotropy = ANISOTROPY
  tex.needsUpdate = true
  show(tex)
  const again = () => show(tex)
  ON_LANG.add(again)
  tex.addEventListener('dispose', () => { ON_LANG.delete(again); FOLLOWED.delete(tex) })
}
