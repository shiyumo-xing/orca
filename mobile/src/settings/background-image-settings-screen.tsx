import { useRouter } from 'expo-router'
import { useState } from 'react'
import { Alert } from 'react-native'
import { ListRow } from '../components/list/ListGroup'
import {
  MobileBackgroundImageTooLargeError,
  clearMobileBackgroundImage,
  pickMobileBackgroundImage,
  useMobileBackgroundImage
} from '../background-image/mobile-background-image'
import { useMobileTranslation } from '../i18n/use-mobile-translation'
import { SettingsScreen, SettingsSection } from './settings-screen-frame'

export default function BackgroundImageSettingsScreen() {
  const t = useMobileTranslation()
  const router = useRouter()
  const image = useMobileBackgroundImage()
  const [picking, setPicking] = useState(false)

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
    <SettingsScreen
      title={t('settings.backgroundImage.title', 'Background image')}
      onBack={() => router.back()}
    >
      <SettingsSection
        first
        footer={t(
          'settings.backgroundImage.description',
          'Saved on this phone and shown behind Home, the workspace list and chats.'
        )}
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
      </SettingsSection>
    </SettingsScreen>
  )
}
