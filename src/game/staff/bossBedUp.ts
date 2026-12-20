/**
 * (item 1557, the owner's, 2026-12-13: 「如果二樓有睡滿兩人，老闆才會下樓睡，不然老闆也會在樓上睡。」) where the owner sleeps the nights he's
 * worn out: upstairs, on one of the room's two futons (rooms/DormRoom: one each for those living in, two of them at most, the first theirs
 * in turn) as long as one's free; only with both slept in by those living in is it his own futon laid on the shop's floor by the staff's
 * door (item 444). Pure rules: Boss asks how many sleep up there (livingUpstairs, from game/world/shopState's LODGERS: the room upstairs is
 * in the scene only while it's looked at, item 350) and sends him up the stair or to his own.
 */
/** how many futons the room upstairs has (blender/dorm.py's DormBedding0, DormBedding1) */
export const UP_FUTONS = 2
/** the futon upstairs that's his tonight: the first not slept in by one living in (`living`: how many live up there, each on theirs in
 * turn); none free, -1 */
export const upFutonOf = (living: number) => (living >= 0 && living < UP_FUTONS ? Math.floor(living) : -1)
/** how many sleep up there (rooms/DormRoom's `living`): those hired who live in (`lodgers`), or the shop's own second cook when none of them
 * does; a futon each, two at most */
export const livingUpstairs = (lodgers: number) => Math.min(UP_FUTONS, Math.max(1, Math.floor(lodgers)))
/** whether he sleeps upstairs tonight (a futon free up there) or downstairs on his own */
export const sleepsUpstairs = (living: number) => upFutonOf(living) >= 0
