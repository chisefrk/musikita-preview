import { Cover } from './Cover'
import { Equalizer } from './Bits'
import { Icon } from './Icon'
import type { Track } from '../data/dummy'

interface TrackRowProps {
  track: Track
  active?: boolean
  playing?: boolean
  onOpen: (track: Track) => void
}

export function TrackRow({ track, active, playing, onOpen }: TrackRowProps) {
  return (
    <button
      onClick={() => onOpen(track)}
      className={`group flex w-full items-center gap-3 rounded-2xl px-2 py-2 text-left transition-colors ${
        active ? 'bg-surface-2' : 'hover:bg-surface-2/70'
      }`}
    >
      <div className="relative">
        <Cover hue={track.hue} label={track.album} size="sm" className="h-12 w-12" rounded="rounded-xl" />
        <span className="absolute inset-0 flex items-center justify-center rounded-xl bg-black/35 opacity-0 transition-opacity group-hover:opacity-100">
          <Icon.play size={20} className="text-white" />
        </span>
      </div>
      <div className="min-w-0 flex-1">
        <p className={`truncate text-sm font-semibold ${active ? 'text-primary' : 'text-on'}`}>{track.title}</p>
        <p className="truncate text-xs text-on-variant">{track.artist}</p>
      </div>
      {active && playing ? (
        <Equalizer playing className="mr-1" />
      ) : (
        <span className="text-xs tabular-nums text-on-variant">{track.duration}</span>
      )}
      <Icon.more size={18} className="text-on-variant opacity-0 transition-opacity group-hover:opacity-100" />
    </button>
  )
}
