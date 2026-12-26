import {MainText} from '../../atoms/common/text/main-text';
import {Avatar, RecordRow} from '../../atoms/common/layout/domain-elements';
import {colors, typography} from '../../../constants/style/tokens';
import {Member} from '../../../models/member/member';
import {getFormattedMobilePhone} from '../../../utils/format';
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
      leading={<Avatar uri={member.profileImageUrl} />}
      onPress={() => onPress(member.id)}
      label={member.name}>
      <MainText fontSize={17} fontWeight={600}>
        {member.name}
      </MainText>
      <MainText fontSize={typography.label} color={colors.muted}>
        {[member.officer?.name, member.group?.name || t('domain.noGroup')]
          .filter(Boolean)
          .join(' · ')}
      </MainText>
      <MainText fontSize={typography.secondary}>
        {member.mobilePhone === 'CONCEALED'
          ? '—'
          : getFormattedMobilePhone(member.mobilePhone || '')}
      </MainText>
    </RecordRow>
  );
}
