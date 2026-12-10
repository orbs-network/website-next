import { PosOrb } from './pos-orb'
import { RING_CORE, RING_DELEGATORS, RING_GUARDIANS, RING_HEXO, RING_LIT, RING_SPOKES } from './pos-model'

/** The colour of the ring's lines, as the reference's gradients name them. */
function RingDefs() {
  const stops = (
    <>
      <stop offset="0" stopColor="#da88de" />
      <stop offset=".5" stopColor="#5e75e8" />
      <stop offset="1" stopColor="#80c6eb" />
    </>
  )
  return (
    <defs>
      <linearGradient id="r21dPosG" gradientUnits="userSpaceOnUse" x1="60" y1="40" x2="380" y2="400">
        {stops}
      </linearGradient>
      <linearGradient id="r21dPosS" gradientUnits="userSpaceOnUse" x1="180" y1="168" x2="260" y2="248">
        {stops}
      </linearGradient>
    </defs>
  )
}

/**
 * The committee ring's drawing: the orbit, each Guardian's Delegators and the
 * lines back to it, the spokes, the Guardians themselves and the L3 core with
 * its turning sphere. Decorative; `RingPulse` gives it its accessible name.
 */
export function RingDrawing() {
  return (
    <svg viewBox="0 0 440 440" aria-hidden="true">
      <RingDefs />
      <circle className="r21-orbit" cx="220" cy="220" r="150" />
      {RING_DELEGATORS.map((l, i) => (
        <line key={`l${i}`} className="ln" x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} />
      ))}
      {RING_SPOKES.map((s, i) => {
        const [x1, y1, x2, y2] = s.split(' ')
        return <line key={`s${i}`} className="r21-spoke" x1={x1} y1={y1} x2={x2} y2={y2} />
      })}
      {RING_DELEGATORS.map((l, i) => (
        <circle key={`d${i}`} className="d" cx={l.x2} cy={l.y2} r="2.4" />
      ))}
      {RING_GUARDIANS.map((points, i) => (
        <polygon key={`g${i}`} className={RING_LIT(i) ? 'g on' : 'g'} points={points} />
      ))}
      <polygon className="r21-hexo" points={RING_HEXO} />
      <polygon className="core" points={RING_CORE} />
      <PosOrb />
      <text x="220" y="272" textAnchor="middle" fontSize="11" letterSpacing="1.8" lang="en">
        ORBS L3
      </text>
    </svg>
  )
}
