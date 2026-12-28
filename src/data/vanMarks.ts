// (item 1977) The three suppliers' own marks (all made up, as their names are: data/deliveryText), as they're on the box of each one's van: the greengrocer and fishmonger's a fish, the
// liquor shop's a bottle and a cup, the supplies' a carton in a ring. Paths in the little van's box (0 0 54 28: ui/art/VanArt); `at` the middle of each there, `size` how big it is
// (across, up); `ink` its colour on something pale (a driver's cap: scene/people/capBadge).
export const VAN_MARK = {
  food: { d: 'M10.4 10.9C12.6 7.9 17.2 7.4 20.4 10.9 17.2 14.4 12.6 13.9 10.4 10.9ZM8.2 8.3 11 10.9 8.2 13.5Z', rule: 'nonzero', at: [14.3, 10.9], size: [12.2, 5.4], ink: '#2f7350' },
  drinks: { d: 'M13.2 5.6h2.4v2.2c0 .7 1.6 1.2 1.6 2.9v5H11.6v-5c0-1.7 1.6-2.2 1.6-2.9ZM19 11.6h3.6l-.4 4.1h-2.8Z', rule: 'nonzero', at: [17.1, 10.65], size: [11, 10.1], ink: '#2c4c7c' },
  goods: { d: 'M16.4 5a5.8 5.8 0 1 1 0 11.6A5.8 5.8 0 1 1 16.4 5ZM16.4 6.3a4.5 4.5 0 1 0 0 9A4.5 4.5 0 1 0 16.4 6.3ZM13.6 8.8h2.2v1.8h1.2V8.8h2.2v4.4h-5.6Z', rule: 'evenodd', at: [16.4, 10.8], size: [11.6, 11.6],
    ink: '#7c4a22' },
} as const
