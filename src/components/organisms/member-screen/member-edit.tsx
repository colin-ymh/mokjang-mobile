import MemberForm from './member-form';
import {Member} from '../../../models/member/member';
export default function MemberEdit({
  visible,
  churchId,
  member,
  onClose,
  onUpdated,
  onPreview,
}: {
  visible: boolean;
  churchId?: number;
  member?: Member | null;
  onClose: () => void;
  onUpdated: () => void;
  onPreview?: (member: Member) => void;
}) {
  return (
    <MemberForm
      visible={visible}
      churchId={churchId}
      member={member}
      onClose={onClose}
      onSaved={onUpdated}
      onPreview={onPreview}
    />
  );
}
