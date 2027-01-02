// (item 2045) A view asked for, with two floors to look at: between them it's a move, behind a cover (app/core/view). The walk through the site found it: another view's key pressed with the room
// upstairs still on its way in, the room was let go of and the cover waiting for it stayed up over everything for good.

/** up: the room up there put in, then up to it; down: back to the shop; off: another asked for before they're up, the move called off and its cover taken down; wait: asked for again on the way
 * there, nothing new; view: on the floor they're on */
export type FloorStep = 'up' | 'down' | 'off' | 'wait' | 'view'
/** what asking for `asked` ('down': the stair back) does, the view now `at`; `rising`: on the way up, the camera not there yet */
export function floorStep(at: string, asked: string, rising: boolean): FloorStep {
  if (at === 'upstairs') return asked === 'upstairs' ? 'view' : 'down'
  if (asked === 'upstairs') return rising ? 'wait' : 'up'
  return rising ? 'off' : 'view'
}
