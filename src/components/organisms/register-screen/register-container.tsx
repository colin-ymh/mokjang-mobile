import {StyleSheet} from 'react-native';
import ScreenLayout from '../../atoms/common/layout/screen-layout';
import RequestVerify from '../../molecules/register-screen/request-verify';

export default function RegisterContainer() {
  return (
    <ScreenLayout
      grouped
      scroll
      width="auth"
      edges={['top', 'bottom', 'left', 'right']}
      contentStyle={styles.content}>
      <RequestVerify />
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  content: {flexGrow: 1, justifyContent: 'center'},
});
