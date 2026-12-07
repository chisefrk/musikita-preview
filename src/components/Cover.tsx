import { coverGradient, initials } from '../data/dummy'

interface CoverProps {
  hue: number
  label: string
  className?: string
  rounded?: string
  size?: 'sm' | 'md' | 'lg'
}

// Generated cover art: gradient + initials + subtle pattern. No external images.
export function Cover({ hue, label, className = '', rounded = 'rounded-2xl', size = 'md' }: CoverProps) {
  const textSize =
    size === 'sm' ? 'text-sm' : size === 'lg' ? 'text-5xl' : 'text-xl'
  return (
    <div
      className={`relative overflow-hidden ${rounded} ${className}`}
      style={{ background: coverGradient(hue) }}
      aria-label={`Sampul ${label}`}
      role="img"
    >
      {/* soft radial sheen */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(120% 80% at 20% 0%, rgba(255,255,255,0.35) 0%, rgba(255,255,255,0) 55%)',
        }}
      />
      {/* concentric rings */}
      <svg className="pointer-events-none absolute -right-6 -bottom-8 h-3/4 w-3/4 opacity-25" viewBox="0 0 100 100" aria-hidden="true">
        {[48, 36, 24, 12].map((r) => (
          <circle key={r} cx="50" cy="50" r={r} fill="none" stroke="white" strokeWidth="1.2" />
        ))}
      </svg>
      <span className={`absolute bottom-2 left-3 font-bold tracking-tight text-white/95 ${textSize} drop-shadow`}>
        {initials(label)}
      </span>
    </div>
  )
}
