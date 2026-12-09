import type { Object3D } from 'three'

/** the camera's view just now (App keeps it: the views' ids, data/views' VIEW_SPOTS, 'free', 'top'...), for what in the scene acts on which
 * view the player's in (item 748: the owner walked with the keys through his own eyes, the 'boss' view) */
export const VIEW_NOW = { id: '' }
/** (item 1386, the owner's 「剛剛老闆去喝飲料的時候，我再切老闆視角發現有BUG!」) a following view's stand-in: while the one it follows is drawn
 * by another figure of theirs (the owner out on the floor's jobs: GuestBar3D's figure of him walking them, his own hidden at his place), that
 * figure (its front its +z, as his own): the view (app/Scene's) goes with it. Through his own eyes, he went for a drink and the view stayed
 * at his fire, turned now and then with his hidden figure, he himself across the room at the fridge */
export const FOLLOW_STAND_IN: { obj: Object3D | null } = { obj: null }
