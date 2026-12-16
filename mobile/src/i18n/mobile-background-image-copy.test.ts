import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

type Catalog = {
  settings: {
    backgroundImage: Record<string, string>
    menuItems: Record<string, string>
  }
}

function readCatalog(locale: string): Catalog {
  return JSON.parse(readFileSync(new URL(`./locales/${locale}.json`, import.meta.url), 'utf8'))
}

// Units and placeholders are not untranslated copy.
function withoutUnitsAndPlaceholders(text: string): string {
  return text.replace(/\{\{[^}]*\}\}/g, '').replace(/\b(?:MB|GB|KB|B)\b/g, '')
}

describe('zh-CN background image copy', () => {
  it('translates every key without leaving English words in the text', () => {
    const en = readCatalog('en')
    const zh = readCatalog('zh')
    const keys = Object.keys(en.settings.backgroundImage).sort()
    expect(Object.keys(zh.settings.backgroundImage).sort()).toEqual(keys)
    expect(zh.settings.menuItems.backgroundImage).toBe('背景图')

    for (const key of keys) {
      const copy = zh.settings.backgroundImage[key]
      const english = withoutUnitsAndPlaceholders(en.settings.backgroundImage[key])
      if (/[A-Za-z]/.test(english)) {
        expect(copy, key).not.toBe(en.settings.backgroundImage[key])
      }
      expect(withoutUnitsAndPlaceholders(copy), key).not.toMatch(/[A-Za-z]/)
    }
  })
})
