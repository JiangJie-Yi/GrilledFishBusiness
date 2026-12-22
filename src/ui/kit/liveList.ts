// (item 1833) The page's elements that match a selector, kept as they come and go, for what asks for them many times a second. StaffWords'
// spreadBubbles looked the whole page over for thirty names, some eleven thousand elements with the shop open, seven times a second: 3 ms a
// time here, about 8 on a weak laptop. Here only what's put on the page is looked over, as it's put on it; what changes its class is asked
// again; what's taken off it is let go of as the list's next read. Read, it's what querySelectorAll would give just then, in the page's order

export type LiveList = {
  /** the elements that match just now, in the page's order (the same array until one comes or goes) */
  all: () => readonly HTMLElement[]
  /** no longer kept */
  stop: () => void
}

const FOLLOWING = 4
export function liveList(selector: string, root: HTMLElement): LiveList {
  let list = [...root.querySelectorAll<HTMLElement>(selector)], stale = false
  const found = new Set(list)
  const take = (records: MutationRecord[]) => {
    for (const r of records) {
      if (r.type === 'attributes') {
        const el = r.target as HTMLElement
        if (el !== root && el.matches(selector) !== found.has(el)) { if (!found.delete(el)) found.add(el); stale = true }
        continue
      }
      if (r.removedNodes.length) stale = true
      for (const n of r.addedNodes) {
        if (n.nodeType !== 1) continue
        const el = n as HTMLElement
        if (el.matches(selector)) { found.add(el); stale = true }
        for (const x of el.querySelectorAll<HTMLElement>(selector)) { found.add(x); stale = true }
      }
    }
  }
  const watch = new MutationObserver(take)
  watch.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] })
  return {
    all() {
      take(watch.takeRecords())
      if (stale) {
        stale = false
        for (const el of found) if (!root.contains(el) || !el.matches(selector)) found.delete(el)
        list = [...found].sort((a, b) => (a.compareDocumentPosition(b) & FOLLOWING ? -1 : 1))
      }
      return list
    },
    stop() { watch.disconnect() },
  }
}
