import {StyleSheet, View} from 'react-native';
import {getTaskStatusColor} from '../../../constants/style/task-status-color';
import StatusDot from '../../atoms/common/state/status-dot';
import {MainText} from '../../atoms/common/text/main-text';
import {v2SectionStyles} from '../../atoms/common/layout/v2-section';
import {
  PeopleLabels,
  RecordRow,
} from '../../atoms/common/layout/domain-elements';
import {
  colors,
  radius,
  spacing,
  typography,
} from '../../../constants/style/tokens';
import {Visitation} from '../../../models/visitation/visitation';
import {getDateFromString, getTimeStringFromDate} from '../../../utils/date';
import {useTranslation} from 'react-i18next';
export default function VisitationCard({
  visitation,
  onPress,
}: {
  visitation: Visitation;
  onPress: (id: string) => void;
}) {
  const {t, i18n} = useTranslation();
  const date = getDateFromString(visitation.startDate);
  const language = i18n?.resolvedLanguage || i18n?.language || 'ko';
  const schedule = date
    ? [
        new Intl.DateTimeFormat(language, {
          month: 'long',
          day: 'numeric',
          weekday: 'short',
        }).format(date),
        getTimeStringFromDate(date),
      ].join(' · ')
    : t('domain.notEntered');
  return (
    <View style={v2SectionStyles.panel}>
      <RecordRow grouped onPress={() => onPress(visitation.id)}>
        <View style={styles.top}>
          <MainText
            style={styles.title}
            fontSize={typography.section}
            fontWeight={600}>
            {visitation.title}
          </MainText>
          <View style={styles.status}>
            <MainText
              fontSize={typography.caption}
              fontWeight={600}
              color={colors.text}>
              {t(`domain.statuses.${visitation.status}`, {
                defaultValue: visitation.status,
              })}
            </MainText>
            <StatusDot color={getTaskStatusColor(visitation.status)} />
          </View>
        </View>
        <MainText color={colors.text} fontSize={typography.secondary}>
          {schedule}
        </MainText>
        {!!visitation.members?.length && (
          <PeopleLabels avatarSize={spacing.lg} people={visitation.members} />
        )}
        <View style={styles.assignee}>
          <MainText fontSize={typography.label} color={colors.muted}>
            {t('domain.assignee')}
            {visitation.inCharge ? '' : ' —'}
          </MainText>
          {visitation.inCharge && (
            <PeopleLabels
              avatarSize={spacing.lg}
              people={[visitation.inCharge]}
            />
          )}
        </View>
      </RecordRow>
    </View>
  );
}

const styles = StyleSheet.create({
  top: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  assignee: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.xs,
  },
  title: {flexGrow: 1, flexShrink: 1},
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
  },
});
