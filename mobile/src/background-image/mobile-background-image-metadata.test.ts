import { describe, expect, it } from 'vitest'
import {
  mobileBackgroundImageEntryForStorage,
  mobileBackgroundImageExtension,
  parseMobileBackgroundImageEntry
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
})
