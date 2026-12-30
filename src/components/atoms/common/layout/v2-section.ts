import {StyleSheet} from 'react-native';
import {colors, radius, spacing} from '../../../../constants/style/tokens';

export const v2SectionStyles = StyleSheet.create({
  heading: {gap: spacing.xs, paddingHorizontal: spacing.xs},
  panel: {
    backgroundColor: colors.surface,
    borderRadius: radius.grouped,
    overflow: 'hidden',
  },
  inset: {padding: spacing.lg, gap: spacing.lg},
  summary: {backgroundColor: colors.summary, borderRadius: radius.grouped},
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
    marginHorizontal: spacing.lg,
  },
});
