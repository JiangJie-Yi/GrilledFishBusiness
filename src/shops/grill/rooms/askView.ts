/**
 * Asks the app's views for one (the stair up behind the staff door, the stair down here) (item 1795, out of DormRoom.tsx: staffDoor.tsx's
 * stair took it from DormRoom.tsx, which takes the boss, who takes staffDoor.tsx's width, a circle of imports the hot updates went round)
 */
export const askView = (id: string) => window.dispatchEvent(new CustomEvent('jgs-view', { detail: id }))
