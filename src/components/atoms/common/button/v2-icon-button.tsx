import {
  ActivityIndicator,
  Platform,
  Pressable,
  requireNativeComponent,
  StyleSheet,
  UIManager,
  View,
  type ViewProps,
} from 'react-native';
import Svg, {Path} from 'react-native-svg';
import {colors, control, spacing} from '../../../../constants/style/tokens';
import {
  STATUS_BACKGROUND_COLOR,
  STATUS_FONT_COLOR,
} from '../../../../constants/style/color';

const NativeGlassView =
  Platform.OS === 'ios' &&
  Number.parseInt(String(Platform.Version), 10) >= 26 &&
  UIManager.hasViewManagerConfig('NativeGlassView')
    ? requireNativeComponent<ViewProps>('NativeGlassView')
    : null;

const NativeGlassButton =
  Platform.OS === 'ios' &&
  Number.parseInt(String(Platform.Version), 10) >= 26 &&
  UIManager.hasViewManagerConfig('NativeGlassButton')
    ? requireNativeComponent<
        ViewProps & {
          glassEnabled: boolean;
          glassLabel: string;
          onGlassPress: () => void;
        }
      >('NativeGlassButton')
    : null;

const paths = {
  back: 'M20 12H5m6-6-6 6 6 6',
  previous: 'm15 5-7 7 7 7',
  next: 'm9 5 7 7-7 7',
  down: 'm5 9 7 7 7-7',
  up: 'm5 15 7-7 7 7',
  top: 'M5 5h14m-7 14V9m-5 5 5-5 5 5',
  check: 'm4 12 5 5L20 6',
  copy: 'M10 8h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2ZM16 5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2',
  share:
    'M12 15V3m-4 4 4-4 4 4M8 10H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2h-2',
  close: 'm6 6 12 12m0-12L6 18',
  drag: 'M7 6h10M7 12h10M7 18h10',
  filter: 'M3 6h18M6 12h12m-9 6h6',
  calendar: 'M4 6h16v15H4ZM8 3v6m8-6v6M4 11h16',
  search: 'M20 20l-4-4M17 11a6 6 0 1 1-12 0 6 6 0 0 1 12 0Z',
  add: 'M12 5v14M5 12h14',
  phone:
    'M7 3H4a1 1 0 0 0-1 1c0 9.4 7.6 17 17 17a1 1 0 0 0 1-1v-3l-5-2-2 2a14 14 0 0 1-7-7l2-2-2-5Z',
  message: 'M20 11.5a7.5 7.5 0 0 1-7.5 7.5H5l1.5-3A7.5 7.5 0 1 1 20 11.5Z',
  trash: 'M4 7h16M9 7V4h6v3m-9 0 1 13h10l1-13M10 10v7m4-7v7',
  edit: 'm4 16-1 5 5-1L20 8l-4-4L4 16Zm10-10 4 4',
  more: 'M5 12h.4m6.4 0h.4m6.4 0h.4',
  sortAsc: 'M12 19V5m-5 5 5-5 5 5',
  sortDesc: 'M12 5v14m-5-5 5 5 5-5',
  retry: 'M4 10a8 8 0 1 1 1 7m-1-7V5m0 5h5',
};
type IconName = keyof typeof paths;

export function V2Icon({
  name,
  color = colors.text,
  size = 20,
}: {
  name: IconName;
  color?: string;
  size?: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false}>
      <Path
        d={paths[name]}
        fill="none"
        stroke={color}
        strokeWidth={1.9}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export default function V2IconButton({
  icon,
  label,
  onPress,
  emphasis = false,
  destructive = false,
  disabled = false,
  loading = false,
  status,
  selected = false,
  surface = 'glass',
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  emphasis?: boolean;
  destructive?: boolean;
  disabled?: boolean;
  loading?: boolean;
  status?: 'present' | 'absent';
  selected?: boolean;
  surface?: 'glass' | 'solid' | 'plain';
}) {
  const statusColor =
    status === 'present' ? STATUS_FONT_COLOR.PRESENT : STATUS_FONT_COLOR.ABSENT;
  const statusBackground =
    status === 'present'
      ? STATUS_BACKGROUND_COLOR.PRESENT
      : STATUS_BACKGROUND_COLOR.ABSENT;
  const tint =
    status && selected
      ? surface === 'solid'
        ? statusColor
        : colors.surface
      : disabled || status
      ? colors.muted
      : destructive
      ? colors.danger
      : emphasis
      ? icon === 'add'
        ? colors.primary
        : colors.accentText
      : colors.text;
  const content = loading ? (
    <ActivityIndicator color={tint} />
  ) : (
    <V2Icon name={icon} color={tint} />
  );

  if (surface === 'glass' && !status && NativeGlassButton) {
    return (
      <View style={styles.button}>
        <NativeGlassButton
          style={StyleSheet.absoluteFill}
          glassEnabled={!disabled && !loading}
          glassLabel={label}
          onGlassPress={onPress}
        />
        <View
          pointerEvents="none"
          accessibilityElementsHidden
          style={styles.glassIcon}>
          {content}
        </View>
      </View>
    );
  }

  const showsGlass = surface === 'glass' && !status && NativeGlassView !== null;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{
        disabled: disabled || loading,
        busy: loading,
        selected: status ? selected : undefined,
      }}
      disabled={disabled || loading}
      onPress={onPress}
      style={({pressed}) => [
        styles.button,
        !showsGlass && surface === 'glass' && styles.standard,
        surface === 'solid' && styles.solid,
        status &&
          selected && {
            backgroundColor:
              surface === 'solid' ? statusBackground : statusColor,
            borderColor: surface === 'solid' ? colors.border : statusColor,
          },
        pressed && !showsGlass && styles.pressed,
      ]}>
      {({pressed}) => (
        <>
          {showsGlass && NativeGlassView && (
            <NativeGlassView
              pointerEvents="none"
              style={StyleSheet.absoluteFill}
            />
          )}
          <View
            pointerEvents="none"
            style={pressed && showsGlass ? styles.iconPressed : undefined}>
            {content}
          </View>
        </>
      )}
    </Pressable>
  );
}

export const v2ActionStyles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.page,
    paddingTop: spacing.sm,
  },
  listBar: {alignItems: 'flex-start', gap: spacing.sm},
  group: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: spacing.md,
  },
});

const styles = StyleSheet.create({
  button: {
    width: control.touch,
    height: control.touch,
    borderRadius: control.touch / 2,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  glassIcon: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconPressed: {opacity: 0.72},
  standard: {
    backgroundColor: colors.background,
    borderColor: colors.border,
    borderWidth: 1,
  },
  solid: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 10,
  },
  pressed: {opacity: 0.65},
});
