import { useRouter } from 'expo-router'
import { useState } from 'react'
import { Alert } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { MobileSlider } from '../components/controls/MobileSlider'
import { ListRow } from '../components/list/ListGroup'
import {
  MobileBackgroundImageTooLargeError,
  clearMobileBackgroundImage,
  pickMobileBackgroundImage,
  useMobileBackgroundImage
} from '../background-image/mobile-background-image'
import {
  previewMobileBackgroundImageOpacity,
  setMobileBackgroundImageOpacity,
  useMobileBackgroundImageOpacity
} from '../background-image/mobile-background-image-opacity'
import { useMobileTranslation } from '../i18n/use-mobile-translation'
import {
  SettingsNote,
  SettingsScreen,
  SettingsSection,
  settingsScreenStylesSheet
} from './settings-screen-frame'
import { StackedRow } from './native-chat-text-controls'
import { useThemedStyles } from '../theme/themed-styles'

export default function BackgroundImageSettingsScreen() {
  const t = useMobileTranslation()
  const router = useRouter()
  const screenStyles = useThemedStyles(settingsScreenStylesSheet)
  const image = useMobileBackgroundImage()
  const opacity = useMobileBackgroundImageOpacity()
  const [picking, setPicking] = useState(false)
  const [draggedOpacity, setDraggedOpacity] = useState<number | null>(null)
  const opacityPercent = Math.round((draggedOpacity ?? opacity) * 100)
  const opacityValue = t('settings.backgroundImage.opacityValue', '{{percent}}%', {
    percent: opacityPercent
  })

  async function chooseImage(): Promise<void> {
    if (picking) {
      return
    }
    setPicking(true)
    try {
      await pickMobileBackgroundImage()
    } catch (error) {
      Alert.alert(
        t('settings.backgroundImage.chooseFailed', 'Couldn’t set the background'),
        error instanceof MobileBackgroundImageTooLargeError
          ? t('settings.backgroundImage.tooLarge', 'Choose an image smaller than 24 MB.')
          : t('settings.backgroundImage.tryAgain', 'Please try another image.')
      )
    } finally {
      setPicking(false)
    }
  }

  return (
    <GestureHandlerRootView style={screenStyles.root}>
      <SettingsScreen
        title={t('settings.backgroundImage.title', 'Background image')}
        onBack={() => router.back()}
      >
        <SettingsSection
          first
          footer={
            <>
              <SettingsNote>
                {t(
                  'settings.backgroundImage.description',
                  'Saved on this phone and shown behind Home, the workspace list and chats.'
                )}
              </SettingsNote>
              <SettingsNote>
                {t(
                  'settings.backgroundImage.opacityDescription',
                  'How strongly the picture shows through lists and chats.'
                )}
              </SettingsNote>
            </>
          }
        >
          <ListRow
            title={t('settings.backgroundImage.choose', 'Choose image')}
            value={image === null ? undefined : t('settings.backgroundImage.selected', 'Selected')}
            busy={picking}
            onPress={() => void chooseImage()}
          />
          {image === null ? null : (
            <ListRow
              title={t('settings.backgroundImage.remove', 'Remove background image')}
              destructive
              onPress={() => void clearMobileBackgroundImage()}
            />
          )}
          <StackedRow title={t('settings.backgroundImage.opacity', 'Opacity')} value={opacityValue}>
            <MobileSlider
              value={opacityPercent}
              min={0}
              max={100}
              onValueChange={(percent) => {
                const next = percent / 100
                setDraggedOpacity(next)
                previewMobileBackgroundImageOpacity(next)
              }}
              onSlidingComplete={(percent) => {
                setDraggedOpacity(null)
                void setMobileBackgroundImageOpacity(percent / 100)
              }}
              accessibilityLabel={t('settings.backgroundImage.opacity', 'Opacity')}
              accessibilityValueText={opacityValue}
              testID="background-image-opacity"
            />
          </StackedRow>
        </SettingsSection>
      </SettingsScreen>
    </GestureHandlerRootView>
  )
}
