import AsyncStorage from '@react-native-async-storage/async-storage'
import { Directory, File as FsFile, Paths } from 'expo-file-system'
import * as ImagePicker from 'expo-image-picker'
import { useSyncExternalStore } from 'react'
import { agentReadableLibraryImageOptions } from '../files/attachments/mobile-image-source-picker'
import {
  MOBILE_BACKGROUND_IMAGE_MAX_SOURCE_BYTES,
  MOBILE_BACKGROUND_IMAGE_STORAGE_KEY,
  mobileBackgroundImageEntryForStorage,
  mobileBackgroundImageExtension,
  parseMobileBackgroundImageEntry,
  type MobileBackgroundImage
} from './mobile-background-image-metadata'

// App-private and replaced on every pick, so a restart keeps the picture without touching the gallery copy.
const BACKGROUND_IMAGE_DIRECTORY = new Directory(Paths.document, 'orca-background', 'v1')

let current: MobileBackgroundImage | null = null
let revision = 0
let started: Promise<void> | null = null
const listeners = new Set<() => void>()

export class MobileBackgroundImageTooLargeError extends Error {
  readonly sizeLimitBytes: number

  constructor(sizeLimitBytes: number) {
    super(`The image is larger than ${String(sizeLimitBytes)} bytes.`)
    this.name = 'MobileBackgroundImageTooLargeError'
    this.sizeLimitBytes = sizeLimitBytes
  }
}

function publish(next: MobileBackgroundImage | null): void {
  current = next
  for (const listener of listeners) {
    listener()
  }
}

function backgroundFileExists(uri: string): boolean {
  try {
    return new FsFile(uri).exists
  } catch {
    return false
  }
}

function deleteUriQuietly(uri: string): void {
  try {
    new FsFile(uri).delete()
  } catch {
    // The app's own storage is the only writer; a missing file is already the wanted outcome.
  }
}

// Resolves once a usable saved picture is available, so the splash covers the first background frame.
export function startMobileBackgroundImage(): Promise<void> {
  if (started !== null) {
    return started
  }
  started = (async () => {
    const loadRevision = revision
    let raw: string | null
    try {
      raw = await AsyncStorage.getItem(MOBILE_BACKGROUND_IMAGE_STORAGE_KEY)
    } catch {
      return
    }
    const saved = parseMobileBackgroundImageEntry(raw)
    if (saved === null || !backgroundFileExists(saved.uri)) {
      if (raw !== null) {
        await AsyncStorage.removeItem(MOBILE_BACKGROUND_IMAGE_STORAGE_KEY).catch(() => undefined)
      }
      return
    }
    // A pick or clear during the read is newer than what storage held.
    if (revision === loadRevision) {
      publish(saved)
    }
  })().finally(() => {
    started = null
  })
  return started
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  if (listeners.size === 1) {
    void startMobileBackgroundImage()
  }
  return () => {
    listeners.delete(listener)
  }
}

export function useMobileBackgroundImage(): MobileBackgroundImage | null {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => current
  )
}

export async function pickMobileBackgroundImage(): Promise<'selected' | 'cancelled'> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: false,
    base64: false,
    ...agentReadableLibraryImageOptions()
  })
  if (result.canceled) {
    return 'cancelled'
  }
  const asset = result.assets?.[0]
  if (asset === undefined) {
    throw new Error('The image picker returned no image.')
  }
  if (
    typeof asset.fileSize === 'number' &&
    asset.fileSize > MOBILE_BACKGROUND_IMAGE_MAX_SOURCE_BYTES
  ) {
    throw new MobileBackgroundImageTooLargeError(MOBILE_BACKGROUND_IMAGE_MAX_SOURCE_BYTES)
  }
  const extension = mobileBackgroundImageExtension(asset.mimeType, asset.fileName, asset.uri)
  BACKGROUND_IMAGE_DIRECTORY.create({ intermediates: true, idempotent: true })
  const file = new FsFile(
    BACKGROUND_IMAGE_DIRECTORY,
    `background-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}.${extension}`
  )
  file.create({ overwrite: true })
  let bytes: Uint8Array
  try {
    bytes = new FsFile(asset.uri).bytesSync()
  } catch (error) {
    deleteUriQuietly(file.uri)
    throw error
  }
  if (bytes.byteLength > MOBILE_BACKGROUND_IMAGE_MAX_SOURCE_BYTES) {
    deleteUriQuietly(file.uri)
    throw new MobileBackgroundImageTooLargeError(MOBILE_BACKGROUND_IMAGE_MAX_SOURCE_BYTES)
  }
  try {
    file.writeSync(bytes)
  } catch (error) {
    deleteUriQuietly(file.uri)
    throw error
  }
  const mime =
    asset.mimeType !== undefined && asset.mimeType.startsWith('image/')
      ? asset.mimeType
      : `image/${extension === 'jpg' ? 'jpeg' : extension}`
  const next: MobileBackgroundImage = { uri: file.uri, mime }
  const previous = current
  try {
    await AsyncStorage.setItem(
      MOBILE_BACKGROUND_IMAGE_STORAGE_KEY,
      mobileBackgroundImageEntryForStorage(next)
    )
  } catch (error) {
    deleteUriQuietly(file.uri)
    throw error
  }
  revision += 1
  publish(next)
  if (previous !== null && previous.uri !== next.uri) {
    deleteUriQuietly(previous.uri)
  }
  return 'selected'
}

export async function clearMobileBackgroundImage(): Promise<void> {
  revision += 1
  const previous = current
  publish(null)
  await AsyncStorage.removeItem(MOBILE_BACKGROUND_IMAGE_STORAGE_KEY).catch(() => undefined)
  if (previous !== null) {
    deleteUriQuietly(previous.uri)
  }
}

// A file that fails to decode hides the layer and forgets its entry, so the next launch starts from default.
export function discardUnreadableMobileBackgroundImage(uri: string): void {
  if (current?.uri !== uri) {
    return
  }
  revision += 1
  publish(null)
  void AsyncStorage.removeItem(MOBILE_BACKGROUND_IMAGE_STORAGE_KEY).catch(() => undefined)
  deleteUriQuietly(uri)
}
