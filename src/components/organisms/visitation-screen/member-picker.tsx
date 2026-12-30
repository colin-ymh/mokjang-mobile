import {useAppToast} from '../../atoms/common/popup/app-toast';
import {getMemberDisplayName} from '../../../utils/member-display-name';
import {SkeletonRows} from '../../atoms/common/state/skeleton';
import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {FlatList, Pressable, StyleSheet, View} from 'react-native';
import SafeAreaModal from '../../atoms/common/layout/safe-area-modal';
import {useTranslation} from 'react-i18next';
import V2IconButton, {V2Icon} from '../../atoms/common/button/v2-icon-button';
import {
  colors,
  control,
  radius,
  spacing,
  typography,
} from '../../../constants/style/tokens';
import {SafeAreaView} from 'react-native-safe-area-context';

import {MemberApi} from '../../../api/member/member.api';
import {Member} from '../../../models/member/member';
import {Avatar} from '../../atoms/common/layout/domain-elements';
import {V2SearchInput} from '../../atoms/common/layout/v2-list-controls';
import {MainText} from '../../atoms/common/text/main-text';
import {GRAY, WHITE} from '../../../constants/style/color';
import {showErrorAlert} from '../../../utils/error-handler';

type MemberPickerProps = {
  visible: boolean;
  churchId?: number;
  mode: 'single' | 'multi';
  initialSelected?: Member[];
  candidates?: Member[];
  embedded?: boolean;
  fullScreen?: boolean;
  title?: string;
  onClose: () => void;
  onConfirm: (members: Member[]) => void | Promise<void>;
  confirmErrorMessage?: (error: unknown) => string;
};

// 담당자(단일)/대상자(다중) 선택용 공용 교인 선택 모달.
const MemberPicker = ({
  visible,
  churchId,
  mode,
  initialSelected,
  candidates,
  embedded = false,
  fullScreen = false,
  title,
  onClose,
  onConfirm,
  confirmErrorMessage,
}: MemberPickerProps) => {
  const {t} = useTranslation();
  const showToast = useAppToast();
  const memberApi = useMemo(() => new MemberApi(), []);
  const [members, setMembers] = useState<Member[]>([]);
  const [search, setSearch] = useState('');
  const [cursor, setCursor] = useState<string | undefined>(undefined);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const confirming = useRef(false);
  const [saving, setSaving] = useState(false);
  const [selected, setSelected] = useState<Member[]>([]);

  const load = useCallback(
    async (opts: {reset?: boolean; searchText?: string} = {}) => {
      if (candidates || !churchId || loading) return;
      const {reset = false, searchText} = opts;
      const nextCursor = reset ? undefined : cursor;
      if (!reset && !hasMore) return;

      setLoading(true);
      try {
        const res = await memberApi.getMembers({
          churchId,
          cursor: nextCursor,
          search: searchText ?? search,
        });
        const data: Member[] = res.data.data ?? [];
        setMembers(prev => (reset ? data : [...prev, ...data]));
        setCursor(res.data.nextCursor ?? undefined);
        setHasMore(Boolean(res.data.hasMore));
      } catch (e) {
        showErrorAlert(e);
      } finally {
        setLoading(false);
      }
    },
    [candidates, churchId, cursor, hasMore, loading, memberApi, search],
  );

  useEffect(() => {
    if (visible) {
      setSelected(initialSelected ?? []);
      setSearch('');
      setMembers([]);
      setCursor(undefined);
      setHasMore(false);
      load({reset: true});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, churchId]);

  const toggle = (member: Member) => {
    if (mode === 'single') {
      setSelected([member]);
      return;
    }
    setSelected(prev =>
      prev.some(m => m.id === member.id)
        ? prev.filter(m => m.id !== member.id)
        : [...prev, member],
    );
  };

  const onSubmitSearch = () => load({reset: true, searchText: search});

  const close = () => {
    if (!confirming.current) onClose();
  };
  const confirm = async () => {
    if (confirming.current || (mode === 'single' && !selected.length)) return;
    confirming.current = true;
    try {
      const pending = onConfirm(selected);
      if (pending) {
        setSaving(true);
        await pending;
      }
      onClose();
    } catch (error) {
      if (confirmErrorMessage) showToast(confirmErrorMessage(error), 'error');
      else showErrorAlert(error);
    } finally {
      confirming.current = false;
      setSaving(false);
    }
  };
  const visibleMembers = candidates
    ? candidates.filter(person =>
        getMemberDisplayName(person)
          .toLocaleLowerCase()
          .includes(search.trim().toLocaleLowerCase()),
      )
    : members;
  const content = (
    <>
      <View style={styles.searchBox}>
        <V2SearchInput
          label={t('domain.searchLabel')}
          placeholder={t('domain.searchPlaceholder')}
          value={search}
          onChange={setSearch}
          onSearch={onSubmitSearch}
        />
      </View>

      <FlatList
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
        style={styles.list}
        contentContainerStyle={fullScreen && styles.groupedList}
        keyboardShouldPersistTaps="handled"
        data={visibleMembers}
        keyExtractor={item => item.id}
        renderItem={({item, index}) => {
          const isSelected = selected.some(m => m.id === item.id);
          return (
            <Pressable
              accessibilityRole={mode === 'single' ? 'radio' : 'checkbox'}
              accessibilityState={{checked: isSelected}}
              style={[
                styles.row,
                fullScreen && index === 0 && styles.firstRow,
                fullScreen &&
                  index === visibleMembers.length - 1 &&
                  styles.lastRow,
                isSelected && styles.rowSelected,
              ]}
              onPress={() => toggle(item)}>
              <Avatar uri={item.profileImageUrl} size={control.touch} />
              <View style={styles.rowText}>
                <MainText fontSize={typography.body} fontWeight={600}>
                  {getMemberDisplayName(item)}
                </MainText>
                <MainText fontSize={typography.label} color={colors.muted}>
                  {item.group?.name || t('domain.noGroup')}
                </MainText>
              </View>
              {isSelected ? (
                <V2Icon name="check" color={colors.accentText} />
              ) : null}
            </Pressable>
          );
        }}
        onEndReachedThreshold={0.4}
        onEndReached={() => load()}
        ListEmptyComponent={
          loading ? (
            <SkeletonRows kind="member" />
          ) : (
            <View style={styles.empty}>
              <MainText color={GRAY.DEFAULT}>{t('common.empty')}</MainText>
            </View>
          )
        }
        ListFooterComponent={
          loading && members.length ? (
            <View style={fullScreen && styles.loadingMore}>
              <SkeletonRows kind="member" count={2} />
            </View>
          ) : null
        }
      />
    </>
  );
  if (embedded)
    return (
      <View style={styles.embedded}>
        {content}
        <View style={styles.embeddedActions}>
          <V2IconButton
            icon="check"
            label={t('common.confirm')}
            onPress={confirm}
            disabled={mode === 'single' && !selected.length}
            loading={saving}
            emphasis
          />
        </View>
      </View>
    );
  return (
    <SafeAreaModal
      visible={visible}
      animationType="slide"
      presentationStyle={fullScreen ? 'fullScreen' : 'pageSheet'}
      onRequestClose={close}>
      <SafeAreaView style={[styles.container, fullScreen && styles.fullScreen]}>
        <View style={[styles.header, !fullScreen && styles.headerDivider]}>
          <V2IconButton
            icon="close"
            label={t('common.close')}
            onPress={close}
            disabled={saving}
          />
          <MainText
            accessibilityRole="header"
            fontSize={typography.section}
            fontWeight={700}
            style={styles.title}>
            {title || t('domain.visitedMembers')}
          </MainText>
          <V2IconButton
            icon="check"
            label={t('common.confirm')}
            onPress={confirm}
            disabled={mode === 'single' && !selected.length}
            loading={saving}
            emphasis
          />
        </View>
        {content}
      </SafeAreaView>
    </SafeAreaModal>
  );
};

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: WHITE},
  fullScreen: {backgroundColor: colors.groupedBackground},
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  headerDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  title: {flex: 1, textAlign: 'center', marginHorizontal: spacing.sm},
  embedded: {height: 380, maxHeight: '100%', flexShrink: 1},
  embeddedActions: {alignItems: 'flex-end', paddingTop: spacing.xs},
  list: {flex: 1},
  searchBox: {paddingHorizontal: spacing.lg, paddingVertical: spacing.md},
  groupedList: {paddingHorizontal: spacing.lg, paddingBottom: spacing.lg},
  loadingMore: {marginTop: spacing.md},
  firstRow: {
    borderTopLeftRadius: radius.grouped,
    borderTopRightRadius: radius.grouped,
  },
  lastRow: {
    borderBottomLeftRadius: radius.grouped,
    borderBottomRightRadius: radius.grouped,
    borderBottomWidth: 0,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: control.touch,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: GRAY.LIGHT,
  },
  rowText: {flex: 1, minWidth: 0, gap: spacing.xs},
  rowSelected: {backgroundColor: colors.summary},
  empty: {alignItems: 'center', paddingTop: 60},
});

export default MemberPicker;
