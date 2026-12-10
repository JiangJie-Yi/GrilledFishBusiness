// The two drawers of the stand under the till's tablet, the shop's spare money in them (item 1399, the owner's 「抽屜裡塞滿錢，作為備用金」「然後抽屜增加鎖孔」):
// what a click on one's front or on its keyhole does.

/** a drawer: out (or on its way), and locked (the bolt across once it's in) */
export type StandDrawer = { readonly out: boolean; readonly locked: boolean }
/** what came of a click: pulled out, pushed in, held by its lock (it only knocks against it), locked, unlocked */
export type DrawerDid = 'out' | 'in' | 'held' | 'locked' | 'unlocked'

export const DRAWER_SHUT: StandDrawer = { out: false, locked: false }

/** its front or its pull clicked: out, or in again; locked, it stays where it is */
export function pullDrawer(d: StandDrawer): { drawer: StandDrawer; did: DrawerDid } {
  if (d.locked) return { drawer: d, did: 'held' }
  return { drawer: { out: !d.out, locked: false }, did: d.out ? 'in' : 'out' }
}
/** its keyhole clicked: locked (pushed in first, if it's out: the bolt only goes across with it home), or unlocked, still shut */
export function turnLock(d: StandDrawer): { drawer: StandDrawer; did: DrawerDid } {
  return d.locked ? { drawer: { out: false, locked: false }, did: 'unlocked' } : { drawer: { out: false, locked: true }, did: 'locked' }
}
