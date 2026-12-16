import { registerPlugin, type PluginListenerHandle } from '@capacitor/core'

export interface NativePositionEvent {
  posMs: number
  durMs: number
  bufferedMs: number
  isPlaying: boolean
  buffering: boolean
}

export interface NativeStateEvent {
  isPlaying: boolean
  buffering: boolean
  state: number
}

export interface NativeErrorEvent {
  code: number
  message: string
}

interface MusikitaPlayerPlugin {
  load(options: { url: string; ua?: string; title?: string; artist?: string; artwork?: string }): Promise<void>
  play(): Promise<void>
  pause(): Promise<void>
  seekTo(options: { ms: number }): Promise<void>
  stop(): Promise<void>
  addListener(eventName: 'position', listener: (e: NativePositionEvent) => void): Promise<PluginListenerHandle>
  addListener(eventName: 'state', listener: (e: NativeStateEvent) => void): Promise<PluginListenerHandle>
  addListener(eventName: 'ended', listener: () => void): Promise<PluginListenerHandle>
  addListener(eventName: 'error', listener: (e: NativeErrorEvent) => void): Promise<PluginListenerHandle>
}

/* ExoPlayer native (Android): memutar URL googlevideo dengan UA yang benar,
   streaming progresif sungguhan + notifikasi media — jalur Metrolist. */
export const NativePlayer = registerPlugin<MusikitaPlayerPlugin>('MusikitaPlayer')
