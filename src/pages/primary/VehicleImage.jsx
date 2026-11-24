// Side-view illustration of the vehicle, drawn per type (small pickup → large truck).
const SPEC = {
  'Tata Ace': { open: true, boxW: 84, boxH: 24, axles: 1 },
  'Tata 407': { boxW: 96, boxH: 42, axles: 1 },
  'Eicher 14 ft': { boxW: 118, boxH: 52, axles: 1 },
  'Eicher 17 ft': { boxW: 146, boxH: 58, axles: 2 },
}

export default function VehicleImage({ type, className = '' }) {
  const { open, boxW, boxH, axles } = SPEC[type] || SPEC['Tata 407']
  const x0 = 250 / 2 - (boxW + 4 + 54) / 2 // centre the whole vehicle
  const ground = 92
  const chassisY = ground - 10
  const boxTop = chassisY - boxH
  const cabX = x0 + boxW + 4
  const wheels = [cabX + 26, x0 + boxW - 20, ...(axles === 2 ? [x0 + boxW - 50] : [])]
  return (
    <svg viewBox="0 0 250 112" className={className} role="img" aria-label={type}>
      <ellipse cx="125" cy={ground + 12} rx={(boxW + 70) / 2} ry="5" fill="#0F1B3D" opacity=".08" />
      {/* chassis */}
      <rect x={x0 - 2} y={chassisY} width={boxW + 62} height="6" rx="3" fill="#0F172A" />
      {/* load body */}
      {open ? (
        <g>
          <rect x={x0} y={chassisY - 4} width={boxW} height="6" rx="2" fill="#94A3B8" />
          <path d={`M${x0} ${chassisY - 4}V${boxTop + 4}h${boxW}V${chassisY - 4}`} fill="#E2E8F0" stroke="#94A3B8" strokeWidth="2.5" strokeLinejoin="round" />
        </g>
      ) : (
        <g>
          <rect x={x0} y={boxTop} width={boxW} height={boxH} rx="5" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2.5" />
          <rect x={x0} y={boxTop + boxH * 0.55} width={boxW} height="5" fill="#F97316" opacity=".85" />
          {[0.25, 0.5, 0.75].map((f) => <line key={f} x1={x0 + boxW * f} y1={boxTop + 4} x2={x0 + boxW * f} y2={chassisY - 4} stroke="#E2E8F0" strokeWidth="2" />)}
        </g>
      )}
      {/* cab */}
      <path d={`M${cabX} ${chassisY}V${boxTop + (open ? 0 : 6)}h26l22 20v${chassisY - boxTop - (open ? 20 : 26)}z`} fill="#F97316" />
      <path d={`M${cabX + 6} ${boxTop + (open ? 6 : 12)}h18l14 13H${cabX + 6}z`} fill="#FDE3D0" />
      <rect x={cabX + 46} y={chassisY - 14} width="6" height="5" rx="2" fill="#FDE047" />
      {/* wheels */}
      {wheels.map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy={ground} r="11" fill="#0F172A" />
          <circle cx={cx} cy={ground} r="4.5" fill="#CBD5E1" />
        </g>
      ))}
    </svg>
  )
}
