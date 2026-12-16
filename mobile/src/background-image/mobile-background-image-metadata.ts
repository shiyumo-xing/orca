export const MOBILE_BACKGROUND_IMAGE_STORAGE_KEY = 'orca:mobileBackgroundImage'

export const MOBILE_BACKGROUND_IMAGE_OPACITY_STORAGE_KEY = 'orca:mobileBackgroundImageOpacity'

export const MOBILE_BACKGROUND_IMAGE_MAX_SOURCE_BYTES = 24 * 1024 * 1024

/** The veil that shipped before the setting existed, and the value a fresh install starts with. */
export const DEFAULT_MOBILE_BACKGROUND_IMAGE_OPACITY = 0.8

const OPACITY_PERCENT_PATTERN = /^(?:100|[0-9]{1,2})$/

export type MobileBackgroundImage = {
  readonly uri: string
  readonly mime: string
}

const IMAGE_MIME_PATTERN = /^image\/[a-z0-9][a-z0-9!#$&^_.+-]*$/i
const IMAGE_EXTENSION_PATTERN = /^(jpe?g|png|webp|gif|heic|heif|avif)$/

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

// A torn or older entry reads as absent; the shell then keeps its default background.
export function parseMobileBackgroundImageEntry(raw: string | null): MobileBackgroundImage | null {
  if (raw === null) {
    return null
  }
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return null
  }
  if (!isRecord(parsed)) {
    return null
  }
  if (parsed.version !== 1) {
    return null
  }
  if (typeof parsed.uri !== 'string' || parsed.uri.length === 0 || parsed.uri.length > 2048) {
    return null
  }
  if (typeof parsed.mime !== 'string' || !IMAGE_MIME_PATTERN.test(parsed.mime)) {
    return null
  }
  return { uri: parsed.uri, mime: parsed.mime }
}

export function mobileBackgroundImageEntryForStorage(image: MobileBackgroundImage): string {
  return JSON.stringify({ version: 1, uri: image.uri, mime: image.mime })
}

/** The veil is stored as whole percents, so a wanted 80% never returns as 0.7999. */
export function mobileBackgroundImageOpacityForStorage(opacity: number): string {
  return String(Math.round(clampMobileBackgroundImageOpacity(opacity) * 100))
}

// A torn or out-of-range entry reads as absent; the caller then keeps the default veil.
export function parseMobileBackgroundImageOpacity(raw: string | null): number | null {
  if (raw === null || !OPACITY_PERCENT_PATTERN.test(raw)) {
    return null
  }
  return Number(raw) / 100
}

export function clampMobileBackgroundImageOpacity(opacity: number): number {
  if (!Number.isFinite(opacity)) {
    return DEFAULT_MOBILE_BACKGROUND_IMAGE_OPACITY
  }
  return Math.min(1, Math.max(0, Math.round(opacity * 100) / 100))
}

const MIME_EXTENSIONS: Readonly<Record<string, string>> = {
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/heic': 'heic',
  'image/heif': 'heif',
  'image/avif': 'avif'
}

// The copied file keeps its real container extension; the picker's re-encoded Android JPEGs report jpg or jpeg.
export function mobileBackgroundImageExtension(
  mimeType: string | null | undefined,
  fileName: string | null | undefined,
  uri: string
): string {
  const named =
    fileName?.split('.').pop()?.toLowerCase() ??
    uri.split(/[?#]/)[0]?.split('.').pop()?.toLowerCase()
  if (named !== undefined && IMAGE_EXTENSION_PATTERN.test(named)) {
    return named === 'jpeg' ? 'jpg' : named
  }
  return (mimeType !== null && mimeType !== undefined && MIME_EXTENSIONS[mimeType]) || 'jpg'
}
