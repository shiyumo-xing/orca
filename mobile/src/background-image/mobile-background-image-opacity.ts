import AsyncStorage from '@react-native-async-storage/async-storage'
import { useSyncExternalStore } from 'react'
import {
  DEFAULT_MOBILE_BACKGROUND_IMAGE_OPACITY,
  MOBILE_BACKGROUND_IMAGE_OPACITY_STORAGE_KEY,
  clampMobileBackgroundImageOpacity,
  mobileBackgroundImageOpacityForStorage,
  parseMobileBackgroundImageOpacity
} from './mobile-background-image-metadata'

let current = DEFAULT_MOBILE_BACKGROUND_IMAGE_OPACITY
let started: Promise<void> | null = null
let writeChain: Promise<void> = Promise.resolve()
const listeners = new Set<() => void>()

function publish(next: number, notify: boolean): void {
  current = next
  if (!notify) {
    return
  }
  for (const listener of listeners) {
    listener()
  }
}

// Resolves once the saved veil is applied, so the splash covers the first painted surface.
export function startMobileBackgroundImageOpacity(): Promise<void> {
  if (started !== null) {
    return started
  }
  started = (async () => {
    let raw: string | null
    try {
      raw = await AsyncStorage.getItem(MOBILE_BACKGROUND_IMAGE_OPACITY_STORAGE_KEY)
    } catch {
      return
    }
    const saved = parseMobileBackgroundImageOpacity(raw)
    if (saved !== null) {
      publish(saved, true)
    }
  })().finally(() => {
    started = null
  })
  return started
}

export function getMobileBackgroundImageOpacity(): number {
  return current
}

// The setting screen repaints itself from its own drag state; other screens settle on commit.
export function previewMobileBackgroundImageOpacity(opacity: number): void {
  publish(clampMobileBackgroundImageOpacity(opacity), false)
}

export function setMobileBackgroundImageOpacity(opacity: number): Promise<void> {
  const next = clampMobileBackgroundImageOpacity(opacity)
  publish(next, true)
  writeChain = writeChain
    .then(() =>
      AsyncStorage.setItem(
        MOBILE_BACKGROUND_IMAGE_OPACITY_STORAGE_KEY,
        mobileBackgroundImageOpacityForStorage(next)
      )
    )
    .catch((error: unknown) => console.warn('Background image opacity could not be saved', error))
  return writeChain
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  if (listeners.size === 1) {
    void startMobileBackgroundImageOpacity()
  }
  return () => {
    listeners.delete(listener)
  }
}

export function useMobileBackgroundImageOpacity(): number {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => current
  )
}
