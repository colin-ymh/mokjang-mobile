import {AppToastHost} from '../popup/app-toast';
import {Modal, ModalProps} from 'react-native';
import {SafeAreaProvider} from 'react-native-safe-area-context';

export default function SafeAreaModal({children, ...props}: ModalProps) {
  return (
    <Modal {...props}>
      {/* Native modals have their own viewport and safe area. */}
      <SafeAreaProvider>
        {children}
        {props.visible !== false && <AppToastHost modal />}
      </SafeAreaProvider>
    </Modal>
  );
}
