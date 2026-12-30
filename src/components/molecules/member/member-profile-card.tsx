import {CONCEALED_MEMBER_VALUE} from '../../../constants/member-privacy';
import {getMemberDisplayName} from '../../../utils/member-display-name';
import {SkeletonBlock} from '../../atoms/common/state/skeleton';
import {Linking, StyleSheet, View} from 'react-native';
import {useTranslation} from 'react-i18next';
import {
  colors,
  control,
  spacing,
  typography,
} from '../../../constants/style/tokens';
import {Member} from '../../../models/member/member';
import {showErrorAlert} from '../../../utils/error-handler';
import {getFormattedMobilePhone} from '../../../utils/format';
import V2IconButton, {
  v2ActionStyles,
} from '../../atoms/common/button/v2-icon-button';
import {Avatar} from '../../atoms/common/layout/domain-elements';
import {MainText} from '../../atoms/common/text/main-text';

type MemberProfileCardProps = {
  member: Pick<
    Member,
    'name' | 'profileImageUrl' | 'group' | 'officer' | 'mobilePhone'
  >;
};

export default function MemberProfileCard({member}: MemberProfileCardProps) {
  const {t} = useTranslation();
  const groupName = member.group?.name?.trim();
  const affiliation =
    groupName === CONCEALED_MEMBER_VALUE ? undefined : groupName;
  const phone = member.mobilePhone?.trim() ?? '';
  const privatePhone = phone === CONCEALED_MEMBER_VALUE;
  const dialablePhone = phone.replace(/[^\d+]/g, '');
  const canContact = /\d/.test(dialablePhone);
  const displayedPhone = /^010\d{8}$/.test(dialablePhone)
    ? getFormattedMobilePhone(dialablePhone)
    : phone;
  const contact = (scheme: 'tel' | 'sms') => {
    if (canContact) {
      Linking.openURL(`${scheme}:${dialablePhone}`).catch(showErrorAlert);
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.identity}>
        <Avatar uri={member.profileImageUrl} size={avatarSize} />
        <View style={styles.identityText}>
          <MainText
            accessibilityRole="header"
            fontSize={typography.title}
            fontWeight={700}>
            {getMemberDisplayName(member)}
          </MainText>
          <MainText fontSize={typography.secondary} color={colors.muted}>
            {affiliation || t('domain.affiliationNotEntered')}
          </MainText>
        </View>
      </View>
      <View style={styles.contact}>
        <View style={styles.number}>
          <MainText fontSize={typography.label} color={colors.muted}>
            {t('domain.mobilePhone')}
          </MainText>
          <MainText
            fontSize={typography.body}
            color={canContact ? colors.text : colors.muted}>
            {privatePhone
              ? t('domain.privateInfo')
              : displayedPhone || t('domain.notEntered')}
          </MainText>
        </View>
        <View style={v2ActionStyles.group}>
          <V2IconButton
            icon="phone"
            label={t('domain.call')}
            disabled={!canContact}
            onPress={() => contact('tel')}
          />
          <V2IconButton
            icon="message"
            label={t('domain.message')}
            disabled={!canContact}
            onPress={() => contact('sms')}
          />
        </View>
      </View>
    </View>
  );
}

export function MemberProfileSkeleton() {
  return (
    <View style={styles.card}>
      <View style={styles.identity}>
        <SkeletonBlock width={avatarSize} height={avatarSize} round />
        <View style={styles.identityText}>
          <SkeletonBlock width="58%" height={typography.title} />
          <SkeletonBlock width="76%" />
        </View>
      </View>
      <View style={styles.contact}>
        <View style={styles.number}>
          <SkeletonBlock width="38%" height={typography.label} />
          <SkeletonBlock width="76%" height={typography.body} />
        </View>
        <View style={v2ActionStyles.group}>
          <SkeletonBlock width={control.touch} height={control.touch} round />
          <SkeletonBlock width={control.touch} height={control.touch} round />
        </View>
      </View>
    </View>
  );
}

const avatarSize = 76;
const styles = StyleSheet.create({
  card: {
    padding: spacing.page,
    gap: spacing.page,
    borderRadius: 24,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: StyleSheet.hairlineWidth,
  },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  identityText: {flex: 1, minWidth: 0, gap: spacing.xs},
  contact: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingTop: spacing.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  number: {flexGrow: 1, flexShrink: 1, flexBasis: 120, gap: spacing.xs},
});
