// A one-shot burst of confetti from the centre of its (relative) parent. Pure CSS, no state.
const COLORS = ['#D94F1C', '#F4743B', '#FDBA74', '#10B981', '#1A2B4A', '#FACC15']
const PIECES = Array.from({ length: 34 }, (_, i) => {
  const a = (i / 34) * Math.PI * 2 + (i % 3) * 0.3
  const d = 90 + ((i * 37) % 120)
  return { dx: Math.cos(a) * d, dy: Math.sin(a) * d - 40, rot: ((i * 83) % 720) - 360, c: COLORS[i % COLORS.length], w: 5 + (i % 3) * 2, delay: (i % 5) * 25, round: i % 4 === 0 }
})

export default function Confetti({ className = '' }) {
  return (
    <span aria-hidden className={`pointer-events-none absolute left-1/2 top-1/2 z-10 h-0 w-0 ${className}`}>
      {PIECES.map((p, i) => (
        <span key={i} className="absolute block" style={{ width: p.w, height: p.round ? p.w : p.w * 2, borderRadius: p.round ? 9999 : 2, background: p.c, '--dx': `${p.dx}px`, '--dy': `${p.dy}px`, '--rot': `${p.rot}deg`, animation: `scan-confetti 1.1s cubic-bezier(.15,.7,.3,1) ${p.delay}ms both` }} />
      ))}
    </span>
  )
}
