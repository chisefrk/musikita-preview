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

/* ---- Jalur Metrolist: resolve stream LANGSUNG dari HP (native saja) ----
   Metrolist tidak mengunduh lagu karena HP-nya sendiri yang meminta URL
   googlevideo ke InnerTube (IP residensial lolos bot-check), lalu player
   streaming progresif dari URL itu. Di sini sama: CapacitorHttp (request
   native, bebas CORS) memanggil player ANDROID_VR, URL audio dipakai
   langsung sebagai src <audio> — streaming beneran, tanpa unduh penuh.
   Bila resolve langsung gagal (bot-check/poToken), jatuh ke jalur blob
   server di atas. Di web (bukan native) resolve langsung mustahil (CORS),
   jadi selalu jalur blob. */
import { Capacitor, CapacitorHttp } from '@capacitor/core'

export const IS_NATIVE = Capacitor.isNativePlatform()

const VR_UA = 'com.google.android.apps.youtube.vr.oculus/1.65.10 (Linux; U; Android 12L; eureka-user Build/SQ3A.220605.009.A1) gzip'
let visitorDataCache = ''
const directCache = new Map<string, { url: string; expires: number }>()

async function getVisitorData(force = false): Promise<string> {
  if (visitorDataCache && !force) return visitorDataCache
  const res = await CapacitorHttp.get({
    url: 'https://music.youtube.com/',
    headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 12) AppleWebKit/537.36 Chrome/120.0 Mobile Safari/537.36', 'Accept-Language': 'en-US' },
  })
  const html = typeof res.data === 'string' ? res.data : ''
  const m = html.match(/"VISITOR_DATA":"([^"]+)"/) || html.match(/"visitorData":"([^"]+)"/)
  visitorDataCache = m ? m[1] : ''
  return visitorDataCache
}

/* ---- Pencarian on-device (native): InnerTube WEB_REMIX langsung dari HP,
   tanpa server Kurokawa — persis Metrolist. Parser diport dari backend. ---- */
interface Run { text?: string; navigationEndpoint?: { browseEndpoint?: { browseEndpointContextSupportedConfigs?: { browseEndpointContextMusicConfig?: { pageType?: string } } }; watchEndpoint?: { videoId?: string } } }
function runsText(runs?: Run[]): string { return (runs || []).map((r) => r.text || '').join('') }

function parseShelfItems(json: unknown, genre: string): Track[] {
  const out: Track[] = []
  const j = json as { contents?: { tabbedSearchResultsRenderer?: { tabs?: { tabRenderer?: { content?: { sectionListRenderer?: { contents?: unknown[] } } } }[] } } }
  const sections = j?.contents?.tabbedSearchResultsRenderer?.tabs?.[0]?.tabRenderer?.content?.sectionListRenderer?.contents || []
  for (const sec of sections as { musicShelfRenderer?: { contents?: unknown[] } }[]) {
    const items = sec?.musicShelfRenderer?.contents || []
    for (const it of items as { musicResponsiveListItemRenderer?: Record<string, unknown> }[]) {
      const r = it?.musicResponsiveListItemRenderer as {
        playlistItemData?: { videoId?: string }
        flexColumns?: { musicResponsiveListItemFlexColumnRenderer?: { text?: { runs?: Run[] } } }[]
        fixedColumns?: { musicResponsiveListItemFixedColumnRenderer?: { text?: { runs?: Run[] } } }[]
        thumbnail?: { musicThumbnailRenderer?: { thumbnail?: { thumbnails?: { url: string }[] } } }
      } | undefined
      if (!r) continue
      const cols = r.flexColumns || []
      const firstRuns = cols[0]?.musicResponsiveListItemFlexColumnRenderer?.text?.runs || []
      const videoId = r.playlistItemData?.videoId || firstRuns[0]?.navigationEndpoint?.watchEndpoint?.videoId
      if (!videoId) continue
      const title = runsText(firstRuns)
      const second = cols[1]?.musicResponsiveListItemFlexColumnRenderer?.text?.runs || []
      const pageType = (x: Run) => x.navigationEndpoint?.browseEndpoint?.browseEndpointContextSupportedConfigs?.browseEndpointContextMusicConfig?.pageType
      const artistRuns = second.filter((x) => pageType(x) === 'MUSIC_PAGE_TYPE_ARTIST')
      const artist = artistRuns.length ? artistRuns.map((x) => x.text).join(', ') : (second[0]?.text || '')
      const albumRun = second.find((x) => pageType(x) === 'MUSIC_PAGE_TYPE_ALBUM')
      const durRun = second.map((x) => (x.text || '').trim()).find((t) => /^\d+[.:]\d{2}([.:]\d{2})?$/.test(t))?.replace(/\./g, ':')
      const duration = runsText(r.fixedColumns?.[0]?.musicResponsiveListItemFixedColumnRenderer?.text?.runs) || durRun || ''
      const parts = duration.split(':').map(Number)
      const seconds = parts.length === 2 ? parts[0] * 60 + parts[1] : parts.length === 3 ? parts[0] * 3600 + parts[1] * 60 + parts[2] : 0
      const thumbs = r.thumbnail?.musicThumbnailRenderer?.thumbnail?.thumbnails || []
      const thumb = thumbs.length ? thumbs[thumbs.length - 1].url : `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`
      out.push({
        id: videoId,
        videoId,
        title,
        artist: artist.trim() || 'Artis tidak dikenal',
        album: albumRun?.text || 'Singel',
        duration: duration || '0:00',
        seconds,
        hue: hueFromId(videoId),
        genre,
        thumb,
      })
    }
  }
  return out
}

async function ytSearchNative(query: string, genre: string): Promise<Track[]> {
  const vd = await getVisitorData()
  const res = await CapacitorHttp.post({
    url: 'https://music.youtube.com/youtubei/v1/search?prettyPrint=false',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': 'Mozilla/5.0 (Linux; Android 12) AppleWebKit/537.36 Chrome/120.0 Mobile Safari/537.36',
      'X-Goog-Visitor-Id': vd,
      Origin: 'https://music.youtube.com',
    },
    data: {
      context: { client: { clientName: 'WEB_REMIX', clientVersion: '1.20241202.01.00', hl: 'id', gl: 'ID', visitorData: vd } },
      query,
      params: 'EgWKAQIIAWoMEA4QChADEAQQCRAF',
    },
  })
  if (res.status !== 200) throw new Error(`InnerTube search HTTP ${res.status}`)
  const json = typeof res.data === 'string' ? JSON.parse(res.data) : res.data
  return parseShelfItems(json, genre)
}

export interface DirectResult {
  url: string | null
  /* Alasan jalur langsung tidak dipakai — ditampilkan di UI supaya
     kegagalan tidak diam-diam (mis. LOGIN_REQUIRED, HTTP 403). */
  reason: string
  mime?: string
  ua?: string
}

const directMimeCache = new Map<string, string>()
const directUaCache = new Map<string, string>()

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

/* Cadangan native bila <audio> tidak bisa memutar URL googlevideo langsung
   (mis. UA WebView ditolak): ambil audio per potongan Range lewat request
   native dengan UA VR, rakit jadi Blob lokal. Tetap on-device, tanpa server. */
export async function fetchNativeAudioBlob(videoId: string, onProgress?: (pct: number) => void): Promise<string> {
  const hit = blobCache.get(videoId)
  if (hit) return hit
  const { url, reason, mime, ua } = await resolveDirectStream(videoId)
  const issuerUa = ua || VR_UA
  if (!url) throw new Error(reason)
  const CHUNK = 1024 * 1024
  const head = await CapacitorHttp.get({
    url,
    headers: { 'User-Agent': issuerUa, Range: `bytes=0-${CHUNK - 1}` },
    responseType: 'arraybuffer',
  })
  if (head.status !== 206 && head.status !== 200) throw new Error(`HTTP ${head.status}`)
  const cr = (head.headers?.['content-range'] || head.headers?.['Content-Range'] || '') as string
  const total = parseInt((cr.match(/\/(\d+)$/) || [])[1] || '0', 10)
  const first = typeof head.data === 'string' ? base64ToBytes(head.data) : new Uint8Array(head.data as ArrayBuffer)
  if (!total || total <= first.length) {
    const blobUrl = URL.createObjectURL(new Blob([first.buffer as ArrayBuffer], { type: mime || 'audio/mp4' }))
    blobCache.set(videoId, blobUrl)
    return blobUrl
  }
  const parts: Uint8Array[] = [first]
  let done = first.length
  const ranges: [number, number][] = []
  for (let a = CHUNK; a < total; a += CHUNK) ranges.push([a, Math.min(a + CHUNK - 1, total - 1)])
  let idx = 0
  const worker = async () => {
    while (idx < ranges.length) {
      const my = idx++
      const [a, b] = ranges[my]
      let ok = false
      for (let attempt = 0; attempt < 3 && !ok; attempt++) {
        try {
          const res = await CapacitorHttp.get({ url, headers: { 'User-Agent': issuerUa, Range: `bytes=${a}-${b}` }, responseType: 'arraybuffer' })
          if (res.status !== 206 && res.status !== 200) continue
          const bytes = typeof res.data === 'string' ? base64ToBytes(res.data) : new Uint8Array(res.data as ArrayBuffer)
          parts[my + 1] = bytes
          done += bytes.length
          onProgress?.(Math.min(99, Math.floor((done / total) * 100)))
          ok = true
        } catch { /* coba lagi */ }
      }
      if (!ok) throw new Error('potongan gagal')
    }
  }
  await Promise.all([worker(), worker(), worker()])
  const blobUrl = URL.createObjectURL(new Blob(parts.map((p) => p.buffer as ArrayBuffer), { type: mime || 'audio/mp4' }))
  blobCache.set(videoId, blobUrl)
  onProgress?.(100)
  return blobUrl
}

const VISIONOS_UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 15_7_3) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15'

/* Urutan client (riset 2026-12-17): VISIONOS dulu — URL-nya melayani semua
   bentuk request (plain GET, Range terbuka) tanpa PO token. URL ANDROID_VR
   menolak Range terbuka dengan 403 (hanya potongan ≤1 MiB), jadi ia cadangan
   untuk jalur per-potongan. IOS/ANDROID kini butuh PO token → terakhir. */
const PLAYER_CLIENTS = [
  { name: 'VISIONOS', id: '101', ua: VISIONOS_UA, client: { clientName: 'VISIONOS', clientVersion: '1.02', deviceMake: 'Apple', deviceModel: 'RealityDevice17,1', osName: 'visionOS', osVersion: '26.5.23O471' } },
  { name: 'ANDROID_VR', id: '28', ua: VR_UA, client: { clientName: 'ANDROID_VR', clientVersion: '1.65.10', deviceMake: 'Oculus', deviceModel: 'Quest 3', osName: 'Android', osVersion: '12L' } },
  { name: 'IOS_PRODUCER', id: '92', ua: 'com.google.ios.youtubeproducer/0.147.945 (iPhone16,2; U; CPU iOS 18_3_2 like Mac OS X;)', client: { clientName: 'IOS_PRODUCER', clientVersion: '0.147.945', deviceMake: 'Apple', deviceModel: 'iPhone16,2', osName: 'iPhone', osVersion: '18.3.2.22D82' } },
  { name: 'IOS', id: '5', ua: 'com.google.ios.youtube/19.45.4 (iPhone16,2; U; CPU iOS 18_1 like Mac OS X;)', client: { clientName: 'IOS', clientVersion: '19.45.4', deviceMake: 'Apple', deviceModel: 'iPhone16,2', osName: 'iPhone', osVersion: '18.1.0.22B83' } },
  { name: 'ANDROID', id: '3', ua: 'com.google.android.youtube/19.47.53 (Linux; U; Android 14) gzip', client: { clientName: 'ANDROID', clientVersion: '19.47.53', osName: 'Android', osVersion: '14', androidSdkVersion: 34 } },
]

export async function resolveDirectStream(videoId: string, force = false): Promise<DirectResult> {
  if (!Capacitor.isNativePlatform()) return { url: null, reason: 'web' }
  const hit = directCache.get(videoId)
  if (!force && hit && hit.expires > Date.now()) return { url: hit.url, reason: 'cache', mime: directMimeCache.get(videoId), ua: directUaCache.get(videoId) }
  let lastReason = 'jaringan'
  for (let round = 0; round < 2; round++) {
    const vd = await getVisitorData(round > 0).catch(() => '')
    for (const pc of PLAYER_CLIENTS) {
      try {
        const res = await CapacitorHttp.post({
          url: 'https://www.youtube.com/youtubei/v1/player?prettyPrint=false',
          headers: {
            'Content-Type': 'application/json',
            'User-Agent': pc.ua,
            'X-Goog-Visitor-Id': vd,
            'X-YouTube-Client-Name': pc.id,
            'X-YouTube-Client-Version': pc.client.clientVersion,
            Origin: 'https://www.youtube.com',
          },
          data: {
            context: { client: { ...pc.client, hl: 'id', gl: 'ID', visitorData: vd, userAgent: pc.ua } },
            videoId,
            playbackContext: { contentPlaybackContext: { html5Preference: 'HTML5_PREF_WANTS' } },
            racyCheckOk: true,
            contentCheckOk: true,
          },
        })
        if (res.status !== 200) { lastReason = `${pc.name} HTTP ${res.status}`; continue }
        const json = typeof res.data === 'string' ? JSON.parse(res.data) : res.data
        const ps = json?.playabilityStatus
        if (ps?.status !== 'OK') { lastReason = `${pc.name}: ${ps?.reason || ps?.status || 'status tidak OK'}`; continue }
        const formats = (json?.streamingData?.adaptiveFormats || []).filter(
          (f: { mimeType?: string; url?: string }) => f && typeof f.mimeType === 'string' && f.mimeType.startsWith('audio') && f.url,
        )
        if (!formats.length) { lastReason = `${pc.name}: format audio kosong`; continue }
        formats.sort((a: { mimeType: string; bitrate?: number }, b: { mimeType: string; bitrate?: number }) => {
          const mp4 = (f: { mimeType: string }) => (f.mimeType.includes('mp4') ? 0 : 1)
          return mp4(a) - mp4(b) || (b.bitrate || 0) - (a.bitrate || 0)
        })
        const ttl = Math.min(parseInt(json?.streamingData?.expiresInSeconds, 10) || 5400, 5400)
        directCache.set(videoId, { url: formats[0].url, expires: Date.now() + ttl * 1000 })
        const mime = ((formats[0].mimeType as string).split(';')[0] || 'audio/mp4').trim()
        directMimeCache.set(videoId, mime)
        directUaCache.set(videoId, pc.ua)
        return { url: formats[0].url as string, reason: 'OK', mime, ua: pc.ua }
      } catch {
        lastReason = 'jaringan'
      }
    }
    if (!/LOGIN_REQUIRED|bot/i.test(lastReason)) break
  }
  return { url: null, reason: lastReason }
}

/* Prefetch lagu berikutnya tanpa mengunduh penuh di native:
   cukup hangatkan cache URL langsung (satu request kecil).
   Di web jalur langsung mustahil, jadi tetap unduh blob seperti v10. */
export function prefetchNextTrack(videoId?: string): void {
  if (!videoId) return
  if (Capacitor.isNativePlatform()) {
    void resolveDirectStream(videoId).catch(() => { /* prefetch gagal: abaikan */ })
    return
  }
  prefetchAudio(videoId)
}

export function prefetchAudio(videoId?: string): void {
  if (!videoId || blobCache.has(videoId) || inflight.has(videoId)) return
  void fetchAudioBlob(videoId).catch(() => { /* prefetch gagal: abaikan */ })
}

export async function ytSearch(query: string, genre = 'Pop'): Promise<Track[]> {
  if (IS_NATIVE) return ytSearchNative(query, genre)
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
