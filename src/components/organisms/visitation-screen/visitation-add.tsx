import VisitationForm from './visitation-form';
export default function VisitationAdd({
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
    <VisitationForm
      visible={visible}
      churchId={churchId}
      onClose={onClose}
      onSaved={onCreated}
    />
  );
}
