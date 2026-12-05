/**
 * The kitchen's two order tables (app/core/kitchen's ordersBy): what the player has out to try with the shop shut (`closed`), and what its
 * customers have ordered with it open (`open`), each food's count by dish. The grill keeps a piece for every count on the open table
 * (Roasting's `present`), and lays its table out afresh at every opening (the last day's pieces gone). Item 1187 (the owner's 「才一開店烤爐上就
 * 一堆東西，有點奇怪」「會不會是昨天剩下的，檢查一下」): the open table was never emptied, so every count of every day before was still on it,
 * and at each opening the grill made all of them again, raw, onto the fire, before a customer had come in. A new opening starts the open
 * table empty; the shut one is left as the player left it.
 */
export type OrderTable = Record<string, Record<string, number>>
export type OrderTables = Record<'closed' | 'open', OrderTable>
/** a table with nothing on it for each of the dishes */
export const emptyTable = (dishIds: readonly string[]): OrderTable => Object.fromEntries(dishIds.map((id) => [id, {}]))
/** the tables as the shop opens: its customers' empty, the player's own as it was */
export const openedFresh = (t: OrderTables, dishIds: readonly string[]): OrderTables => ({ ...t, open: emptyTable(dishIds) })
