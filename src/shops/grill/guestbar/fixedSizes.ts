// (item 1524) Sizes and levels other modules use as they load, in a module that imports nothing: a hot update never finds them not yet set.
// They were in guestbar/staffPoses.ts and guestbar/ground.tsx, each in a loop of imports back round to a module that uses them as it loads
// (staffPoses -> kitchen/SakeStation -> decor/Decor -> hearthLamp -> dining/storeRoom -> clothHooks -> guestbar/cloths: `CLOTH_RACK =
// makeRack(PEGS, STAFF_SCALE)`; ground -> shopFront -> lanterns -> decorTex -> staffPoses -> ... -> storeRoom -> storeTv -> dining/doorPicture:
// EARTH_Y). A first load runs those loops from outside them, the user last; a hot update re-runs them from inside, the user first, and threw
// 「Cannot access 'STAFF_SCALE' before initialization」 (and EARTH_Y), the page's 3D down till it was loaded again: 5173's log 12-12, 122 and
// 79 times, at every merge into main that changed bar.ts. Import them from here (staffPoses and ground still hand them on)

/** the customers (and their stools) at life size beside the bar, which is drawn to match them */
export const PEOPLE_SCALE = 1.3
/** the staff (the servers) drawn the boss's height, a head shorter than the customers: the boss (Roasting's BOSS_SCALE) is 0.95 tall at 1.68,
 * a figure here 0.97 tall at this and the shop's own scale of 2 */
export const STAFF_SCALE = (1.05 * 0.8 * 2 * 0.95) / (0.97 * 2)
/** the owner's figure out serving, inside a server's frame (STAFF_SCALE): his own height (Roasting's BOSS_SCALE in the shop's frame) */
export const OWNER_IN_STAFF = (1.05 * 0.8) / STAFF_SCALE
/** heights in the floor's frame (guestbar/ground.tsx): the earth's sheet (2 mm under the street's level, -0.46); the gravel's top, just under
 * the stone steps' foot (-0.453: they stand in it, as the building's base and the door's bamboo do) */
export const EARTH_Y = -0.462
export const GRAVEL_Y = -0.4535
