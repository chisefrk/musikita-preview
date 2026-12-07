import { useEffect, useMemo, useRef, useState } from 'react';
import { albums, coverGradient, genres, lyrics, playlists, tracks, type Track } from './data/dummy';

type Tab = 'home' | 'search' | 'library' | 'profile';

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

function Cover({ hue, title, size = 48, radius = 12 }: { hue: number; title: string; size?: number; radius?: number }) {
  return (
    <div
      className="flex shrink-0 items-center justify-center font-bold text-white shadow-inner"
      style={{ width: size, height: size, borderRadius: radius, background: coverGradient(hue), fontSize: size * 0.38 }}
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
      className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-left transition hover:bg-surface-2 ${active ? 'bg-surface-2' : ''}`}
    >
      <Cover hue={t.hue} title={t.title} />
      <span className="min-w-0 flex-1">
        <span className={`block truncate text-[15px] font-medium ${active ? 'text-primary' : 'text-on'}`}>{t.title}</span>
        <span className="block truncate text-[13px] text-on-variant">{t.artist}</span>
      </span>
      {t.liked && <span className="text-sm text-primary">♥</span>}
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
  const activeLyric = useMemo(() => {
    let idx = 0;
    lyrics.forEach((l, i) => { if (pos >= l.at) idx = i; });
    return idx;
  }, [pos]);
  const results = useMemo(
    () => tracks.filter((t) => (t.title + t.artist + t.album).toLowerCase().includes(query.toLowerCase())),
    [query],
  );

  const navBtn = (id: Tab, icon: string, label: string) => (
    <button
      key={id}
      onClick={() => setTab(id)}
      className={`flex flex-col items-center gap-0.5 rounded-full px-4 py-1.5 text-[11px] transition ${tab === id ? 'text-primary' : 'text-on-variant'}`}
    >
      <span className={`rounded-full px-4 py-1 text-lg leading-none ${tab === id ? 'bg-primary-container' : ''}`}>{icon}</span>
      {label}
    </button>
  );

  return (
    <div className="mx-auto flex h-dvh w-full max-w-[430px] flex-col bg-bg shadow-2xl">
      <header className="flex items-center justify-between px-5 pb-1 pt-5">
        <div>
          <p className="text-[12px] uppercase tracking-widest text-on-variant">Preview base app</p>
          <h1 className="text-[22px] font-bold leading-tight">Musikita</h1>
        </div>
        <button
          onClick={() => setLight(!light)}
          className="rounded-full bg-surface-2 px-4 py-2 text-[13px] font-medium text-on transition hover:bg-surface-3"
        >
          {light ? '🌙 Gelap' : '☀️ Terang'}
        </button>
      </header>

      <main className="no-scrollbar flex-1 overflow-y-auto px-5 pb-40 pt-2">
        {tab === 'home' && (
          <div className="space-y-6">
            <section>
              <h2 className="mb-1 text-lg font-semibold">Selamat sore, Chise 👋</h2>
              <p className="text-sm text-on-variant">Kerangka awal Musikita — semua data contoh, belum ada musik beneran.</p>
              <div className="mt-3 flex gap-2">
                {['Terakhir diputar', 'Favorit', 'Unduhan'].map((c) => (
                  <span key={c} className="rounded-full bg-surface-2 px-3 py-1.5 text-[13px] text-on">{c}</span>
                ))}
              </div>
            </section>
            <section>
              <h3 className="mb-3 font-semibold">Album pilihan</h3>
              <div className="no-scrollbar -mx-5 flex gap-4 overflow-x-auto px-5">
                {albums.map((a) => (
                  <div key={a.id} className="w-[132px] shrink-0">
                    <Cover hue={a.hue} title={a.title} size={132} radius={20} />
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
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari lagu, artis, album…"
              className="w-full rounded-full bg-surface-2 px-5 py-3 text-[15px] text-on outline-none placeholder:text-on-variant focus:ring-2 focus:ring-primary"
            />
            <div className="flex flex-wrap gap-2">
              {genres.map((g) => (
                <button key={g} onClick={() => setQuery('')} className="rounded-full bg-primary-container px-4 py-2 text-sm font-medium text-on-primary-container">
                  {g}
                </button>
              ))}
            </div>
            <div className="space-y-1">
              {results.map((t) => (
                <TrackRow key={t.id} t={t} active={current.id === t.id} onPlay={play} />
              ))}
              {results.length === 0 && <p className="py-8 text-center text-sm text-on-variant">Nggak ketemu di data contoh ini.</p>}
            </div>
          </div>
        )}

        {tab === 'library' && (
          <div className="space-y-2">
            <h2 className="mb-2 text-lg font-semibold">Pustaka kamu</h2>
            {playlists.map((p) => (
              <div key={p.id} className="flex w-full items-center gap-3 rounded-2xl px-3 py-2 transition hover:bg-surface-2">
                <Cover hue={p.hue} title={p.name} size={56} radius={14} />
                <span className="flex-1">
                  <span className="block text-[15px] font-medium">{p.name}</span>
                  <span className="block text-[13px] text-on-variant">{p.desc} · {p.count} lagu</span>
                </span>
                <span className="text-on-variant">›</span>
              </div>
            ))}
            <button className="mt-3 w-full rounded-full bg-surface-2 py-3 text-sm font-medium text-on">＋ Playlist baru</button>
          </div>
        )}

        {tab === 'profile' && (
          <div className="space-y-5">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-container text-2xl font-bold text-on-primary-container">C</div>
              <div>
                <p className="text-lg font-semibold">Chise</p>
                <p className="text-sm text-on-variant">Penjelajah awal Musikita</p>
              </div>
            </div>
            <div className="rounded-3xl bg-surface p-5">
              <h3 className="font-semibold">Segera hadir 🚧</h3>
              <ul className="mt-2 space-y-2 text-sm text-on-variant">
                <li>🎤 Mode Belajar — loop A–B, pisah vokal/instrumen</li>
                <li>📖 Lirik pintar — terjemahan per kata + belajar bahasa</li>
                <li>👯 Dengar bareng — listening party sinkron</li>
                <li>🎧 DJ konteks — playlist dari mood & aktivitas</li>
              </ul>
              <p className="mt-3 text-[13px] text-on-variant">Fitur pembeda dari hasil brainstorm para bot di Discord — dibangun setelah base ini disetujui.</p>
            </div>
          </div>
        )}
      </main>

      {!playerOpen && (
        <div className="fixed inset-x-0 bottom-[76px] mx-auto w-full max-w-[430px] px-3">
          <button onClick={() => setPlayerOpen(true)} className="flex w-full items-center gap-3 rounded-3xl bg-surface-3 px-3 py-2.5 text-left shadow-xl">
            <Cover hue={current.hue} title={current.title} size={44} radius={10} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{current.title}</span>
              <span className="block truncate text-[13px] text-on-variant">{current.artist}</span>
            </span>
            <span
              role="button"
              aria-label={playing ? 'Jeda' : 'Putar'}
              onClick={(e) => { e.stopPropagation(); setPlaying(!playing); }}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-lg text-on-primary"
            >
              {playing ? '❚❚' : '▶'}
            </span>
          </button>
        </div>
      )}

      <nav className="safe-bottom fixed inset-x-0 bottom-0 mx-auto flex w-full max-w-[430px] items-center justify-around bg-surface px-2 py-2">
        {navBtn('home', '🏠', 'Beranda')}
        {navBtn('search', '🔍', 'Cari')}
        {navBtn('library', '🎵', 'Pustaka')}
        {navBtn('profile', '👤', 'Profil')}
      </nav>

      {playerOpen && (
        <div className="fixed inset-0 z-20 mx-auto flex w-full max-w-[430px] flex-col bg-bg px-6 pb-8 pt-6">
          <div className="flex items-center justify-between">
            <button onClick={() => setPlayerOpen(false)} className="text-2xl text-on-variant">⌄</button>
            <p className="text-[12px] uppercase tracking-widest text-on-variant">Sedang memutar · contoh</p>
            <span className="w-6" />
          </div>
          <div className="mt-6 flex justify-center">
            <Cover hue={current.hue} title={current.title} size={280} radius={28} />
          </div>
          <div className="mt-6 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="truncate text-xl font-bold">{current.title}</h2>
              <p className="truncate text-on-variant">{current.artist} · {current.album}</p>
            </div>
            <button
              onClick={() => setLiked({ ...liked, [current.id]: !liked[current.id] })}
              className={`text-2xl ${liked[current.id] ? 'text-primary' : 'text-on-variant'}`}
              aria-label="Sukai"
            >
              {liked[current.id] ? '♥' : '♡'}
            </button>
          </div>

          <div className="no-scrollbar mt-5 flex-1 space-y-3 overflow-y-auto rounded-3xl bg-surface p-5">
            {lyrics.map((l, i) => (
              <div key={i} className={`transition ${i === activeLyric ? '' : 'opacity-45'}`}>
                {l.chord && <p className="text-[12px] font-bold tracking-wide text-accent">{l.chord}</p>}
                <p className={`text-[15px] leading-snug ${i === activeLyric ? 'font-semibold text-on' : 'text-on'}`}>{l.text}</p>
              </div>
            ))}
            <p className="pt-1 text-[12px] text-on-variant">Lirik + chord contoh — sinkron mengikuti progres putar.</p>
          </div>

          <div className="mt-5">
            <input
              type="range"
              min={0}
              max={current.seconds}
              value={pos}
              onChange={(e) => setPos(Number(e.target.value))}
              className="w-full accent-[var(--primary)]"
              aria-label="Progres lagu"
            />
            <div className="flex justify-between text-[12px] text-on-variant">
              <span>{fmt(pos)}</span>
              <span>{current.duration}</span>
            </div>
            <div className="mt-2 flex items-center justify-center gap-8">
              <button className="text-2xl text-on-variant" aria-label="Acak">🔀</button>
              <button
                className="text-3xl"
                aria-label="Sebelumnya"
                onClick={() => { const i = tracks.findIndex((t) => t.id === current.id); play(tracks[(i - 1 + tracks.length) % tracks.length]); }}
              >⏮</button>
              <button
                onClick={() => setPlaying(!playing)}
                className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-2xl text-on-primary shadow-lg"
                aria-label={playing ? 'Jeda' : 'Putar'}
              >
                {playing ? '❚❚' : '▶'}
              </button>
              <button
                className="text-3xl"
                aria-label="Berikutnya"
                onClick={() => { const i = tracks.findIndex((t) => t.id === current.id); play(tracks[(i + 1) % tracks.length]); }}
              >⏭</button>
              <button className="text-2xl text-on-variant" aria-label="Ulangi">🔁</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
