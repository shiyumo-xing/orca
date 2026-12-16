import { backgroundVeilOpacity, withAlpha } from '../theme/mobile-theme'
import { themedStyleSheet } from '../theme/themed-styles'

export const hostScreenPrimaryStylesSheet = themedStyleSheet((colors) => ({
  container: {
    flex: 1,
    backgroundColor: withAlpha(colors.bgBase, backgroundVeilOpacity)
  },
  topChromeSafeArea: {
    // Clear: the container's single 80% veil shows under the header.
    backgroundColor: 'transparent'
  },
  hostPlatformText: {
    marginLeft: 16,
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 16
  }
}))
