import { memo } from 'react'
// The stock's fridge (item 1586, the owner's 「SVG品質好些，且一眼就認出」): the top-right button's picture, the round chip and the fridge
// standing in it, drawn on the button's own 44 px grid (one unit a CSS pixel, the svg the button's whole box): every straight line on the
// pixels, the 2 px outlines on whole pixels (centred on whole units), the 1 px lines down the middle of a pixel (on halves), so at its real
// size nothing straddles two pixels and goes soft. An upright two-door fridge, its whole outline inside the chip and its feet under it: the
// freezer on top pale ice, frost along its top and a snowflake on it; the chiller under it white, a fish on it; a handle on each door by
// the split, both on the same side. The ring, the cold glow while it's open and the fridge's little hop under the pointer are the CSS's
// (`.fridge-toggle`, styles/chiller.css).
const INK = '#2f4a62', ICE = '#d3e7f7', FROST = '#ffffff', SNOW = '#2f80c8', WHITE = '#f7fafc', FISH = '#f08a5a', TAIL = '#d8693b'

export const FridgeIcon = memo(function FridgeIcon() {
  return (
    <svg className="fridge-icon" viewBox="0 0 44 44" width="44" height="44" aria-hidden="true">
      <defs>
        <radialGradient id="fr-chip" cx="0.5" cy="0.35" r="0.62"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#e4eef5" /></radialGradient>
        <radialGradient id="fr-glow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#bfe8ff" stopOpacity="0.95" /><stop offset="1" stopColor="#bfe8ff" stopOpacity="0" /></radialGradient>
      </defs>
      {/* (the chip: its face, its 1.5 px ring just inside the box's edge) */}
      <circle className="fr-ring" cx="22" cy="22" r="21.25" fill="url(#fr-chip)" strokeWidth="1.5" />
      <ellipse className="fr-cold" cx="22" cy="21" rx="17" ry="19" fill="url(#fr-glow)" />
      <g className="fr-unit">
        {/* (its shadow on the floor, its two feet) */}
        <rect x="13" y="38" width="18" height="1" fill={INK} opacity="0.16" />
        <rect x="15" y="37" width="3" height="2" fill={INK} />
        <rect x="26" y="37" width="3" height="2" fill={INK} />
        {/* (the body, 20 x 33 over its outline: the chiller white, the freezer's door over it pale ice) */}
        <rect x="13" y="5" width="18" height="31" rx="3" fill={WHITE} />
        <rect x="14" y="6" width="16" height="12" fill={ICE} />
        {/* (frost along the freezer's top, dripping) */}
        <path fill={FROST} d="M14 6h16v1h-16Z M15 7h2v1h-2Z M15 8h1v1h-1Z M20 7h1v1h-1Z M24 7h2v1h-2Z M25 8h1v1h-1Z M28 7h1v1h-1Z" />
        {/* (the snowflake: up, across and both ways slant, 7 px, its middle a pixel's; drawn unsmoothed, so its slants step a pixel a row) */}
        <path fill="none" stroke={SNOW} strokeWidth="1" shapeRendering="crispEdges" d="M19.5 9v7 M16 12.5h7 M17.3 10.3 21.7 14.7 M21.7 10.3 17.3 14.7" />
        {/* (the fish: its body round, its tail forked, its eye) */}
        <path fill={TAIL} d="M24 31.5 27.5 29 26.6 31.5 27.5 34Z" />
        <ellipse cx="20.5" cy="31.5" rx="4.5" ry="2.5" fill={FISH} />
        <rect x="18" y="30" width="1" height="1" fill={INK} />
        {/* (the handles: one at the foot of the freezer's door, one at the top of the chiller's, by the split) */}
        <rect x="26" y="10" width="2" height="6" rx="0.5" fill={INK} />
        <rect x="26" y="20" width="2" height="7" rx="0.5" fill={INK} />
        {/* (the outline, 2 px, and the split between the doors) */}
        <rect x="13" y="5" width="18" height="31" rx="3" fill="none" stroke={INK} strokeWidth="2" />
        <path d="M13 18h18" stroke={INK} strokeWidth="2" />
      </g>
    </svg>
  )
})
