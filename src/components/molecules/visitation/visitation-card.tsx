import {MainText} from '../../atoms/common/text/main-text';
import {RecordRow} from '../../atoms/common/layout/domain-elements';
import {colors, typography} from '../../../constants/style/tokens';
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
  const {t} = useTranslation();
  const time = (value: string) => {
    const date = getDateFromString(value);
    return date ? getTimeStringFromDate(date) : '—';
  };
  return (
    <RecordRow onPress={() => onPress(visitation.id)}>
      <MainText fontSize={typography.label} color={colors.muted}>
        {t(`domain.statuses.${visitation.status}`, {
          defaultValue: visitation.status,
        })}{' '}
        · {time(visitation.startDate)} – {time(visitation.endDate)}
      </MainText>
      <MainText fontSize={17} fontWeight={600}>
        {visitation.title}
      </MainText>
      <MainText>{visitation.members?.map(m => m.name).join(' · ')}</MainText>
      <MainText fontSize={typography.label} color={colors.muted}>
        {t('domain.assignee')} {visitation.inCharge?.name || '—'}
      </MainText>
    </RecordRow>
  );
}
