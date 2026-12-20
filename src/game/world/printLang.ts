// What's printed on the bins before the shop in the page's language (item 1703, the owner's 「然後上面的貼圖也會根據語系做切換」): each
// model's printed words are one picture with a band for each language (blender/common.py's LangDecalAtlas, lang_stack), the zh band on top;
// its quads laid on the zh band. Shown in another: the picture's offset moved down by that many bands (the same material, its uv moved,
// no shader of its own, nothing new to compile).
import type { Lang } from '@/data/i18n'

/** the picture's bands, top to bottom (the stacked picture's order, as glTF's v runs: from its top down) */
export const PRINT_LANGS: readonly Lang[] = ['zh', 'ja', 'en']

/** the page's language (its <html lang>: 'zh-Hant', 'ja', 'en'...) as one the bins are printed in; anything else as Chinese */
export function printLangOf(htmlLang: string | null | undefined): Lang {
  const l = (htmlLang ?? '').toLowerCase()
  return l.startsWith('ja') ? 'ja' : l.startsWith('en') ? 'en' : 'zh'
}

/** how far the picture's v is moved to show `lang`'s band in place of the zh one (three's texture.offset.y) */
export function bandOffset(lang: Lang): number {
  return Math.max(0, PRINT_LANGS.indexOf(lang)) / PRINT_LANGS.length
}

/** the band a v (0 its top .. 1 its foot, as glTF has it) shows, laid on the zh band and moved by `lang`'s offset */
export function bandAt(v: number, lang: Lang): Lang {
  const k = Math.floor((v + bandOffset(lang)) * PRINT_LANGS.length)
  return PRINT_LANGS[Math.min(PRINT_LANGS.length - 1, Math.max(0, k))]
}
