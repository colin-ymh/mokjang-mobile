import {StyleSheet, View} from 'react-native';
import {spacing} from '../../../../constants/style/tokens';

export default function StatusDot({color}: {color?: string}) {
  if (!color) return null;
  return (
    <View accessible={false} style={[styles.dot, {backgroundColor: color}]} />
  );
}

const styles = StyleSheet.create({
  dot: {
    width: spacing.sm,
    height: spacing.sm,
    borderRadius: spacing.sm / 2,
    flexShrink: 0,
  },
});
