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

/* Elemen <audio> tidak bisa mengirim header ngrok-skip-browser-warning,
   jadi src langsung ke ngrok membalas halaman peringatan HTML, bukan audio.
   Jalur yang benar: fetch() per potongan Range (header ikut), rakit jadi
   Blob, putar dari objectURL lokal — seek instan, tanpa interstitial. */
const CHUNK = 1024 * 1024
const blobCache = new Map<string, string>()
const inflight = new Map<string, Promise<string>>()

async function fetchChunk(videoId: string, start: number, end: number, signal?: AbortSignal): Promise<{ buf: ArrayBuffer; total: number }> {
  let lastErr: unknown = null
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(streamUrl(videoId), {
        headers: { ...HEADERS, Range: `bytes=${start}-${end}` },
        signal,
      })
      if (res.status !== 206 && res.status !== 200) throw new Error(`stream ${res.status}`)
      const cr = res.headers.get('content-range') || ''
      const total = parseInt(cr.split('/')[1] || '0', 10) || 0
      const buf = await res.arrayBuffer()
      if (!buf.byteLength) throw new Error('potongan kosong')
      return { buf, total }
    } catch (e) {
      lastErr = e
      if (signal?.aborted) throw e
      await new Promise((r) => setTimeout(r, 700 * (attempt + 1)))
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error('stream gagal')
}

export function fetchAudioBlob(videoId: string, onProgress?: (pct: number) => void, signal?: AbortSignal): Promise<string> {
  const hit = blobCache.get(videoId)
  if (hit) return Promise.resolve(hit)
  const existing = inflight.get(videoId)
  if (existing) return existing
  const job = (async () => {
    const first = await fetchChunk(videoId, 0, CHUNK - 1, signal)
    const total = first.total || first.buf.byteLength
    const parts: ArrayBuffer[] = [first.buf]
    let done = first.buf.byteLength
    onProgress?.(Math.min(100, Math.round((done / total) * 100)))
    const starts: number[] = []
    for (let s = CHUNK; s < total; s += CHUNK) starts.push(s)
    const buffers = new Map<number, ArrayBuffer>()
    let cursor = 0
    const workers = Array.from({ length: Math.min(3, starts.length) }, async () => {
      while (cursor < starts.length) {
        const s = starts[cursor++]
        const { buf } = await fetchChunk(videoId, s, Math.min(s + CHUNK - 1, total - 1), signal)
        buffers.set(s, buf)
        done += buf.byteLength
        onProgress?.(Math.min(100, Math.round((done / total) * 100)))
      }
    })
    await Promise.all(workers)
    for (const s of starts) parts.push(buffers.get(s)!)
    const url = URL.createObjectURL(new Blob(parts, { type: 'audio/mp4' }))
    blobCache.set(videoId, url)
    while (blobCache.size > 3) {
      const oldest = blobCache.keys().next().value as string
      URL.revokeObjectURL(blobCache.get(oldest)!)
      blobCache.delete(oldest)
    }
    return url
  })()
  inflight.set(videoId, job)
  job.finally(() => inflight.delete(videoId)).catch(() => { /* ditangani pemanggil */ })
  return job
}

export function prefetchAudio(videoId?: string): void {
  if (!videoId || blobCache.has(videoId) || inflight.has(videoId)) return
  void fetchAudioBlob(videoId).catch(() => { /* prefetch gagal: abaikan */ })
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
