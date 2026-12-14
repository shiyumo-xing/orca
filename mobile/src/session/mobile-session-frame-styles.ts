import { StyleSheet } from 'react-native'

import { themedStyleSheet } from '../theme/themed-styles'

export const mobileSessionFrameStylesSheet = themedStyleSheet((colors) => ({
  // Tabs paint their own ground over the saved picture; this frame stays clear.
  container: {
    flex: 1
  },
  kavInner: {
    flex: 1
  },
  sessionContentRow: {
    flex: 1,
    flexDirection: 'row'
  },
  sessionContentMain: {
    flex: 1,
    minWidth: 0
  },
  sessionChrome: {
    backgroundColor: colors.chatCanvas
  },
  contentFrame: {
    flex: 1,
    minHeight: 0
  },
  terminalFrame: {
    flex: 1,
    minHeight: 0,
    position: 'relative',
    overflow: 'hidden'
  },
  terminalPane: {
    ...StyleSheet.absoluteFill
  },
  terminalPaneHidden: {
    opacity: 0
  },
  terminalWebView: {
    flex: 1
  },
  markdownFrame: {
    flex: 1,
    minHeight: 0,
    backgroundColor: colors.chatCanvas
  },
  browserFrame: {
    flex: 1,
    minHeight: 0,
    backgroundColor: colors.chatCanvas
  },
  markdownEditor: {
    flex: 1,
    position: 'relative'
  }
}))
