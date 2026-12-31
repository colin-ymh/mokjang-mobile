import {useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {useTranslation} from 'react-i18next';
import {control, spacing, typography} from '../../../../constants/style/tokens';
import V2IconButton, {v2ActionStyles} from '../button/v2-icon-button';
import HierarchyList, {type HierarchyItem} from '../layout/hierarchy-list';
import SafeAreaModal from '../layout/safe-area-modal';
import ScreenLayout from '../layout/screen-layout';
import {V2SearchInput} from '../layout/v2-list-controls';
import {v2SectionStyles} from '../layout/v2-section';
import ScreenState from '../state/screen-state';
import {SkeletonRows} from '../state/skeleton';
import {MainText} from '../text/main-text';

export default function HierarchySearchModal({
  title,
  items,
  selected,
  onClose,
  onSelect,
  loading = false,
  error = false,
  onRetry,
}: {
  title: string;
  items: readonly HierarchyItem[];
  selected: string;
  onClose: () => void;
  onSelect: (value: string) => void;
  loading?: boolean;
  error?: boolean;
  onRetry?: () => void;
}) {
  const {t} = useTranslation();
  const [search, setSearch] = useState('');
  const term = search.trim().toLocaleLowerCase();
  const matchedIds = new Set(
    items
      .filter(item => item.label.toLocaleLowerCase().includes(term))
      .flatMap(item => [item.value, ...(item.ancestorIds ?? [])]),
  );
  const visibleItems = term
    ? items.filter(item => matchedIds.has(item.value))
    : items;
  return (
    <SafeAreaModal
      visible
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}>
      <ScreenLayout
        width="picker"
        grouped
        scroll
        edges={['top', 'left', 'right', 'bottom']}
        header={
          <View style={v2ActionStyles.bar}>
            <V2IconButton
              icon="close"
              label={t('common.close')}
              onPress={onClose}
            />
            <MainText
              accessibilityRole="header"
              fontSize={typography.section}
              fontWeight={700}>
              {title}
            </MainText>
            <View style={styles.headerSpacer} />
          </View>
        }>
        <View style={styles.search}>
          <V2SearchInput
            label={title}
            placeholder={title}
            value={search}
            onChange={setSearch}
          />
        </View>
        {error ? (
          <ScreenState kind="error" onRetry={onRetry} />
        ) : loading ? (
          <SkeletonRows kind="record" count={3} />
        ) : visibleItems.length ? (
          <View style={[v2SectionStyles.panel, styles.panel]}>
            <HierarchyList
              key={term ? 'results' : 'all'}
              items={visibleItems}
              selected={selected}
              expandedByDefault={!!term}
              roomy
              onSelect={value => {
                onSelect(value);
                onClose();
              }}
            />
          </View>
        ) : (
          <ScreenState kind="empty" message={t('domain.noSearchResults')} />
        )}
      </ScreenLayout>
    </SafeAreaModal>
  );
}

const styles = StyleSheet.create({
  headerSpacer: {width: control.touch},
  search: {marginBottom: spacing.md},
  panel: {paddingHorizontal: spacing.md},
});
