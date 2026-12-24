import { afterEach, expect, vi } from 'vitest'
import { feature, scenario } from './bdd'
import { CORK_NOTES, WALL_PIECES, WALL_SIGNS } from '@/shops/grill/decor/wallPhotos'

// (item 1215, the owner's 「不疊再一起」 over the outing photo with the board's notes peeking out round its frame)
type P = [number, number]
/** a note as it's pinned: its picture's size (a pixel a millimetre), about its place on the board (mm, along the wall and up), turned `rot` */
const corners = (i: number): P[] => {
  const n = CORK_NOTES[i], [, , w, h] = WALL_SIGNS.notes[i], c = Math.cos(n.rot), s = Math.sin(n.rot)
  const z = n.dz * 1000, y = n.dy * 1000
  return ([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]] as P[]).map(([a, b]) => [z + b * s + a * c, y + b * c - a * s])
}
/** the least gap between two turned rectangles (separating axes; below 0 they overlap) */
const gap = (A: P[], B: P[]) => {
  let g = -Infinity
  for (const R of [A, B]) for (let i = 0; i < 4; i++) {
    const d = [R[(i + 1) % 4][0] - R[i][0], R[(i + 1) % 4][1] - R[i][1]], l = Math.hypot(d[0], d[1]), ax = [-d[1] / l, d[0] / l]
    const pa = A.map((p) => p[0] * ax[0] + p[1] * ax[1]), pb = B.map((p) => p[0] * ax[0] + p[1] * ax[1])
    g = Math.max(g, Math.min(...pb) - Math.max(...pa), Math.min(...pa) - Math.max(...pb))
  }
  return g
}
/** the cork inside the board's frame (mm about its middle): the board's picture is its frame's wood 12 pixels in all round */
const CORK = (() => {
  const b = WALL_PIECES.find((p) => p.id === 'sign-cork')!, [, , pw, ph] = WALL_SIGNS.board, [w, h] = b.size!
  return [w / 2 - (12 * w) / pw, h / 2 - (12 * h) / ph]
})()

feature('留言板上的便條不疊在一起', () => {
  scenario('每兩張便條之間都留著空隙，看得到每一張的全部', ({ then }) => {
    then('任兩張之間至少隔 3 公釐', () => {
      for (let i = 0; i < CORK_NOTES.length; i++) for (let j = i + 1; j < CORK_NOTES.length; j++) {
        expect(gap(corners(i), corners(j)), `${CORK_NOTES[i].id} × ${CORK_NOTES[j].id}`).toBeGreaterThan(3)
      }
    })
  })
  scenario('每一張都整張貼在軟木上，不壓到板框、不伸出板外', ({ then }) => {
    then('四個角都在軟木裡，離邊至少 2 公釐', () => {
      for (let i = 0; i < CORK_NOTES.length; i++) for (const [z, y] of corners(i)) {
        expect(CORK[0] - Math.abs(z), CORK_NOTES[i].id).toBeGreaterThan(2)
        expect(CORK[1] - Math.abs(y), CORK_NOTES[i].id).toBeGreaterThan(2)
      }
    })
  })
})

/** a browser's storage as the owner's: what it kept */
const storage = (kept: Record<string, string>) => {
  const m = new Map(Object.entries(kept))
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, String(v)), removeItem: (k: string) => void m.delete(k),
    clear: () => m.clear(), key: (i: number) => [...m.keys()][i] ?? null, get length() { return m.size } }
}
const BOARD = ['sign-cork', ...CORK_NOTES.map((n) => n.id)]
/** the notes item 1206 put up after the owner's browser had kept its groups */
const LATER = ['cork-cat', 'cork-lost', 'cork-motto', 'cork-omikuji', 'cork-wanted']
const groupsAfterLoad = async (kept: Record<string, string>) => {
  vi.resetModules()
  vi.stubGlobal('localStorage', storage(kept))
  const { getEdit } = await import('@/shops/grill/edit')
  return getEdit().groups
}
afterEach(() => { vi.unstubAllGlobals() })

feature('瀏覽器存著的舊「留言板」群組也帶著後來加的便條', () => {
  scenario('存著加便條以前的群組：載入後五張新的也在群組裡，跟著板子移動', ({ given, when, then, and }) => {
    const kept = (members: string[]) => ({ 'jgs-edit-groups-2': JSON.stringify({ 'grp-corkboard': { name: '留言板', members, pivot: [0, 0, 0], t: [1.455, 0.388, 0], yaw: 0, s: 1 } }) })
    given('店主的瀏覽器存著「留言板」群組，成員是板子與原本的 11 張', (w) => { w.kept = kept(BOARD.filter((m) => !LATER.includes(m))) })
    when('載入遊戲', async (w) => { w.groups = await groupsAfterLoad(w.kept) })
    then('「留言板」群組有板子與全部 16 張便條', (w) => { expect([...w.groups['grp-corkboard'].members].sort()).toEqual([...BOARD].sort()) })
    and('群組移到的位置跟存著全部成員時一樣（板子還在店主放的地方，只是補上成員）', async (w) => {
      expect(w.groups['grp-corkboard'].t).toEqual((await groupsAfterLoad(kept(BOARD)))['grp-corkboard'].t)
    })
    and('沒有別的群組握著那五張', (w) => {
      for (const [k, g] of Object.entries(w.groups as Record<string, { members: string[] }>)) if (k !== 'grp-corkboard') for (const m of LATER) expect(g.members).not.toContain(m)
    })
  })
  scenario('存著的舊「簽名板」群組，也帶著後來掛上牆的八件（第 1925 項）', ({ given, when, then, and }) => {
    const LATER_SIGNS = ['tegata', 'player', 'gyotaku', 'page', 'sticker', 'mat', 'cartoon', 'pouch'].map((k) => `sign-${k}`)
    const WAS = [...WALL_PIECES.filter((p) => !p.wall && !LATER_SIGNS.includes(p.id)).map((p) => p.id), 'sign-ledge']
    const kept = (members: string[]) => ({ 'jgs-edit-groups-2': JSON.stringify({ 'grp-signboard': { name: '簽名板', members, pivot: [0, 0, 0], t: [0.3, 0.1, 0], yaw: 0, s: 1 } }) })
    given('店主的瀏覽器存著「簽名板」群組，成員是掛八件以前的十件', (w) => { expect(WAS).toHaveLength(10); w.kept = kept(WAS) })
    when('載入遊戲', async (w) => { w.groups = await groupsAfterLoad(w.kept) })
    then('八件都在群組裡，跟著整面牆移動，群組的位置不變', async (w) => {
      expect([...w.groups['grp-signboard'].members].sort()).toEqual([...WAS, ...LATER_SIGNS].sort())
      expect(w.groups['grp-signboard'].t).toEqual((await groupsAfterLoad(kept([...WAS, ...LATER_SIGNS])))['grp-signboard'].t)
    })
    and('沒有別的群組握著它們', (w) => {
      for (const [k, g] of Object.entries(w.groups as Record<string, { members: string[] }>)) if (k !== 'grp-signboard') for (const m of LATER_SIGNS) expect(g.members).not.toContain(m)
    })
  })
  scenario('店主自己拆掉了「留言板」群組：不硬組回去', ({ given, when, then }) => {
    given('存著的群組裡沒有「留言板」，拆掉的清單裡有它', (w) => { w.kept = { 'jgs-edit-groups-2': '{}', 'jgs-edit-groups-dropped': JSON.stringify(['grp-corkboard']) } })
    when('載入遊戲', async (w) => { w.groups = await groupsAfterLoad(w.kept) })
    then('還是沒有「留言板」群組', (w) => { expect(w.groups['grp-corkboard']).toBeUndefined() })
  })
})
