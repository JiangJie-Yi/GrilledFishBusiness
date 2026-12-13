// (item 1627) Where the soft shadows under everyone (BlobShadow) may lie: how far in from the edge of the ground the shop's laid a point in
// the world is (less than 0 off it; Infinity, none laid). The shop that lays its ground sets it (shops/grill/guestbar/onGround), and none is
// drawn off it. Its own file: BlobShadow's is the components' (React's fast refresh), the shop's ground sets it without them.
export const BLOB_GROUND: { inward: ((x: number, y: number, z: number) => number) | null } = { inward: null }
