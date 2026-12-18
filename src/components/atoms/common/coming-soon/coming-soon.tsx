import ScreenLayout, {PageHeader} from '../layout/screen-layout';
import ScreenState from '../state/screen-state';
import {useTranslation} from 'react-i18next';
export default function ComingSoon({title}: {title: string}) {
  const {t} = useTranslation();
  return (
    <ScreenLayout header={<PageHeader title={title} />}>
      <ScreenState kind="empty" message={t('common.comingSoon')} />
    </ScreenLayout>
  );
}
