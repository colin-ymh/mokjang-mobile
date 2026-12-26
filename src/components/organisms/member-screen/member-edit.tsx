import MemberForm from './member-form';
import {Member} from '../../../models/member/member';
export default function MemberEdit({
  visible,
  churchId,
  member,
  onClose,
  onUpdated,
}: {
  visible: boolean;
  churchId?: number;
  member?: Member | null;
  onClose: () => void;
  onUpdated: () => void;
}) {
  return (
    <MemberForm
      visible={visible}
      churchId={churchId}
      member={member}
      onClose={onClose}
      onSaved={onUpdated}
    />
  );
}
