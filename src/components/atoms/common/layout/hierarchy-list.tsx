import {ReactNode, useEffect, useRef, useState} from 'react';
import {
  Animated,
  LayoutRectangle,
  Pressable,
  StyleSheet,
  View,
  ViewProps,
} from 'react-native';
import {useTranslation} from 'react-i18next';
import {
  colors,
  control,
  spacing,
  typography,
} from '../../../../constants/style/tokens';
import {V2Icon} from '../button/v2-icon-button';
import {MainText} from '../text/main-text';

const disclosureIconSize = 15;
export const hierarchyStandaloneInset =
  (control.touch - disclosureIconSize) / 2;

export type HierarchyItem<T extends string = string> = {
  value: T;
  label: string;
  name?: string;
  ancestorIds?: readonly string[];
  standalone?: boolean;
};

function HierarchyRow({
  offset = 0,
  style,
  ...props
}: ViewProps & {offset?: number}) {
  const translation = useRef(new Animated.Value(offset)).current;
  const previous = useRef(offset);
  useEffect(() => {
    if (offset === previous.current) return;
    previous.current = offset;
    const animation = Animated.timing(translation, {
      toValue: offset,
      duration: 150,
      useNativeDriver: true,
      isInteraction: false,
    });
    animation.start();
    return () => animation.stop();
  }, [offset, translation]);
  return (
    <Animated.View
      {...props}
      style={[style, {transform: [{translateY: translation}]}]}
    />
  );
}

export default function HierarchyList<T extends string>({
  items,
  selected,
  onSelect,
  selection,
  expandedByDefault = false,
  roomy = false,
  interaction = 'selection',
  trailing,
  dropTarget,
  draggedId,
  previewedIds,
  previewOffsets,
  revealAncestors,
  onRowLayout,
}: {
  items: readonly HierarchyItem<T>[];
  selected?: T;
  onSelect: (value: T) => void;
  selection?: (value: T) => 'selected' | 'included' | 'unselected';
  expandedByDefault?: boolean;
  roomy?: boolean;
  interaction?: 'selection' | 'navigation';
  trailing?: (item: HierarchyItem<T>) => ReactNode;
  dropTarget?: {id: T; position: 'before' | 'inside' | 'after'; depth?: number};
  draggedId?: T;
  previewedIds?: ReadonlySet<T>;
  previewOffsets?: ReadonlyMap<T, number>;
  revealAncestors?: readonly string[];
  onRowLayout?: (id: T, rect?: LayoutRectangle) => void;
}) {
  const {t} = useTranslation();
  const [collapsed, setCollapsed] = useState<Set<string>>(() => {
    if (expandedByDefault) return new Set();
    const ancestors =
      items.find(item => item.value === selected)?.ancestorIds ?? [];
    return new Set(
      items
        .flatMap(item => item.ancestorIds ?? [])
        .filter(id => !ancestors.includes(id)),
    );
  });
  useEffect(() => {
    if (!revealAncestors?.length) return;
    setCollapsed(
      previous =>
        new Set([...previous].filter(id => !revealAncestors.includes(id))),
    );
  }, [revealAncestors]);

  const ids = new Set(items.map(item => item.value as string));
  const parents = new Set(
    items.flatMap(item => item.ancestorIds?.slice(-1) ?? []),
  );
  return (
    <View>
      {items.map(item => {
        const ancestors = item.ancestorIds?.filter(id => ids.has(id)) ?? [];
        if (ancestors.some(id => collapsed.has(id))) return null;
        const depth = ancestors.length;
        const branch = parents.has(item.value);
        const expanded = !collapsed.has(item.value);
        const name = item.name ?? item.label;
        const state =
          selection?.(item.value) ??
          (selected === item.value ? 'selected' : 'unselected');
        const drop =
          dropTarget?.id === item.value ? dropTarget.position : undefined;
        const toggle = () => {
          if (expanded)
            items.forEach(child => {
              if (child.ancestorIds?.includes(item.value))
                onRowLayout?.(child.value);
            });
          setCollapsed(previous => {
            const next = new Set(previous);
            if (next.has(item.value)) next.delete(item.value);
            else next.add(item.value);
            return next;
          });
        };
        return (
          <HierarchyRow
            key={item.value}
            offset={previewOffsets?.get(item.value)}
            onLayout={event =>
              onRowLayout?.(item.value, event.nativeEvent.layout)
            }
            style={[
              styles.row,
              roomy && styles.roomyRow,
              previewedIds?.has(item.value)
                ? styles.previewedRow
                : draggedId === item.value && styles.draggedRow,
              {paddingStart: Math.min(depth, 6) * spacing.md},
              drop === 'inside' && styles.dropInside,
            ]}>
            {branch ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('domain.organizationToggle', {name})}
                accessibilityState={{expanded}}
                style={styles.disclosure}
                onPress={toggle}>
                <V2Icon
                  name={expanded ? 'down' : 'next'}
                  size={disclosureIconSize}
                  color={colors.muted}
                />
              </Pressable>
            ) : item.standalone ? null : (
              <View style={styles.disclosure} />
            )}
            <Pressable
              accessibilityRole={
                interaction === 'navigation'
                  ? 'button'
                  : selection
                  ? 'checkbox'
                  : 'radio'
              }
              accessibilityLabel={
                depth > 0
                  ? t('domain.organizationDepth', {name, depth: depth + 1})
                  : name
              }
              accessibilityState={
                interaction === 'navigation'
                  ? undefined
                  : {
                      checked: state !== 'unselected',
                      disabled: state === 'included',
                    }
              }
              accessibilityHint={
                state === 'included'
                  ? t('settings.includedByParent')
                  : undefined
              }
              disabled={state === 'included'}
              onPress={() => onSelect(item.value)}
              style={[
                styles.label,
                item.standalone && !branch && styles.standaloneLabel,
              ]}>
              <View style={styles.text}>
                <MainText fontSize={typography.body}>{name}</MainText>
                {state === 'included' && (
                  <MainText
                    fontSize={roomy ? typography.secondary : typography.caption}
                    color={colors.muted}>
                    {t('settings.includedByParent')}
                  </MainText>
                )}
              </View>
              {selection ? (
                <View
                  style={[
                    styles.checkbox,
                    state === 'selected' && styles.checkboxSelected,
                    state === 'included' && styles.checkboxIncluded,
                  ]}>
                  {state !== 'unselected' && (
                    <V2Icon
                      name="check"
                      size={14}
                      color={
                        state === 'included' ? colors.muted : colors.accentText
                      }
                    />
                  )}
                </View>
              ) : (
                state !== 'unselected' && (
                  <V2Icon name="check" size={16} color={colors.accentText} />
                )
              )}
            </Pressable>
            {trailing?.(item)}
            {(drop === 'before' || drop === 'after') && (
              <View
                pointerEvents="none"
                style={[
                  styles.dropLine,
                  drop === 'before' ? styles.dropBefore : styles.dropAfter,
                  {start: Math.min(dropTarget?.depth ?? depth, 6) * spacing.md},
                ]}>
                <View style={styles.dropMarker} />
              </View>
            )}
          </HierarchyRow>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: control.touch,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  draggedRow: {opacity: 0.25},
  previewedRow: {opacity: 0},
  roomyRow: {minHeight: control.settingsRow},
  disclosure: {
    width: control.touch,
    minHeight: control.touch,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: control.touch,
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    paddingEnd: spacing.sm,
  },
  standaloneLabel: {paddingStart: hierarchyStandaloneInset},
  text: {flex: 1, minWidth: 0, gap: spacing.xs},
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxSelected: {
    backgroundColor: colors.summary,
    borderColor: colors.accentText,
  },
  checkboxIncluded: {backgroundColor: colors.background},
  dropInside: {
    backgroundColor: colors.summary,
    borderColor: colors.primary,
    borderWidth: StyleSheet.hairlineWidth,
  },
  dropLine: {
    position: 'absolute',
    end: 0,
    height: 2,
    backgroundColor: colors.primary,
  },
  dropMarker: {
    position: 'absolute',
    start: 0,
    top: -spacing.xs / 2,
    height: spacing.xs * 2,
    width: spacing.xs * 2,
    borderRadius: spacing.xs,
    backgroundColor: colors.primary,
  },
  dropBefore: {top: 0},
  dropAfter: {bottom: 0},
});
