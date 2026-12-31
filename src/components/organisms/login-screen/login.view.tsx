import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import {useTranslation} from 'react-i18next';
import {AUTH} from '../../../api/auth/auth.api';
import {
  GOOGLE_BACKGROUND_COLOR,
  KAKAO_BACKGROUND_COLOR,
  NAVER_BACKGROUND_COLOR,
} from '../../../constants/auth';
import {
  colors,
  radius,
  spacing,
  typography,
} from '../../../constants/style/tokens';
import ScreenLayout from '../../atoms/common/layout/screen-layout';
import {MainText} from '../../atoms/common/text/main-text';
import {providerIcons} from './provider-icons';
import {brandLogo} from './brand-logo';

const providers = [
  {
    id: AUTH.KAKAO,
    key: 'kakao',
    background: KAKAO_BACKGROUND_COLOR,
    text: colors.text,
  },
  {
    id: AUTH.NAVER,
    key: 'naver',
    background: NAVER_BACKGROUND_COLOR,
    text: colors.text,
  },
  {
    id: AUTH.GOOGLE,
    key: 'google',
    background: GOOGLE_BACKGROUND_COLOR,
    text: colors.text,
  },
] as const;

export default function LoginView({
  onPressItem,
  pending,
}: {
  onPressItem: (provider: AUTH) => void;
  pending?: AUTH;
}) {
  const {t} = useTranslation();
  return (
    <ScreenLayout
      width="auth"
      grouped
      scroll
      contentStyle={styles.screen}
      edges={['top', 'bottom', 'left', 'right']}>
      <View style={styles.container}>
        <View style={styles.heading}>
          <Image
            accessibilityLabel="ekkly"
            source={{uri: brandLogo}}
            fadeDuration={0}
            style={styles.brand}
          />
          <MainText
            accessibilityRole="header"
            fontSize={typography.detailTitle}
            fontWeight={700}
            style={styles.title}>
            {t('login.title')}
          </MainText>
        </View>
        <View style={styles.actions}>
          {providers.map(({id, key, background, text}) => (
            <Pressable
              key={id}
              accessibilityRole="button"
              accessibilityState={{
                busy: pending === id,
                disabled: pending !== undefined,
              }}
              disabled={pending !== undefined}
              onPress={() => onPressItem(id)}
              style={({pressed}) => [
                styles.button,
                {backgroundColor: background},
                key === 'google' && styles.outline,
                (pressed || (pending !== undefined && pending !== id)) &&
                  styles.inactive,
              ]}>
              {pending === id ? (
                <ActivityIndicator color={text} style={styles.logo} />
              ) : (
                <Image
                  accessible={false}
                  source={{uri: providerIcons[key]}}
                  fadeDuration={0}
                  style={styles.logo}
                />
              )}
              <MainText
                color={text}
                fontSize={typography.body}
                fontWeight={600}>
                {t(`login.${key}`)}
              </MainText>
            </Pressable>
          ))}
        </View>
      </View>
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  screen: {flexGrow: 1},
  container: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxl,
    gap: spacing.xxl + spacing.lg,
  },
  brand: {width: 104, height: 40, resizeMode: 'contain'},
  heading: {gap: spacing.xxl + spacing.sm},
  title: {lineHeight: 40},
  actions: {gap: spacing.lg},

  button: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.control,
  },
  outline: {borderColor: colors.border, borderWidth: 1},
  inactive: {opacity: 0.7},
  logo: {width: 20, height: 20, resizeMode: 'contain'},
});
