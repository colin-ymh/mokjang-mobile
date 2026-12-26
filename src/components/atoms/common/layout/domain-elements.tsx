import {ReactNode} from 'react';
import {Image, Pressable, StyleSheet, View} from 'react-native';
import Svg, {Circle, Path} from 'react-native-svg';
import {MainText} from '../text/main-text';
import {
  colors,
  control,
  spacing,
  typography,
} from '../../../../constants/style/tokens';
import {GRAY} from '../../../../constants/style/color';
export const Field = ({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) => (
  <View style={styles.field}>
    <MainText fontSize={typography.label} fontWeight={600}>
      {label}
    </MainText>
    {children}
  </View>
);
export const SectionTitle = ({children}: {children: ReactNode}) => (
  <MainText
    accessibilityRole="header"
    fontSize={typography.section}
    fontWeight={700}>
    {children}
  </MainText>
);
export const Avatar = ({uri, size = 48}: {uri?: string; size?: number}) => (
  <View
    style={[
      styles.avatar,
      {width: size, height: size, borderRadius: size / 2},
    ]}>
    {uri ? (
      <Image source={{uri}} style={styles.image} />
    ) : (
      <Svg width={size * 0.65} height={size * 0.65} viewBox="0 0 24 24">
        <Circle cx="12" cy="7" r="5" fill={GRAY.DEFAULT} />
        <Path d="M3 22v-2a9 9 0 0118 0v2Z" fill={GRAY.DEFAULT} />
      </Svg>
    )}
  </View>
);
export const RecordRow = ({
  children,
  leading,
  onPress,
  label,
}: {
  children: ReactNode;
  leading?: ReactNode;
  onPress: () => void;
  label?: string;
}) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={label}
    onPress={onPress}
    style={({pressed}) => [styles.record, pressed && styles.pressed]}>
    {leading}
    <View style={styles.recordContent}>{children}</View>
    <MainText color={colors.muted} fontSize={typography.body}>
      ›
    </MainText>
  </Pressable>
);
export const InfoRow = ({
  label,
  value,
}: {
  label: string;
  value?: string | null;
}) => (
  <View style={styles.field}>
    <MainText fontSize={typography.label} color={colors.muted}>
      {label}
    </MainText>
    <MainText fontSize={typography.body}>
      {value && value !== 'CONCEALED' ? value : '—'}
    </MainText>
  </View>
);
export const domainStyles = StyleSheet.create({
  row: {flexDirection: 'row', alignItems: 'center', gap: spacing.md},
  cell: {flex: 1, minWidth: 0},
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  section: {gap: spacing.page},
  divider: {
    borderTopWidth: 1,
    borderColor: colors.border,
    paddingTop: spacing.lg,
  },
  hint: {color: colors.muted, fontSize: typography.secondary, lineHeight: 22},
});
const styles = StyleSheet.create({
  field: {gap: spacing.sm, minWidth: 0},
  avatar: {
    backgroundColor: GRAY.LIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    flexShrink: 0,
  },
  image: {width: '100%', height: '100%'},
  record: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    paddingVertical: spacing.page,
    minHeight: control.height,
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  recordContent: {flex: 1, minWidth: 0, gap: spacing.xs},
  pressed: {backgroundColor: colors.background},
});
