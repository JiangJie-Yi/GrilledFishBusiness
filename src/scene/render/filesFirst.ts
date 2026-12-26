/**
 * The shop's models asked for as the page opens (item 1833, the owner's 「希望在各個平台的 PC 或筆電上都可以跑得很流暢」), by a few lines the build writes
 * into the page itself (vite.config's modelsFirst). Each was asked for only as the module that draws it ran (useGLTF.preload), and those run
 * after the signs', the walls' and the lamps' painting in the modules before them: the first 1.2 s after the page's code was all here, the
 * last 2.4 s (on a slow laptop's processor two or three times that), the line standing empty meanwhile. Asked for here at the lowest
 * priority, behind the page's own code; the module's own asking, when it comes, is given that file (scene/render/filesHanded: the address is the
 * same, its content's hash with it: withHash).
 */

/** an address with its file's hash on it, where the build has one for it (`hash`: by the file's path under `base`): what the page asks for as it opens
 * (`addresses`), and what the loader asks for (scene/render/assetVersions), the same to the letter: else each came twice */
export function withHash(url: string, base: string, hash: Readonly<Record<string, string>>) {
  const at = url.indexOf(base)
  if (at < 0 || url.includes('?')) return url
  const h = hash[url.slice(at + base.length)]
  return h ? `${url}?h=${h}` : url
}
/** the models' addresses (`files`: their names), as their loaders ask for them */
export const addresses = (files: readonly string[], base: string, hash: Readonly<Record<string, string>>) => files.map((f) => withHash(`${base}models/${f}`, base, hash))

/** what's fetched only later: the room upstairs (as one first goes up), and the yukatas its bather puts on (StaffFigure's YUKATA_URLS: their
 * names put together as the crew's are); (item 1978) the money's three files, of which only the currency shown's is wanted (till/Cash asks for it) */
const LATER_FROM = /[\\/]rooms[\\/]DormRoom\.tsx$/
const LATER = ['crewYukata.glb', 'crewYukataF.glb', 'cashJPY.glb', 'cashNTD.glb', 'cashUSD.glb']

/**
 * The models the shop's opened with, out of `files` (what's in public/models): those the source files name. One named in full
 * (`models/hearth.glb`); one put together (`models/crew${…}.glb`: every file it can be); and where nothing of the name's written there
 * (`models/${v}.glb`), those named by a word of their own in the same file.
 */
export function modelsAhead(sources: readonly { file: string; code: string }[], files: readonly string[]): string[] {
  const out = new Set<string>(), have = new Set(files)
  for (const { file, code } of sources) {
    if (LATER_FROM.test(file)) continue
    for (const [, name] of code.matchAll(/['"`/]models\/((?:[\w.-]|\$\{[^{}]*\})+\.glb)\b/g)) {
      const parts = name.slice(0, -'.glb'.length).split(/\$\{[^{}]*\}/)
      if (parts.length === 1) out.add(name)
      else if (parts.some(Boolean)) {
        const re = new RegExp(`^${parts.join('\\w+')}\\.glb$`)
        for (const f of files) if (re.test(f)) out.add(f)
      } else for (const [, word] of code.matchAll(/['"`](\w+)['"`]/g)) out.add(word + '.glb')
    }
  }
  return [...out].filter((f) => have.has(f) && !LATER.includes(f)).sort()
}

/** the page's lines that ask for them, `at` each one's address: none on a phone, whose shop is drawn flat (`phone`: game/system/device's PHONE_UA and
 * sizes, its showsFlat asked here before any of the game's code has come; scene/render/flatGate) */
export const askFirst = (at: readonly string[], phone: { ua: RegExp; width: number; height: number }) => `(function (w, n) {
  var u = n.userAgentData, phone = u && typeof u.mobile === 'boolean' ? u.mobile : ${phone.ua}.test(n.userAgent)
  if (phone || w.innerWidth < ${phone.width} || w.innerHeight < ${phone.height}) return
  var ahead = w.__filesAhead = {}, list = ${JSON.stringify(at)}
  list.forEach(function (href) {
    ahead[href] = w.fetch(href, { priority: 'low' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer() })
    ahead[href].catch(function () {})
  })
})(window, navigator)`
