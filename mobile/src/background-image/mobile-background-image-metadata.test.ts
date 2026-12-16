import { describe, expect, it } from 'vitest'
import {
  DEFAULT_MOBILE_BACKGROUND_IMAGE_OPACITY,
  clampMobileBackgroundImageOpacity,
  mobileBackgroundImageEntryForStorage,
  mobileBackgroundImageExtension,
  mobileBackgroundImageOpacityForStorage,
  parseMobileBackgroundImageEntry,
  parseMobileBackgroundImageOpacity
} from './mobile-background-image-metadata'

const SAVED = {
  uri: 'file:///data/user/0/dev.orca/files/orca-background/v1/background-1a2b3c.jpg',
  mime: 'image/jpeg'
}

describe('mobile background image metadata', () => {
  it('round-trips a saved entry and treats malformed or missing entries as absent', () => {
    expect(parseMobileBackgroundImageEntry(mobileBackgroundImageEntryForStorage(SAVED))).toEqual(
      SAVED
    )
    expect(parseMobileBackgroundImageEntry(null)).toBeNull()
    expect(parseMobileBackgroundImageEntry('not json')).toBeNull()
    expect(parseMobileBackgroundImageEntry('{"version":1,"uri":"","mime":"image/jpeg"}')).toBeNull()
    expect(
      parseMobileBackgroundImageEntry('{"version":1,"uri":"file:///a.png","mime":"text/plain"}')
    ).toBeNull()
  })

  it('keeps a known picked extension and falls back to the mime type', () => {
    expect(mobileBackgroundImageExtension('image/png', 'photo.PNG', 'content://a/1')).toBe('png')
    expect(mobileBackgroundImageExtension(undefined, null, 'content://a/2.webp?x=1')).toBe('webp')
    expect(mobileBackgroundImageExtension('image/gif', null, 'content://a/3')).toBe('gif')
    expect(mobileBackgroundImageExtension(undefined, null, 'content://a/4')).toBe('jpg')
  })

  it('round-trips opacity as whole percents and rejects damaged or out-of-range entries', () => {
    expect(parseMobileBackgroundImageOpacity(mobileBackgroundImageOpacityForStorage(0.8))).toBe(0.8)
    expect(parseMobileBackgroundImageOpacity('0')).toBe(0)
    expect(parseMobileBackgroundImageOpacity('100')).toBe(1)
    expect(parseMobileBackgroundImageOpacity(null)).toBeNull()
    expect(parseMobileBackgroundImageOpacity('')).toBeNull()
    expect(parseMobileBackgroundImageOpacity('101')).toBeNull()
    expect(parseMobileBackgroundImageOpacity('-1')).toBeNull()
    expect(parseMobileBackgroundImageOpacity('0.8')).toBeNull()
    expect(parseMobileBackgroundImageOpacity('80abc')).toBeNull()
  })

  it('clamps opacity to 0–1 at whole percents and falls back for non-finite values', () => {
    expect(clampMobileBackgroundImageOpacity(1.7)).toBe(1)
    expect(clampMobileBackgroundImageOpacity(-0.2)).toBe(0)
    expect(clampMobileBackgroundImageOpacity(0.804)).toBe(0.8)
    expect(clampMobileBackgroundImageOpacity(Number.NaN)).toBe(
      DEFAULT_MOBILE_BACKGROUND_IMAGE_OPACITY
    )
    expect(mobileBackgroundImageOpacityForStorage(0.5)).toBe('50')
  })
})
