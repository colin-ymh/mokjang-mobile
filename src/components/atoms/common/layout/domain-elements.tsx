import {CONCEALED_MEMBER_VALUE} from '../../../../constants/member-privacy';
import {getMemberDisplayName} from '../../../../utils/member-display-name';
import {ReactNode, useState} from 'react';
import {useTranslation} from 'react-i18next';
import {Image, Pressable, StyleSheet, View} from 'react-native';
import {MainText} from '../text/main-text';
import {
  colors,
  control,
  spacing,
  typography,
} from '../../../../constants/style/tokens';
import {V2Icon} from '../button/v2-icon-button';
import type {Member} from '../../../../models/member/member';
const defaultProfile = require('../../../../assets/default-profile.png');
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
export const Avatar = ({uri, size = 48}: {uri?: string; size?: number}) => {
  const [loadedUri, setLoadedUri] = useState<string>();
  const [failedUri, setFailedUri] = useState<string>();
  const source = uri?.trim();
  const hasPhoto = Boolean(
    source && source !== CONCEALED_MEMBER_VALUE && source !== failedUri,
  );

  return (
    <View
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.avatar,
        {width: size, height: size, borderRadius: size / 2},
      ]}>
      <Image source={defaultProfile} style={styles.image} fadeDuration={0} />
      {hasPhoto && source && (
        <Image
          source={{uri: source}}
          style={[styles.image, source !== loadedUri && styles.loadingImage]}
          fadeDuration={0}
          onLoad={() => setLoadedUri(source)}
          onError={() => setFailedUri(source)}
        />
      )}
    </View>
  );
};
export const RecordRow = ({
  children,
  leading,
  onPress,
  label,
  grouped = false,
}: {
  children: ReactNode;
  leading?: ReactNode;
  onPress: () => void;
  label?: string;
  grouped?: boolean;
}) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={label}
    onPress={onPress}
    style={({pressed}) => [
      styles.record,
      grouped && styles.groupedRecord,
      pressed && styles.pressed,
    ]}>
    {leading}
    <View style={styles.recordContent}>{children}</View>
    <V2Icon name="next" size={16} color={colors.muted} />
  </Pressable>
);
export const PeopleLabels = ({
  people,
  avatarSize = control.icon,
}: {
  people: readonly Pick<
    Member,
    'id' | 'name' | 'profileImageUrl' | 'officer'
  >[];
  avatarSize?: number;
}) => (
  <View style={styles.people}>
    {people.map(person => (
      <View key={person.id} style={styles.person}>
        <Avatar uri={person.profileImageUrl} size={avatarSize} />
        <MainText style={styles.personName} fontSize={typography.label}>
          {getMemberDisplayName(person)}
        </MainText>
      </View>
    ))}
  </View>
);

export const InfoRow = ({
  label,
  value,
}: {
  label: ReactNode;
  value?: string | null;
}) => {
  const {t} = useTranslation();
  const text = value?.trim();
  const concealed = text === CONCEALED_MEMBER_VALUE;
  const missing = !text || concealed;

  return (
    <View style={[styles.field, missing && styles.emptyInfo]}>
      {typeof label === 'string' ? (
        <MainText
          style={missing ? styles.emptyInfoLabel : undefined}
          fontSize={typography.label}
          color={colors.muted}>
          {label}
        </MainText>
      ) : (
        label
      )}
      <MainText
        fontSize={missing ? typography.label : typography.body}
        color={missing ? colors.muted : undefined}>
        {missing
          ? t(concealed ? 'domain.privateInfo' : 'domain.notEntered')
          : value}
      </MainText>
    </View>
  );
};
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
  people: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    minWidth: 0,
  },
  person: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    maxWidth: '100%',
  },
  personName: {flexShrink: 1},
  field: {gap: spacing.sm, minWidth: 0},
  emptyInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    gap: spacing.md,
  },
  emptyInfoLabel: {flexShrink: 1},
  avatar: {
    backgroundColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    flexShrink: 0,
  },
  loadingImage: {opacity: 0},
  image: {position: 'absolute', width: '100%', height: '100%'},
  record: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    paddingVertical: spacing.page,
    minHeight: control.height,
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  groupedRecord: {
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.lg,
    borderTopWidth: 0,
  },
  recordContent: {flex: 1, minWidth: 0, gap: spacing.xs},
  pressed: {backgroundColor: colors.background},
});
