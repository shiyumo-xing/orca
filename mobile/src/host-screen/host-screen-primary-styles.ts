import { withAlpha } from '../theme/mobile-theme'
import { themedStyleSheet } from '../theme/themed-styles'

export const hostScreenPrimaryStylesSheet = themedStyleSheet((colors, _scheme, alpha) => ({
  container: {
    flex: 1,
    backgroundColor: withAlpha(colors.bgBase, alpha)
  },
  topChromeSafeArea: {
    // Clear: the container's veil shows under the header.
    backgroundColor: 'transparent'
  },
  hostPlatformText: {
    marginLeft: 16,
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 16
  }
}))
