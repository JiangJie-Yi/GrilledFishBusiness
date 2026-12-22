import * as THREE from 'three'

/**
 * What the page asked for as it opened (scene/render/filesFirst's lines, in the built page) handed to three's loader as it comes to ask for it, by the same
 * address: each file fetched once (item 1833). A `<link rel="preload">` asks as early, but whether the loader's then given that one is each browser's own affair:
 * the same address to the letter, and in Safari's engine, as the shop was tried in it (a test page without a cache), not one of the 128 was.
 * A file that didn't come is asked for as if the page never had. Imported before any module that preloads (scene/render/flatGate).
 */
const ahead = typeof window === 'undefined' ? undefined : (window as Window & { __filesAhead?: Record<string, Promise<ArrayBuffer>> }).__filesAhead
if (ahead) {
  const { load } = THREE.FileLoader.prototype
  THREE.FileLoader.prototype.load = function (url, onLoad, onProgress, onError) {
    const at = this.manager.resolveURL((this.path ?? '') + url), coming = this.responseType === 'arraybuffer' ? ahead[at] : undefined
    if (!coming) return load.call(this, url, onLoad, onProgress, onError)
    // (the loader's from here on: not kept a second time for as long as the page is open)
    delete ahead[at]
    this.manager.itemStart(at)
    void coming.then((data) => onLoad?.(data), () => load.call(this, url, onLoad, onProgress, onError)).finally(() => this.manager.itemEnd(at))
  }
}
