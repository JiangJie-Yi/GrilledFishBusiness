// (item 1977) the three suppliers' little vans from the side, as they come down the road in the stock panel: the same small box van, each in its own colours with its own mark on
// the box (the greengrocer and fishmonger's a fish, the liquor shop's a bottle, the supplies' a carton in a ring), as the one at the door is painted (blender/keitruck.py)
import { memo } from 'react'

export const VAN_COLOURS = {
  food: { box: '#f3eddd', band: '#3c8a63', mark: '#3c8a63' },
  drinks: { box: '#2c4c7c', band: '#efe6d0', mark: '#efe6d0' },
  goods: { box: '#e2a63e', band: '#7c4a22', mark: '#7c4a22' },
} as const

const MARK = {
  // (a fish, its tail to the back)
  food: <path d="M10.4 10.9C12.6 7.9 17.2 7.4 20.4 10.9 17.2 14.4 12.6 13.9 10.4 10.9ZM8.2 8.3 11 10.9 8.2 13.5Z" />,
  // (a big sake bottle and a cup by it)
  drinks: <path d="M13.2 5.6h2.4v2.2c0 .7 1.6 1.2 1.6 2.9v5H11.6v-5c0-1.7 1.6-2.2 1.6-2.9ZM19 11.6h3.6l-.4 4.1h-2.8Z" />,
  // (a carton in a ring)
  goods: <path fillRule="evenodd" d="M16.4 5a5.8 5.8 0 1 1 0 11.6A5.8 5.8 0 1 1 16.4 5ZM16.4 6.3a4.5 4.5 0 1 0 0 9A4.5 4.5 0 1 0 16.4 6.3ZM13.6 8.8h2.2v1.8h1.2V8.8h2.2v4.4h-5.6Z" />,
} as const

export const VanArt = memo(function VanArt({ van, className }: { van: keyof typeof VAN_COLOURS; className?: string }) {
  const c = VAN_COLOURS[van]
  return (
    <svg viewBox="0 0 54 28" className={className} aria-hidden="true">
      <g stroke="#3b2a20" strokeWidth="1.3" strokeLinejoin="round">
        <path fill={c.box} d="M2.6 2.6h30.2v17.6H2.6Z" />
        <path fill="#f6f1e6" d="M33.6 7.4h9.2c1.5 0 2.4.6 3 1.9l2.8 5.6c.9.3 1.7 1 1.7 2.1v3.2H33.6Z" />
        <path fill="#3b2a20" d="M1.8 20.2h49.4v1.7H1.8Z" />
      </g>
      <path fill={c.band} d="M3.3 16.8h28.9v2.8H3.3Z" />
      <g fill={c.mark}>{MARK[van]}</g>
      <path fill="#4b5f6b" d="M36 9.2h6.4c.8 0 1.3.3 1.6 1l2.1 4.4H36Z" />
      <path fill="#8fb0bd" d="M37 10h2.6l-1.9 3.8H37Z" />
      <path fill="#ffd778" d="M48.2 16.4h1.9v1.8h-1.9Z" />
      <path fill="#d0503c" d="M2.9 14.6h1.5v1.9H2.9Z" />
      <g fill="#2c2622"><circle cx="10.8" cy="22" r="4.3" /><circle cx="42.2" cy="22" r="4.3" /></g>
      <g fill="#d9d0c0"><circle cx="10.8" cy="22" r="1.9" /><circle cx="42.2" cy="22" r="1.9" /></g>
    </svg>
  )
})
