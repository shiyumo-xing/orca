import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { View } from 'react-native'
import { hostScreenPrimaryStylesSheet } from '../host-screen/host-screen-primary-styles'
import { stylesSheet as chatViewStylesSheet } from '../session/native-chat/mobile-native-chat-view-styles'
import { backgroundSurfaceOpacityFor, paletteForScheme, withAlpha } from '../theme/mobile-theme'
import { themedStyleSheet, useThemedStyles, type ThemedStyles } from '../theme/themed-styles'
import {
  previewMobileBackgroundImageOpacity,
  setMobileBackgroundImageOpacity,
  useMobileBackgroundImageOpacity
} from './mobile-background-image-opacity'

const stored = new Map<string, string>()

vi.mock('react-native', () => ({
  StyleSheet: { create: <T,>(styles: T): T => styles, hairlineWidth: 1 },
  View: 'View'
}))

vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: async (key: string) => stored.get(key) ?? null,
    setItem: async (key: string, value: string) => {
      stored.set(key, value)
    }
  }
}))

const PAGE_VEIL = '#0a0a0a'
const SURFACE = '#262626'

function pageSheet() {
  return themedStyleSheet((_colors, _scheme, alpha) => ({
    root: { backgroundColor: withAlpha(PAGE_VEIL, alpha) }
  }))
}

function surfaceSheet() {
  return themedStyleSheet((_colors, _scheme, alpha) => ({
    root: { backgroundColor: withAlpha(SURFACE, backgroundSurfaceOpacityFor(alpha)) }
  }))
}

type Sheet = ThemedStyles<Record<string, unknown>>

function Page(props: { sheet: Sheet; testID: string; styleKey?: string }) {
  const styles = useThemedStyles(props.sheet)
  const opacity = useMobileBackgroundImageOpacity()
  return (
    <View
      testID={props.testID}
      style={styles[props.styleKey ?? 'root'] as { backgroundColor?: string }}
      accessibilityValue={{ now: opacity }}
    />
  )
}

function viewOf(renderer: ReactTestRenderer, testID: string) {
  return renderer.root.findAll(
    (node) => typeof node.type === 'string' && node.props.testID === testID
  )[0]!
}

function backgroundOf(renderer: ReactTestRenderer, testID: string): string {
  return viewOf(renderer, testID).props.style.backgroundColor
}

beforeEach(() => {
  stored.clear()
  previewMobileBackgroundImageOpacity(0.8)
})

describe('mobile background image opacity', () => {
  it('previews a slider drag live before the drag is released', async () => {
    const sheet = pageSheet()
    let renderer: ReactTestRenderer
    await act(async () => {
      renderer = create(<Page sheet={sheet} testID="veil" />)
    })
    expect(backgroundOf(renderer!, 'veil')).toBe(withAlpha(PAGE_VEIL, 0.8))
    expect(stored.size).toBe(0)

    await act(async () => {
      previewMobileBackgroundImageOpacity(0.35)
    })
    expect(backgroundOf(renderer!, 'veil')).toBe(withAlpha(PAGE_VEIL, 0.35))
    expect(viewOf(renderer!, 'veil').props.accessibilityValue.now).toBe(0.35)
    expect(stored.size).toBe(0)

    act(() => renderer!.unmount())
  })

  it('resolves every page sheet from the live opacity and repaints all of them', async () => {
    previewMobileBackgroundImageOpacity(0.3)
    const dark = paletteForScheme('dark')
    const home = pageSheet()
    const settings = pageSheet()
    const surfaces = surfaceSheet()
    const pages = [
      { testID: 'home', sheet: home, styleKey: 'root', color: PAGE_VEIL },
      {
        testID: 'workspace-list',
        sheet: hostScreenPrimaryStylesSheet,
        styleKey: 'container',
        color: dark.bgBase
      },
      { testID: 'chat', sheet: chatViewStylesSheet, styleKey: 'root', color: dark.chatCanvas },
      { testID: 'settings', sheet: settings, styleKey: 'root', color: PAGE_VEIL }
    ]
    expect(home.resolve('dark', 0.25).root.backgroundColor).toBe(withAlpha(PAGE_VEIL, 0.25))

    let renderer: ReactTestRenderer
    await act(async () => {
      renderer = create(
        <>
          {pages.map((page) => (
            <Page
              key={page.testID}
              sheet={page.sheet}
              testID={page.testID}
              styleKey={page.styleKey}
            />
          ))}
          <Page sheet={surfaces} testID="surface" />
        </>
      )
    })
    const check = (opacity: number) => {
      for (const page of pages) {
        expect(backgroundOf(renderer!, page.testID)).toBe(withAlpha(page.color, opacity))
      }
      expect(backgroundOf(renderer!, 'surface')).toBe(
        withAlpha(SURFACE, backgroundSurfaceOpacityFor(opacity))
      )
    }
    check(0.3)

    await act(async () => {
      void setMobileBackgroundImageOpacity(0.45)
    })
    check(0.45)
    expect(stored.values().next().value).toBe('45')

    await act(async () => {
      previewMobileBackgroundImageOpacity(0.6)
    })
    check(0.6)

    act(() => renderer!.unmount())
  })

  it('restores the committed opacity after a restart', async () => {
    vi.resetModules()
    const first = await import('./mobile-background-image-opacity')
    await first.setMobileBackgroundImageOpacity(0.42)
    expect(stored.get('orca:mobileBackgroundImageOpacity')).toBe('42')

    vi.resetModules()
    const restarted = await import('./mobile-background-image-opacity')
    expect(restarted.getMobileBackgroundImageOpacity()).toBe(0.8)
    await restarted.startMobileBackgroundImageOpacity()
    expect(restarted.getMobileBackgroundImageOpacity()).toBe(0.42)
  })
})
