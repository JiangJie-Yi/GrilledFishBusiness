/**
 * The labels' and the pay floats' Html style and stacking (item 1795, out of labels.tsx): a .tsx that exports anything but components can't
 * be hot-updated in place (React Fast Refresh: "export is incompatible"), and seats.tsx took these from labels.tsx while labels.tsx took
 * seats.tsx's Shown, so every change under them ran the two again by turns (the dev server's log: 708 and 686 times, a page reload now and
 * then as a circular import), each run making their materials and programs again
 */
export const LABEL_STYLE = { pointerEvents: 'none' } as const
export const LABEL_Z = [20, 10]
