/**
 * Calming a customer kept waiting (item 348, the owner's 「要有設計思維，一些交互跟互動要有」, with item 347's anger): once a third and more of
 * their patience is gone (their face, the mark by their head, the steam), the owner can see to them, each way once: a word (招呼, "it's on its
 * way!"), an apology (道歉), or a small dish on the house (送小菜: item 1582, one off tonight's menu from its stock, game/calmSide; its cost
 * the shop's). Each gives back a share of the wait they'll
 * stand, as though they'd sat down that much later; never later than now. As a real shop does: the one kept waiting is spoken to before
 * they give up, and a little something put in front of them buys the kitchen time.
 *
 * A child (item 1293, the owner's, 2026-12-07: 「小孩的安撫方式有給飲料這項，取代掉小菜」): a drink in the dish's place (給飲料). This shop's
 * customers take their drinks from its fridges themselves (items 50, 210), so the owner tells the child to go and pick one, on the house:
 * the one they'd choose if it's there, else another of the children's (treatOf); none of them in the fridges, it's not to be had. What the
 * bottle cost the shop is booked as it's taken. A child's as easily won over by it as a grown-up by the dish: as much back; the promise
 * enough, given at once (the one they've got, if any, drunk up quicker first: TREAT_GULP).
 */
export type CalmKind = 'greet' | 'sorry' | 'side' | 'drink'
/** the ways: a grown-up's (a word, an apology, a dish), and a child's (a drink in the dish's place) */
export const CALM_KINDS: readonly CalmKind[] = ['greet', 'sorry', 'side']
export const KID_CALM_KINDS: readonly CalmKind[] = ['greet', 'sorry', 'drink']
/** of their whole patience, how much each gives back. (Item 1582: what the dish or the drink costs the shop is its own, booked as it's
 * given: the dish off tonight's menu at what it costs to make, game/calmSide; a child's bottle at what it was bought for, as it's taken. The
 * dish was a flat NT$30 of edamame, not on the menu) */
export const CALM: Record<CalmKind, { back: number }> = {
  greet: { back: 0.15 },
  sorry: { back: 0.25 },
  side: { back: 0.5 },
  drink: { back: 0.5 },
}
/** (item 1293) the ways for a child or a grown-up */
export const calmKindsOf = (kid: boolean) => (kid ? KID_CALM_KINDS : CALM_KINDS)
/** from how cross (their patience used) the owner can see to them */
export const CALM_FROM = 0.35
/** their wait's start moved on by what it gives back (a share of `limit`, their patience), never past now */
export const calmedSince = (since: number, now: number, limit: number, kind: CalmKind) => Math.min(now, since + CALM[kind].back * limit)
/** what's still to be given them (a child's ways, `kid`): each once */
export const calmLeft = (used: readonly CalmKind[], kid = false) => calmKindsOf(kid).filter((k) => !used.includes(k))
/** whether to offer it at all: cross enough, and something left to give */
export const canCalm = (fuming: number, used: readonly CalmKind[], kid = false) => fuming >= CALM_FROM && calmLeft(used, kid).length > 0
/** (item 1293) the drink a child's given: the one they'd choose (`prefer`) if there's one in the fridges (`have`: how many), else the first
 * of the children's (`list`) there is; none of them there, null (not to be offered) */
export const treatOf = <T extends string>(prefer: T, list: readonly T[], have: (id: T) => number): T | null =>
  have(prefer) > 0 ? prefer : list.find((id) => have(id) > 0) ?? null
/** (item 1293) a child promised a drink with one of their own still in front of them drinks it up quicker, to go and get the new one: the
 * gaps between their sips this share of the usual */
export const TREAT_GULP = 0.35
