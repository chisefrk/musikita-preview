import { useEffect, useMemo, useRef, useState } from 'react';
import { albums, coverGradient, genres, lyrics, playlists, tracks, type Track } from './data/dummy';

type Tab = 'home' | 'search' | 'library' | 'profile';

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/* Inline SVG icon set (ui-ux-pro-max rule: no emoji as icons). */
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
  shuffle: 'M10.6 9.2 6.4 5H3V3h4l4.8 5.1zM21 3l-2.5 2.6L21 8.2V3M3 19h3.4l2.5-2.7-1.4-1.5L6.4 16H3zM13.4 14.8l2.4 2.6L21 21v-5.2l-2.5 2.6-2.3-2.5zM18.5 10.9l-3.9-4.1-1.5 1.5 4 4.2z',
  repeat: 'M7 7h10v3l4-4-4-4v3H5v6h2zM17 17H7v-3l-4 4 4 4v-3h12v-6h-2z',
  sun: 'M12 17a5 5 0 1 1 5-5 5 5 0 0 1-5 5m0-16 1.2 2.6h-2.4zm0 18 1.2 2.6h-2.4zM2 11h2.6v2H2zm17.4 0H22v2h-2.6zM4.2 3.4l2.3 1.6-1.3 1.9L2.9 5.3zm14.9 14.3 1.6 2.3-1.9 1.3-1.6-2.3zM19.8 3.4l1.6 2.3-2.3 1.6L17.8 5.4zM5.2 17.5l1.3 1.9-2.3 1.6-1.6-2.3z',
  moon: 'M20.6 14.2A8.5 8.5 0 0 1 9.8 3.4a.6.6 0 0 0-.8-.8 10.5 10.5 0 1 0 12.4 12.4.6.6 0 0 0-.8-.8',
  chevron: 'M6 9l6 6 6-6-1.4-1.4L12 12.2 7.4 7.6z',
  plus: 'M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z',
  check: 'M9.5 16.2 5.3 12l-1.4 1.4 5.6 5.6 11-11L19.1 6.6z',
};

function Icon({ name, size = 22, className = '' }: { name: string; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}

function Cover({ hue, title, size = 48, radius = 12 }: { hue: number; title: string; size?: number; radius?: number }) {
  return (
    <div
      className="flex shrink-0 items-center justify-center font-display text-white shadow-inner"
      style={{ width: size, height: size, borderRadius: radius, background: coverGradient(hue), fontSize: size * 0.36 }}
      aria-hidden
    >
      {title.charAt(0)}
    </div>
  );
}

function TrackRow({ t, active, onPlay }: { t: Track; active: boolean; onPlay: (t: Track) => void }) {
  return (
    <button
      onClick={() => onPlay(t)}
      className={`flex min-h-[56px] w-full items-center gap-3 rounded-2xl px-3 py-2 text-left transition-colors duration-200 hover:bg-surface-2 ${active ? 'bg-surface-2' : ''}`}
    >
      <Cover hue={t.hue} title={t.title} />
      <span className="min-w-0 flex-1">
        <span className={`block truncate text-[15px] font-medium ${active ? 'text-primary' : 'text-on'}`}>{t.title}</span>
        <span className="block truncate text-[13px] text-on-variant">{t.artist}</span>
      </span>
      {t.liked && <Icon name="heart" size={16} className="text-accent" />}
      <span className="text-[13px] text-on-variant">{t.duration}</span>
    </button>
  );
}

export default function App() {
  const [tab, setTab] = useState<Tab>('home');
  const [light, setLight] = useState(false);
  const [current, setCurrent] = useState<Track>(tracks[0]);
  const [playerOpen, setPlayerOpen] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [pos, setPos] = useState(0);
  const [liked, setLiked] = useState<Record<string, boolean>>({ t1: true, t3: true });
  const [query, setQuery] = useState('');
  const timer = useRef<number | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('light', light);
    document.documentElement.classList.toggle('dark', !light);
  }, [light]);

  useEffect(() => {
    if (playing) {
      timer.current = window.setInterval(() => setPos((p) => (p + 1 > current.seconds ? 0 : p + 1)), 1000);
    }
    return () => { if (timer.current) window.clearInterval(timer.current); };
  }, [playing, current]);

  const play = (t: Track) => { setCurrent(t); setPos(0); setPlaying(true); };
  const step = (dir: 1 | -1) => {
    const i = tracks.findIndex((t) => t.id === current.id);
    play(tracks[(i + dir + tracks.length) % tracks.length]);
  };
  const activeLyric = useMemo(() => {
    let idx = 0;
    lyrics.forEach((l, i) => { if (pos >= l.at) idx = i; });
    return idx;
  }, [pos]);
  const results = useMemo(
    () => tracks.filter((t) => (t.title + t.artist + t.album).toLowerCase().includes(query.toLowerCase())),
    [query],
  );
  const progress = Math.round((pos / current.seconds) * 100);

  const navBtn = (id: Tab, icon: string, label: string) => (
    <button
      key={id}
      onClick={() => setTab(id)}
      aria-label={label}
      className={`flex min-h-[52px] flex-col items-center justify-center gap-0.5 px-4 text-[11px] transition-colors duration-200 ${tab === id ? 'text-primary' : 'text-on-variant'}`}
    >
      <span className={`rounded-full px-4 py-1 transition-colors duration-200 ${tab === id ? 'bg-primary-container text-on-primary-container' : ''}`}>
        <Icon name={icon} size={20} />
      </span>
      {label}
    </button>
  );

  return (
    <div className="mx-auto flex h-dvh w-full max-w-[430px] flex-col bg-bg shadow-2xl">
      <header className="flex items-center justify-between px-5 pb-1 pt-5">
        <h1 className="font-display text-[26px] leading-none text-on">Musikita</h1>
        <button
          onClick={() => setLight(!light)}
          aria-label={light ? 'Mode gelap' : 'Mode terang'}
          className="flex h-11 w-11 items-center justify-center rounded-full bg-surface-2 text-on transition-colors duration-200 hover:bg-surface-3"
        >
          <Icon name={light ? 'moon' : 'sun'} size={20} />
        </button>
      </header>

      <main className="no-scrollbar flex-1 overflow-y-auto px-5 pb-44 pt-2">
        {tab === 'home' && (
          <div className="space-y-7">
            <section>
              <h2 className="text-[24px] font-semibold leading-snug">Selamat sore, Chise.</h2>
            </section>
            <section>
              <h3 className="mb-3 font-semibold">Putar lagi</h3>
              <div className="grid grid-cols-2 gap-2.5">
                {tracks.slice(0, 4).map((t) => (
                  <button
                    key={t.id}
                    onClick={() => play(t)}
                    className="flex min-h-[56px] items-center gap-2.5 rounded-xl bg-surface-low p-2 text-left transition-colors duration-200 hover:bg-surface-2"
                  >
                    <Cover hue={t.hue} title={t.title} size={40} radius={12} />
                    <span className="min-w-0">
                      <span className="block truncate text-[13px] font-medium leading-tight">{t.title}</span>
                      <span className="block truncate text-[12px] text-on-variant">{t.artist}</span>
                    </span>
                  </button>
                ))}
              </div>
            </section>
            <section>
              <h3 className="mb-3 font-semibold">Album pilihan</h3>
              <div className="no-scrollbar -mx-5 flex gap-4 overflow-x-auto px-5">
                {albums.map((a) => (
                  <div key={a.id} className="w-[132px] shrink-0">
                    <Cover hue={a.hue} title={a.title} size={132} radius={16} />
                    <p className="mt-2 truncate text-sm font-medium">{a.title}</p>
                    <p className="truncate text-[13px] text-on-variant">{a.artist} · {a.year}</p>
                  </div>
                ))}
              </div>
            </section>
            <section>
              <h3 className="mb-2 font-semibold">Lagu untukmu</h3>
              <div className="space-y-1">
                {tracks.map((t) => (
                  <TrackRow key={t.id} t={t} active={current.id === t.id} onPlay={play} />
                ))}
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
              <h3 className="mb-3 font-semibold">Jelajahi genre</h3>
              <div className="flex flex-wrap gap-2">
                {genres.map((g) => (
                  <button key={g} onClick={() => setQuery('')} className="min-h-[44px] rounded-full bg-primary-container px-4 text-sm font-medium text-on-primary-container transition-colors duration-200 hover:opacity-90">
                    {g}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1">
              {results.map((t) => (
                <TrackRow key={t.id} t={t} active={current.id === t.id} onPlay={play} />
              ))}
              {results.length === 0 && <p className="py-8 text-center text-sm text-on-variant">Tidak ketemu di data contoh ini. Coba kata lain.</p>}
            </div>
          </div>
        )}

        {tab === 'library' && (
          <div className="space-y-2">
            <h2 className="mb-2 text-lg font-semibold">Pustaka kamu</h2>
            {playlists.map((p) => (
              <button key={p.id} className="flex min-h-[64px] w-full items-center gap-3 rounded-2xl px-3 py-2 text-left transition-colors duration-200 hover:bg-surface-2">
                <Cover hue={p.hue} title={p.title} size={56} radius={14} />
                <span className="flex-1">
                  <span className="block text-[15px] font-medium">{p.title}</span>
                  <span className="block text-[13px] text-on-variant">{p.desc} · {p.count} lagu</span>
                </span>
                <Icon name="chevron" size={20} className="-rotate-90 text-on-variant" />
              </button>
            ))}
            <button className="mt-3 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-surface-2 text-sm font-medium text-on transition-colors duration-200 hover:bg-surface-3">
              <Icon name="plus" size={18} /> Playlist baru
            </button>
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
              <p className="mt-2 text-[13px] leading-relaxed text-on-variant">Catatan: preview ini kerangka aplikasi — semua data contoh, belum ada musik beneran.</p>
            </div>
          </div>
        )}
      </main>

      {!playerOpen && (
        <div className="fixed inset-x-0 bottom-[72px] mx-auto w-full max-w-[430px] px-3">
          <div className="overflow-hidden rounded-3xl bg-sec-container shadow-xl">
            <button onClick={() => setPlayerOpen(true)} className="flex min-h-[60px] w-full items-center gap-3 px-3 py-2.5 text-left" aria-label="Buka pemutar">
              <Cover hue={current.hue} title={current.title} size={44} radius={10} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{current.title}</span>
                <span className="block truncate text-[13px] text-on-variant">{current.artist}</span>
              </span>
              <span
                role="button"
                aria-label={playing ? 'Jeda' : 'Putar'}
                onClick={(e) => { e.stopPropagation(); setPlaying(!playing); }}
                className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--accent)] text-[#0f172a]"
              >
                <Icon name={playing ? 'pause' : 'play'} size={21} />
              </span>
            </button>
            <div className="h-[3px] bg-black/25">
              <div className="h-full bg-[var(--accent)] transition-[width] duration-500" style={{ width: `${progress}%` }} />
            </div>
          </div>
        </div>
      )}

      <nav className="safe-bottom fixed inset-x-0 bottom-0 mx-auto flex w-full max-w-[430px] items-center justify-around bg-surface px-2 py-1.5">
        {navBtn('home', 'home', 'Beranda')}
        {navBtn('search', 'search', 'Cari')}
        {navBtn('library', 'library', 'Pustaka')}
        {navBtn('profile', 'user', 'Profil')}
      </nav>

      {playerOpen && (
        <div className="fixed inset-0 z-20 mx-auto flex w-full max-w-[430px] flex-col bg-bg px-6 pb-8 pt-6">
          <div className="flex items-center justify-between">
            <button onClick={() => setPlayerOpen(false)} aria-label="Tutup pemutar" className="flex h-11 w-11 items-center justify-center text-on-variant">
              <Icon name="chevron" size={24} />
            </button>
            <p className="text-sm text-on-variant">Sedang memutar · contoh</p>
            <span className="w-11" />
          </div>

          <div className="mt-8 flex justify-center">
            <div className={`relative rounded-full shadow-2xl ${playing ? 'disc-spinning' : ''}`} style={{ width: 264, height: 264, background: coverGradient(current.hue) }}>
              <div className="absolute inset-[38%] rounded-full bg-bg shadow-inner" />
              <div className="absolute inset-0 flex items-center justify-center font-display text-6xl text-white/90">{current.title.charAt(0)}</div>
            </div>
          </div>

          <div className="mt-8 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="truncate font-display text-[22px] leading-tight">{current.title}</h2>
              <p className="mt-0.5 truncate text-on-variant">{current.artist} · {current.album}</p>
            </div>
            <button
              onClick={() => setLiked({ ...liked, [current.id]: !liked[current.id] })}
              aria-label={liked[current.id] ? 'Batal sukai' : 'Sukai'}
              className={`flex h-12 w-12 shrink-0 items-center justify-center transition-colors duration-200 ${liked[current.id] ? 'text-accent' : 'text-on-variant'}`}
            >
              <Icon name="heart" size={24} />
            </button>
          </div>

          <div className="no-scrollbar mt-5 flex-1 space-y-3 overflow-y-auto rounded-3xl bg-surface p-5">
            {lyrics.map((l, i) => (
              <div key={i} className={`transition-opacity duration-300 ${i === activeLyric ? '' : 'opacity-40'}`}>
                {l.chord && <p className="text-[12px] font-semibold tracking-wide text-accent">{l.chord}</p>}
                <p className={`text-[15px] leading-snug ${i === activeLyric ? 'font-semibold' : ''}`}>{l.text}</p>
              </div>
            ))}
            <p className="pt-1 text-[12px] leading-relaxed text-on-variant">Lirik dan chord contoh — baris aktif mengikuti progres putar.</p>
          </div>

          <div className="mt-5">
            <input
              type="range"
              min={0}
              max={current.seconds}
              value={pos}
              onChange={(e) => setPos(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
              aria-label="Progres lagu"
            />
            <div className="flex justify-between text-[12px] text-on-variant">
              <span>{fmt(pos)}</span>
              <span>{current.duration}</span>
            </div>
            <div className="mt-1 flex items-center justify-center gap-6">
              <button className="flex h-11 w-11 items-center justify-center text-on-variant" aria-label="Acak">
                <Icon name="shuffle" size={21} />
              </button>
              <button className="flex h-11 w-11 items-center justify-center" aria-label="Sebelumnya" onClick={() => step(-1)}>
                <Icon name="prev" size={26} />
              </button>
              <button
                onClick={() => setPlaying(!playing)}
                className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--accent)] text-[#0f172a] shadow-lg transition-transform duration-200 active:scale-95"
                aria-label={playing ? 'Jeda' : 'Putar'}
              >
                <Icon name={playing ? 'pause' : 'play'} size={28} />
              </button>
              <button className="flex h-11 w-11 items-center justify-center" aria-label="Berikutnya" onClick={() => step(1)}>
                <Icon name="next" size={26} />
              </button>
              <button className="flex h-11 w-11 items-center justify-center text-on-variant" aria-label="Ulangi">
                <Icon name="repeat" size={21} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
