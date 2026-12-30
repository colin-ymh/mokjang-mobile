import {getMemberDisplayName} from '../../../utils/member-display-name';
import {MainText} from '../../atoms/common/text/main-text';
import {Avatar, RecordRow} from '../../atoms/common/layout/domain-elements';
import {colors, control, typography} from '../../../constants/style/tokens';
import {Member} from '../../../models/member/member';
import {useTranslation} from 'react-i18next';
export default function MemberCard({
  member,
  onPress,
}: {
  member: Member;
  onPress: (id: string) => void;
}) {
  const {t} = useTranslation();
  return (
    <RecordRow
      grouped
      onPress={() => onPress(member.id)}
      label={getMemberDisplayName(member)}
      leading={<Avatar uri={member.profileImageUrl} size={control.touch} />}>
      <MainText fontSize={17} fontWeight={600}>
        {getMemberDisplayName(member)}
      </MainText>
      <MainText fontSize={typography.label} color={colors.muted}>
        {member.group?.name || t('domain.noGroup')}
      </MainText>
    </RecordRow>
  );
}
