/* Dummy data for the Musikita base preview — no real music, no network.
   Lyrics below are original placeholder lines written for this preview. */

export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: string; // m:ss display
  seconds: number;
  hue: number; // cover gradient base hue
  liked?: boolean;
}

export interface LyricLine {
  chord?: string;
  text: string;
  at: number; // seconds (mock sync)
}

export const tracks: Track[] = [
  { id: 't1', title: 'Senja di Beranda', artist: 'Kala Senja', album: 'Rumah Paling Jauh', duration: '3:42', seconds: 222, hue: 24, liked: true },
  { id: 't2', title: 'Kereta Terakhir', artist: 'Nara Prameswari', album: 'Stasiun Kota', duration: '4:05', seconds: 245, hue: 210 },
  { id: 't3', title: 'Hujan Bulan Juni', artist: 'Arunika', album: 'Musim yang Sama', duration: '3:18', seconds: 198, hue: 160, liked: true },
  { id: 't4', title: 'Kopi Pahit', artist: 'Dimas & Kawan Lama', album: 'Warung Pojok', duration: '2:57', seconds: 177, hue: 36 },
  { id: 't5', title: 'Langit Tanpa Alamat', artist: 'Sekala', album: 'Orbit Rendah', duration: '4:31', seconds: 271, hue: 262 },
  { id: 't6', title: 'Pulang Paling Sunyi', artist: 'Kala Senja', album: 'Rumah Paling Jauh', duration: '3:56', seconds: 236, hue: 340 },
  { id: 't7', title: 'Dua Kursi Kosong', artist: 'Maharani', album: 'Ruang Tunggu', duration: '3:24', seconds: 204, hue: 190 },
  { id: 't8', title: 'Sinyal di Peron', artist: 'Nara Prameswari', album: 'Stasiun Kota', duration: '3:09', seconds: 189, hue: 130 },
];

export const albums = [
  { id: 'a1', title: 'Rumah Paling Jauh', artist: 'Kala Senja', hue: 24, year: 2026 },
  { id: 'a2', title: 'Stasiun Kota', artist: 'Nara Prameswari', hue: 210, year: 2025 },
  { id: 'a3', title: 'Orbit Rendah', artist: 'Sekala', hue: 262, year: 2026 },
  { id: 'a4', title: 'Ruang Tunggu', artist: 'Maharani', hue: 190, year: 2024 },
  { id: 'a5', title: 'Warung Pojok', artist: 'Dimas & Kawan Lama', hue: 36, year: 2025 },
];

export const playlists = [
  { id: 'p1', name: 'Teman Lembur', count: 24, hue: 262, desc: 'Buatan saya' },
  { id: 'p2', name: 'Diunduh', count: 12, hue: 160, desc: 'Tersimpan di HP' },
  { id: 'p3', name: 'Favorit', count: 31, hue: 340, desc: 'Lagu yang disukai' },
  { id: 'p4', name: 'Perjalanan Pulang', count: 18, hue: 24, desc: 'Buatan saya' },
];

export const genres = ['Pop', 'Indie', 'Akustik', 'Jazz', 'Rock', 'Lo-fi', 'Dangdut', 'Keroncong', 'Elektronik', 'R&B'];

export const lyrics: LyricLine[] = [
  { chord: 'C', text: 'Senja jatuh di beranda rumah', at: 0 },
  { chord: 'G/B', text: 'Kau tuang teh, aku tuang cerita', at: 5 },
  { chord: 'Am', text: 'Langit jingga tak pernah tergesa', at: 10 },
  { chord: 'F', text: 'Menunggu malam tiba dengan sederhana', at: 15 },
  { chord: 'C', text: 'Dan kita tertawa pada hal yang sama', at: 20 },
  { chord: 'G', text: 'Seolah dunia cukup seluas teras ini saja', at: 25 },
];

export const coverGradient = (hue: number) =>
  `linear-gradient(135deg, hsl(${hue} 70% 45%) 0%, hsl(${(hue + 40) % 360} 75% 30%) 100%)`;
