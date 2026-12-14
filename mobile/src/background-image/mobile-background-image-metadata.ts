export const MOBILE_BACKGROUND_IMAGE_STORAGE_KEY = 'orca:mobileBackgroundImage'

export const MOBILE_BACKGROUND_IMAGE_MAX_SOURCE_BYTES = 24 * 1024 * 1024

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
