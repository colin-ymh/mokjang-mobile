import VisitationForm from './visitation-form';
import {Visitation} from '../../../models/visitation/visitation';
export default function VisitationEdit({
  visible,
  churchId,
  visitation,
  onClose,
  onUpdated,
  onPreview,
  onReconcile,
}: {
  visible: boolean;
  churchId?: number;
  visitation?: Visitation | null;
  onClose: () => void;
  onUpdated: () => void;
  onPreview?: (visit: Visitation) => void;
  onReconcile?: () => void;
}) {
  return (
    <VisitationForm
      visible={visible}
      churchId={churchId}
      visitation={visitation}
      onClose={onClose}
      onSaved={onUpdated}
      onPreview={onPreview}
      onReconcile={onReconcile}
    />
  );
}
