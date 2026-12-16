/* Dummy data for the Musikita base preview — no real music, no network.
   Lyrics below are original placeholder lines written for this preview. */

export interface Track {
  id: string
  title: string
  artist: string
  album: string
  duration: string // m:ss display
  seconds: number
  hue: number // cover gradient base hue
  genre: string
  liked?: boolean
}

export interface Album {
  id: string
  title: string
  artist: string
  hue: number
  year: number
  trackCount: number
}

export interface Playlist {
  id: string
  title: string
  desc: string
  count: number
  hue: number
  group: 'mine' | 'downloaded' | 'favorites'
}

export interface LyricLine {
  chord?: string
  text: string
  at: number // seconds (mock sync)
}

export const tracks: Track[] = [
  /* Rumah Paling Jauh — Kala Senja (album unggulan, 8 track) */
  { id: 't1', title: 'Senja di Beranda', artist: 'Kala Senja', album: 'Rumah Paling Jauh', duration: '3:42', seconds: 222, hue: 24, genre: 'Indie', liked: true },
  { id: 't13', title: 'Jendela Dapur', artist: 'Kala Senja', album: 'Rumah Paling Jauh', duration: '3:31', seconds: 211, hue: 18, genre: 'Indie' },
  { id: 't6', title: 'Pulang Paling Sunyi', artist: 'Kala Senja', album: 'Rumah Paling Jauh', duration: '3:56', seconds: 236, hue: 340, genre: 'Indie' },
  { id: 't14', title: 'Surat Tanpa Perangko', artist: 'Kala Senja', album: 'Rumah Paling Jauh', duration: '4:12', seconds: 252, hue: 28, genre: 'Indie' },
  { id: 't9', title: 'Lampu Kuning', artist: 'Safira Ayu', album: 'Rumah Paling Jauh', duration: '3:48', seconds: 228, hue: 48, genre: 'Rock' },
  { id: 't15', title: 'Pagar Bambu', artist: 'Kala Senja', album: 'Rumah Paling Jauh', duration: '2:48', seconds: 168, hue: 44, genre: 'Indie' },
  { id: 't16', title: 'Kamar Sebelah', artist: 'Kala Senja', album: 'Rumah Paling Jauh', duration: '3:57', seconds: 237, hue: 350, genre: 'Indie' },
  { id: 't17', title: 'Pulang, Akhirnya', artist: 'Kala Senja', album: 'Rumah Paling Jauh', duration: '4:44', seconds: 284, hue: 12, genre: 'Indie' },
  /* Album lain */
  { id: 't2', title: 'Kereta Terakhir', artist: 'Nara Prameswari', album: 'Stasiun Kota', duration: '4:05', seconds: 245, hue: 210, genre: 'Pop' },
  { id: 't8', title: 'Sinyal di Peron', artist: 'Nara Prameswari', album: 'Stasiun Kota', duration: '3:09', seconds: 189, hue: 130, genre: 'Pop' },
  { id: 't3', title: 'Hujan Bulan Juni', artist: 'Arunika', album: 'Musim yang Sama', duration: '3:18', seconds: 198, hue: 160, genre: 'Akustik', liked: true },
  { id: 't11', title: 'Kaca Jendela', artist: 'Arunika', album: 'Musim yang Sama', duration: '4:27', seconds: 267, hue: 96, genre: 'Akustik' },
  { id: 't4', title: 'Kopi Pahit', artist: 'Dimas & Kawan Lama', album: 'Warung Pojok', duration: '2:57', seconds: 177, hue: 36, genre: 'Jazz' },
  { id: 't5', title: 'Langit Tanpa Alamat', artist: 'Sekala', album: 'Orbit Rendah', duration: '4:31', seconds: 271, hue: 262, genre: 'Lo-fi' },
  { id: 't10', title: 'Sunyi yang Ramai', artist: 'Orkes Malam', album: 'Orbit Rendah', duration: '5:11', seconds: 311, hue: 300, genre: 'Jazz', liked: true },
  { id: 't7', title: 'Dua Kursi Kosong', artist: 'Maharani', album: 'Ruang Tunggu', duration: '3:24', seconds: 204, hue: 190, genre: 'R&B' },
  { id: 't12', title: 'Nadi', artist: 'Maharani', album: 'Ruang Tunggu', duration: '3:40', seconds: 220, hue: 220, genre: 'R&B' },
]

/** Tracklist sebuah album, urut sesuai data. */
export const albumTracks = (albumTitle: string): Track[] => tracks.filter((t) => t.album === albumTitle)

export const albums: Album[] = [
  { id: 'a1', title: 'Rumah Paling Jauh', artist: 'Kala Senja', hue: 24, year: 2026, trackCount: 8 },
  { id: 'a2', title: 'Stasiun Kota', artist: 'Nara Prameswari', hue: 210, year: 2025, trackCount: 10 },
  { id: 'a3', title: 'Orbit Rendah', artist: 'Sekala', hue: 262, year: 2026, trackCount: 6 },
  { id: 'a4', title: 'Ruang Tunggu', artist: 'Maharani', hue: 190, year: 2024, trackCount: 9 },
  { id: 'a5', title: 'Warung Pojok', artist: 'Dimas & Kawan Lama', hue: 36, year: 2025, trackCount: 7 },
  { id: 'a6', title: 'Musim yang Sama', artist: 'Arunika', hue: 160, year: 2023, trackCount: 11 },
]

export const playlists: Playlist[] = [
  { id: 'p1', title: 'Teman Lembur', desc: 'Buatan saya', count: 24, hue: 262, group: 'mine' },
  { id: 'p2', title: 'Perjalanan Pulang', desc: 'Buatan saya', count: 18, hue: 24, group: 'mine' },
  { id: 'p3', title: 'Diunduh', desc: 'Tersimpan di HP', count: 12, hue: 160, group: 'downloaded' },
  { id: 'p4', title: 'Hujan Lokal', desc: 'Tersimpan di HP', count: 15, hue: 210, group: 'downloaded' },
  { id: 'p5', title: 'Favorit', desc: 'Lagu yang disukai', count: 31, hue: 340, group: 'favorites' },
]

export const genres = ['Pop', 'Indie', 'Akustik', 'Jazz', 'Rock', 'Lo-fi', 'Dangdut', 'Keroncong', 'Elektronik', 'R&B']

export const lyrics: LyricLine[] = [
  { chord: 'C', text: 'Senja jatuh di beranda rumah', at: 0 },
  { chord: 'G/B', text: 'Kau tuang teh, aku tuang cerita', at: 5 },
  { chord: 'Am', text: 'Langit jingga tak pernah tergesa', at: 10 },
  { chord: 'F', text: 'Menunggu malam tiba dengan sederhana', at: 15 },
  { chord: 'C', text: 'Dan kita tertawa pada hal yang sama', at: 20 },
  { chord: 'G', text: 'Seolah dunia cukup seluas teras ini saja', at: 25 },
]

export const quickChips = [
  { id: 'q1', label: 'Terakhir diputar', icon: 'history' as const, hue: 36 },
  { id: 'q2', label: 'Favorit', icon: 'heart' as const, hue: 340 },
  { id: 'q3', label: 'Unduhan', icon: 'download' as const, hue: 160 },
]

export const roadmap = [
  { id: 'r1', title: 'Belajar', desc: 'Kursus lagu, latihan gitar & piano interaktif.', icon: 'school' as const, hue: 262 },
  { id: 'r2', title: 'Karaoke', desc: 'Nyanyi bareng dengan lirik dan panduan nada.', icon: 'mic' as const, hue: 340 },
  { id: 'r3', title: 'Dengar Bareng', desc: 'Sesi mendengarkan bersama teman, real-time.', icon: 'users' as const, hue: 160 },
]

export const profile = {
  name: 'Chise',
  handle: '@chisefrk',
  initials: 'C',
  stats: [
    { label: 'Playlist', value: 6 },
    { label: 'Lagu disukai', value: 41 },
    { label: 'Jam didengar', value: 128 },
  ],
}

export const coverGradient = (hue: number) =>
  `linear-gradient(135deg, hsl(${hue} 70% 45%) 0%, hsl(${(hue + 40) % 360} 75% 30%) 100%)`

export const initials = (text: string) =>
  text
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
