import {useEffect, useRef, useState} from 'react';
import {
  Animated,
  Easing,
  FlatList,
  Platform,
  LayoutChangeEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useTranslation} from 'react-i18next';
import {
  colors,
  control,
  radius,
  spacing,
  typography,
} from '../../../../constants/style/tokens';
import {MainText} from '../text/main-text';
import SafeAreaModal from '../layout/safe-area-modal';
import BottomSheet from '../popup/bottom-sheet';
import StatusDot from '../state/status-dot';
import {SkeletonBlock} from '../state/skeleton';
import {Avatar} from '../layout/domain-elements';
import HierarchyList, {HierarchyItem} from '../layout/hierarchy-list';
import {V2Icon} from '../button/v2-icon-button';
export type SelectOption<T extends string> = HierarchyItem<T> & {
  person?: {name: string; profileImageUrl?: string};
  indicatorColor?: string;
};
type Props<T extends string> = {
  label: string;
  value?: T;
  options: readonly SelectOption<T>[];
  onChange: (value: T) => void;
  disabled?: boolean;
  loading?: boolean;
  appearance?: 'standard' | 'grouped';
  inline?: boolean;
  hierarchy?: boolean;
  initiallyOpen?: boolean;
  showLabel?: boolean;
  roomy?: boolean;
  presentation?: 'menu' | 'picker';
  surface?: 'field' | 'plain';
};
export default function SelectField<T extends string>({
  label,
  value,
  options,
  onChange,
  disabled = false,
  loading = false,
  appearance = 'standard',
  inline = false,
  hierarchy = false,
  initiallyOpen = false,
  showLabel = true,
  roomy = false,
  presentation = 'menu',
  surface = 'field',
}: Props<T>) {
  const [open, setOpen] = useState(initiallyOpen);
  const [menuLayout, setMenuLayout] = useState<{
    left: number;
    width: number;
    maxHeight: number;
    top?: number;
    bottom?: number;
  }>();
  const trigger = useRef<View>(null);
  const viewport = useRef<View>(null);
  const insets = useSafeAreaInsets();
  const picker = presentation === 'picker';
  const plain = surface === 'plain';
  const [menuHeight, setMenuHeight] = useState(0);
  const revealHeight = useRef(new Animated.Value(0)).current;
  const closingMenu = useRef(false);
  const afterMenuDismiss = useRef<(() => void) | undefined>(undefined);
  const menuPositioned = menuLayout !== undefined;

  useEffect(() => {
    if (initiallyOpen) setOpen(true);
  }, [initiallyOpen]);

  useEffect(() => {
    if (!menuHeight || closingMenu.current) return;
    Animated.timing(revealHeight, {
      toValue: menuHeight,
      duration: 170,
      easing: Easing.out(Easing.quad),
      useNativeDriver: false,
    }).start();
  }, [menuHeight, revealHeight]);

  useEffect(() => () => revealHeight.stopAnimation(), [revealHeight]);

  const close = (onClosed?: () => void) => {
    if (closingMenu.current) return;
    const finish = () => {
      closingMenu.current = false;
      setOpen(false);
      setMenuLayout(undefined);
      setMenuHeight(0);
      revealHeight.setValue(0);
      if (!inline && !picker && menuPositioned && Platform.OS === 'ios') {
        afterMenuDismiss.current = onClosed;
      } else {
        onClosed?.();
      }
    };
    if (!inline && !picker && menuHeight) {
      closingMenu.current = true;
      Animated.timing(revealHeight, {
        toValue: 0,
        duration: 130,
        easing: Easing.in(Easing.quad),
        useNativeDriver: false,
      }).start(({finished}) => {
        if (finished) finish();
      });
    } else {
      finish();
    }
  };
  const positionMenu = ({nativeEvent}: LayoutChangeEvent) => {
    const {width, height} = nativeEvent.layout;
    viewport.current?.measureInWindow((windowX, windowY) => {
      trigger.current?.measureInWindow(
        (fieldX, fieldY, fieldWidth, fieldHeight) => {
          if (fieldWidth <= 0 || fieldHeight <= 0) return;
          const leftEdge = insets.left;
          const rightEdge = width - insets.right;
          const topEdge = insets.top + spacing.sm;
          const bottomEdge = height - insets.bottom - spacing.sm;
          const menuWidth = Math.min(
            plain ? Math.max(fieldWidth, control.touch * 4) : fieldWidth,
            rightEdge - leftEdge,
          );
          const menuLeft =
            fieldX - windowY + (plain ? fieldWidth - menuWidth : 0);
          const top = Math.max(
            topEdge,
            fieldY - windowY + fieldHeight + spacing.xs,
          );
          const upperEnd = Math.min(bottomEdge, fieldY - windowY - spacing.xs);
          const below = Math.max(0, bottomEdge - top);
          const above = Math.max(0, upperEnd - topEdge);
          const desiredHeight =
            Math.min(Math.max(1, options.length), 6) * control.height +
            spacing.sm * 2;
          const openBelow = below >= desiredHeight || below >= above;
          setMenuLayout({
            width: menuWidth,
            left: Math.max(leftEdge, Math.min(menuLeft, rightEdge - menuWidth)),
            maxHeight: Math.min(desiredHeight, openBelow ? below : above),
            ...(openBelow ? {top} : {bottom: height - upperEnd}),
          });
        },
      );
    });
  };
  const {t} = useTranslation();
  const selectedIndex = options.findIndex(option => option.value === value);
  const selected = options[selectedIndex];
  const selectionLabel = loading
    ? t('common.loading')
    : selected?.label ?? t('common.select');
  const expanded = open && !loading;
  const renderOption = (item: SelectOption<T>) => (
    <Pressable
      key={item.value}
      accessibilityRole="radio"
      accessibilityState={{checked: item.value === value}}
      style={({pressed}) => [
        styles.option,
        picker && styles.fixedOption,
        !inline && !picker && styles.menuOption,
        pressed && styles.pressedOption,
      ]}
      onPress={() => close(() => onChange(item.value))}>
      {item.person && (
        <Avatar uri={item.person.profileImageUrl} size={control.icon} />
      )}
      <MainText
        style={styles.value}
        numberOfLines={picker ? 1 : undefined}
        fontSize={typography.body}>
        {item.label}
      </MainText>
      <StatusDot color={item.indicatorColor} />
      {item.value === value && (
        <V2Icon name="check" color={colors.accentText} size={18} />
      )}
    </Pressable>
  );
  return (
    <View style={styles.wrapper}>
      {showLabel && (
        <MainText
          fontSize={roomy ? typography.secondary : typography.label}
          fontWeight={600}>
          {label}
        </MainText>
      )}
      <Pressable
        ref={trigger}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${selectionLabel}`}
        accessibilityState={{
          expanded,
          disabled: disabled || loading,
          busy: loading,
        }}
        disabled={disabled || loading}
        style={[
          styles.trigger,
          roomy && styles.roomyTrigger,
          !showLabel && styles.compactTrigger,
          disabled && styles.disabled,
          plain && styles.plainTrigger,
        ]}
        onPress={() => (open ? close() : setOpen(true))}>
        {selected?.person && !loading && (
          <Avatar uri={selected.person.profileImageUrl} size={control.icon} />
        )}
        {loading ? (
          <View style={styles.value}>
            <SkeletonBlock width="48%" />
          </View>
        ) : (
          <MainText
            style={[styles.value, plain && styles.plainValue]}
            numberOfLines={1}
            fontSize={
              roomy || showLabel ? typography.body : typography.secondary
            }
            color={selected ? colors.text : colors.muted}>
            {selectionLabel}
          </MainText>
        )}
        {!loading && <StatusDot color={selected?.indicatorColor} />}
        <V2Icon
          name={inline && expanded ? 'up' : 'down'}
          color={colors.muted}
          size={16}
        />
      </Pressable>
      {inline ? (
        expanded && (
          <View style={styles.inlineOptions}>
            {hierarchy ? (
              <HierarchyList
                items={options}
                selected={value}
                onSelect={item => {
                  close();
                  onChange(item);
                }}
              />
            ) : (
              options.map(option => renderOption(option))
            )}
          </View>
        )
      ) : picker && hierarchy ? (
        <BottomSheet
          title={label}
          visible={expanded}
          presentation={appearance === 'grouped' ? 'v2' : 'standard'}
          onClose={() => close()}
          scroll>
          {expanded && (
            <HierarchyList
              items={options}
              selected={value}
              onSelect={item => {
                close();
                onChange(item);
              }}
            />
          )}
        </BottomSheet>
      ) : picker ? (
        <BottomSheet
          title={label}
          visible={expanded}
          presentation={appearance === 'grouped' ? 'v2' : 'standard'}
          onClose={() => close()}>
          {expanded && (
            <FlatList
              showsVerticalScrollIndicator={false}
              showsHorizontalScrollIndicator={false}
              style={styles.options}
              data={options}
              initialScrollIndex={selectedIndex > 0 ? selectedIndex : undefined}
              getItemLayout={(_, index) => ({
                length: control.height,
                offset: control.height * index,
                index,
              })}
              keyExtractor={option => option.value}
              keyboardShouldPersistTaps="handled"
              ListEmptyComponent={
                <MainText color={colors.muted}>{t('common.empty')}</MainText>
              }
              renderItem={({item}) => renderOption(item)}
            />
          )}
        </BottomSheet>
      ) : (
        <SafeAreaModal
          transparent
          visible={expanded}
          onRequestClose={() => close()}
          onDismiss={() => {
            const action = afterMenuDismiss.current;
            afterMenuDismiss.current = undefined;
            action?.();
          }}>
          <View
            ref={viewport}
            collapsable={false}
            onLayout={positionMenu}
            style={styles.overlay}>
            <Pressable
              style={StyleSheet.absoluteFill}
              onPress={() => close()}
              accessible={false}
            />
            {menuLayout && (
              <Animated.View
                accessibilityViewIsModal
                style={[styles.menuClip, menuLayout, {height: revealHeight}]}>
                <View
                  onLayout={event =>
                    setMenuHeight(event.nativeEvent.layout.height)
                  }
                  style={[
                    styles.menu,
                    {maxHeight: menuLayout.maxHeight},
                    menuLayout.bottom === undefined
                      ? styles.menuFromTop
                      : styles.menuFromBottom,
                  ]}>
                  <ScrollView
                    showsVerticalScrollIndicator={false}
                    showsHorizontalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    bounces={false}>
                    {!options.length ? (
                      <MainText style={styles.emptyOption} color={colors.muted}>
                        {t('common.empty')}
                      </MainText>
                    ) : hierarchy ? (
                      <HierarchyList
                        items={options}
                        selected={value}
                        onSelect={item => close(() => onChange(item))}
                      />
                    ) : (
                      options.map(renderOption)
                    )}
                  </ScrollView>
                </View>
              </Animated.View>
            )}
          </View>
        </SafeAreaModal>
      )}
    </View>
  );
}
const styles = StyleSheet.create({
  wrapper: {minWidth: 0, gap: spacing.sm},
  trigger: {
    minHeight: control.height,
    backgroundColor: colors.surface,
    paddingVertical: spacing.sm,
    borderRadius: radius.control,
    borderColor: colors.border,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  roomyTrigger: {minHeight: control.settingsField},
  compactTrigger: {paddingHorizontal: spacing.sm, gap: spacing.xs},
  plainTrigger: {
    minHeight: control.touch,
    borderWidth: 0,
    backgroundColor: 'transparent',
    paddingHorizontal: 0,
  },
  plainValue: {flex: 0, flexShrink: 1},
  inlineOptions: {paddingHorizontal: spacing.md},
  disabled: {backgroundColor: colors.background},
  value: {flex: 1, minWidth: 0},
  options: {flexShrink: 1},
  overlay: {flex: 1},
  menuClip: {
    position: 'absolute',
    overflow: 'hidden',
    borderRadius: radius.panel,
  },
  menuFromTop: {top: 0},
  menuFromBottom: {bottom: 0},
  menu: {
    position: 'absolute',
    left: 0,
    right: 0,
    backgroundColor: colors.surface,
    borderRadius: radius.panel,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    paddingVertical: spacing.xs,
    overflow: 'hidden',
    elevation: 4,
  },
  menuOption: {paddingHorizontal: spacing.page, borderBottomWidth: 0},
  pressedOption: {backgroundColor: colors.background},
  emptyOption: {paddingVertical: spacing.md, paddingHorizontal: spacing.page},
  fixedOption: {height: control.height},
  option: {
    minHeight: control.height,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderBottomWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.sm,
  },
});
