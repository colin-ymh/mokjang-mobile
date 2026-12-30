import {ReactNode} from 'react';
import {DimensionValue, StyleSheet, View, ViewStyle} from 'react-native';
import {useTranslation} from 'react-i18next';
import {
  colors,
  control,
  radius,
  spacing,
} from '../../../../constants/style/tokens';
import {v2SectionStyles} from '../layout/v2-section';

export function SkeletonBlock({
  width = '100%',
  height = 14,
  round = false,
}: {
  width?: DimensionValue;
  height?: number;
  round?: boolean;
}) {
  return (
    <View
      style={[
        styles.block,
        {width, height, borderRadius: round ? height / 2 : radius.sm},
      ]}
    />
  );
}

export function Skeleton({
  children,
  style,
}: {
  children: ReactNode;
  style?: ViewStyle;
}) {
  const {t} = useTranslation();
  return (
    <View
      accessible
      accessibilityLabel={t('common.loading')}
      accessibilityState={{busy: true}}
      accessibilityLiveRegion="polite"
      style={style}>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={styles.stack}>
        {children}
      </View>
    </View>
  );
}

type RowKind =
  | 'member'
  | 'visitation'
  | 'worship'
  | 'picker'
  | 'attendance'
  | 'roster'
  | 'record';

export function SkeletonRows({
  kind,
  count = 4,
  roomy = false,
}: {
  kind: RowKind;
  count?: number;
  roomy?: boolean;
}) {
  const picker = kind === 'picker';
  const visitation = kind === 'visitation';
  const attendance = kind === 'attendance';
  const roster = kind === 'roster';
  return (
    <Skeleton>
      <View
        style={visitation ? styles.stack : !picker && v2SectionStyles.panel}>
        {Array.from({length: count}, (_, index) => (
          <View
            key={index}
            style={[
              styles.row,
              roomy && styles.roomyRow,
              attendance && styles.attendanceRow,
              visitation && v2SectionStyles.panel,
              !visitation && index > 0 && styles.separator,
              picker && styles.pickerRow,
            ]}>
            {kind === 'member' && (
              <SkeletonBlock
                width={control.touch}
                height={control.touch}
                round
              />
            )}
            {(attendance || roster) && (
              <SkeletonBlock
                width={roster ? spacing.xxl : control.touch}
                height={roster ? spacing.xxl : control.touch}
                round
              />
            )}
            <View style={styles.rowText}>
              <SkeletonBlock
                width={index % 2 === 0 ? '56%' : '68%'}
                height={16}
              />
              {!picker && !roster && <SkeletonBlock width="42%" height={12} />}
              {visitation && (
                <>
                  {[0, 1].map(line => (
                    <View key={line} style={styles.personLine}>
                      <SkeletonBlock
                        width={spacing.lg}
                        height={spacing.lg}
                        round
                      />
                      <SkeletonBlock width="34%" height={12} />
                    </View>
                  ))}
                </>
              )}
            </View>
            {!picker &&
              (visitation ? (
                <SkeletonBlock width={56} height={22} round />
              ) : attendance ? (
                <SkeletonBlock width={36} />
              ) : roster ? (
                <>
                  <SkeletonBlock
                    width={control.touch}
                    height={control.touch}
                    round
                  />
                  <SkeletonBlock
                    width={control.touch}
                    height={control.touch}
                    round
                  />
                </>
              ) : (
                <SkeletonBlock width={12} height={14} />
              ))}
          </View>
        ))}
      </View>
    </Skeleton>
  );
}

const styles = StyleSheet.create({
  block: {backgroundColor: colors.skeleton},
  stack: {gap: spacing.md},
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: control.touch,
    padding: spacing.lg,
  },
  attendanceRow: {minHeight: control.touch + spacing.xxl},
  roomyRow: {minHeight: control.settingsDetailRow},
  personLine: {flexDirection: 'row', alignItems: 'center', gap: spacing.xs},
  rowText: {flex: 1, gap: spacing.xs},
  pickerRow: {paddingVertical: spacing.md},
  separator: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
});
