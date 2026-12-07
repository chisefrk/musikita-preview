import { useEffect, useRef, useState } from 'react'

// A small CSS-only equalizer that animates when `playing` is true.
export function Equalizer({ playing, className = '' }: { playing: boolean; className?: string }) {
  const bar = 'w-[3px] rounded-full bg-primary origin-bottom'
  return (
    <span className={`inline-flex h-4 items-end gap-[2px] ${className}`} aria-hidden="true">
      <span className={`${bar} ${playing ? 'animate-eq-1' : 'h-1/2'}`} />
      <span className={`${bar} ${playing ? 'animate-eq-2' : 'h-full'}`} />
      <span className={`${bar} ${playing ? 'animate-eq-3' : 'h-1/3'}`} />
    </span>
  )
}

// Progress bar that fills over the mock duration while playing (no audio).
export function useMockProgress(durationSeconds: number, playing: boolean, startAt = 0) {
  const [elapsed, setElapsed] = useState(startAt)
  const raf = useRef<number>(0)
  const last = useRef<number>(0)

  useEffect(() => {
    if (!playing) return
    last.current = performance.now()
    const tick = (now: number) => {
      const dt = (now - last.current) / 1000
      last.current = now
      setElapsed((e) => (e + dt >= durationSeconds ? 0 : e + dt))
      raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf.current)
  }, [playing, durationSeconds])

  const seek = (fraction: number) => setElapsed(Math.max(0, Math.min(1, fraction)) * durationSeconds)
  return { elapsed, seek }
}

export const fmtTime = (s: number) => {
  const m = Math.floor(s / 60)
  const sec = Math.floor(s % 60)
  return `${m}:${sec.toString().padStart(2, '0')}`
}

export function SectionHeader({ title, action }: { title: string; action?: string }) {
  return (
    <div className="mb-3 flex items-baseline justify-between px-1">
      <h2 className="text-[17px] font-bold tracking-tight text-on">{title}</h2>
      {action && <button className="text-xs font-semibold text-on-variant hover:text-primary">{action}</button>}
    </div>
  )
}
