import { Image, StyleSheet, View } from 'react-native'
import {
  discardUnreadableMobileBackgroundImage,
  useMobileBackgroundImage
} from './mobile-background-image'

/** The saved picture behind a screen's own translucent surfaces; nothing renders when none is set. */
export function MobileBackgroundImageLayer() {
  const image = useMobileBackgroundImage()
  if (image === null) {
    return null
  }
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Image
        source={{ uri: image.uri }}
        style={StyleSheet.absoluteFill}
        resizeMode="cover"
        onError={() => discardUnreadableMobileBackgroundImage(image.uri)}
      />
    </View>
  )
}
