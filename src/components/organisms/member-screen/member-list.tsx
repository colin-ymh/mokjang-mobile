import {
  AdaptivePanes,
  useAdaptiveLayout,
} from '../../atoms/common/layout/adaptive-layout';
import useScrollToTopButton from '../../../hooks/use-scroll-to-top-button';
import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {FlatList, StyleSheet, View} from 'react-native';
import BottomSheet from '../../atoms/common/popup/bottom-sheet';
import {useSelector} from 'react-redux';
import {useTranslation} from 'react-i18next';
import {RootState} from '../../../redux/store';
import {MemberApi} from '../../../api/member/member.api';
import {Member} from '../../../models/member/member';
import {getChurchOfficerOptions} from '../../../api/member/group.api';
import DateField from '../../atoms/common/date-field/date-field';
import {getDateFromString, getDateStringFromDate} from '../../../utils/date';
import useChurchGroups from '../../../hooks/use-church-groups';
import MemberCard from '../../molecules/member/member-card';
import MemberDetail from './member-detail';
import MemberAdd from './member-add';
import {MainText} from '../../atoms/common/text/main-text';
import Button from '../../atoms/common/button/button';
import HierarchySearchModal from '../../atoms/common/popup/hierarchy-search-modal';
import SelectField from '../../atoms/common/input/select-field';
import ScreenLayout, {
  floatingHeaderInset,
} from '../../atoms/common/layout/screen-layout';
import {
  V2AppliedFilters,
  V2FilterSearch,
  V2ListSearch,
  filterDateRange,
  V2Order,
} from '../../atoms/common/layout/v2-list-controls';
import {v2SectionStyles} from '../../atoms/common/layout/v2-section';
import {Field, domainStyles} from '../../atoms/common/layout/domain-elements';
import {SkeletonRows} from '../../atoms/common/state/skeleton';
import ScreenState from '../../atoms/common/state/screen-state';
import {colors, radius, spacing} from '../../../constants/style/tokens';
type ExtraFilters = {
  officerIds?: string;
  marriageStatuses?: string;
  baptismStatuses?: string;
  birthFrom?: string;
  birthTo?: string;
  registeredFrom?: string;
  registeredTo?: string;
};
const MemberList = () => {
  const {t} = useTranslation();
  const {split, listWidth} = useAdaptiveLayout();
  const listRef = useRef<FlatList<Member>>(null);
  const scrollToTop = useScrollToTopButton(() =>
    listRef.current?.scrollToOffset({offset: 0, animated: true}),
  );

  const api = useMemo(() => new MemberApi(), []);
  const churchId = useSelector(
    (s: RootState) => s.user.user.churchUser?.[0]?.churchId,
  );
  const {
    groups,
    loading: groupsLoading,
    error: groupError,
    retry: retryGroups,
  } = useChurchGroups(churchId);
  const [members, setMembers] = useState<Member[]>([]),
    [search, setSearch] = useState(''),
    [query, setQuery] = useState(''),
    [group, setGroup] = useState('all'),
    [sort, setSort] = useState<'ASC' | 'DESC'>('ASC');
  const [total, setTotal] = useState<number>();
  const [loading, setLoading] = useState(Boolean(churchId)),
    [refreshing, setRefreshing] = useState(false),
    [error, setError] = useState(false),
    [hasMore, setHasMore] = useState(false),
    [detail, setDetail] = useState<string>(),
    [add, setAdd] = useState(false);

  const [filters, setFilters] = useState<ExtraFilters>({}),
    [draft, setDraft] = useState<ExtraFilters>({}),
    [draftGroup, setDraftGroup] = useState('all'),
    [filterOpen, setFilterOpen] = useState(false),
    [officers, setOfficers] = useState<{value: string; label: string}[]>([]),
    [officersLoading, setOfficersLoading] = useState(false),
    [officerError, setOfficerError] = useState(false);
  useEffect(() => {
    let active = true;
    if (churchId && filterOpen) {
      setOfficerError(false);
      setOfficersLoading(true);
      getChurchOfficerOptions(churchId)
        .then(value => {
          if (active) setOfficers(value);
        })
        .catch(() => {
          if (active) setOfficerError(true);
        })
        .finally(() => {
          if (active) setOfficersLoading(false);
        });
    }
    return () => {
      active = false;
    };
  }, [churchId, filterOpen]);
  const generation = useRef(0),
    cursor = useRef<string | undefined>(undefined),
    busy = useRef(false),
    more = useRef(false);
  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 400);
    return () => clearTimeout(timer);
  }, [search]);
  const load = useCallback(
    async (reset = false, refresh = false, quiet = false) => {
      if (!churchId || (!reset && (busy.current || !more.current))) return;
      if (reset) {
        generation.current++;
        cursor.current = undefined;
        more.current = false;
        if (!refresh && !quiet) {
          setMembers([]);
          setTotal(undefined);
        }
        setHasMore(false);
      }
      const version = generation.current;
      busy.current = true;
      setRefreshing(refresh);
      setLoading(true);
      setError(false);
      try {
        const requested = cursor.current;
        const response = await api.getMembers({
          churchId,
          cursor: requested,
          search: query,
          groupId: group === 'all' ? undefined : group,
          sortDirection: sort,
          ...filters,
        });
        if (version !== generation.current) return;
        const rows: Member[] = response.data.data;
        if (!Array.isArray(rows)) throw new Error('Invalid members response');
        const next = response.data.nextCursor ?? undefined;
        if (response.data.hasMore && (!next || next === requested))
          throw new Error('Invalid cursor');
        setMembers(previous => {
          const known = new Set(previous.map(m => m.id));
          return reset
            ? rows
            : [...previous, ...rows.filter(m => !known.has(m.id))];
        });
        const reportedTotal = response.data.totalCount;
        if (typeof reportedTotal === 'number' && reportedTotal >= rows.length) {
          setTotal(reportedTotal);
        } else if (reset) {
          setTotal(undefined);
        }
        cursor.current = next;
        more.current = Boolean(response.data.hasMore);
        setHasMore(more.current);
      } catch {
        if (version === generation.current) setError(true);
      } finally {
        if (version === generation.current) {
          busy.current = false;
          setRefreshing(false);
          setLoading(false);
        }
      }
    },
    [api, churchId, query, group, sort, filters],
  );
  const invalidate = useCallback(() => {
    generation.current++;
    busy.current = false;
  }, []);
  useEffect(() => {
    load(true);
    return invalidate;
  }, [load, invalidate]);
  const options = [
    {value: 'all', label: t('domain.allGroups'), standalone: true},
    {value: 'null', label: t('domain.noGroup'), standalone: true},
    ...groups,
  ];
  const [focus, setFocus] = useState<string>();
  const [pickGroup, setPickGroup] = useState(false);
  const openGroupSearch = () => setPickGroup(true);
  const groupLabel = t('domain.group');
  const [filterSheetShown, setFilterSheetShown] = useState(false);
  const openFilters = (label?: string) => {
    setFilterSheetShown(false);
    setFocus(label);
    setPickGroup(false);
    setDraft(filters);
    setDraftGroup(group);
    setFilterOpen(true);
  };
  const invalidRange = Boolean(
    (draft.birthFrom && draft.birthTo && draft.birthFrom > draft.birthTo) ||
      (draft.registeredFrom &&
        draft.registeredTo &&
        draft.registeredFrom > draft.registeredTo),
  );
  return (
    <AdaptivePanes
      split={split && !!detail}
      listWidth={listWidth}
      detail={
        <MemberDetail
          visible={!!detail}
          inline={split}
          churchId={churchId}
          memberId={detail}
          onClose={() => setDetail(undefined)}
          onPreview={member =>
            setMembers(items =>
              items.map(item =>
                item.id === member.id ? {...item, ...member} : item,
              ),
            )
          }
          onDeleted={() => load(true, false, true)}
          onUpdated={() => load(true, false, true)}
        />
      }>
      <ScreenLayout
        scrollToTop={scrollToTop}
        grouped
        floatingHeader={
          <V2ListSearch
            label={t('domain.searchLabel')}
            placeholder={t('domain.searchPlaceholder')}
            value={search}
            onChange={setSearch}
            onSearch={() => setQuery(search.trim())}
            onFilter={() => openFilters()}
            onAdd={() => setAdd(true)}
            addLabel={t('domain.addMember')}
          />
        }>
        <FlatList
          showsVerticalScrollIndicator={false}
          showsHorizontalScrollIndicator={false}
          ref={listRef}
          onScroll={scrollToTop.onScroll}
          scrollEventThrottle={16}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            <View>
              <V2AppliedFilters
                onEdit={openFilters}
                items={[
                  group !== 'all' && {
                    label: t('domain.group'),
                    value:
                      options.find(option => option.value === group)?.label ??
                      t('domain.group'),
                  },
                  !!filters.officerIds && {
                    label: t('domain.officer'),
                    value:
                      officers.find(
                        option => option.value === filters.officerIds,
                      )?.label ?? t('domain.officer'),
                  },
                  !!filters.marriageStatuses && {
                    label: t('domain.marriage'),
                    value: t(
                      `domain.marriageValues.${filters.marriageStatuses}`,
                    ),
                  },
                  !!filters.baptismStatuses && {
                    label: t('domain.baptism'),
                    value: t(`domain.baptismValues.${filters.baptismStatuses}`),
                  },
                  !!(filters.birthFrom || filters.birthTo) && {
                    label: t('domain.birth'),
                    value: filterDateRange(filters.birthFrom, filters.birthTo),
                  },
                  !!(filters.registeredFrom || filters.registeredTo) && {
                    label: t('domain.registeredAt'),
                    value: filterDateRange(
                      filters.registeredFrom,
                      filters.registeredTo,
                    ),
                  },
                ]}
              />
              <View style={domainStyles.toolbar}>
                <MainText fontWeight={600} style={domainStyles.cell}>
                  {total !== undefined || (!loading && !error && !hasMore)
                    ? t('domain.totalMembers', {count: total ?? members.length})
                    : null}
                </MainText>
                <V2Order
                  label={t('domain.nameOrder')}
                  ascending={sort === 'ASC'}
                  onPress={() => setSort(v => (v === 'ASC' ? 'DESC' : 'ASC'))}
                />
              </View>
            </View>
          }
          style={styles.list}
          data={members}
          keyExtractor={m => String(m.id)}
          renderItem={({item, index}) => (
            <View
              style={[
                styles.surface,
                index === 0 && styles.first,
                index === members.length - 1 && styles.last,
              ]}>
              <MemberCard member={item} onPress={setDetail} />
              {index < members.length - 1 && (
                <View style={v2SectionStyles.separator} />
              )}
            </View>
          )}
          keyboardShouldPersistTaps="handled"
          onEndReached={() => load()}
          onEndReachedThreshold={0.4}
          refreshing={refreshing}
          onRefresh={() => load(true, true)}
          ListEmptyComponent={
            loading ? (
              <SkeletonRows kind="member" />
            ) : (
              <View style={v2SectionStyles.panel}>
                <ScreenState
                  kind={error ? 'error' : 'empty'}
                  message={
                    error
                      ? undefined
                      : t(
                          query ||
                            group !== 'all' ||
                            Object.keys(filters).length
                            ? 'domain.noSearchResults'
                            : 'domain.membersEmpty',
                        )
                  }
                  onRetry={() => load(true)}
                />
              </View>
            )
          }
          ListFooterComponent={
            members.length ? (
              error ? (
                <ScreenState kind="error" onRetry={() => load(!more.current)} />
              ) : loading ? (
                refreshing ? null : (
                  <SkeletonRows kind="member" count={2} />
                )
              ) : hasMore ? (
                <Button
                  variant="secondary"
                  text={t('domain.loadMore')}
                  onPress={() => load()}
                />
              ) : (
                <View style={styles.listEnd} />
              )
            ) : null
          }
        />
        <BottomSheet
          key={focus ?? 'all-filters'}
          onShow={() => {
            setFilterSheetShown(true);
            if (focus === groupLabel) openGroupSearch();
          }}
          visible={filterOpen}
          presentation="v2"
          title={focus ?? t('domain.filters')}
          onClose={() => setFilterOpen(false)}
          scroll
          onReset={
            focus
              ? undefined
              : () => {
                  setDraft({});
                  setDraftGroup('all');
                }
          }
          confirm={{
            label: t('domain.apply'),
            disabled: invalidRange,
            onPress: () => {
              setFilters(draft);
              setGroup(draftGroup);
              setFilterOpen(false);
            },
          }}>
          {filterOpen && (
            <>
              {(!focus || focus === groupLabel) && (
                <Field label={groupLabel}>
                  <V2FilterSearch
                    label={t('domain.searchGroup')}
                    value={
                      draftGroup === 'all'
                        ? undefined
                        : options.find(option => option.value === draftGroup)
                            ?.label
                    }
                    onPress={openGroupSearch}
                  />
                </Field>
              )}
              {(!focus || focus === t('domain.officer')) && (
                <SelectField
                  appearance="grouped"
                  initiallyOpen={
                    filterSheetShown && focus === t('domain.officer')
                  }
                  label={t('domain.officer')}
                  loading={officersLoading && Boolean(churchId)}
                  value={draft.officerIds || 'all'}
                  options={[
                    {value: 'all', label: t('domain.all')},
                    ...officers,
                  ]}
                  onChange={value =>
                    setDraft(prev => ({
                      ...prev,
                      officerIds: value === 'all' ? undefined : value,
                    }))
                  }
                />
              )}
              {(!focus || focus === t('domain.officer')) && officerError && (
                <MainText color={colors.muted}>{t('common.error')}</MainText>
              )}
              {(!focus || focus === t('domain.marriage')) && (
                <SelectField
                  appearance="grouped"
                  initiallyOpen={
                    filterSheetShown && focus === t('domain.marriage')
                  }
                  label={t('domain.marriage')}
                  value={draft.marriageStatuses || 'all'}
                  options={['all', 'married', 'single', 'marriageNone'].map(
                    value => ({
                      value,
                      label:
                        value === 'all'
                          ? t('domain.all')
                          : t(`domain.marriageValues.${value}`),
                    }),
                  )}
                  onChange={value =>
                    setDraft(prev => ({
                      ...prev,
                      marriageStatuses: value === 'all' ? undefined : value,
                    }))
                  }
                />
              )}
              {(!focus || focus === t('domain.baptism')) && (
                <SelectField
                  appearance="grouped"
                  initiallyOpen={
                    filterSheetShown && focus === t('domain.baptism')
                  }
                  label={t('domain.baptism')}
                  value={draft.baptismStatuses || 'all'}
                  options={[
                    'all',
                    'none',
                    'baptized',
                    'immersionBaptism',
                    'infantBaptism',
                    'catechumenate',
                    'confirmation',
                  ].map(value => ({
                    value,
                    label:
                      value === 'all'
                        ? t('domain.all')
                        : t(`domain.baptismValues.${value}`),
                  }))}
                  onChange={value =>
                    setDraft(prev => ({
                      ...prev,
                      baptismStatuses: value === 'all' ? undefined : value,
                    }))
                  }
                />
              )}
              {(
                [
                  'birthFrom',
                  'birthTo',
                  'registeredFrom',
                  'registeredTo',
                ] as const
              )
                .filter(
                  key =>
                    !focus ||
                    focus ===
                      t(
                        key.startsWith('birth')
                          ? 'domain.birth'
                          : 'domain.registeredAt',
                      ),
                )
                .map(key => (
                  <Field
                    key={key}
                    label={`${t(
                      key.startsWith('birth')
                        ? 'domain.birth'
                        : 'domain.registeredAt',
                    )} · ${t(
                      key.endsWith('From') ? 'domain.from' : 'domain.to',
                    )}`}>
                    <View style={domainStyles.row}>
                      <View style={domainStyles.cell}>
                        <DateField
                          appearance="grouped"
                          mode="date"
                          value={getDateFromString(draft[key] || '')}
                          onChange={v =>
                            setDraft(prev => ({
                              ...prev,
                              [key]: getDateStringFromDate(v),
                            }))
                          }
                          onClear={() =>
                            setDraft(prev => ({...prev, [key]: undefined}))
                          }
                        />
                      </View>
                      {draft[key] && (
                        <Button
                          width="auto"
                          variant="secondary"
                          text={t('domain.clearDate')}
                          onPress={() =>
                            setDraft(prev => ({...prev, [key]: undefined}))
                          }
                        />
                      )}
                    </View>
                  </Field>
                ))}
              {invalidRange && (
                <MainText color={colors.danger}>
                  {t('domain.invalidFilterRange')}
                </MainText>
              )}
            </>
          )}
          {filterOpen && pickGroup && (
            <HierarchySearchModal
              title={t('domain.searchGroup')}
              items={options}
              selected={draftGroup}
              onClose={() => setPickGroup(false)}
              onSelect={setDraftGroup}
              loading={groupsLoading}
              error={groupError}
              onRetry={retryGroups}
            />
          )}
        </BottomSheet>

        <MemberAdd
          visible={add}
          churchId={churchId}
          onClose={() => setAdd(false)}
          onCreated={() => load(true, false, true)}
        />
      </ScreenLayout>
    </AdaptivePanes>
  );
};
export default MemberList;

const styles = StyleSheet.create({
  listContent: {paddingTop: floatingHeaderInset, paddingBottom: spacing.lg},
  surface: {backgroundColor: colors.surface},
  first: {
    borderTopLeftRadius: radius.grouped,
    borderTopRightRadius: radius.grouped,
  },
  last: {
    borderBottomLeftRadius: radius.grouped,
    borderBottomRightRadius: radius.grouped,
  },
  list: {flex: 1},
  listEnd: {height: spacing.sm},
});
