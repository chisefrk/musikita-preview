// Minimal inline icon set (no external icon package, no images).
import type { SVGProps } from 'react'

type IconProps = SVGProps<SVGSVGElement> & { size?: number }

function Base({ size = 24, children, ...rest }: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...rest}
    >
      {children}
    </svg>
  )
}

export const Icon = {
  home: (p: IconProps) => (
    <Base {...p}>
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5 9.5V21h14V9.5" />
      <path d="M9.5 21v-6h5v6" />
    </Base>
  ),
  search: (p: IconProps) => (
    <Base {...p}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </Base>
  ),
  library: (p: IconProps) => (
    <Base {...p}>
      <path d="M4 4v16" />
      <path d="M9 4v16" />
      <rect x="13" y="4" width="7" height="16" rx="1.5" />
    </Base>
  ),
  user: (p: IconProps) => (
    <Base {...p}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5" />
    </Base>
  ),
  play: (p: IconProps) => (
    <Base {...p}>
      <path d="M7 4.5v15l13-7.5z" fill="currentColor" stroke="none" />
    </Base>
  ),
  pause: (p: IconProps) => (
    <Base {...p}>
      <rect x="6" y="4.5" width="4" height="15" rx="1" fill="currentColor" stroke="none" />
      <rect x="14" y="4.5" width="4" height="15" rx="1" fill="currentColor" stroke="none" />
    </Base>
  ),
  next: (p: IconProps) => (
    <Base {...p}>
      <path d="M6 5v14l9-7z" fill="currentColor" stroke="none" />
      <path d="M18 5v14" />
    </Base>
  ),
  prev: (p: IconProps) => (
    <Base {...p}>
      <path d="M18 5v14l-9-7z" fill="currentColor" stroke="none" />
      <path d="M6 5v14" />
    </Base>
  ),
  heart: (p: IconProps) => (
    <Base {...p}>
      <path d="M12 20s-7-4.6-7-9.6C5 7.4 6.9 5.5 9.2 5.5c1.4 0 2.4.7 2.8 1.5.4-.8 1.4-1.5 2.8-1.5 2.3 0 4.2 1.9 4.2 4.9 0 5-7 9.6-7 9.6z" />
    </Base>
  ),
  'heart-fill': (p: IconProps) => (
    <Base {...p}>
      <path
        d="M12 20s-7-4.6-7-9.6C5 7.4 6.9 5.5 9.2 5.5c1.4 0 2.4.7 2.8 1.5.4-.8 1.4-1.5 2.8-1.5 2.3 0 4.2 1.9 4.2 4.9 0 5-7 9.6-7 9.6z"
        fill="currentColor"
      />
    </Base>
  ),
  download: (p: IconProps) => (
    <Base {...p}>
      <path d="M12 4v11" />
      <path d="m7.5 11 4.5 4.5 4.5-4.5" />
      <path d="M5 20h14" />
    </Base>
  ),
  history: (p: IconProps) => (
    <Base {...p}>
      <path d="M3 12a9 9 0 1 0 3-6.7" />
      <path d="M3 4v5h5" />
      <path d="M12 8v4.5l3 1.8" />
    </Base>
  ),
  chevron: (p: IconProps) => (
    <Base {...p}>
      <path d="m9 6 6 6-6 6" />
    </Base>
  ),
  'chevron-down': (p: IconProps) => (
    <Base {...p}>
      <path d="m6 9 6 6 6-6" />
    </Base>
  ),
  close: (p: IconProps) => (
    <Base {...p}>
      <path d="m6 6 12 12M18 6 6 18" />
    </Base>
  ),
  more: (p: IconProps) => (
    <Base {...p}>
      <circle cx="5" cy="12" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="19" cy="12" r="1.3" fill="currentColor" stroke="none" />
    </Base>
  ),
  shuffle: (p: IconProps) => (
    <Base {...p}>
      <path d="M16 4h4v4" />
      <path d="M20 4 4 20" />
      <path d="M4 4l5 5" />
      <path d="m15 15 5 5" />
      <path d="M16 20h4v-4" />
    </Base>
  ),
  moon: (p: IconProps) => (
    <Base {...p}>
      <path d="M20 14.5A8 8 0 0 1 9.5 4 7 7 0 1 0 20 14.5z" />
    </Base>
  ),
  sun: (p: IconProps) => (
    <Base {...p}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </Base>
  ),
  school: (p: IconProps) => (
    <Base {...p}>
      <path d="M12 3 2 8l10 5 10-5-10-5z" />
      <path d="M6 10v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5" />
    </Base>
  ),
  mic: (p: IconProps) => (
    <Base {...p}>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0" />
      <path d="M12 18v3" />
    </Base>
  ),
  users: (p: IconProps) => (
    <Base {...p}>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5" />
      <path d="M16 5.2A3.2 3.2 0 0 1 16 11" />
      <path d="M17.5 14.7c2 .6 3.5 2.2 3.5 4.3" />
    </Base>
  ),
  sparkle: (p: IconProps) => (
    <Base {...p}>
      <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />
      <path d="M18 15l.9 2.1L21 18l-2.1.9L18 21l-.9-2.1L15 18l2.1-.9z" />
    </Base>
  ),
  clock: (p: IconProps) => (
    <Base {...p}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 1.8" />
    </Base>
  ),
  lyrics: (p: IconProps) => (
    <Base {...p}>
      <path d="M4 6h10M4 11h7M4 16h12" />
      <path d="M17 9v8.5a2.5 2.5 0 1 1-2-2.45" />
    </Base>
  ),
  queue: (p: IconProps) => (
    <Base {...p}>
      <path d="M4 6h16M4 12h16M4 18h9" />
      <path d="M18 15v5l4-2.5z" fill="currentColor" stroke="none" />
    </Base>
  ),
  settings: (p: IconProps) => (
    <Base {...p}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z" />
    </Base>
  ),
}

export type IconName = keyof typeof Icon
