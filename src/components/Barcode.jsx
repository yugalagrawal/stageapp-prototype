// Deterministic barcode bars from the pack id, so each label looks different.
export default function Barcode({ code, className = '' }) {
  let x = 0
  const bars = []
  const digits = String(code || '0000000000')
  for (let i = 0; i < 30; i++) {
    const d = Number(digits[i % digits.length]) || 0
    const w = 1 + ((d + i) % 3)
    if (i % 2 === 0) bars.push(<rect key={i} x={x} y="0" width={w} height="30" fill="#0F172A" />)
    x += w + (i % 2 === 0 ? 0 : 0.2)
  }
  return <svg viewBox={`0 0 ${x} 30`} preserveAspectRatio="none" className={className}>{bars}</svg>
}
