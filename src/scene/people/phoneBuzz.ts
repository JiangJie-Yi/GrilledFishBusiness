// A phone going, in a hand or a pocket (item 1951, the owner's 「每個人在使用手機的時候要有點回饋感」): its motor, felt more than heard: a message's one short go, a call's two long ones. Only by whoever's looking
// that close, and never two at once: a bar of them would hum all night. (The till's phone has a ring of its own: shops/grill/till/tillSounds)
import * as THREE from 'three'
import { gate, heard, sharedAudio } from '@/scene/interact/sfx'

const AT = new THREE.Vector3(), MESSAGE = [[0, 0.17], [0.25, 0.42]] as const, CALL = [[0, 0.5], [0.72, 1.22]] as const
/** `o`: whose it is, or the phone itself */
export function phoneBuzz(o: THREE.Object3D, call: boolean) {
  const h = heard(o.getWorldPosition(AT))
  if (h.near < (call ? 0.05 : 0.2) || !gate(call ? 'phone-call' : 'phone-buzz', call ? 900 : 3000)) return
  try {
    const ac = sharedAudio()
    if (ac.state !== 'running') return
    const t = ac.currentTime + 0.01, to = ac.createGain(), p = ac.createStereoPanner(), f = ac.createBiquadFilter()
    to.gain.value = 0.35 + 0.65 * h.near; p.pan.value = h.pan; f.type = 'lowpass'; f.frequency.value = 430
    f.connect(to).connect(p).connect(ac.destination)
    for (const [a, b] of call ? CALL : MESSAGE) {
      const o = ac.createOscillator(), v = ac.createGain(), up = call ? 0.05 : 0.026
      o.type = 'sawtooth'; o.frequency.value = 148
      v.gain.setValueAtTime(0.0001, t + a); v.gain.exponentialRampToValueAtTime(up, t + a + 0.03); v.gain.setValueAtTime(up, t + b - 0.04); v.gain.exponentialRampToValueAtTime(0.0001, t + b)
      o.connect(v).connect(f); o.start(t + a); o.stop(t + b + 0.02)
    }
  } catch { /* (no sound to be had) */ }
}
