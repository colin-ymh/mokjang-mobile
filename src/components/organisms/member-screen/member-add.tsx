import MemberForm from './member-form';
export default function MemberAdd({
  visible,
  churchId,
  onClose,
  onCreated,
}: {
  visible: boolean;
  churchId?: number;
  onClose: () => void;
  onCreated: () => void;
}) {
  return (
    <MemberForm
      visible={visible}
      churchId={churchId}
      onClose={onClose}
      onSaved={onCreated}
    />
  );
}
