/**
 * The stock room's lane (item 1304: one body wide, from its doorway to the sweeping things and the cloths' hooks in its far corner; the stock keeper's
 * place is in it) between him and the floor's staff on a trip in there. With him at his place they wait before the doorway till he's stepped aside; a
 * case for a fridge is in there too, they wait for him to be done. (Item 1407: they waited for him to be back at his place whatever he was at: as the
 * shop shut he was out at the dumpster with the night's rubbish, the two of them stood before an empty stock room with their cloths to hang up, 21 and
 * 26 s, and all were out 5 of the game's minutes later than before.) Out past his spot on the aisle, the doorway's other side from their way out of it,
 * the lane's clear of him and they go in; back with one of them in there, he waits at that spot till they're out.
 *
 * Lengths along his way; `mark`, from his place out to that spot; `gone`, how far from his place he is along it; `left`, how far from it on his way back.
 */
export const laneClearOf = (gone: number, mark: number) => mark > 0 && gone >= mark
/** on his way back, a `step` on: whether he waits at that spot. Past it already, on in to his place: they wait for him, not he for them */
export const laneWaits = (left: number, step: number, mark: number, taken: boolean) => taken && laneClearOf(left, mark) && left - step < mark
