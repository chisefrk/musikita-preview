import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { albums, albumTracks, coverGradient, lyrics, lyricsByTrack, tracks, type Track } from './data/dummy';
import { GenerativeEngine } from './audio/engine';
import { CATEGORIES, CATEGORY_QUERIES, FOR_YOU_QUERY, IS_NATIVE, fetchAudioBlob, fetchNativeAudioBlob, prefetchNextTrack, resolveDirectStream, upgradeThumb, ytSearch } from './data/yt';
import { NativePlayer } from './player/native';

const SILENT_WAV = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';

type Tab = 'home' | 'search' | 'library' | 'profile';
type View = 'tabs' | 'album' | 'player';
type MenuState = null | { kind: 'player' } | { kind: 'album' } | { kind: 'track'; id: string } | { kind: 'theme' };

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/* Inline SVG icon set (no emoji as icons). */
const paths: Record<string, string> = {
  home: 'M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z',
  search: 'M10 2a8 8 0 1 0 4.9 14.3l5 5 1.5-1.4-5-5A8 8 0 0 0 10 2m0 2a6 6 0 1 1 0 12 6 6 0 0 1 0-12',
  library: 'M4 4h3v16H4zM9 4h3v16H9zM14.5 5.2l2.9-.8 4.1 15-2.9.8z',
  user: 'M12 12a5 5 0 1 0-5-5 5 5 0 0 0 5 5m0 2c-4.4 0-8 2.2-8 5v1h16v-1c0-2.8-3.6-5-8-5',
  play: 'M8 5v14l11-7z',
  pause: 'M6 5h4v14H6zM14 5h4v14h-4z',
  next: 'M6 6l8.5 6L6 18zM16 6h2v12h-2z',
  prev: 'M6 6h2v12H6zM18 6l-8.5 6L18 18z',
  heart: 'M12 21C7 16.5 3 13.3 3 9.3A4.8 4.8 0 0 1 7.8 4.5c1.7 0 3.2.9 4.2 2.2a5.3 5.3 0 0 1 4.2-2.2A4.8 4.8 0 0 1 21 9.3c0 4-4 7.2-9 11.7',
  shuffle: 'M10.59 9.17 5.41 4 4 5.41l5.17 5.17 1.42-1.41zM14.83 13.41l-1.41 1.41 3.17 3.17H9v2h10.59l-3.17 3.17 1.41 1.41L22.41 18l-7.58-7.59zM14.83 4.83l-1.41-1.41L22.41 12l-4.58 4.58-1.41-1.41L19.59 12l-4.76-4.76z',
  sun: 'M12 17a5 5 0 1 1 5-5 5 5 0 0 1-5 5m0-16 1.2 2.6h-2.4zm0 18 1.2 2.6h-2.4zM2 11h2.6v2H2zm17.4 0H22v2h-2.6zM4.2 3.4l2.3 1.6-1.3 1.9L2.9 5.3zm14.9 14.3 1.6 2.3-1.9 1.3-1.6-2.3zM19.8 3.4l1.6 2.3-2.3 1.6L17.8 5.4zM5.2 17.5l1.3 1.9-2.3 1.6-1.6-2.3z',
  moon: 'M20.6 14.2A8.5 8.5 0 0 1 9.8 3.4a.6.6 0 0 0-.8-.8 10.5 10.5 0 1 0 12.4 12.4.6.6 0 0 0-.8-.8',
  chevDown: 'M6 9l6 6 6-6-1.4-1.4L12 12.2 7.4 7.6z',
  chevLeft: 'M15.4 5.4 8.8 12l6.6 6.6-1.5 1.5L5.8 12l8.1-8.1z',
  dotsV: 'M12 5a1.8 1.8 0 1 0 0-3.6A1.8 1.8 0 0 0 12 5m0 8.8a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6m0 8.8a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6',
  download: 'M11 3h2v9.2l3.2-3.2 1.4 1.4L12 16 6.4 10.4 7.8 9 11 12.2zM5 19h14v2H5z',
  check: 'M9.5 16.2 5.3 12l-1.4 1.4 5.6 5.6 11-11L19.1 6.6z',
  plus: 'M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z',
  repeat: 'M17 2.5 21 6.5l-4 4V7H8a3 3 0 0 0-3 3v1H3v-1a5 5 0 0 1 5-5h9zm-10 19-4-4 4-4v3.5h9a3 3 0 0 0 3-3V13h2v1a5 5 0 0 1-5 5H7z',
  queue: 'M4 6h13v2H4zM4 11h13v2H4zM4 16h8v2H4zM16 15l6 3.5-6 3.5z',
  retry: 'M17.65 6.35A7.95 7.95 0 0 0 12 4a8 8 0 1 0 7.73 10h-2.08A6 6 0 1 1 12 6c1.66 0 3.14.69 4.22 1.78L13 11h7V4z',
};

function Icon({ name, size = 22, className = '' }: { name: string; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}

/* Abstract CSS/SVG artwork — gradient + soft shapes + initial. No real artist photos. */
function Artwork({ hue, title, size, radius = 16, big = false }: { hue: number; title: string; size: number; radius?: number; big?: boolean }) {
  return (
    <div
      className="relative shrink-0 overflow-hidden shadow-2xl"
      style={{ width: `min(${size}px, 100%)`, aspectRatio: '1', borderRadius: radius, background: coverGradient(hue) }}
      aria-hidden
    >
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
        <circle cx="78" cy="18" r="26" fill="rgba(255,255,255,0.16)" />
        <circle cx="18" cy="82" r="34" fill="rgba(0,0,0,0.18)" />
        <path d="M0 74 Q 25 62 50 72 T 100 68 V100 H0 Z" fill="rgba(0,0,0,0.22)" />
        <path d="M0 82 Q 30 72 55 80 T 100 78 V100 H0 Z" fill="rgba(0,0,0,0.28)" />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center font-display text-white/90" style={{ fontSize: size * (big ? 0.34 : 0.36) }}>
        {title.charAt(0)}
      </div>
      <div className="pointer-events-none absolute inset-0" style={{ boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.18), inset 0 -18px 30px rgba(0,0,0,0.25)' }} />
    </div>
  );
}

/* Real artwork when the track has a thumbnail; gradient-initial fallback.
   v21 cover/title sync fix: the <img> is keyed by its own URL and stays
   invisible until THAT url has loaded — until then the current track's
   gradient+initial shows underneath, so a track change can never paint
   the previous track's cover under the new title. Load/error state is
   compared against the current src, so a late result from the previous
   track is ignored instead of leaking into the new track. */
function TrackArt({ t, size = 48, radius = 12, big = false }: { t: Track; size?: number; radius?: number; big?: boolean }) {
  const src = t.thumb ? (big ? upgradeThumb(t.thumb) : t.thumb) : '';
  const [loadedSrc, setLoadedSrc] = useState('');
  const [errSrc, setErrSrc] = useState('');
  const showImg = src !== '' && errSrc !== src;
  return (
    <span
      className="relative block shrink-0 overflow-hidden shadow-2xl"
      style={{ width: `min(${size}px, 100%)`, aspectRatio: '1', borderRadius: radius }}
      aria-hidden
    >
      <Artwork hue={t.hue} title={t.title} size={size} radius={radius} big={big} />
      {showImg && (
        <img
          key={src}
          src={src}
          alt=""
          loading="lazy"
          onLoad={() => setLoadedSrc(src)}
          onError={() => setErrSrc(src)}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-200 ${loadedSrc === src ? 'opacity-100' : 'opacity-0'}`}
        />
      )}
    </span>
  );
}

/* Thin indeterminate ring around the play button while buffering (v21).
   Replaces the old "memuat lagu asli… %" text — no percentage, no label
   duplicating what the visual already shows. */
function BufferRing() {
  return (
    <svg className="buffer-ring pointer-events-none absolute left-1/2 top-1/2 h-11 w-11 -translate-x-1/2 -translate-y-1/2" viewBox="0 0 44 44" aria-hidden="true">
      <circle cx="22" cy="22" r="20" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="2.5" />
      <circle cx="22" cy="22" r="20" fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="34 92" />
    </svg>
  );
}

function SkeletonRow() {
  return (
    <div className="flex min-h-[60px] items-center gap-3 rounded-[20px] px-3 py-2" aria-hidden>
      <div className="h-12 w-12 shrink-0 animate-pulse rounded-xl bg-surface-3" />
      <div className="flex-1 space-y-2">
        <div className="h-3.5 w-2/3 animate-pulse rounded-full bg-surface-3" />
        <div className="h-3 w-1/3 animate-pulse rounded-full bg-surface-3" />
      </div>
    </div>
  );
}

/* Thin seek bar with knob — click or drag to seek. */
function SeekBar({ value, max, onSeek }: { value: number; max: number; onSeek: (sec: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;

  const seekFromClientX = (clientX: number) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
    onSeek(ratio * max);
  };

  return (
    <div
      ref={ref}
      role="slider"
      aria-label="Progres lagu"
      aria-valuemin={0}
      aria-valuemax={Math.round(max)}
      aria-valuenow={Math.round(value)}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') onSeek(Math.min(max, value + 5));
        if (e.key === 'ArrowLeft') onSeek(Math.max(0, value - 5));
      }}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setDragging(true); seekFromClientX(e.clientX); }}
      onPointerMove={(e) => { if (dragging) seekFromClientX(e.clientX); }}
      onPointerUp={() => setDragging(false)}
      onPointerCancel={() => setDragging(false)}
      className="group relative flex h-11 cursor-pointer touch-none items-center"
    >
      <div className="relative h-[3px] w-full rounded-full bg-white/15">
        <div className="absolute inset-y-0 left-0 rounded-full bg-white/85" style={{ width: `${pct}%` }} />
        <div
          className={`clay-ball absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full transition-transform ${dragging ? 'scale-125' : 'group-hover:scale-110'}`}
          style={{ left: `${pct}%` }}
        />
      </div>
    </div>
  );
}

/* The iPod-style circular control wheel from the reference. */
function ClickWheel({ playing, shuffle, buffering, onToggle, onNext, onPrev, onShuffle }: {
  playing: boolean; shuffle: boolean; buffering: boolean;
  onToggle: () => void; onNext: () => void; onPrev: () => void; onShuffle: () => void;
}) {
  /* Buttons are sized as a fraction of the wheel (not fixed px) so the
     geometry holds at every wheel diameter: each button circle stays
     fully inside the wheel with a clear gap to the center hole. The
     44px minimums keep every touch target ≥44px even on short screens
     where the wheel shrinks; glyphs are ~28px (v21). */
  const btn = 'absolute flex aspect-square min-h-[44px] w-[21%] min-w-[44px] items-center justify-center rounded-full text-neutral-200 transition-all duration-150 active:scale-90';
  return (
    <div className="clay relative aspect-square w-[min(236px,62vw,27dvh)] rounded-full" data-wheel>
      {/* center hole */}
      <div
        className="clay-inset absolute left-1/2 top-1/2 aspect-square w-[26%] -translate-x-1/2 -translate-y-1/2 rounded-full"
        aria-hidden
        data-wheel-hole
      />
      <button
        onClick={onShuffle}
        aria-label={shuffle ? 'Matikan acak' : 'Acak'}
        aria-pressed={shuffle}
        className={`${btn} left-1/2 top-[6%] -translate-x-1/2 flex-col ${shuffle ? 'clay-inset' : ''}`}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className={`h-auto w-[56%] ${shuffle ? 'text-[var(--accent)]' : 'text-neutral-400'}`} aria-hidden="true">
          <path d="M2 18h4l10-12h4" />
          <path d="m18 2 4 4-4 4" />
          <path d="M2 6h4l2.5 3" />
          <path d="M14.5 15 16 18h4" />
          <path d="m18 14 4 4-4 4" />
        </svg>
        <span className={`mt-[3%] aspect-square w-[14%] rounded-full ${shuffle ? 'bg-[var(--accent)]' : 'bg-transparent'}`} />
      </button>
      <button onClick={onPrev} aria-label="Sebelumnya" className={`${btn} left-[6%] top-1/2 -translate-y-1/2`}>
        <Icon name="prev" size={28} />
      </button>
      <button onClick={onNext} aria-label="Berikutnya" className={`${btn} right-[6%] top-1/2 -translate-y-1/2`}>
        <Icon name="next" size={28} />
      </button>
      <button onClick={onToggle} aria-label={playing ? 'Jeda' : 'Putar'} className={`${btn} bottom-[6%] left-1/2 -translate-x-1/2`}>
        <Icon name={playing ? 'pause' : 'play'} size={28} />
        {buffering && <BufferRing />}
      </button>
    </div>
  );
}

function EqBars() {
  return (
    <span className="flex h-3.5 items-end gap-[2.5px]" aria-hidden>
      <span className="animate-eq-1 w-[3px] rounded-full bg-white" style={{ height: '40%' }} />
      <span className="animate-eq-2 w-[3px] rounded-full bg-white" style={{ height: '80%' }} />
      <span className="animate-eq-3 w-[3px] rounded-full bg-white" style={{ height: '55%' }} />
    </span>
  );
}

function MenuCard({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`z-30 min-w-[190px] overflow-hidden rounded-2xl bg-[#2a2a2a] py-1.5 shadow-2xl ring-1 ring-white/10 ${className}`}>
      {children}
    </div>
  );
}

function MenuItem({ label, onClick, danger = false }: { label: string; onClick: () => void; danger?: boolean }) {
  return (
    <button onClick={onClick} className={`flex min-h-[44px] w-full items-center px-4 text-left text-sm ${danger ? 'text-red-300' : 'text-neutral-100'} transition-colors hover:bg-white/5`}>
      {label}
    </button>
  );
}

function TrackRow({ t, active, liked = false, onPlay }: { t: Track; active: boolean; liked?: boolean; onPlay: (t: Track) => void }) {
  return (
    <button
      onClick={() => onPlay(t)}
      className={`flex min-h-[60px] w-full items-center gap-3 rounded-[20px] px-3 py-2 text-left transition-all duration-200 active:scale-[0.99] ${active ? 'clay-inset' : 'clay-soft'}`}
    >
      <TrackArt key={t.id} t={t} />
      <span className="min-w-0 flex-1">
        <span className={`block truncate text-[15px] font-medium ${active ? 'text-primary' : 'text-on'}`}>{t.title}</span>
        <span className="block truncate text-[13px] text-on-variant">{t.artist}{t.duration ? ` · ${t.duration}` : ''}</span>
      </span>
      {liked && <Icon name="heart" size={16} className="text-accent" />}
      <span className="text-[13px] text-on-variant">{t.duration}</span>
    </button>
  );
}

export default function App() {
  const [tab, setTab] = useState<Tab>('home');
  const [light, setLight] = useState(false);
  const [view, setView] = useState<View>('tabs');
  const [albumView, setAlbumView] = useState<{ title: string; artist: string; hue: number; thumb?: string; list: Track[] } | null>(null);
  const [playerFrom, setPlayerFrom] = useState<'tabs' | 'album'>('tabs');
  const [queue, setQueue] = useState<Track[]>(() => albumTracks('Rumah Paling Jauh'));
  const [current, setCurrent] = useState<Track>(tracks[0]);
  const [playing, setPlaying] = useState(false);
  const [pos, setPos] = useState(20);
  const [duration, setDuration] = useState(tracks[0].seconds);
  const [shuffle, setShuffle] = useState(false);
  /* Proper shuffle: a shuffled play order played through without repeats,
     plus a history stack so Prev returns to what actually played. */
  const [shuffleOrder, setShuffleOrder] = useState<string[]>([]);
  const [history, setHistory] = useState<string[]>([]);
  const [likedStore, setLikedStore] = useState<Record<string, Track>>(() => {
    try {
      const raw = localStorage.getItem('musikita-likes');
      if (raw) return JSON.parse(raw) as Record<string, Track>;
    } catch { /* abaikan */ }
    return {};
  });
  const liked: Record<string, boolean> = useMemo(() => {
    const m: Record<string, boolean> = {};
    for (const id of Object.keys(likedStore)) m[id] = true;
    return m;
  }, [likedStore]);
  const [recents, setRecents] = useState<Track[]>(() => {
    try {
      const raw = localStorage.getItem('musikita-recents');
      if (raw) return JSON.parse(raw) as Track[];
    } catch { /* abaikan */ }
    return [];
  });
  const [albumLiked, setAlbumLiked] = useState<Record<string, boolean>>({});
  const [albumDl, setAlbumDl] = useState<Record<string, boolean>>({});
  const [showLyrics, setShowLyrics] = useState(false);
  const [showQueue, setShowQueue] = useState(false);
  const [repeat, setRepeat] = useState<'off' | 'all' | 'one'>('all');
  const [menu, setMenu] = useState<MenuState>(null);
  const [query, setQuery] = useState('');
  const homeGenre = 'Semua';
  const [theme, setTheme] = useState<'clay' | 'material'>(() => (typeof localStorage !== 'undefined' && localStorage.getItem('musikita-theme') === 'material' ? 'material' : 'clay'));
  /* Real-data state */
  const [demoMode, setDemoMode] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [playNotice, setPlayNotice] = useState('');
  const failCountRef = useRef(0);
  const unlockedRef = useRef(false);
  const currentRef = useRef(current);
  currentRef.current = current;
  const blobTriedRef = useRef(false);
  const watchdogRef = useRef<number | undefined>(undefined);
  /* v19 safety net: ExoPlayer bisa macet tanpa error (buffering selamanya).
     nativeProgressRef = player benar-benar bergerak; nativeFallbackRef =
     lagu ini diputar lewat unduhan per-potongan (elemen audio), bukan ExoPlayer. */
  const nativeProgressRef = useRef(false);
  const nativeRetriedRef = useRef(false);
  const nativeFallbackRef = useRef(false);
  const nativeWatchdogRef = useRef<number | undefined>(undefined);
  const [, setStreamFallback] = useState(false);
  const [, setPlaySource] = useState<'direct' | 'server' | 'demo' | null>(null);
  const [directReason, setDirectReason] = useState('');
  const [streamLoading, setStreamLoading] = useState(0); // 0 = tidak memuat, >0 = sedang memuat (angka persen tidak lagi ditampilkan, v21)
  const [streamBuffering, setStreamBuffering] = useState(false); // buffering di tengah lagu (event player/elemen audio) → ring
  const loadSeqRef = useRef(0);
  const [homeData, setHomeData] = useState<Record<string, Track[]>>({});
  const [homeLoading, setHomeLoading] = useState(true);
  const [forYou, setForYou] = useState<Track[]>([]);
  const [forYouLoading, setForYouLoading] = useState(true);
  const [searchResults, setSearchResults] = useState<Track[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const homeCacheRef = useRef<Record<string, Track[]>>({});
  const playedRef = useRef(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const directRef = useRef(false);
  const modeRef = useRef<'stream' | 'engine'>('engine');
  const demoTracks = homeGenre === 'Semua' ? tracks : tracks.filter((t) => t.genre === homeGenre);
  const homeTracks = demoMode ? demoTracks : (homeData[homeGenre] ?? []);

  /* Generative audio: pressing play produces real (synthesized) sound. */
  const engineRef = useRef<GenerativeEngine | null>(null);
  const loadedIdRef = useRef<string | null>(null);
  const audioOk = typeof window !== 'undefined' && ('AudioContext' in window || 'webkitAudioContext' in window);
  const getEngine = () => {
    if (!engineRef.current) engineRef.current = new GenerativeEngine();
    return engineRef.current;
  };
  const repeatRef = useRef(repeat);
  repeatRef.current = repeat;
  const queueRef = useRef(queue);
  queueRef.current = queue;
  const playingRef = useRef(false);

  useEffect(() => {
    document.documentElement.classList.toggle('light', light);
    document.documentElement.classList.toggle('dark', !light);
  }, [light]);

  useEffect(() => {
    document.documentElement.classList.toggle('material', theme === 'material');
    try { localStorage.setItem('musikita-theme', theme); } catch { /* abaikan */ }
  }, [theme]);

  const pausePlayback = () => {
    if (modeRef.current === 'stream') {
      if (IS_NATIVE && !nativeFallbackRef.current) void NativePlayer.pause().catch(() => {});
      else audioRef.current?.pause();
    } else getEngine().pause();
  };
  const resumePlayback = () => {
    if (modeRef.current === 'stream') {
      if (IS_NATIVE && !nativeFallbackRef.current) {
        void NativePlayer.play().catch(() => {});
        /* Lanjut setelah jeda saat buffering: pasang lagi watchdog macet. */
        if (!nativeProgressRef.current && currentRef.current.videoId) armNativeWatchdog(currentRef.current, loadSeqRef.current);
      } else void audioRef.current?.play().catch(() => { /* ditangani onError */ });
    } else void getEngine().play();
  };

  const startTrack = (t: Track) => {
    setCurrent(t);
    setPos(0);
    setDuration(t.seconds || 0);
    setPlaying(true);
    playingRef.current = true;
    setStreamFallback(false);
    setPlaySource(null);
    setDirectReason('');
    playedRef.current = true;
    loadedIdRef.current = t.id;
    /* Riwayat putar (Putar lagi) */
    setRecents((prev) => {
      const next = [t, ...prev.filter((x) => x.id !== t.id)].slice(0, 20);
      try { localStorage.setItem('musikita-recents', JSON.stringify(next)); } catch { /* abaikan */ }
      return next;
    });
    const audio = audioRef.current;
    if (t.videoId && !demoMode && (audio || IS_NATIVE)) {
      modeRef.current = 'stream';
      getEngine().pause();
      const seq = ++loadSeqRef.current;
      setStreamLoading(1);
      setStreamBuffering(false);
      directRef.current = false;
      blobTriedRef.current = false;
      nativeProgressRef.current = false;
      nativeRetriedRef.current = false;
      nativeFallbackRef.current = false;
      window.clearTimeout(nativeWatchdogRef.current);
      /* Native: ExoPlayer memutar URL googlevideo langsung (streaming
         progresif + UA benar + notifikasi) — jalur Metrolist. */
      if (IS_NATIVE) {
        /* Priming elemen audio di dalam gesture klik: jalur cadangan
           per-potongan memutar lewat elemen ini, dan WebView menolak
           play() async tanpa priming (pelajaran v16). */
        if (audio && !unlockedRef.current) {
          unlockedRef.current = true;
          audio.src = SILENT_WAV;
          void audio.play().then(() => audio.pause()).catch(() => { /* tetap lanjut */ });
        }
        const prefetchNextNative = () => {
          const list = queueRef.current;
          const idx = list.findIndex((x) => x.id === t.id);
          const next = list.length ? list[(idx + 1) % list.length] : undefined;
          if (next?.videoId && next.id !== t.id) prefetchNextTrack(next.videoId);
        };
        void resolveDirectStream(t.videoId!)
          .then(async ({ url: direct, reason, ua }) => {
            if (loadSeqRef.current !== seq) return;
            if (!direct) { setDirectReason(reason); setStreamLoading(0); skipAfterFailure(reason); return; }
            directRef.current = true;
            setPlaySource('direct');
            try {
              await NativePlayer.load({ url: direct, ua: ua || '', title: t.title, artist: t.artist, artwork: t.thumb ? upgradeThumb(t.thumb) : '' });
              if (loadSeqRef.current !== seq) return;
              if (!playingRef.current) void NativePlayer.pause().catch(() => {});
              armNativeWatchdog(t, seq);
              prefetchNextNative();
            } catch {
              if (loadSeqRef.current === seq) { setStreamLoading(0); skipAfterFailure('player native gagal'); }
            }
          })
          .catch(() => { if (loadSeqRef.current === seq) { setStreamLoading(0); skipAfterFailure('jaringan'); } });
        return;
      }
      if (!audio) return;
      /* Unlock elemen audio di dalam gesture klik: WebView Android menolak
         play() yang dipanggil setelah await resolve (kehilangan konteks
         gesture) — priming dengan WAV senyap membuat play berikutnya lolos. */
      if (!unlockedRef.current) {
        unlockedRef.current = true;
        audio.src = SILENT_WAV;
        void audio.play().then(() => audio.pause()).catch(() => { /* tetap lanjut */ });
      }
      const prefetchNext = () => {
        const list = queueRef.current;
        const idx = list.findIndex((x) => x.id === t.id);
        const next = list.length ? list[(idx + 1) % list.length] : undefined;
        if (next?.videoId && next.id !== t.id) prefetchNextTrack(next.videoId);
      };
      const viaBlob = () => {
        void fetchAudioBlob(t.videoId!, (pct) => { if (loadSeqRef.current === seq) setStreamLoading(Math.max(1, pct)); })
          .then((url) => {
            if (loadSeqRef.current !== seq) return;
            setStreamLoading(0);
            setPlaySource('server');
            audio.src = url;
            audio.currentTime = 0;
            if (playingRef.current) void audio.play().catch(() => { /* error event → fallback */ });
            prefetchNext();
          })
          .catch(() => { if (loadSeqRef.current === seq) { setStreamLoading(0); onStreamError(); } });
      };
      /* Native = cara Metrolist penuh: streaming langsung saja, tanpa server.
         Gagal → beri tahu alasannya lalu lewati ke lagu berikutnya (maks 3x).
         Web tetap jalur blob server (CORS melarang resolve langsung). */
      void resolveDirectStream(t.videoId!)
        .then(({ url: direct, reason }) => {
          if (loadSeqRef.current !== seq) return;
          if (!direct) {
            setDirectReason(reason);
            if (IS_NATIVE) { setStreamLoading(0); skipAfterFailure(reason); return; }
            viaBlob();
            return;
          }
          directRef.current = true;
          setPlaySource('direct');
          audio.src = direct;
          audio.currentTime = 0;
          audio.load();
          const tryPlay = () => { if (playingRef.current && loadSeqRef.current === seq) void audio.play().catch(() => { /* dicoba lagi saat canplay */ }); };
          audio.addEventListener('canplay', function onCan() { audio.removeEventListener('canplay', onCan); if (loadSeqRef.current === seq) { setStreamLoading(0); tryPlay(); } });
          tryPlay();
          /* Watchdog: URL langsung tidak kunjung memberi data (mis. UA WebView
             ditolak googlevideo) → jatuh ke fetch native per potongan. */
          window.clearTimeout(watchdogRef.current);
          watchdogRef.current = window.setTimeout(() => {
            if (loadSeqRef.current !== seq || audio.readyState >= 2) return;
            if (IS_NATIVE && !blobTriedRef.current) { void nativeBlobFallback(t, seq); }
          }, 6000);
          prefetchNext();
        })
        .catch(() => { if (loadSeqRef.current === seq) { if (IS_NATIVE) { setStreamLoading(0); skipAfterFailure('jaringan'); } else viaBlob(); } });
    } else {
      modeRef.current = 'engine';
      setPlaySource('demo');
      if (audio) { audio.pause(); audio.removeAttribute('src'); }
      getEngine().load(t, true);
    }
  };

  /* Watchdog macet ExoPlayer: 9 detik tanpa posisi bergerak = stream
     ditolak diam-diam (403/stall tanpa error event). Jatuh ke unduhan
     per-potongan ≤1 MiB yang terbukti dilayani googlevideo. */
  const armNativeWatchdog = (t: Track, seq: number) => {
    window.clearTimeout(nativeWatchdogRef.current);
    nativeWatchdogRef.current = window.setTimeout(() => {
      if (loadSeqRef.current !== seq || modeRef.current !== 'stream') return;
      if (nativeProgressRef.current || nativeFallbackRef.current || !playingRef.current) return;
      void NativePlayer.stop().catch(() => {});
      void nativeBlobFallback(t, seq);
    }, 9000);
  };

  const nativeBlobFallback = async (t: Track, seq: number) => {
    blobTriedRef.current = true;
    nativeFallbackRef.current = true;
    window.clearTimeout(nativeWatchdogRef.current);
    const audio = audioRef.current;
    if (!audio || !t.videoId) return;
    setStreamLoading(1);
    try {
      const url = await fetchNativeAudioBlob(t.videoId, (pct) => { if (loadSeqRef.current === seq) setStreamLoading(Math.max(1, pct)); });
      if (loadSeqRef.current !== seq) return;
      setStreamLoading(0);
      setPlaySource('direct');
      audio.src = url;
      audio.currentTime = 0;
      audio.load();
      if (playingRef.current) void audio.play().catch(() => { /* canplay akan mencoba lagi */ });
      audio.addEventListener('canplay', function onCan() { audio.removeEventListener('canplay', onCan); if (loadSeqRef.current === seq && playingRef.current) void audio.play().catch(() => {}); });
    } catch (e) {
      if (loadSeqRef.current === seq) { setStreamLoading(0); skipAfterFailure(e instanceof Error ? e.message : 'jaringan'); }
    }
  };

  const skipAfterFailure = (reason: string) => {
    failCountRef.current += 1;
    if (failCountRef.current >= 3) {
      failCountRef.current = 0;
      setPlaying(false);
      playingRef.current = false;
      setStreamLoading(0);
      setStreamBuffering(false);
      setPlayNotice(`Beberapa lagu gagal diputar (${reason}). Cek koneksi lalu coba lagi.`);
      return;
    }
    setPlayNotice(`Lagu gagal diputar (${reason}), melewati…`);
    window.setTimeout(() => stepRef.current(1, true), 900);
  };

  const onStreamError = () => {
    if (modeRef.current !== 'stream') return;
    if (IS_NATIVE) {
      if (!nativeFallbackRef.current && current.videoId) { void NativePlayer.stop().catch(() => {}); void nativeBlobFallback(current, ++loadSeqRef.current); return; }
      skipAfterFailure(directReason || 'stream terputus');
      return;
    }
    /* Web: streaming langsung gagal di tengah jalan → coba jalur blob server. */
    if (directRef.current && current.videoId && !demoMode) {
      directRef.current = false;
      const t = current;
      const seq = ++loadSeqRef.current;
      const audio = audioRef.current;
      setStreamLoading(1);
      void fetchAudioBlob(t.videoId!, (pct) => { if (loadSeqRef.current === seq) setStreamLoading(Math.max(1, pct)); })
        .then((url) => {
          if (loadSeqRef.current !== seq || !audio) return;
          setStreamLoading(0);
          setPlaySource('server');
          setDirectReason('stream langsung terputus');
          audio.src = url;
          audio.currentTime = 0;
          if (playingRef.current) void audio.play().catch(() => { /* error event → generatif */ });
        })
        .catch(() => { if (loadSeqRef.current === seq) { setStreamLoading(0); onStreamError(); } });
      return;
    }
    /* Stream gagal total: lanjutkan lagu yang sama dengan mesin generatif. */
    modeRef.current = 'engine';
    setStreamFallback(true);
    setPlaySource('demo');
    const audio = audioRef.current;
    if (audio) { audio.pause(); audio.removeAttribute('src'); }
    loadedIdRef.current = current.id;
    getEngine().load(current, playing);
    if (playing) setPlaying(true);
  };

  /* v21: tombol coba-lagi setelah kegagalan berhenti (ikon retry + pesan
     singkat menggantikan teks persen lama). Memutar ulang lagu saat ini
     dari awal lewat jalur startTrack yang sama. */
  const retryCurrent = () => {
    failCountRef.current = 0;
    setPlayNotice('');
    startTrack(current);
  };

  const shuffledIds = (list: Track[], firstId: string) => {
    const rest = list.map((x) => x.id).filter((id) => id !== firstId);
    for (let i = rest.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [rest[i], rest[j]] = [rest[j], rest[i]];
    }
    return [firstId, ...rest];
  };

  const playTrack = (t: Track, q?: Track[]) => {
    const list = q && q.length ? q : t.videoId ? [t] : albumTracks(t.album).length ? albumTracks(t.album) : tracks;
    setQueue(list);
    setHistory([]);
    if (shuffle) setShuffleOrder(shuffledIds(list, t.id));
    startTrack(t);
  };

  const toggleShuffle = () => {
    const on = !shuffle;
    setShuffle(on);
    setHistory([]);
    if (on) setShuffleOrder(shuffledIds(queue, current.id));
  };

  const togglePlay = () => {
    if (playing) {
      pausePlayback();
      setPlaying(false);
      playingRef.current = false;
      return;
    }
    playingRef.current = true;
    if (loadedIdRef.current !== current.id) {
      startTrack(current);
      return;
    }
    resumePlayback();
    setPlaying(true);
  };

  const seekTo = (sec: number) => {
    setPos(sec);
    if (modeRef.current === 'stream' && IS_NATIVE && !nativeFallbackRef.current) {
      void NativePlayer.seekTo({ ms: Math.round(sec * 1000) }).catch(() => {});
    } else if (modeRef.current === 'stream' && audioRef.current) {
      try { audioRef.current.currentTime = sec; } catch { /* abaikan */ }
    } else {
      getEngine().seek(sec);
    }
  };

  const step = (dir: 1 | -1, auto = false) => {
    if (!queue.length) return;
    if (auto && dir === 1 && repeatRef.current === 'one') {
      seekTo(0);
      setPlaying(true);
      resumePlayback();
      return;
    }
    if (dir === -1 && !auto && pos > 3) { seekTo(0); return; }
    const byId = (id: string) => queue.find((t) => t.id === id);
    if (dir === -1) {
      /* Prev returns to what actually played before (history), shuffle or not. */
      const prevId = history[history.length - 1];
      const prev = prevId ? byId(prevId) : undefined;
      if (prev) {
        setHistory(history.slice(0, -1));
        startTrack(prev);
        return;
      }
      const i = queue.findIndex((t) => t.id === current.id);
      startTrack(queue[(i - 1 + queue.length) % queue.length]);
      return;
    }
    /* Next */
    if (shuffle) {
      if (queue.length === 1) { seekTo(0); setPlaying(true); resumePlayback(); return; }
      const order = shuffleOrder.length === queue.length ? shuffleOrder : shuffledIds(queue, current.id);
      const idx = order.indexOf(current.id);
      let nextId = idx >= 0 ? order[idx + 1] : undefined;
      if (!nextId) {
        /* Order exhausted: stop (repeat off) or reshuffle a fresh round. */
        if (auto && repeatRef.current === 'off') {
          pausePlayback();
          setPlaying(false);
          seekTo(0);
          return;
        }
        const fresh = shuffledIds(queue, current.id);
        setShuffleOrder(fresh);
        nextId = fresh[1];
      } else if (order !== shuffleOrder) {
        setShuffleOrder(order);
      }
      const n = nextId ? byId(nextId) : undefined;
      if (!n) return;
      setHistory([...history, current.id]);
      startTrack(n);
      return;
    }
    const i = queue.findIndex((t) => t.id === current.id);
    if (auto && repeatRef.current === 'off' && i === queue.length - 1) {
      pausePlayback();
      setPlaying(false);
      seekTo(0);
      return;
    }
    setHistory([...history, current.id]);
    startTrack(queue[(i + 1) % queue.length]);
  };
  const stepRef = useRef(step);
  stepRef.current = step;

  useEffect(() => {
    getEngine().onEnded = () => stepRef.current(1, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* Event ExoPlayer native: posisi, status, selesai, error. */
  useEffect(() => {
    if (!IS_NATIVE) return;
    let alive = true;
    const handles: { remove: () => Promise<void> }[] = [];
    void (async () => {
      handles.push(await NativePlayer.addListener('position', (e) => {
        if (!alive || modeRef.current !== 'stream' || nativeFallbackRef.current) return;
        if (e.posMs > 0) { nativeProgressRef.current = true; window.clearTimeout(nativeWatchdogRef.current); }
        setPos(e.posMs / 1000);
        if (e.durMs > 0) setDuration(e.durMs / 1000);
        setStreamBuffering(!!e.buffering);
        if (!e.buffering) setStreamLoading(0);
      }));
      handles.push(await NativePlayer.addListener('state', (e) => {
        if (!alive || modeRef.current !== 'stream' || nativeFallbackRef.current) return;
        if (e.isPlaying) { nativeProgressRef.current = true; window.clearTimeout(nativeWatchdogRef.current); failCountRef.current = 0; setPlayNotice(''); setStreamLoading(0); setStreamBuffering(false); }
        setPlaying(e.isPlaying);
        playingRef.current = e.isPlaying;
      }));
      handles.push(await NativePlayer.addListener('ended', () => {
        if (alive && modeRef.current === 'stream' && !nativeFallbackRef.current) stepRef.current(1, true);
      }));
      handles.push(await NativePlayer.addListener('error', (e) => {
        if (!alive || modeRef.current !== 'stream' || nativeFallbackRef.current) return;
        const t = currentRef.current;
        if (!nativeRetriedRef.current && t?.videoId) {
          /* URL mungkin kedaluwarsa/ditolak: resolve ulang segar sekali. */
          nativeRetriedRef.current = true;
          nativeProgressRef.current = false;
          const seq = ++loadSeqRef.current;
          void resolveDirectStream(t.videoId, true).then(async ({ url, ua }) => {
            if (loadSeqRef.current !== seq) return;
            if (!url) { void nativeBlobFallback(t, seq); return; }
            try {
              await NativePlayer.load({ url, ua: ua || '', title: t.title, artist: t.artist, artwork: t.thumb ? upgradeThumb(t.thumb) : '' });
              if (loadSeqRef.current === seq) armNativeWatchdog(t, seq);
            } catch { void nativeBlobFallback(t, seq); }
          }).catch(() => { void nativeBlobFallback(t, seq); });
          return;
        }
        if (t?.videoId) {
          /* Error kedua: streaming langsung ditolak — unduh per potongan. */
          void NativePlayer.stop().catch(() => {});
          void nativeBlobFallback(t, ++loadSeqRef.current);
          return;
        }
        skipAfterFailure(e.message || 'stream error');
      }));
    })();
    return () => { alive = false; handles.forEach((h) => void h.remove().catch(() => {})); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      if (modeRef.current === 'stream') return; // posisi dari event timeupdate
      if (audioOk) setPos(getEngine().getPos());
      else setPos((p) => p + 0.25);
    }, 250);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing]);

  useEffect(() => {
    if (!audioOk && modeRef.current === 'engine' && pos >= current.seconds) stepRef.current(1, true);
  }, [pos, current, audioOk]);

  /* --- Data asli dari Kurokawa --- */
  useEffect(() => {
    let cancelled = false;
    const loadCategory = async (cat: string) => {
      if (homeCacheRef.current[cat]) {
        setHomeData((m) => ({ ...m, [cat]: homeCacheRef.current[cat] }));
        return homeCacheRef.current[cat];
      }
      const list = await ytSearch(CATEGORY_QUERIES[cat], cat === 'Semua' ? 'Pop' : cat);
      homeCacheRef.current[cat] = list;
      if (!cancelled) setHomeData((m) => ({ ...m, [cat]: list }));
      return list;
    };
    (async () => {
      setHomeLoading(true);
      try {
        const first = await loadCategory(homeGenre);
        if (!cancelled && homeGenre === 'Semua' && first.length && !playedRef.current) {
          setCurrent(first[0]);
          setQueue(first);
          setDuration(first[0].seconds || 0);
          setPos(0);
        }
      } catch {
        if (!cancelled) { if (IS_NATIVE) setLoadError(true); else setDemoMode(true); }
      } finally {
        if (!cancelled) setHomeLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [homeGenre, reloadKey]);

  /* Mode demo tidak boleh lengket: coba hubungi server lagi tiap 12 detik
     (server bisa saja sedang restart sesaat saat app dibuka). */
  const retryBackend = async () => {
    try {
      const list = await ytSearch(CATEGORY_QUERIES['Semua'], 'Pop');
      homeCacheRef.current['Semua'] = list;
      setHomeData((m) => ({ ...m, Semua: list }));
      setDemoMode(false);
    } catch { /* tetap demo, dicoba lagi nanti */ }
  };
  useEffect(() => {
    if (!demoMode) return;
    const id = window.setInterval(() => { void retryBackend(); }, 12000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demoMode]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setForYouLoading(true);
      try {
        const list = await ytSearch(FOR_YOU_QUERY, 'Pop');
        if (!cancelled) setForYou(list);
      } catch {
        if (!cancelled) { if (IS_NATIVE) setLoadError(true); else setDemoMode(true); }
      } finally {
        if (!cancelled) setForYouLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  /* Pencarian asli, debounce 500ms; kosong → lagu populer. */
  useEffect(() => {
    if (demoMode) return;
    let cancelled = false;
    const q = query.trim();
    const id = window.setTimeout(async () => {
      setSearchLoading(true);
      try {
        const list = q ? await ytSearch(q, 'Pop') : (homeCacheRef.current['Semua'] ?? (await ytSearch(CATEGORY_QUERIES['Semua'], 'Pop')));
        if (!cancelled) setSearchResults(list);
      } catch {
        if (!cancelled) { if (IS_NATIVE) setLoadError(true); else setDemoMode(true); }
      } finally {
        if (!cancelled) setSearchLoading(false);
      }
    }, q ? 500 : 0);
    return () => { cancelled = true; window.clearTimeout(id); };
  }, [query, demoMode]);

  const togglePlayRef = useRef(togglePlay);
  togglePlayRef.current = togglePlay;
  const seekToRef = useRef(seekTo);
  seekToRef.current = seekTo;

  /* Lock-screen / headset controls on the phone. */
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: current.title,
      artist: current.artist,
      album: current.album,
      artwork: current.thumb ? [{ src: upgradeThumb(current.thumb), sizes: '544x544', type: 'image/jpeg' }] : [],
    });
    navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';
    navigator.mediaSession.setActionHandler('play', () => { if (!playing) togglePlayRef.current(); });
    navigator.mediaSession.setActionHandler('pause', () => { if (playing) togglePlayRef.current(); });
    navigator.mediaSession.setActionHandler('nexttrack', () => stepRef.current(1));
    navigator.mediaSession.setActionHandler('previoustrack', () => stepRef.current(-1));
    navigator.mediaSession.setActionHandler('seekto', (d) => { if (d.seekTime != null) seekToRef.current(d.seekTime); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, playing]);

  /* v21: unduh sampul lagu berikutnya di muka supaya pergantian lagu
     tidak menunggu jaringan (murni UI, tidak menyentuh jalur putar). */
  useEffect(() => {
    const i = queue.findIndex((t) => t.id === current.id);
    const next = i >= 0 && queue.length > 1 ? queue[(i + 1) % queue.length] : undefined;
    if (next?.thumb) { const im = new Image(); im.src = upgradeThumb(next.thumb); }
  }, [current.id, queue]);

  const trackLyrics = lyricsByTrack[current.id] ?? lyrics;
  const activeLyric = Math.min(trackLyrics.length - 1, Math.floor((pos / Math.max(1, duration || current.seconds)) * trackLyrics.length));
  const demoResults = useMemo(
    () => tracks.filter((t) => (t.title + t.artist + t.album).toLowerCase().includes(query.toLowerCase())),
    [query],
  );
  const results = demoMode ? demoResults : searchResults;
  /* Ring buffering tampil saat lagu sedang dimuat atau buffering ulang. */
  const buffering = streamLoading > 0 || streamBuffering;
  const forYouTracks = demoMode ? homeTracks : forYou;
  /* Koleksi Baru: album unik dari hasil kategori aktif (atau dummy di mode demo). */
  const collections = useMemo(() => {
    if (demoMode) {
      return albums.map((a) => ({ key: a.id, title: a.title, artist: a.artist, hue: a.hue, thumb: undefined as string | undefined, list: albumTracks(a.title) }));
    }
    const seen = new Map<string, { key: string; title: string; artist: string; hue: number; thumb?: string; list: Track[] }>();
    for (const t of homeTracks) {
      const key = `${t.album}|${t.artist}`;
      const ex = seen.get(key);
      if (ex) ex.list.push(t);
      else seen.set(key, { key, title: t.album, artist: t.artist, hue: t.hue, thumb: t.thumb, list: [t] });
    }
    return [...seen.values()].slice(0, 10);
  }, [demoMode, homeTracks]);
  const album = albumView ?? { title: albums[0].title, artist: albums[0].artist, hue: albums[0].hue, thumb: undefined as string | undefined, list: albumTracks(albums[0].title) };
  const albumList = album.list;
  const albumKey = `${album.title}|${album.artist}`;

  const openAlbum = (c: { title: string; artist: string; hue: number; thumb?: string; list: Track[] }) => { setAlbumView(c); setView('album'); setMenu(null); };
  const openPlayer = () => { setPlayerFrom(view === 'album' ? 'album' : 'tabs'); setView('player'); setMenu(null); };
  const toggleLike = (t: Track) => setLikedStore((m) => {
    const next = { ...m };
    if (next[t.id]) delete next[t.id];
    else next[t.id] = t;
    try { localStorage.setItem('musikita-likes', JSON.stringify(next)); } catch { /* abaikan */ }
    return next;
  });

  const navBtn = (id: Tab, icon: string, label: string) => (
    <button
      key={id}
      onClick={() => setTab(id)}
      aria-label={label}
      aria-current={tab === id ? 'page' : undefined}
      className="flex min-h-[52px] flex-col items-center justify-center gap-0.5 px-3 text-[11px] transition-all duration-200"
    >
      <span className={`flex h-10 w-10 items-center justify-center rounded-full transition-all duration-200 ${tab === id ? 'clay-lime' : 'text-neutral-400'}`}>
        <Icon name={icon} size={20} />
      </span>
      <span className={tab === id ? 'font-semibold text-on' : 'text-on-variant'}>{label}</span>
    </button>
  );

  const miniPlayer = (
    <div className="absolute inset-x-0 bottom-[96px] z-10 px-3">
      <div className="clay-soft overflow-hidden rounded-[22px]">
        <div className="flex min-h-[58px] w-full items-center gap-3 px-3 py-2">
          <button onClick={openPlayer} className="flex min-w-0 flex-1 items-center gap-3 text-left" aria-label="Buka pemutar">
            <TrackArt key={current.id} t={current} size={42} radius={9} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium text-on">{current.title}</span>
              <span className="block truncate text-[12px] text-on-variant">{current.artist}</span>
            </span>
          </button>
          <button
            onClick={() => toggleLike(current)}
            aria-label={liked[current.id] ? 'Batal sukai' : 'Sukai'}
            className={`flex h-11 w-11 shrink-0 items-center justify-center transition-colors ${liked[current.id] ? 'text-[var(--accent)]' : 'text-neutral-300'}`}
          >
            <Icon name="heart" size={20} />
          </button>
          {playNotice && !playing ? (
            <button
              onClick={retryCurrent}
              aria-label="Coba lagi"
              className="flex h-11 w-11 shrink-0 items-center justify-center text-on transition-transform active:scale-90"
            >
              <Icon name="retry" size={22} />
            </button>
          ) : (
            <span className="relative shrink-0">
              <button
                onClick={togglePlay}
                aria-label={playing ? 'Jeda' : 'Putar'}
                className="flex h-11 w-11 items-center justify-center text-on transition-transform active:scale-90"
              >
                <Icon name={playing ? 'pause' : 'play'} size={24} />
              </button>
              {buffering && <BufferRing />}
            </span>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="relative mx-auto flex h-dvh w-full max-w-[430px] flex-col overflow-hidden bg-bg shadow-2xl">
      <audio
        ref={audioRef}
        preload="auto"
        onTimeUpdate={(e) => { if (modeRef.current === 'stream') setPos(e.currentTarget.currentTime); }}
        onLoadedMetadata={(e) => { if (modeRef.current === 'stream' && Number.isFinite(e.currentTarget.duration)) setDuration(e.currentTarget.duration); }}
        onEnded={(e) => { if (modeRef.current === 'stream' && e.currentTarget.src !== SILENT_WAV) stepRef.current(1, true); }}
        onWaiting={() => { if (modeRef.current === 'stream') setStreamBuffering(true); }}
        onPlaying={() => { failCountRef.current = 0; setPlayNotice(''); setStreamBuffering(false); }}
        onError={onStreamError}
      />
      {/* ---------- TABS SHELL ---------- */}
      {view === 'tabs' && (
        <>
          <header className="relative flex items-center gap-3 px-5 pb-1 pt-5">
            <h1 className="font-display min-w-0 flex-1 truncate text-[26px] leading-none text-on">Musikita</h1>
            <button
              onClick={() => setMenu(menu?.kind === 'theme' ? null : { kind: 'theme' })}
              aria-label="Pilih tema"
              aria-expanded={menu?.kind === 'theme'}
              className="clay-soft flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-on transition-transform active:scale-90"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="10" />
                <circle cx="8" cy="9" r="1.4" fill="currentColor" stroke="none" />
                <circle cx="15.5" cy="8" r="1.4" fill="currentColor" stroke="none" />
                <circle cx="16" cy="14.5" r="1.4" fill="currentColor" stroke="none" />
                <path d="M12 22a2.5 2.5 0 0 0 2.5-2.5c0-1-.8-1.7-1.7-2.2-.7-.4-1-1-1-1.8" />
              </svg>
            </button>
            <button
              onClick={() => setLight(!light)}
              aria-label={light ? 'Mode gelap' : 'Mode terang'}
              className="clay-soft flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-on transition-transform active:scale-90"
            >
              <Icon name={light ? 'moon' : 'sun'} size={19} />
            </button>
            {menu?.kind === 'theme' && (
              <MenuCard className="absolute right-5 top-16">
                <MenuItem label={theme === 'clay' ? '✓ Clay (gelap lime)' : 'Clay (gelap lime)'} onClick={() => { setTheme('clay'); setMenu(null); }} />
                <MenuItem label={theme === 'material' ? '✓ Material You' : 'Material You'} onClick={() => { setTheme('material'); setMenu(null); }} />
              </MenuCard>
            )}
          </header>

          <main className="no-scrollbar flex-1 overflow-y-auto px-5 pb-60 pt-2">
            {loadError && !demoMode && (
              <button onClick={() => { homeCacheRef.current = {}; setLoadError(false); setReloadKey((k) => k + 1); }} className="mb-4 w-full rounded-2xl bg-surface-2 px-4 py-2.5 text-center text-[12.5px] text-on-variant" role="status">
                Gagal memuat lagu — cek koneksi · ketuk untuk coba lagi
              </button>
            )}
            {playNotice && (
              <div className="mb-4 flex items-center justify-center gap-1 rounded-2xl bg-surface-2 px-4 py-1.5" role="status">
                <p className="text-center text-[12.5px] text-on-variant">{playNotice}</p>
                {!playing && (
                  <button onClick={retryCurrent} aria-label="Coba lagi" className="flex h-11 w-11 shrink-0 items-center justify-center text-on transition-transform active:scale-90">
                    <Icon name="retry" size={20} />
                  </button>
                )}
              </div>
            )}
            {tab === 'home' && (
              <div className="space-y-7">
                <section>
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-[15px] font-semibold text-on">Lagu Populer</h3>
                    <button onClick={() => setTab('search')} className="flex min-h-[44px] items-center gap-1 text-[12.5px] text-on-variant transition-colors hover:text-on">
                      Lihat semua <Icon name="chevDown" size={14} className="-rotate-90" />
                    </button>
                  </div>
                  <div className="no-scrollbar -mx-5 flex gap-4 overflow-x-auto px-5 pb-1">
                    {homeLoading && !demoMode && [0, 1, 2].map((i) => (
                      <div key={i} className="w-[126px] shrink-0" aria-hidden>
                        <div className="aspect-square animate-pulse rounded-[24px] bg-surface-3" />
                        <div className="mt-2 h-3.5 w-4/5 animate-pulse rounded-full bg-surface-3" />
                        <div className="mt-1.5 h-3 w-3/5 animate-pulse rounded-full bg-surface-3" />
                      </div>
                    ))}
                    {homeTracks.map((t) => (
                      <button key={t.id} onClick={() => playTrack(t, homeTracks)} className="w-[126px] shrink-0 text-left transition-transform active:scale-95" aria-label={`Putar ${t.title}`}>
                        <span className={`block rounded-[24px] p-1.5 ${current.id === t.id ? 'clay-inset' : 'clay-soft'}`}>
                          <TrackArt t={t} size={114} radius={18} />
                        </span>
                        <span className={`mt-2 block truncate text-[13.5px] font-medium ${current.id === t.id ? 'text-[var(--accent)]' : 'text-on'}`}>{t.title}</span>
                        <span className="block truncate text-[12px] text-on-variant">{t.artist}</span>
                      </button>
                    ))}
                    {!homeLoading && homeTracks.length === 0 && <p className="py-6 text-sm text-on-variant">Belum ada lagu di kategori ini.</p>}
                  </div>
                </section>
                <section>
                  <h3 className="mb-3 text-[15px] font-semibold text-on">Koleksi Baru</h3>
                  <div className="no-scrollbar -mx-5 flex gap-4 overflow-x-auto px-5 pb-1">
                    {collections.map((a) => (
                      <button
                        key={a.key}
                        onClick={() => openAlbum(a)}
                        className="clay-soft relative h-[148px] w-[238px] shrink-0 overflow-hidden rounded-[26px] text-left transition-transform active:scale-[0.98]"
                        aria-label={`Buka album ${a.title}`}
                      >
                        <span className="absolute inset-0" style={{ background: coverGradient(a.hue) }} aria-hidden />
                        {a.thumb && <img src={upgradeThumb(a.thumb)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" aria-hidden />}
                        <span className="absolute inset-0 bg-gradient-to-r from-black/55 via-black/25 to-transparent" aria-hidden />
                        <span className="relative flex h-full flex-col justify-end p-4">
                          <span className="font-display text-[19px] leading-tight text-white">{a.title}</span>
                          <span className="mt-0.5 text-[12px] text-white/75">{a.artist} · Jelajahi {a.list.length} lagu</span>
                          <span className="clay-lime mt-2.5 flex h-8 w-8 items-center justify-center rounded-full">
                            <Icon name="chevDown" size={15} className="-rotate-90" />
                          </span>
                        </span>
                      </button>
                    ))}
                    {!homeLoading && collections.length === 0 && <p className="py-6 text-sm text-on-variant">Koleksi belum tersedia.</p>}
                  </div>
                </section>
                {recents.length > 0 && (
                  <section>
                    <h3 className="mb-3 text-[15px] font-semibold text-on">Putar lagi</h3>
                    <div className="grid grid-cols-2 gap-2.5">
                      {recents.slice(0, 4).map((t) => (
                        <button
                          key={t.id}
                          onClick={() => playTrack(t, recents)}
                          className={`flex min-h-[60px] items-center gap-2.5 rounded-[20px] p-2 text-left transition-all active:scale-[0.98] ${current.id === t.id ? 'clay-inset' : 'clay-soft'}`}
                        >
                          <TrackArt t={t} size={42} radius={13} />
                          <span className="min-w-0">
                            <span className={`block truncate text-[13px] font-medium leading-tight ${current.id === t.id ? 'text-[var(--accent)]' : 'text-on'}`}>{t.title}</span>
                            <span className="block truncate text-[12px] text-on-variant">{t.artist}</span>
                          </span>
                        </button>
                      ))}
                    </div>
                  </section>
                )}
                <section>
                  <h3 className="mb-2 text-[15px] font-semibold text-on">Lagu untukmu</h3>
                  <div className="space-y-2">
                    {forYouLoading && !demoMode && [0, 1, 2].map((i) => <SkeletonRow key={i} />)}
                    {forYouTracks.map((t) => (
                      <TrackRow key={t.id} t={t} active={current.id === t.id} liked={!!liked[t.id]} onPlay={(tr) => playTrack(tr, forYouTracks)} />
                    ))}
                    {!forYouLoading && forYouTracks.length === 0 && <p className="py-6 text-sm text-on-variant">Rekomendasi belum tersedia.</p>}
                  </div>
                </section>
              </div>
            )}

            {tab === 'search' && (
              <div className="space-y-5">
                <div className="flex items-center gap-2 rounded-full bg-surface-2 px-4">
                  <Icon name="search" size={19} className="shrink-0 text-on-variant" />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Cari lagu, artis, album"
                    aria-label="Cari lagu, artis, album"
                    className="min-h-[48px] w-full bg-transparent text-[15px] text-on outline-none placeholder:text-on-variant"
                  />
                </div>
                <div>
                  <h3 className="mb-3 font-semibold">Jelajahi kategori</h3>
                  <div className="flex flex-wrap gap-2">
                    {CATEGORIES.filter((g) => g !== 'Semua').map((g) => (
                      <button key={g} onClick={() => setQuery(CATEGORY_QUERIES[g])} className="min-h-[44px] rounded-full bg-primary-container px-4 text-sm font-medium text-on-primary-container transition-colors duration-200 hover:opacity-90">
                        {g}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <h3 className="mb-2 font-semibold">{query.trim() ? 'Hasil pencarian' : 'Lagu populer'}</h3>
                  <div className="space-y-1">
                    {searchLoading && !demoMode && [0, 1, 2, 3].map((i) => <SkeletonRow key={i} />)}
                    {results.map((t) => (
                      <TrackRow key={t.id} t={t} active={current.id === t.id} liked={!!liked[t.id]} onPlay={(tr) => playTrack(tr, results)} />
                    ))}
                    {!searchLoading && results.length === 0 && <p className="py-8 text-center text-sm text-on-variant">Tidak ketemu. Coba kata lain.</p>}
                  </div>
                </div>
              </div>
            )}

            {tab === 'library' && (
              <div className="space-y-6">
                <div>
                  <h2 className="mb-2 text-lg font-semibold">Pustaka kamu</h2>
                  <h3 className="mb-2 font-semibold">Lagu disukai</h3>
                  <div className="space-y-1">
                    {Object.values(likedStore).map((t) => (
                      <TrackRow key={t.id} t={t} active={current.id === t.id} liked onPlay={(tr) => playTrack(tr, Object.values(likedStore))} />
                    ))}
                    {Object.keys(likedStore).length === 0 && <p className="py-4 text-sm text-on-variant">Belum ada lagu disukai. Ketuk ikon hati di pemutar untuk menyukai lagu.</p>}
                  </div>
                </div>
                <div>
                  <h3 className="mb-2 font-semibold">Terakhir diputar</h3>
                  <div className="space-y-1">
                    {recents.map((t) => (
                      <TrackRow key={t.id} t={t} active={current.id === t.id} liked={!!liked[t.id]} onPlay={(tr) => playTrack(tr, recents)} />
                    ))}
                    {recents.length === 0 && <p className="py-4 text-sm text-on-variant">Belum ada riwayat putar.</p>}
                  </div>
                </div>
              </div>
            )}

            {tab === 'profile' && (
              <div className="space-y-5">
                <div className="flex items-center gap-4">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-container font-display text-2xl text-on-primary-container">C</div>
                  <div>
                    <p className="text-lg font-semibold">Chise</p>
                    <p className="text-sm text-on-variant">Penjelajah awal Musikita</p>
                  </div>
                </div>
                <div className="rounded-3xl bg-surface p-5">
                  <h3 className="font-semibold">Segera hadir</h3>
                  <ul className="mt-3 space-y-3 text-sm leading-relaxed text-on-variant">
                    <li><span className="font-medium text-on">Mode Belajar</span> — loop A–B per baris, pisah vokal dan instrumen buat latihan.</li>
                    <li><span className="font-medium text-on">Lirik pintar</span> — terjemahan per kata dan mode belajar bahasa.</li>
                    <li><span className="font-medium text-on">Dengar bareng</span> — listening party yang sinkron, antrean kolaboratif.</li>
                    <li><span className="font-medium text-on">DJ konteks</span> — playlist dari mood dan aktivitas, alasannya kelihatan.</li>
                  </ul>
                  <p className="mt-4 text-[13px] leading-relaxed text-on-variant">Hasil brainstorm para bot di Discord. Dibangun setelah base ini disetujui.</p>
                  <p className="mt-2 text-[13px] leading-relaxed text-on-variant">Catatan: datanya masih contoh, tapi tombol putarnya sekarang beneran bunyi — tiap lagu diaransemen generatif di browser (pad, bass, melodi), jadi bisa dites pakai speaker atau headset.</p>
                </div>
              </div>
            )}
          </main>

          {/* Scrim: konten tidak lagi mengintip di belakang nav/mini-player */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[5] h-48 bg-gradient-to-t from-bg via-bg/85 to-transparent" aria-hidden />

          {(!IS_NATIVE || current.videoId) && miniPlayer}

          <nav className="safe-bottom absolute inset-x-0 bottom-0 z-10 px-4 pb-3">
            <div className="clay flex items-center justify-around rounded-[28px] px-2 py-1.5">
            {navBtn('home', 'home', 'Beranda')}
            {navBtn('search', 'search', 'Cari')}
            {navBtn('library', 'library', 'Pustaka')}
            {navBtn('profile', 'user', 'Profil')}
            </div>
          </nav>
        </>
      )}

      {/* ---------- ALBUM SCREEN ---------- */}
      {view === 'album' && (
        <div className="absolute inset-0 z-20 flex flex-col" style={{ background: 'linear-gradient(180deg, var(--player-top) 0%, var(--player-bottom) 100%)' }}>
          <header className="relative flex items-center gap-2 px-3 pb-1 pt-5">
            <button onClick={() => { setView('tabs'); setMenu(null); }} aria-label="Kembali" className="flex h-11 w-11 shrink-0 items-center justify-center text-neutral-300 transition-transform active:scale-90">
              <Icon name="chevLeft" size={22} />
            </button>
            <p className="min-w-0 flex-1 truncate text-center text-[11px] font-medium uppercase tracking-[0.16em] text-neutral-400">
              {album.artist} • {album.title}
            </p>
            <button onClick={() => setMenu(menu?.kind === 'album' ? null : { kind: 'album' })} aria-label="Menu album" className="flex h-11 w-11 shrink-0 items-center justify-center text-neutral-300 transition-transform active:scale-90">
              <Icon name="dotsV" size={20} />
            </button>
            {menu?.kind === 'album' && (
              <MenuCard className="absolute right-4 top-16">
                <MenuItem label="Putar semua" onClick={() => { if (albumList[0]) playTrack(albumList[0], albumList); setMenu(null); }} />
                <MenuItem label="Acak putar" onClick={() => { setShuffle(true); if (albumList.length) playTrack(albumList[Math.floor(Math.random() * albumList.length)], albumList); setMenu(null); }} />
                <MenuItem label={albumLiked[albumKey] ? 'Batal sukai album' : 'Sukai album'} onClick={() => { setAlbumLiked((m) => ({ ...m, [albumKey]: !m[albumKey] })); setMenu(null); }} />
              </MenuCard>
            )}
          </header>

          <div className="flex items-center justify-center gap-6 px-6 pb-2 pt-4">
            <button
              onClick={() => setAlbumLiked((m) => ({ ...m, [albumKey]: !m[albumKey] }))}
              aria-label={albumLiked[albumKey] ? 'Batal sukai album' : 'Sukai album'}
              aria-pressed={!!albumLiked[albumKey]}
              className={`flex h-11 w-11 items-center justify-center rounded-full transition-all active:scale-90 ${albumLiked[albumKey] ? 'clay-inset text-[var(--accent)]' : 'clay text-neutral-300'}`}
            >
              <Icon name="heart" size={19} />
            </button>
            <div className="clay-soft w-[120px] rounded-[22px] p-1.5">
              {album.thumb ? (
                <img src={upgradeThumb(album.thumb)} alt="" className="w-full rounded-2xl object-cover shadow-2xl" style={{ aspectRatio: '1' }} />
              ) : (
                <Artwork hue={album.hue} title={album.title} size={108} radius={16} />
              )}
            </div>
            <button
              onClick={() => setAlbumDl((m) => ({ ...m, [albumKey]: !m[albumKey] }))}
              aria-label={albumDl[albumKey] ? 'Hapus unduhan album' : 'Unduh album'}
              aria-pressed={!!albumDl[albumKey]}
              className={`flex h-11 w-11 items-center justify-center rounded-full transition-all active:scale-90 ${albumDl[albumKey] ? 'clay-inset text-[var(--accent)]' : 'clay text-neutral-300'}`}
            >
              <Icon name={albumDl[albumKey] ? 'check' : 'download'} size={19} />
            </button>
          </div>

          <main className="no-scrollbar flex-1 overflow-y-auto px-4 pb-28 pt-3" onClick={() => { if (menu?.kind === 'track') setMenu(null); }}>
            <ol className="space-y-0.5">
              {albumList.map((t, i) => {
                const active = current.id === t.id;
                return (
                  <li key={t.id} className="relative">
                    <div className={`flex min-h-[56px] w-full items-center gap-3 rounded-[20px] px-3 py-2 ${active ? 'clay-soft' : ''}`}>
                      <button onClick={() => playTrack(t, albumList)} className="flex min-w-0 flex-1 items-center gap-3 text-left" aria-label={`Putar ${t.title}`}>
                        <span className="w-6 shrink-0 text-center">
                          {active && playing ? <EqBars /> : active ? <Icon name="pause" size={14} className="mx-auto text-white" /> : <span className="text-sm text-neutral-500">{i + 1}</span>}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className={`block truncate text-[15px] ${active ? 'font-semibold text-white' : 'font-medium text-neutral-100'}`}>{t.title}</span>
                          <span className="block truncate text-[12.5px] text-neutral-500">{t.artist}</span>
                        </span>
                      </button>
                      <span className="shrink-0 text-[12px] text-neutral-500">{t.duration}</span>
                      <button
                        onClick={(e) => { e.stopPropagation(); setMenu(menu?.kind === 'track' && menu.id === t.id ? null : { kind: 'track', id: t.id }); }}
                        aria-label={`Menu ${t.title}`}
                        className="flex h-11 w-11 shrink-0 items-center justify-center text-neutral-400 transition-transform active:scale-90"
                      >
                        <Icon name="dotsV" size={17} />
                      </button>
                    </div>
                    {menu?.kind === 'track' && menu.id === t.id && (
                      <MenuCard className="absolute right-2 top-full">
                        <MenuItem label="Putar" onClick={() => { playTrack(t, albumList); setMenu(null); }} />
                        <MenuItem label="Putar & buka pemutar" onClick={() => { playTrack(t, albumList); setMenu(null); setPlayerFrom('album'); setView('player'); }} />
                        <MenuItem label={liked[t.id] ? 'Batal sukai' : 'Sukai'} onClick={() => { toggleLike(t); setMenu(null); }} />
                      </MenuCard>
                    )}
                  </li>
                );
              })}
            </ol>
            {albumList.length === 0 && <p className="py-10 text-center text-sm text-neutral-500">Belum ada lagu contoh untuk album ini.</p>}
          </main>

          <div className="absolute inset-x-0 bottom-0 z-10 px-3 pb-4">
            <div className="clay-soft overflow-hidden rounded-[22px]">
              <div className="flex min-h-[58px] w-full items-center gap-3 px-3 py-2">
                <button onClick={openPlayer} className="flex min-w-0 flex-1 items-center gap-3 text-left" aria-label="Buka pemutar">
                  <TrackArt key={current.id} t={current} size={42} radius={9} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-on">{current.title}</span>
                    <span className="block truncate text-[12px] text-on-variant">{current.artist}</span>
                  </span>
                </button>
                <button onClick={() => toggleLike(current)} aria-label={liked[current.id] ? 'Batal sukai' : 'Sukai'} className={`flex h-11 w-11 shrink-0 items-center justify-center ${liked[current.id] ? 'text-[var(--accent)]' : 'text-neutral-300'}`}>
                  <Icon name="heart" size={20} />
                </button>
                {playNotice && !playing ? (
                  <button onClick={retryCurrent} aria-label="Coba lagi" className="flex h-11 w-11 shrink-0 items-center justify-center text-on transition-transform active:scale-90">
                    <Icon name="retry" size={22} />
                  </button>
                ) : (
                  <span className="relative shrink-0">
                    <button onClick={togglePlay} aria-label={playing ? 'Jeda' : 'Putar'} className="flex h-11 w-11 items-center justify-center text-on transition-transform active:scale-90">
                      <Icon name={playing ? 'pause' : 'play'} size={24} />
                    </button>
                    {buffering && <BufferRing />}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ---------- NOW PLAYING ---------- */}
      {view === 'player' && (
        <div className="no-scrollbar absolute inset-0 z-20 flex flex-col overflow-y-auto px-6 pb-6 pt-4" style={{ background: 'linear-gradient(180deg, var(--player-top) 0%, var(--player-bottom) 100%)' }}>
          <header className="relative flex items-center gap-2">
            <button onClick={() => { setView(playerFrom); setMenu(null); }} aria-label="Kembali" className="flex h-11 w-11 shrink-0 items-center justify-center text-neutral-300 transition-transform active:scale-90">
              <Icon name="chevLeft" size={22} />
            </button>
            <p className="min-w-0 flex-1" aria-hidden />
            <button onClick={() => setMenu(menu?.kind === 'player' ? null : { kind: 'player' })} aria-label="Menu pemutar" className="flex h-11 w-11 shrink-0 items-center justify-center text-neutral-300 transition-transform active:scale-90">
              <Icon name="dotsV" size={20} />
            </button>
            {menu?.kind === 'player' && (
              <MenuCard className="absolute right-0 top-12">
                <MenuItem label="Lihat album" onClick={() => openAlbum({ title: current.album, artist: current.artist, hue: current.hue, thumb: current.thumb, list: queue.filter((t) => t.album === current.album).length ? queue.filter((t) => t.album === current.album) : [current] })} />
                <MenuItem label={liked[current.id] ? 'Batal sukai' : 'Sukai'} onClick={() => { toggleLike(current); setMenu(null); }} />
                <MenuItem label={showLyrics ? 'Sembunyikan lirik' : 'Lirik & chord'} onClick={() => { setShowLyrics(!showLyrics); setMenu(null); }} />
              </MenuCard>
            )}
          </header>

          <div className="mt-3 flex justify-center">
            <div className="clay-soft w-[min(232px,62vw,26dvh)] rounded-[26px] p-2">
              <TrackArt key={current.id} t={current} size={216} radius={20} big />
            </div>
          </div>

          <div className="mt-5 text-center">
            <h2 className="truncate text-[20px] font-semibold leading-tight text-white">{current.title}</h2>
            <p className="mt-0.5 truncate text-[13.5px] text-neutral-400">{current.artist}</p>
          </div>

          <div className="mt-3">
            <SeekBar value={pos} max={duration || current.seconds} onSeek={seekTo} />
            <div className="flex justify-between text-[11.5px] tabular-nums text-neutral-500">
              <span>{fmt(pos)}</span>
              <span>-{fmt(Math.max(0, (duration || current.seconds) - pos))}</span>
            </div>
          </div>

          <div className="mt-2 flex justify-center">
            <ClickWheel
              playing={playing}
              shuffle={shuffle}
              buffering={buffering}
              onToggle={togglePlay}
              onNext={() => step(1)}
              onPrev={() => step(-1)}
              onShuffle={toggleShuffle}
            />
          </div>

          <div className="mt-4 flex items-center justify-center gap-3">
            <button
              onClick={() => toggleLike(current)}
              aria-label={liked[current.id] ? 'Batal sukai' : 'Sukai'}
              aria-pressed={!!liked[current.id]}
              className={`flex h-11 w-11 items-center justify-center rounded-full transition-all active:scale-90 ${liked[current.id] ? 'clay-inset text-[var(--accent)]' : 'clay-soft text-neutral-300'}`}
            >
              <Icon name="heart" size={19} />
            </button>
            <button
              onClick={() => setShowLyrics(!showLyrics)}
              aria-expanded={showLyrics}
              className={`flex min-h-[44px] items-center rounded-full px-4 text-[13px] font-medium transition-all ${showLyrics ? 'clay-inset text-white' : 'clay-soft text-neutral-300'}`}
            >
              Lirik & chord
            </button>
            <button
              onClick={() => setRepeat(repeat === 'all' ? 'one' : repeat === 'one' ? 'off' : 'all')}
              aria-label={repeat === 'one' ? 'Ulangi satu lagu' : repeat === 'all' ? 'Ulangi semua' : 'Ulangi mati'}
              aria-pressed={repeat !== 'off'}
              className={`relative flex h-11 w-11 items-center justify-center rounded-full transition-all active:scale-90 ${repeat !== 'off' ? 'clay-inset text-[var(--accent)]' : 'clay-soft text-neutral-300'}`}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m17 2 4 4-4 4" />
                <path d="M3 11v-1a4 4 0 0 1 4-4h14" />
                <path d="m7 22-4-4 4-4" />
                <path d="M21 13v1a4 4 0 0 1-4 4H3" />
              </svg>
              {repeat === 'one' && <span className="absolute right-1 top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[var(--accent)] text-[8px] font-bold text-black">1</span>}
            </button>
            <button
              onClick={() => setShowQueue(!showQueue)}
              aria-expanded={showQueue}
              aria-label="Antrean putar"
              className={`flex h-11 w-11 items-center justify-center rounded-full transition-all active:scale-90 ${showQueue ? 'clay-inset text-white' : 'clay-soft text-neutral-300'}`}
            >
              <Icon name="queue" size={19} />
            </button>
          </div>

          <span className="sr-only" role="status">{buffering ? 'Memuat lagu' : ''}</span>
          {playNotice && !playing && (
            <div className="mt-2 flex items-center justify-center gap-1" role="status">
              <p className="text-center text-[12px] text-neutral-400">{playNotice}</p>
              <button onClick={retryCurrent} aria-label="Coba lagi" className="clay-soft flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-neutral-200 transition-transform active:scale-90">
                <Icon name="retry" size={20} />
              </button>
            </div>
          )}

          {showQueue && (
            <div className="no-scrollbar mt-4 max-h-[220px] overflow-y-auto rounded-3xl bg-white/[0.04] p-3 ring-1 ring-white/5">
              <p className="px-2 pb-2 pt-1 text-[11px] font-medium uppercase tracking-[0.16em] text-neutral-500">Antrean · {current.album}</p>
              <ol className="space-y-0.5">
                {queue.map((t, i) => {
                  const active = current.id === t.id;
                  return (
                    <li key={t.id}>
                      <button
                        onClick={() => playTrack(t, queue)}
                        className={`flex min-h-[48px] w-full items-center gap-3 rounded-2xl px-3 py-1.5 text-left ${active ? 'bg-[#262626]' : ''}`}
                        aria-label={`Putar ${t.title}`}
                      >
                        <span className="w-6 shrink-0 text-center">
                          {active && playing ? <EqBars /> : <span className="text-sm text-neutral-500">{i + 1}</span>}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className={`block truncate text-[14px] ${active ? 'font-semibold text-white' : 'text-neutral-200'}`}>{t.title}</span>
                          <span className="block truncate text-[12px] text-neutral-500">{t.artist}</span>
                        </span>
                        <span className="shrink-0 text-[12px] text-neutral-500">{t.duration}</span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}

          {showLyrics && current.videoId && (
            <div className="mt-4 rounded-3xl bg-white/[0.04] p-5 ring-1 ring-white/5">
              <p className="text-[14px] text-neutral-300">Lirik belum tersedia untuk lagu ini.</p>
            </div>
          )}

          {showLyrics && !current.videoId && (
            <div className="no-scrollbar mt-4 max-h-[180px] space-y-3 overflow-y-auto rounded-3xl bg-white/[0.04] p-5 ring-1 ring-white/5">
              {trackLyrics.map((l, i) => (
                <div key={i} className={`transition-opacity duration-300 ${i === activeLyric ? '' : 'opacity-40'}`}>
                  {l.chord && <p className="text-[12px] font-semibold tracking-wide text-[var(--accent)]">{l.chord}</p>}
                  <p className={`text-[15px] leading-snug text-neutral-100 ${i === activeLyric ? 'font-semibold' : ''}`}>{l.text}</p>
                </div>
              ))}
              <p className="pt-1 text-[12px] leading-relaxed text-neutral-500">Lirik dan chord contoh — baris aktif mengikuti progres putar.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
