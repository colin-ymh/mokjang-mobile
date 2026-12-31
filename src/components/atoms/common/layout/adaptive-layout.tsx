import type {ReactNode} from 'react';
import {StyleSheet, View, useWindowDimensions} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {adaptive, colors} from '../../../../constants/style/tokens';
import SafeAreaModal from './safe-area-modal';

export function useAdaptiveLayout() {
  const {width} = useWindowDimensions();
  const {left, right} = useSafeAreaInsets();
  const available = width - left - right;
  return {
    rail: available >= adaptive.navigationMin,
    split: available >= adaptive.splitMin,
    listWidth: Math.min(
      adaptive.listMax,
      Math.max(adaptive.listMin, Math.round(available * 0.31)),
    ),
  };
}

export function AdaptivePanes({
  children,
  detail,
  split,
  listWidth,
}: {
  children: ReactNode;
  detail: ReactNode;
  split: boolean;
  listWidth: number;
}) {
  return (
    <View style={styles.panes}>
      <View style={split ? [styles.list, {width: listWidth}] : styles.fill}>
        {children}
      </View>
      {detail}
    </View>
  );
}

export function AdaptiveDetail({
  visible,
  inline,
  onClose,
  children,
}: {
  visible: boolean;
  inline: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  if (inline)
    return visible ? <View style={styles.fill}>{children}</View> : null;
  return (
    <SafeAreaModal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}>
      {children}
    </SafeAreaModal>
  );
}

const styles = StyleSheet.create({
  panes: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: colors.groupedBackground,
  },
  fill: {flex: 1, minWidth: 0},
  list: {borderEndWidth: StyleSheet.hairlineWidth, borderColor: colors.border},
});
