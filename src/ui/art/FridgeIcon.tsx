import { memo } from 'react'
// The stock's fridge, the top-right button's picture (item 1586, the owner's 「SVG品質好些，且一眼就認出」; item 1650, the owner's
// 「看一下冰箱，把風格對齊左下樣式」: the same as the round buttons bottom left, the views' eye and the guide's fish: one colour (the
// button's text colour) on its frosted glass, a solid silhouette with what's cut out of it, as the fish is). An upright two-door fridge,
// the freezer over the chiller, a handle on each door by the hinge's far side cut out of it, the same fridge as the stock panel's tab
// (glyphs' `fridge`). Drawn on a 22 px grid at 22 px, one unit a CSS pixel: every edge on a whole pixel, so nothing goes soft at its real
// size. The glass, the ring while the panel's open and the little lift under the pointer are the CSS's (`.fridge-toggle`, styles/chiller.css).
export const FridgeIcon = memo(function FridgeIcon() {
  return (
    <svg className="fridge-icon" viewBox="0 0 22 22" width="22" height="22" aria-hidden="true">
      {/* (the freezer over the chiller, a pixel's gap between them; each door's handle cut out of it) */}
      <path fill="currentColor" fillRule="evenodd"
        d="M7 1h8a2 2 0 0 1 2 2v4H5V3a2 2 0 0 1 2-2Z M8 3v3h1V3Z M5 8h12v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2Z M8 10v5h1v-5Z" />
    </svg>
  )
})
