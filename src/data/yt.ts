/* Kurokawa YouTube Music bridge — real search + audio stream.
   Every request carries the ngrok skip-warning header. */

import type { Track } from './dummy'

export const YT_BASE = 'https://juvenile-stout-bobbed.ngrok-free.dev'

const HEADERS = { 'ngrok-skip-browser-warning': 'true' }

export const CATEGORY_QUERIES: Record<string, string> = {
  Semua: 'lagu populer indonesia',
  Pop: 'lagu pop indonesia populer',
  Indie: 'lagu indie indonesia',
  Akustik: 'lagu akustik indonesia',
  Jazz: 'jazz indonesia',
  Rock: 'rock indonesia populer',
  'Lo-fi': 'lofi indonesia',
  'R&B': 'rnb indonesia',
}

export const CATEGORIES = Object.keys(CATEGORY_QUERIES)

export const FOR_YOU_QUERY = 'rekomendasi lagu santai indonesia'

interface YtResult {
  videoId: string
  title: string
  artist: string
  album: string
  duration: string
  seconds: number
  thumb: string
}

function hueFromId(id: string): number {
  let h = 0
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 360
  return h
}

export function upgradeThumb(thumb: string): string {
  return thumb.replace('=w120-h120-l90-rj', '=w544-h544-l90-rj')
}

export function streamUrl(videoId: string): string {
  return `${YT_BASE}/yt/stream?v=${encodeURIComponent(videoId)}`
}

export async function ytSearch(query: string, genre = 'Pop'): Promise<Track[]> {
  const res = await fetch(`${YT_BASE}/yt/search?q=${encodeURIComponent(query)}`, { headers: HEADERS })
  if (!res.ok) throw new Error(`yt search ${res.status}`)
  const data = (await res.json()) as { results?: YtResult[] }
  const results = Array.isArray(data.results) ? data.results : []
  return results
    .filter((r) => r && r.videoId && r.title)
    .map((r) => ({
      id: r.videoId,
      videoId: r.videoId,
      title: r.title,
      artist: r.artist || 'Artis tidak dikenal',
      album: r.album || 'Singel',
      duration: r.duration || '0:00',
      seconds: Number(r.seconds) || 0,
      hue: hueFromId(r.videoId),
      genre,
      thumb: r.thumb || undefined,
    }))
}
